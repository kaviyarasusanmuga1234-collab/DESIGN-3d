/**
 * Unified Camera Access Hub for Stark HoloLab.
 *
 * All camera consumers in the entire application (TwoHandTrackerService, Live Camera Background,
 * CameraScannerModal, Live3DCreatorModal, and MobileWebXrView) share ONE singleton MediaStream
 * through this module:
 *  - Prevents dual-stream NotReadableError / AbortError conflicts.
 *  - Deduplicates simultaneous getUserMedia requests (e.g., double-clicking Hand Tool).
 *  - Ref-counts owners so closing one modal never interrupts active hand tracking.
 *  - Uses progressive constraint fallbacks (ideal -> facingMode -> { video: true }).
 *  - Maps browser errors to clear, actionable status codes instead of false "Access Denied" alerts.
 */

export type CameraOwnerId =
  | 'hand_tracker'
  | 'live_bg'
  | 'camera_scanner'
  | 'live_3d_creator'
  | 'mobile_webxr';

export type CameraHubStatus =
  | 'idle'
  | 'requesting'
  | 'active'
  | 'denied'
  | 'unavailable'
  | 'busy'
  | 'insecure'
  | 'error';

export type CameraPermissionHint = 'granted' | 'prompt' | 'denied' | 'unknown';

export interface CameraAcquireOptions {
  facingMode?: 'user' | 'environment';
  width?: number;
  height?: number;
  frameRate?: number;
  /** If true, force a fresh stream with the requested facingMode when no other owner is active. */
  preferFreshIfSingleOwner?: boolean;
}

export interface CameraHubSnapshot {
  status: CameraHubStatus;
  permissionState: CameraPermissionHint;
  owners: CameraOwnerId[];
  hasLiveStream: boolean;
  errorMessage: string | null;
  lastErrorName: string | null;
}

export interface CameraAcquireError {
  code: Exclude<CameraHubStatus, 'idle' | 'requesting' | 'active'>;
  name: string;
  message: string;
}

type CameraHubListener = (snapshot: CameraHubSnapshot) => void;

export interface CameraHubAdapter {
  getUserMedia: ((constraints: MediaStreamConstraints) => Promise<MediaStream>) | null;
  queryPermission?: () => Promise<CameraPermissionHint>;
  isSecureContext?: () => boolean;
  sleep?: (ms: number) => Promise<void>;
}

const defaultAdapter: CameraHubAdapter = {
  get getUserMedia() {
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      return null;
    }
    return navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
  },
  queryPermission: async () => {
    if (typeof navigator === 'undefined' || !navigator.permissions?.query) {
      return 'unknown';
    }
    try {
      const res = await navigator.permissions.query({
        name: 'camera' as PermissionName,
      });
      if (res.state === 'granted' || res.state === 'prompt' || res.state === 'denied') {
        return res.state;
      }
      return 'unknown';
    } catch {
      return 'unknown';
    }
  },
  isSecureContext: () =>
    typeof window === 'undefined' ? true : Boolean(window.isSecureContext),
  sleep: (ms: number) => new Promise((resolve) => setTimeout(resolve, ms)),
};

let activeAdapter: CameraHubAdapter = defaultAdapter;
let sharedStream: MediaStream | null = null;
let pendingRequest: Promise<MediaStream> | null = null;
const activeOwners = new Set<CameraOwnerId>();
const listeners = new Set<CameraHubListener>();

let hubState: CameraHubSnapshot = {
  status: 'idle',
  permissionState: 'unknown',
  owners: [],
  hasLiveStream: false,
  errorMessage: null,
  lastErrorName: null,
};

function isStreamLive(stream: MediaStream | null): boolean {
  if (!stream) return false;
  const tracks = typeof stream.getVideoTracks === 'function' ? stream.getVideoTracks() : [];
  if (tracks.length === 0) return false;
  return tracks.some((t) => t.readyState === 'live');
}

function stopStreamTracks(stream: MediaStream | null): void {
  if (!stream) return;
  const tracks = typeof stream.getTracks === 'function' ? stream.getTracks() : [];
  for (const track of tracks) {
    try {
      track.stop();
    } catch {
      // ignore stop errors
    }
  }
}

function emitState(patch: Partial<CameraHubSnapshot>): void {
  hubState = {
    ...hubState,
    ...patch,
    owners: Array.from(activeOwners),
    hasLiveStream: isStreamLive(sharedStream),
  };
  for (const listener of listeners) {
    try {
      listener(hubState);
    } catch {
      // ignore listener error
    }
  }
}

export function classifyCameraError(err: unknown): CameraAcquireError {
  const errObj = err as { name?: string; message?: string } | null;
  const name = errObj?.name || 'Error';
  const rawMsg = (errObj?.message || '').toLowerCase();

  if (
    name === 'NotAllowedError' ||
    name === 'PermissionDeniedError' ||
    rawMsg.includes('permission denied') ||
    rawMsg.includes('not allowed')
  ) {
    return {
      code: 'denied',
      name,
      message:
        'Camera permission is blocked in this browser/preview. Click the camera icon in the address bar (or open in a new tab) to allow access, then press Retry Camera — or switch to Mouse Hand Mode below.',
    };
  }

  if (
    name === 'NotFoundError' ||
    name === 'DevicesNotFoundError' ||
    rawMsg.includes('requested device not found')
  ) {
    return {
      code: 'unavailable',
      name,
      message:
        'No webcam detected on this device. You can test Hand Tool right away with Mouse Hand Mode below.',
    };
  }

  if (
    name === 'NotReadableError' ||
    name === 'TrackStartError' ||
    name === 'AbortError' ||
    rawMsg.includes('could not start video source')
  ) {
    return {
      code: 'busy',
      name,
      message:
        'Camera is currently busy in another app or browser tab. Close the other camera app and press Retry Camera.',
    };
  }

  if (name === 'SecurityError') {
    return {
      code: 'insecure',
      name,
      message:
        'Live camera requires HTTPS or localhost. Open this app on a secure HTTPS URL to enable hand tracking.',
    };
  }

  return {
    code: 'error',
    name,
    message:
      errObj?.message && errObj.message.trim().length > 0
        ? errObj.message
        : 'Could not start camera sensor. Press Retry Camera or use Mouse Hand Mode.',
  };
}

export function buildCameraConstraintAttempts(
  opts: CameraAcquireOptions = {}
): MediaStreamConstraints[] {
  const facingMode = opts.facingMode ?? 'user';
  const width = opts.width ?? 640;
  const height = opts.height ?? 480;
  const frameRate = opts.frameRate ?? 60;

  return [
    {
      video: {
        facingMode: { ideal: facingMode },
        width: { ideal: width },
        height: { ideal: height },
        frameRate: { ideal: frameRate },
      },
      audio: false,
    },
    {
      video: { facingMode: { ideal: facingMode } },
      audio: false,
    },
    {
      video: true,
      audio: false,
    },
  ];
}

export function getCameraHubSnapshot(): CameraHubSnapshot {
  return hubState;
}

export function getSharedCameraStream(): MediaStream | null {
  return isStreamLive(sharedStream) ? sharedStream : null;
}

export function subscribeCameraHub(listener: CameraHubListener): () => void {
  listeners.add(listener);
  listener(hubState);
  return () => {
    listeners.delete(listener);
  };
}

export async function probeCameraPermission(): Promise<CameraPermissionHint> {
  if (!activeAdapter.queryPermission) return 'unknown';
  const hint = await activeAdapter.queryPermission();
  emitState({ permissionState: hint });
  return hint;
}

export async function acquireCameraStream(
  owner: CameraOwnerId,
  opts: CameraAcquireOptions = {}
): Promise<MediaStream> {
  activeOwners.add(owner);

  // 1. Instantly reuse the already-live singleton stream (prevents all dual-stream errors!)
  if (isStreamLive(sharedStream)) {
    emitState({
      status: 'active',
      errorMessage: null,
      lastErrorName: null,
    });
    return sharedStream!;
  }

  // 2. Deduplicate simultaneous callers (e.g., double-click Hand Tool + Live BG)
  if (pendingRequest) {
    emitState({ status: 'requesting' });
    try {
      const reused = await pendingRequest;
      emitState({ status: 'active', errorMessage: null, lastErrorName: null });
      return reused;
    } catch (err) {
      activeOwners.delete(owner);
      throw err;
    }
  }

  if (activeAdapter.isSecureContext && !activeAdapter.isSecureContext()) {
    const classified = classifyCameraError({
      name: 'SecurityError',
      message: 'Insecure context',
    });
    activeOwners.delete(owner);
    emitState({
      status: classified.code,
      errorMessage: classified.message,
      lastErrorName: classified.name,
    });
    throw classified;
  }

  const getUserMedia = activeAdapter.getUserMedia;
  if (!getUserMedia) {
    const classified: CameraAcquireError = {
      code: 'unavailable',
      name: 'UnsupportedError',
      message:
        'Camera API is unavailable in this browser. Switch to Mouse Hand Mode to control 3D objects without a webcam.',
    };
    activeOwners.delete(owner);
    emitState({
      status: classified.code,
      errorMessage: classified.message,
      lastErrorName: classified.name,
    });
    throw classified;
  }

  emitState({ status: 'requesting', errorMessage: null, lastErrorName: null });

  const requestTask = (async (): Promise<MediaStream> => {
    const attempts = buildCameraConstraintAttempts(opts);
    let lastError: unknown = null;

    for (let i = 0; i < attempts.length; i += 1) {
      try {
        const stream = await getUserMedia(attempts[i]);
        // Attach ended handler so hub updates automatically if user unplugs or revokes camera
        const tracks = typeof stream.getVideoTracks === 'function' ? stream.getVideoTracks() : [];
        for (const track of tracks) {
          track.addEventListener?.('ended', () => {
            if (sharedStream === stream && !isStreamLive(sharedStream)) {
              sharedStream = null;
              activeOwners.clear();
              emitState({ status: 'idle' });
            }
          });
        }
        sharedStream = stream;
        emitState({
          status: 'active',
          permissionState: 'granted',
          errorMessage: null,
          lastErrorName: null,
        });
        return stream;
      } catch (err) {
        lastError = err;
        const classified = classifyCameraError(err);
        // Never waste retries on hard permission denial or missing hardware
        if (classified.code === 'denied' || classified.code === 'unavailable' || classified.code === 'insecure') {
          break;
        }
        // Give hardware a brief moment to release if busy
        if (classified.code === 'busy' && i < attempts.length - 1 && activeAdapter.sleep) {
          await activeAdapter.sleep(200);
        }
      }
    }

    // One final retry after 250ms if hardware was briefly busy
    const finalClassified = classifyCameraError(lastError);
    if (finalClassified.code === 'busy' && activeAdapter.sleep) {
      await activeAdapter.sleep(250);
      try {
        const stream = await getUserMedia({ video: true, audio: false });
        sharedStream = stream;
        emitState({
          status: 'active',
          permissionState: 'granted',
          errorMessage: null,
          lastErrorName: null,
        });
        return stream;
      } catch (retryErr) {
        lastError = retryErr;
      }
    }

    throw classifyCameraError(lastError);
  })();

  pendingRequest = requestTask;
  try {
    return await requestTask;
  } catch (err) {
    const classified =
      err && typeof err === 'object' && 'code' in err && 'message' in err
        ? (err as CameraAcquireError)
        : classifyCameraError(err);
    activeOwners.delete(owner);
    emitState({
      status: classified.code,
      permissionState:
        classified.code === 'denied' ? 'denied' : hubState.permissionState,
      errorMessage: classified.message,
      lastErrorName: classified.name,
    });
    throw classified;
  } finally {
    pendingRequest = null;
  }
}

export function releaseCameraStream(owner: CameraOwnerId): void {
  activeOwners.delete(owner);
  if (activeOwners.size === 0) {
    stopStreamTracks(sharedStream);
    sharedStream = null;
    emitState({
      status:
        hubState.status === 'active' || hubState.status === 'requesting'
          ? 'idle'
          : hubState.status,
      errorMessage: null,
    });
  } else {
    emitState({});
  }
}

/**
 * Releases every secondary camera owner so only the specified primary owner(s) remain active.
 */
export function releaseOtherCameraOwners(keepOwners: CameraOwnerId[]): void {
  const keepSet = new Set<CameraOwnerId>(keepOwners);
  let removed = false;
  for (const owner of Array.from(activeOwners)) {
    if (!keepSet.has(owner)) {
      activeOwners.delete(owner);
      removed = true;
    }
  }
  if (activeOwners.size === 0) {
    stopStreamTracks(sharedStream);
    sharedStream = null;
    emitState({
      status:
        hubState.status === 'active' || hubState.status === 'requesting'
          ? 'idle'
          : hubState.status,
      errorMessage: null,
    });
  } else if (removed) {
    emitState({});
  }
}

export function forceStopAllCameras(): void {
  activeOwners.clear();
  stopStreamTracks(sharedStream);
  sharedStream = null;
  pendingRequest = null;
  emitState({
    status: 'idle',
    errorMessage: null,
    lastErrorName: null,
  });
}

/**
 * Test-only hook to swap the mediaDevices / permissions adapter deterministically in Node unit tests.
 */
export function setCameraHubAdapterForTests(adapter: CameraHubAdapter | null): void {
  activeAdapter = adapter ?? defaultAdapter;
  activeOwners.clear();
  sharedStream = null;
  pendingRequest = null;
  hubState = {
    status: 'idle',
    permissionState: 'unknown',
    owners: [],
    hasLiveStream: false,
    errorMessage: null,
    lastErrorName: null,
  };
}
