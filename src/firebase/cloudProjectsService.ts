import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { signInWithPopup, signOut } from 'firebase/auth';
import type { DrawnObject3D, PartOverride, StudioBackgroundConfig } from '../types/hololab';
import {
  OperationType,
  auth,
  db,
  googleProvider,
  handleFirestoreError,
} from './config';

export interface CloudProjectRecordInput {
  id: string;
  title: string;
  modelId: string;
  modelName: string;
  orderIndex: number;
  drawnObjects: DrawnObject3D[];
  partOverrides: Record<string, PartOverride>;
  studioBackground: StudioBackgroundConfig;
}

export interface LoadedCloudProjectTab {
  id: string;
  title: string;
  modelId: string;
  modelName: string;
  orderIndex: number;
  drawnObjects: DrawnObject3D[];
  partOverrides: Record<string, PartOverride>;
  studioBackground: StudioBackgroundConfig;
}

const VALID_ID_RE = /^[a-zA-Z0-9_-]+$/;

function sanitizeDocId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 120);
  return cleaned && VALID_ID_RE.test(cleaned) ? cleaned : `proj-${Date.now()}`;
}

/**
 * Strips heavy binary blobs (image3d data URLs, external GLB data URLs) and
 * undefined values so Firestore documents stay compact and strictly valid.
 */
function stripUndefinedDeep<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => stripUndefinedDeep(item)) as unknown as T;
  }
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = stripUndefinedDeep(v);
      }
    }
    return out as T;
  }
  return value;
}

function compactDrawnObjectsForCloud(objects: readonly DrawnObject3D[]): DrawnObject3D[] {
  return objects.slice(0, 60).map((obj) => {
    const copy: Record<string, unknown> = { ...obj };
    delete copy.image3d;
    delete copy.externalModel;
    if (Array.isArray(copy.mergedChildren)) {
      copy.mergedChildren = (copy.mergedChildren as DrawnObject3D[]).slice(0, 8).map((ch) => {
        const c: Record<string, unknown> = { ...ch };
        delete c.image3d;
        delete c.externalModel;
        return c;
      });
    }
    return stripUndefinedDeep(copy) as unknown as DrawnObject3D;
  });
}

function compactStudioBackground(bg: StudioBackgroundConfig): StudioBackgroundConfig {
  const base: Record<string, unknown> = {
    preset: String(bg.preset || 'stark_lab').slice(0, 40),
    label: String(bg.label || 'Stark Lab').slice(0, 80),
    skyTop: String(bg.skyTop || '#050a14').slice(0, 32),
    skyBottom: String(bg.skyBottom || '#0a1224').slice(0, 32),
    accentColor: String(bg.accentColor || '#38bdf8').slice(0, 32),
    sceneKind: String(bg.sceneKind || 'lab').slice(0, 40),
  };
  if (typeof bg.customPrompt === 'string' && bg.customPrompt.trim()) {
    base.customPrompt = bg.customPrompt.trim().slice(0, 200);
  }
  if (typeof bg.trafficSpeed === 'number' && Number.isFinite(bg.trafficSpeed)) {
    base.trafficSpeed = bg.trafficSpeed;
  }
  return base as unknown as StudioBackgroundConfig;
}

export async function signInWithGoogleCloud(): Promise<void> {
  await signInWithPopup(auth, googleProvider);
}

export async function signOutFromCloud(): Promise<void> {
  await signOut(auth);
}

export async function fetchUserCloudProjects(userId: string): Promise<LoadedCloudProjectTab[]> {
  const colPath = `users/${userId}/projects`;
  try {
    const q = query(
      collection(db, colPath),
      where('ownerId', '==', userId),
      limit(30)
    );
    const snap = await getDocs(q);
    const loaded: LoadedCloudProjectTab[] = snap.docs.map((d) => {
      const data = d.data() as Record<string, unknown>;
      const fallbackBg: StudioBackgroundConfig = {
        preset: 'stark_lab',
        label: 'Stark Lab',
        skyTop: '#050a14',
        skyBottom: '#0a1224',
        accentColor: '#38bdf8',
        sceneKind: 'lab',
      };
      return {
        id: d.id,
        title: typeof data.title === 'string' ? data.title : 'Untitled Project',
        modelId: typeof data.modelId === 'string' ? data.modelId : 'iron_man_arc',
        modelName: typeof data.modelName === 'string' ? data.modelName : 'Studio Model',
        orderIndex: typeof data.orderIndex === 'number' ? data.orderIndex : 0,
        drawnObjects: Array.isArray(data.drawnObjects) ? (data.drawnObjects as DrawnObject3D[]) : [],
        partOverrides:
          data.partOverrides && typeof data.partOverrides === 'object'
            ? (data.partOverrides as Record<string, PartOverride>)
            : {},
        studioBackground:
          data.studioBackground && typeof data.studioBackground === 'object'
            ? (data.studioBackground as StudioBackgroundConfig)
            : fallbackBg,
      };
    });
    return loaded.sort((a, b) => a.orderIndex - b.orderIndex);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, colPath);
  }
}

export async function saveCloudProjectTab(
  userId: string,
  tab: CloudProjectRecordInput,
  isNewDoc: boolean
): Promise<void> {
  const safeId = sanitizeDocId(tab.id);
  const docPath = `users/${userId}/projects/${safeId}`;
  const docRef = doc(db, 'users', userId, 'projects', safeId);

  const safeOverrides: Record<string, PartOverride> = {};
  const entries = Object.entries(tab.partOverrides || {}).slice(0, 120);
  for (const [k, v] of entries) {
    safeOverrides[k] = stripUndefinedDeep(v);
  }

  const updatablePayload = {
    title: String(tab.title || 'Untitled Project').trim().slice(0, 120) || 'Untitled Project',
    modelId: String(tab.modelId || 'empty-canvas').trim().slice(0, 128) || 'empty-canvas',
    modelName: String(tab.modelName || 'Studio Model').trim().slice(0, 120) || 'Studio Model',
    orderIndex: Math.max(0, Math.min(1000, Math.round(tab.orderIndex))),
    drawnObjects: compactDrawnObjectsForCloud(tab.drawnObjects),
    partOverrides: safeOverrides,
    studioBackground: compactStudioBackground(tab.studioBackground),
    updatedAt: serverTimestamp(),
  };

  try {
    if (isNewDoc) {
      await setDoc(docRef, {
        ownerId: userId,
        ...updatablePayload,
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(docRef, updatablePayload);
    }
  } catch (err) {
    // If updateDoc fails because the doc doesn't exist yet on the server, retry as create
    if (!isNewDoc && err instanceof Error && /no document to update|not-found/i.test(err.message)) {
      try {
        await setDoc(docRef, {
          ownerId: userId,
          ...updatablePayload,
          createdAt: serverTimestamp(),
        });
        return;
      } catch (retryErr) {
        handleFirestoreError(retryErr, OperationType.CREATE, docPath);
      }
    }
    handleFirestoreError(err, isNewDoc ? OperationType.CREATE : OperationType.UPDATE, docPath);
  }
}

export async function deleteCloudProjectTab(userId: string, projectId: string): Promise<void> {
  const safeId = sanitizeDocId(projectId);
  const docPath = `users/${userId}/projects/${safeId}`;
  try {
    await deleteDoc(doc(db, 'users', userId, 'projects', safeId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, docPath);
  }
}
