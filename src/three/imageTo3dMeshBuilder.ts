import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { OBJLoader } from 'three/examples/jsm/loaders/OBJLoader.js';
import { STLLoader } from 'three/examples/jsm/loaders/STLLoader.js';
import type {
  ExternalModelData,
  HandDrawFinishType,
  HandDrawHoloShaderId,
  ImageTo3DData,
} from '../types/hololab';
import {
  buildImageTo3DMeshData,
  buildSobelNormalMapRgba,
} from '../utils/imageTo3dLogic';

const imageTextureLoader = new THREE.TextureLoader();

/**
 * Builds a real sculpted 3D PBR mesh (Relief, Inflated Double-Sided, Silhouette Cutout,
 * Lithophane, or InstancedMesh Voxel Relief) from ImageTo3DData.
 * All owned textures are tagged on material.userData.ownedTextures so disposeObject3D cleans GPU memory.
 */
export function buildImageTo3DMeshGroup(spec: {
  image3d: ImageTo3DData;
  color: string;
  finish: HandDrawFinishType;
  holoShader?: HandDrawHoloShaderId;
  emissiveIntensity?: number;
  wireframe?: boolean;
  isSelected: boolean;
  drawnId: string;
  maxAnisotropy?: number;
  translucentCutaway?: boolean;
}): THREE.Group {
  const {
    image3d,
    finish,
    emissiveIntensity = 0.2,
    wireframe = false,
    isSelected,
    drawnId,
    maxAnisotropy = 4,
    translucentCutaway = false,
  } = spec;

  const group = new THREE.Group();
  group.userData = { drawnId, shape: 'image3d' };

  const cols = Math.max(8, image3d.gridCols);
  const rows = Math.max(8, image3d.gridRows);

  // Mode 4: Voxel Relief Matrix (high-performance InstancedMesh with per-pixel RGB colors)
  if (image3d.mode === 'voxel_blocks') {
    const aspect = Math.max(0.4, Math.min(2.5, image3d.aspectRatio || 1));
    const width = aspect >= 1 ? 1.0 : aspect;
    const height = aspect >= 1 ? 1.0 / aspect : 1.0;
    const cellW = width / cols;
    const cellH = height / rows;

    let activeCount = 0;
    for (let i = 0; i < cols * rows; i++) {
      if (image3d.mask[i]) activeCount++;
    }
    const safeCount = Math.max(1, activeCount);

    const boxGeo = new THREE.BoxGeometry(cellW * 0.94, cellH * 0.94, 1);
    const voxelMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: finish === 'matte' ? 0.72 : 0.32,
      metalness: finish === 'metallic' ? 0.65 : 0.18,
      wireframe,
      transparent: translucentCutaway,
      opacity: translucentCutaway ? 0.38 : 1,
      emissive: isSelected ? new THREE.Color('#38bdf8') : new THREE.Color('#000000'),
      emissiveIntensity: isSelected ? 0.25 : 0,
    });

    const inst = new THREE.InstancedMesh(boxGeo, voxelMat, safeCount);
    inst.userData = { drawnId };
    inst.castShadow = true;
    inst.receiveShadow = true;

    const dummy = new THREE.Object3D();
    const colorObj = new THREE.Color();
    let ptr = 0;
    const depthScale = Math.max(0.08, Math.min(1.1, image3d.depthScale));

    for (let r = 0; r < rows; r++) {
      const py = (0.5 - (r + 0.5) / rows) * height;
      for (let c = 0; c < cols; c++) {
        const i = r * cols + c;
        if (!image3d.mask[i]) continue;
        const px = ((c + 0.5) / cols - 0.5) * width;
        const h = Math.max(0.08, image3d.heights[i] ?? 0.2);
        const zDepth = 0.05 + h * depthScale;
        dummy.position.set(px, py, zDepth * 0.5 - 0.04);
        dummy.scale.set(1, 1, zDepth);
        dummy.updateMatrix();
        inst.setMatrixAt(ptr, dummy.matrix);

        if (image3d.colorsRgb && image3d.colorsRgb.length >= (i + 1) * 3) {
          colorObj.setRGB(
            (image3d.colorsRgb[i * 3] ?? 180) / 255,
            (image3d.colorsRgb[i * 3 + 1] ?? 200) / 255,
            (image3d.colorsRgb[i * 3 + 2] ?? 220) / 255,
            THREE.SRGBColorSpace
          );
        } else {
          colorObj.set(spec.color || '#38bdf8');
        }
        inst.setColorAt(ptr, colorObj);
        ptr++;
      }
    }
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    inst.computeBoundingSphere();
    group.add(inst);
    return group;
  }

  // Sculpted Relief / Double-Sided 3D Inflate / Extruded Cutout / Lithophane
  const meshData = buildImageTo3DMeshData({
    cols,
    rows,
    heights: image3d.heights,
    mask: image3d.mask,
    depthScale: image3d.depthScale,
    aspectRatio: image3d.aspectRatio,
    mode: image3d.mode,
  });

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(meshData.positions, 3));
  geometry.setAttribute('normal', new THREE.BufferAttribute(meshData.normals, 3));
  geometry.setAttribute('uv', new THREE.BufferAttribute(meshData.uvs, 2));
  geometry.setIndex(new THREE.BufferAttribute(meshData.indices, 1));
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();

  const ownedTextures: THREE.Texture[] = [];

  // Load original color texture in sRGB space
  const colorTex = imageTextureLoader.load(image3d.imageDataUrl);
  colorTex.colorSpace = THREE.SRGBColorSpace;
  colorTex.anisotropy = Math.min(8, maxAnisotropy);
  colorTex.wrapS = THREE.ClampToEdgeWrapping;
  colorTex.wrapT = THREE.ClampToEdgeWrapping;
  ownedTextures.push(colorTex);

  // Build Sobel tangent-space Normal Map (linear NoColorSpace)
  const normalRgba = buildSobelNormalMapRgba(
    image3d.heights,
    cols,
    rows,
    image3d.mode === 'extruded_cutout' ? 2.2 : 3.4
  );
  const normalTex = new THREE.DataTexture(normalRgba, cols, rows, THREE.RGBAFormat);
  normalTex.flipY = true;
  normalTex.needsUpdate = true;
  ownedTextures.push(normalTex);

  const isLitho = image3d.mode === 'lithophane';
  const mat = new THREE.MeshStandardMaterial({
    map: isLitho ? null : colorTex,
    color: isLitho ? new THREE.Color('#bae6fd') : new THREE.Color('#ffffff'),
    normalMap: normalTex,
    normalScale: new THREE.Vector2(1.15, 1.15),
    roughness: finish === 'matte' ? 0.78 : finish === 'metallic' ? 0.24 : 0.36,
    metalness: finish === 'metallic' ? 0.72 : 0.14,
    emissive: isLitho
      ? new THREE.Color('#38bdf8')
      : isSelected
        ? new THREE.Color('#0ea5e9')
        : new THREE.Color('#000000'),
    emissiveMap: isLitho ? colorTex : null,
    emissiveIntensity: isLitho
      ? Math.max(0.45, emissiveIntensity)
      : isSelected
        ? 0.22
        : 0,
    wireframe,
    transparent: translucentCutaway,
    opacity: translucentCutaway ? 0.34 : 1,
    side: THREE.DoubleSide,
  });
  mat.userData.ownedTextures = ownedTextures;

  const mesh = new THREE.Mesh(geometry, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.userData = { drawnId };
  group.add(mesh);

  if (isSelected) {
    const rimGeo = new THREE.EdgesGeometry(geometry, 35);
    const rimMat = new THREE.LineBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.45,
    });
    const rimLines = new THREE.LineSegments(rimGeo, rimMat);
    rimLines.userData = { isEdgeOverlay: true };
    group.add(rimLines);
  }

  return group;
}

const externalModelCache = new Map<string, Promise<THREE.Object3D>>();

function loadExternalObject3D(data: ExternalModelData): Promise<THREE.Object3D> {
  const cacheKey = `${data.format}:${data.dataUrl.slice(0, 128)}:${data.dataUrl.length}`;
  const cached = externalModelCache.get(cacheKey);
  if (cached) return cached;

  const promise = new Promise<THREE.Object3D>((resolve, reject) => {
    if (data.format === 'glb' || data.format === 'gltf') {
      const loader = new GLTFLoader();
      loader.load(
        data.dataUrl,
        (gltf) => {
          const root = gltf.scene || new THREE.Group();
          normalizeLoadedModel(root);
          resolve(root);
        },
        undefined,
        (err) => reject(err)
      );
      return;
    }

    if (data.format === 'obj') {
      const loader = new OBJLoader();
      loader.load(
        data.dataUrl,
        (obj) => {
          obj.traverse((child) => {
            if (child instanceof THREE.Mesh && !child.material) {
              child.material = new THREE.MeshStandardMaterial({
                color: 0xcbd5e1,
                roughness: 0.4,
                metalness: 0.35,
              });
            }
          });
          normalizeLoadedModel(obj);
          resolve(obj);
        },
        undefined,
        (err) => reject(err)
      );
      return;
    }

    // STL
    const loader = new STLLoader();
    loader.load(
      data.dataUrl,
      (geo) => {
        geo.computeVertexNormals();
        const mesh = new THREE.Mesh(
          geo,
          new THREE.MeshStandardMaterial({
            color: 0x94a3b8,
            roughness: 0.35,
            metalness: 0.55,
          })
        );
        const wrapper = new THREE.Group();
        wrapper.add(mesh);
        normalizeLoadedModel(wrapper);
        resolve(wrapper);
      },
      undefined,
      (err) => reject(err)
    );
  });

  externalModelCache.set(cacheKey, promise);
  return promise;
}

function normalizeLoadedModel(root: THREE.Object3D): void {
  root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(root);
  if (box.isEmpty()) return;
  const center = new THREE.Vector3();
  const size = new THREE.Vector3();
  box.getCenter(center);
  box.getSize(size);
  const maxDim = Math.max(size.x, size.y, size.z, 0.001);
  const normScale = 1.6 / maxDim;
  root.position.set(-center.x * normScale, -center.y * normScale, -center.z * normScale);
  root.scale.setScalar(normScale);
}

/**
 * Creates a Three.js Group for an imported external/open-source 3D model (.GLB/.GLTF/.OBJ/.STL).
 * Shows a clean holographic wireframe stand-in while parsing, then swaps in the real normalized mesh.
 */
export function buildExternalModelGroup(spec: {
  externalModel: ExternalModelData;
  color: string;
  wireframe?: boolean;
  isSelected: boolean;
  drawnId: string;
  translucentCutaway?: boolean;
  onLoaded?: () => void;
}): THREE.Group {
  const { externalModel, wireframe = false, drawnId, translucentCutaway = false, onLoaded } = spec;
  const group = new THREE.Group();
  group.userData = { drawnId, shape: 'externalModel' };

  const placeholderGeo = new THREE.IcosahedronGeometry(0.55, 1);
  const placeholderMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    wireframe: true,
    transparent: true,
    opacity: 0.55,
  });
  const placeholder = new THREE.Mesh(placeholderGeo, placeholderMat);
  placeholder.userData = { drawnId };
  group.add(placeholder);

  void loadExternalObject3D(externalModel)
    .then((loaded) => {
      const cloned = loaded.clone(true);
      cloned.traverse((node) => {
        if (node instanceof THREE.Mesh) {
          node.userData = { ...node.userData, drawnId };
          node.castShadow = true;
          node.receiveShadow = true;
          if (wireframe || translucentCutaway) {
            const applyMod = (m: THREE.Material) => {
              const clonedMat = m.clone();
              if ('wireframe' in clonedMat && wireframe) {
                (clonedMat as THREE.MeshStandardMaterial).wireframe = true;
              }
              if (translucentCutaway) {
                clonedMat.transparent = true;
                clonedMat.opacity = 0.34;
              }
              return clonedMat;
            };
            node.material = Array.isArray(node.material)
              ? node.material.map(applyMod)
              : applyMod(node.material);
          }
        }
      });
      group.remove(placeholder);
      placeholderGeo.dispose();
      placeholderMat.dispose();
      group.add(cloned);
      onLoaded?.();
    })
    .catch((err) => {
      console.warn('[Stark Studio] Failed to load external 3D model:', err);
    });

  return group;
}
