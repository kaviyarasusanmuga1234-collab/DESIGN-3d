import * as THREE from 'three';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { OBJExporter } from 'three/addons/exporters/OBJExporter.js';

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

function sanitizeFileSlug(name: string): string {
  const cleaned = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return cleaned || 'stark-hololab-model';
}

/**
 * Exports a Three.js Object3D assembly as a binary .GLB file ready to import directly into Blender.
 */
export async function exportModelToGlb(
  root: THREE.Object3D,
  modelName: string
): Promise<void> {
  const exporter = new GLTFExporter();
  const clone = root.clone(true);
  // Strip non-mesh hologram edge lines before exporting for clean Blender meshes
  const toRemove: THREE.Object3D[] = [];
  clone.traverse((obj) => {
    if (obj.userData?.isEdgeOverlay || obj instanceof THREE.LineSegments) {
      toRemove.push(obj);
    }
  });
  for (const obj of toRemove) {
    obj.parent?.remove(obj);
  }

  await new Promise<void>((resolve, reject) => {
    exporter.parse(
      clone,
      (result) => {
        if (result instanceof ArrayBuffer) {
          const blob = new Blob([result], { type: 'model/gltf-binary' });
          triggerDownload(blob, `${sanitizeFileSlug(modelName)}.glb`);
          resolve();
        } else {
          const json = JSON.stringify(result, null, 2);
          const blob = new Blob([json], { type: 'application/json' });
          triggerDownload(blob, `${sanitizeFileSlug(modelName)}.gltf`);
          resolve();
        }
      },
      (err) => reject(err),
      { binary: true }
    );
  });
}

/**
 * Exports a Three.js Object3D assembly as a Wavefront .OBJ mesh file for Blender / CAD tools.
 */
export function exportModelToObj(root: THREE.Object3D, modelName: string): void {
  const exporter = new OBJExporter();
  const clone = root.clone(true);
  const toRemove: THREE.Object3D[] = [];
  clone.traverse((obj) => {
    if (obj.userData?.isEdgeOverlay || obj instanceof THREE.LineSegments) {
      toRemove.push(obj);
    }
  });
  for (const obj of toRemove) {
    obj.parent?.remove(obj);
  }

  const objText = exporter.parse(clone);
  const blob = new Blob([objText], { type: 'text/plain;charset=utf-8' });
  triggerDownload(blob, `${sanitizeFileSlug(modelName)}.obj`);
}
