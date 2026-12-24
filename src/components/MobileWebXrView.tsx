import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { ArrowLeft, Camera, Layers, Play, Smartphone, Sparkles } from 'lucide-react';
import type { ObjectActionType, RenderMode } from '../types/hololab';
import type { ArSyncSessionPayload } from '../utils/arSyncLogic';
import {
  computePartEffectiveScale,
  computePartTargetPosition,
} from '../utils/blueprintLogic';
import { createProceduralTexturePack } from '../three/proceduralTextures';
import { buildPartGroup, disposeObject3D } from '../three/geometryBuilder';

interface MobileWebXrViewProps {
  payload: ArSyncSessionPayload;
  onExit: () => void;
}

type XrCapability = 'checking' | 'webxr-supported' | 'camera-fallback';

interface XrRuntimeApi {
  isSessionSupported: (mode: string) => Promise<boolean>;
  requestSession: (mode: string, options?: Record<string, unknown>) => Promise<XRSession>;
}

export function MobileWebXrView({ payload, onExit }: MobileWebXrViewProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const overlayRef = useRef<HTMLDivElement | null>(null);
  const cameraVideoRef = useRef<HTMLVideoElement | null>(null);

  const [explodeLevel, setExplodeLevel] = useState(payload.explodeLevel);
  const [renderMode, setRenderMode] = useState<RenderMode>(payload.renderMode);
  const [action, setAction] = useState<ObjectActionType>('idle');
  const [modelScale, setModelScale] = useState<number>(1);
  const [xrCapability, setXrCapability] = useState<XrCapability>('checking');
  const [xrActive, setXrActive] = useState(false);
  const [cameraArActive, setCameraArActive] = useState(false);
  const [placedInAr, setPlacedInAr] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const modelRootRef = useRef<THREE.Group | null>(null);
  const reticleRef = useRef<THREE.Mesh | null>(null);
  const xrSessionRef = useRef<XRSession | null>(null);
  const cameraStreamRef = useRef<MediaStream | null>(null);

  const explodeRef = useRef(explodeLevel);
  const actionRef = useRef(action);
  const modelScaleRef = useRef(modelScale);
  const renderModeRef = useRef(renderMode);
  const rebuildMeshesRef = useRef<(() => void) | null>(null);

  explodeRef.current = explodeLevel;
  actionRef.current = action;
  modelScaleRef.current = modelScale;
  renderModeRef.current = renderMode;

  // Detect WebXR immersive-ar support on this device
  useEffect(() => {
    let mounted = true;
    const navXr = (navigator as unknown as { xr?: XrRuntimeApi }).xr;
    if (navXr && typeof navXr.isSessionSupported === 'function') {
      void navXr
        .isSessionSupported('immersive-ar')
        .then((supported) => {
          if (mounted) {
            setXrCapability(supported ? 'webxr-supported' : 'camera-fallback');
          }
        })
        .catch(() => {
          if (mounted) setXrCapability('camera-fallback');
        });
    } else {
      setXrCapability('camera-fallback');
    }
    return () => {
      mounted = false;
    };
  }, []);

  // Mount dedicated mobile-optimized WebXR Three.js stage
  useEffect(() => {
    const mountEl = mountRef.current;
    if (!mountEl) return;

    let isSoftwareGl = false;
    try {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) {
        isSoftwareGl = true;
      } else {
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      }
    } catch {
      isSoftwareGl = true;
    }

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x050a14);
    sceneRef.current = scene;

    const width = Math.max(1, mountEl.clientWidth);
    const height = Math.max(1, mountEl.clientHeight);
    const aspect = width / height;
    const camera = new THREE.PerspectiveCamera(aspect < 1 ? 52 : 44, aspect, 0.05, 60);
    camera.position.set(aspect < 1 ? 3.2 : 2.6, 1.65, aspect < 1 ? 6.6 : 4.6);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.xr.enabled = true;
    mountEl.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const textures = createProceduralTexturePack(renderer.capabilities.getMaxAnisotropy());

    const hemi = new THREE.HemisphereLight(0x93c5fd, 0x0f172a, 1.0);
    scene.add(hemi);
    const key = new THREE.DirectionalLight(0xfff1d6, 2.2);
    key.position.set(3.5, 5.5, 4.5);
    scene.add(key);
    const rim = new THREE.DirectionalLight(0x38bdf8, 1.4);
    rim.position.set(-4, 2, -4);
    scene.add(rim);

    // Subtle AR floor placement ring (visible in tabletop preview and WebXR hit-test)
    const reticle = new THREE.Mesh(
      new THREE.RingGeometry(0.45, 0.54, 40),
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.72,
        side: THREE.DoubleSide,
      })
    );
    reticle.rotation.x = -Math.PI / 2;
    reticle.position.y = -1.15;
    scene.add(reticle);
    reticleRef.current = reticle;

    const modelRoot = new THREE.Group();
    modelRoot.position.set(0, 0.15, 0);
    scene.add(modelRoot);
    modelRootRef.current = modelRoot;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.minDistance = 1.6;
    controls.maxDistance = 10;
    controls.target.set(0, 0.15, 0);

    const partRuntime = new Map<
      string,
      {
        group: THREE.Group;
        currentPos: THREE.Vector3;
        targetPos: THREE.Vector3;
        baseRot: THREE.Euler;
        baseScale: THREE.Vector3;
      }
    >();

    const rebuildMeshes = () => {
      while (modelRoot.children.length > 0) {
        const child = modelRoot.children[0];
        modelRoot.remove(child);
        disposeObject3D(child);
      }
      partRuntime.clear();

      for (const part of payload.model.parts) {
        const ov = payload.partOverrides[part.id];
        const group = buildPartGroup(
          part,
          ov,
          textures,
          renderModeRef.current,
          part.id === payload.selectedPartId,
          false,
          isSoftwareGl
        );
        const tp = computePartTargetPosition(part, explodeRef.current, ov);
        const ts = computePartEffectiveScale(part, ov);
        group.position.set(tp[0], tp[1], tp[2]);
        group.rotation.set(part.rotation[0], part.rotation[1], part.rotation[2]);
        group.scale.set(ts[0], ts[1], ts[2]);
        modelRoot.add(group);
        partRuntime.set(part.id, {
          group,
          currentPos: new THREE.Vector3(tp[0], tp[1], tp[2]),
          targetPos: new THREE.Vector3(tp[0], tp[1], tp[2]),
          baseRot: new THREE.Euler(part.rotation[0], part.rotation[1], part.rotation[2]),
          baseScale: new THREE.Vector3(ts[0], ts[1], ts[2]),
        });
      }
      renderer.render(scene, camera);
    };

    rebuildMeshesRef.current = rebuildMeshes;
    rebuildMeshes();

    let hitTestSource: XRHitTestSource | null = null;
    let hitTestRequested = false;

    const onResize = () => {
      const w = Math.max(1, mountEl.clientWidth);
      const h = Math.max(1, mountEl.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    let lastTime = performance.now();
    const startTime = lastTime;
    let softwareTimer = 0;
    let disposed = false;

    const renderFrame = (_time?: number, frame?: XRFrame) => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(Math.max((now - lastTime) / 1000, 0.001), 0.08);
      lastTime = now;
      const elapsed = (now - startTime) / 1000;

      const presentingXr = renderer.xr.isPresenting;
      const baseScale = (payload.model.defaultScale ?? 1) * modelScaleRef.current;
      modelRoot.scale.setScalar(presentingXr ? baseScale * 0.22 : baseScale);

      if (presentingXr && frame) {
        const session = renderer.xr.getSession();
        const refSpace = renderer.xr.getReferenceSpace();
        if (session && !hitTestRequested && typeof session.requestHitTestSource === 'function') {
          hitTestRequested = true;
          void session.requestReferenceSpace('viewer').then((viewerSpace) => {
            session
              .requestHitTestSource?.({ space: viewerSpace })
              ?.then((src) => {
                hitTestSource = src;
              })
              .catch(() => {
                hitTestSource = null;
              });
          });
        }
        if (hitTestSource && refSpace) {
          const hits = frame.getHitTestResults(hitTestSource);
          if (hits.length > 0) {
            const pose = hits[0].getPose(refSpace);
            if (pose) {
              reticle.visible = true;
              reticle.matrixAutoUpdate = false;
              reticle.matrix.fromArray(pose.transform.matrix);
            }
          }
        }
      } else {
        reticle.matrixAutoUpdate = true;
        reticle.rotation.set(-Math.PI / 2, 0, elapsed * 0.35);
        modelRoot.position.y = 0.15 + Math.sin(elapsed * 1.5) * 0.04;
      }

      if (actionRef.current === 'idle') {
        modelRoot.rotation.y += dt * 0.28;
      }

      const dynamicExplode =
        actionRef.current === 'assembly'
          ? 0.5 - 0.5 * Math.cos(elapsed * 1.4)
          : explodeRef.current;

      for (const part of payload.model.parts) {
        const entry = partRuntime.get(part.id);
        if (!entry) continue;
        const ov = payload.partOverrides[part.id];
        const tp = computePartTargetPosition(part, dynamicExplode, ov);
        entry.targetPos.set(tp[0], tp[1], tp[2]);
        const damp = 1 - Math.exp(-8.5 * dt);
        entry.currentPos.lerp(entry.targetPos, damp);
        entry.group.position.copy(entry.currentPos);
        entry.group.rotation.copy(entry.baseRot);
        entry.group.scale.copy(entry.baseScale);

        if (actionRef.current === 'activate') {
          if (part.actionBehavior === 'spinZ') {
            entry.group.rotation.z += elapsed * 6.5;
          } else if (part.actionBehavior === 'spinY') {
            entry.group.rotation.y += elapsed * 5.0;
          } else if (part.actionBehavior === 'pulseGlow') {
            entry.group.scale.multiplyScalar(1 + Math.sin(elapsed * 6) * 0.05);
          } else if (part.actionBehavior === 'hingeOpen') {
            entry.group.rotation.x -= 0.55;
            entry.group.position.y += 0.3;
          }
        }
      }

      if (!presentingXr) {
        controls.update();
      }
      renderer.render(scene, camera);
    };

    if (isSoftwareGl) {
      const softwareLoop = () => {
        if (disposed) return;
        renderFrame();
        softwareTimer = window.setTimeout(softwareLoop, 90);
      };
      softwareLoop();
    } else {
      renderer.setAnimationLoop(renderFrame);
    }

    return () => {
      disposed = true;
      window.clearTimeout(softwareTimer);
      renderer.setAnimationLoop(null);
      window.removeEventListener('resize', onResize);
      if (xrSessionRef.current) {
        void xrSessionRef.current.end().catch(() => {});
        xrSessionRef.current = null;
      }
      if (cameraStreamRef.current) {
        cameraStreamRef.current.getTracks().forEach((t) => t.stop());
        cameraStreamRef.current = null;
      }
      controls.dispose();
      textures.dispose();
      disposeObject3D(scene);
      renderer.dispose();
      if (renderer.domElement.parentElement) {
        renderer.domElement.parentElement.removeChild(renderer.domElement);
      }
    };
  }, [payload]);

  useEffect(() => {
    rebuildMeshesRef.current?.();
  }, [renderMode]);

  // Transparent background when in WebXR or rear Camera Passthrough AR
  useEffect(() => {
    if (!sceneRef.current) return;
    if (xrActive || cameraArActive) {
      sceneRef.current.background = null;
    } else {
      sceneRef.current.background = new THREE.Color(0x050a14);
    }
  }, [xrActive, cameraArActive]);

  const handleToggleWebXr = async () => {
    const renderer = rendererRef.current;
    if (!renderer) return;

    if (xrSessionRef.current) {
      await xrSessionRef.current.end().catch(() => {});
      xrSessionRef.current = null;
      setXrActive(false);
      setPlacedInAr(false);
      return;
    }

    const navXr = (navigator as unknown as { xr?: XrRuntimeApi }).xr;
    if (!navXr) {
      setStatusMessage('WebXR not available — use Camera AR below.');
      return;
    }

    try {
      const session = await navXr.requestSession('immersive-ar', {
        requiredFeatures: ['local-floor'],
        optionalFeatures: ['hit-test', 'dom-overlay'],
        domOverlay: overlayRef.current ? { root: overlayRef.current } : undefined,
      });
      xrSessionRef.current = session;
      session.addEventListener('end', () => {
        xrSessionRef.current = null;
        setXrActive(false);
        setPlacedInAr(false);
      });
      session.addEventListener('select', () => {
        if (reticleRef.current && modelRootRef.current) {
          modelRootRef.current.position.setFromMatrixPosition(
            reticleRef.current.matrix
          );
          setPlacedInAr(true);
        }
      });
      renderer.xr.setReferenceSpaceType('local-floor');
      await renderer.xr.setSession(session);
      setXrActive(true);
      setStatusMessage('Move phone to find a surface, then tap to place.');
    } catch (err) {
      setStatusMessage(
        err instanceof Error ? err.message : 'Unable to start WebXR AR session.'
      );
    }
  };

  const handleToggleCameraAr = async () => {
    if (cameraArActive) {
      cameraStreamRef.current?.getTracks().forEach((t) => t.stop());
      cameraStreamRef.current = null;
      if (cameraVideoRef.current) cameraVideoRef.current.srcObject = null;
      setCameraArActive(false);
      return;
    }

    if (!navigator.mediaDevices?.getUserMedia) {
      setStatusMessage('Camera unavailable in this browser.');
      return;
    }

    try {
      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' } },
          audio: false,
        });
      } catch {
        stream = await navigator.mediaDevices.getUserMedia({
          video: true,
          audio: false,
        });
      }
      cameraStreamRef.current = stream;
      if (cameraVideoRef.current) {
        cameraVideoRef.current.srcObject = stream;
        await cameraVideoRef.current.play().catch(() => {});
      }
      setCameraArActive(true);
      setStatusMessage('Camera AR active. Drag to position hologram.');
    } catch {
      setStatusMessage('Camera permission denied.');
    }
  };

  return (
    <main
      ref={overlayRef}
      data-testid="mobile-webxr-view"
      data-ar-model={payload.model.id}
      data-ar-explode={Math.round(explodeLevel * 100)}
      data-ar-render-mode={renderMode}
      className="relative w-screen h-screen overflow-hidden bg-[#050a14] text-slate-100 select-none"
    >
      {/* Rear Camera Passthrough Layer (when Camera AR active) */}
      <video
        ref={cameraVideoRef}
        playsInline
        muted
        autoPlay
        className={`fixed inset-0 w-full h-full object-cover z-0 ${
          cameraArActive ? 'block' : 'hidden'
        }`}
      />

      {/* Full-Bleed WebXR Three.js Canvas */}
      <div ref={mountRef} className="fixed inset-0 w-full h-full z-10" />

      {/* Top Mobile AR Header Bar */}
      <header className="fixed top-4 left-4 right-4 z-30 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onExit}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#071020]/90 border border-sky-400/30 text-xs font-semibold text-slate-100 hover:border-sky-400 cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Exit AR</span>
        </button>

        <div className="px-3 py-1.5 rounded-lg bg-[#071020]/90 border border-slate-700/80 text-right max-w-[60%]">
          <div className="text-xs font-semibold text-slate-100 truncate">
            {payload.model.name}
          </div>
          <div className="text-[10px] font-mono-tabular text-sky-300">
            {xrActive
              ? placedInAr
                ? 'WebXR Anchored'
                : 'Tap Surface to Place'
              : cameraArActive
                ? 'Camera AR Live'
                : 'WebXR Preview'}
          </div>
        </div>
      </header>

      {statusMessage && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-30 px-3 py-1.5 rounded-md bg-[#071020]/90 border border-sky-400/35 text-[11px] text-sky-200 max-w-[90vw] text-center">
          {statusMessage}
        </div>
      )}

      {/* Bottom Mobile WebXR Controls Dock */}
      <section
        aria-label="Mobile WebXR Controls"
        className="fixed bottom-4 left-4 right-4 z-30 mx-auto max-w-md rounded-xl bg-[#071020]/92 border border-sky-400/30 p-3 space-y-2.5"
      >
        <div className="grid grid-cols-2 gap-2">
          {xrCapability === 'webxr-supported' ? (
            <button
              type="button"
              onClick={handleToggleWebXr}
              className={`inline-flex items-center justify-center gap-1.5 py-2 rounded-md text-xs font-semibold cursor-pointer ${
                xrActive
                  ? 'bg-amber-500 text-slate-950'
                  : 'bg-sky-500 text-slate-950 hover:bg-sky-400'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{xrActive ? 'Stop WebXR' : 'Enter WebXR AR'}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={handleToggleCameraAr}
              className={`inline-flex items-center justify-center gap-1.5 py-2 rounded-md text-xs font-semibold cursor-pointer ${
                cameraArActive
                  ? 'bg-amber-500 text-slate-950'
                  : 'bg-sky-500 text-slate-950 hover:bg-sky-400'
              }`}
            >
              <Camera className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{cameraArActive ? 'Stop Camera AR' : 'Camera AR'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() =>
              setRenderMode((m) => (m === 'hologram' ? 'realistic' : 'hologram'))
            }
            className="inline-flex items-center justify-center gap-1.5 py-2 rounded-md text-xs font-medium bg-slate-900 border border-slate-700 text-slate-200 hover:border-sky-400/50 cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 text-sky-400" aria-hidden="true" />
            <span>{renderMode === 'hologram' ? 'Realistic' : 'Hologram'}</span>
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1">
            <div className="flex items-center justify-between text-[11px]">
              <label htmlFor="ar-explode-slider" className="text-slate-300">
                Explode
              </label>
              <span className="font-mono-tabular text-sky-300">
                {Math.round(explodeLevel * 100)}%
              </span>
            </div>
            <input
              id="ar-explode-slider"
              type="range"
              min={0}
              max={100}
              value={Math.round(explodeLevel * 100)}
              onChange={(e) => setExplodeLevel(Number(e.target.value) / 100)}
              className="holo-range w-full"
            />
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between text-[11px]">
              <label htmlFor="ar-scale-slider" className="text-slate-300">
                Scale
              </label>
              <span className="font-mono-tabular text-sky-300">
                {Math.round(modelScale * 100)}%
              </span>
            </div>
            <input
              id="ar-scale-slider"
              type="range"
              min={50}
              max={180}
              value={Math.round(modelScale * 100)}
              onChange={(e) => setModelScale(Number(e.target.value) / 100)}
              className="holo-range w-full"
            />
          </div>
        </div>

        <div className="grid grid-cols-3 gap-1.5">
          {(
            [
              { id: 'idle', label: 'Idle', icon: Layers },
              { id: 'activate', label: 'Activate', icon: Play },
              { id: 'assembly', label: 'Cycle', icon: Layers },
            ] as const
          ).map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setAction(id)}
              className={`inline-flex items-center justify-center gap-1 py-1.5 rounded text-[11px] font-medium border cursor-pointer ${
                action === id
                  ? 'bg-sky-500/25 border-sky-400 text-sky-100'
                  : 'bg-slate-900 border-slate-800 text-slate-300'
              }`}
            >
              <Icon className="w-3 h-3" aria-hidden="true" />
              <span>{label}</span>
            </button>
          ))}
        </div>
      </section>
    </main>
  );
}
