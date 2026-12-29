import type { HandLandmark2D, TrackedHand, TwoHandGestureSnapshot } from '../types/hololab';
import { analyzeHandLandmarks, mapTwoHandSpreadToExplode } from '../utils/blueprintLogic';
import {
  acquireCameraStream,
  classifyCameraError,
  releaseCameraStream,
} from './cameraAccessHub';

const HAND_CONNECTIONS: [number, number][] = [
  [0, 1], [1, 2], [2, 3], [3, 4],
  [0, 5], [5, 6], [6, 7], [7, 8],
  [5, 9], [9, 10], [10, 11], [11, 12],
  [9, 13], [13, 14], [14, 15], [15, 16],
  [13, 17], [17, 18], [18, 19], [19, 20],
  [0, 17],
];

const BENIGN_MEDIAPIPE_STDERR_PATTERNS: readonly RegExp[] = [
  /Created TensorFlow Lite XNNPACK delegate for CPU/i,
  /^INFO:\s*Created TensorFlow Lite/i,
  /^INFO:\s*Initializ(?:ed|ing)\s+(?:TensorFlow|XNNPACK|MediaPipe)/i,
  /WARNING:\s*Logging before InitGoogleLogging/i,
  /OpenGL error checking is disabled/i,
  /Graph successfully started running/i,
  /^[IW]\d{4}\s+\d{2}:\d{2}:\d{2}\.\d+\s+\d+\s+(?:gl_context|feedback_manager|inference_feedback_manager|hand_landmark|vision_wasm)/i,
];

let mediaPipeConsoleFilterInstalled = false;

export function isBenignMediaPipeWasmLog(args: readonly unknown[]): boolean {
  const joined = args
    .map((arg) => (typeof arg === 'string' ? arg : ''))
    .join(' ')
    .trim();
  if (!joined) return false;
  return BENIGN_MEDIAPIPE_STDERR_PATTERNS.some((rx) => rx.test(joined));
}

function installMediaPipeConsoleFilter(): void {
  if (mediaPipeConsoleFilterInstalled || typeof console === 'undefined') return;
  mediaPipeConsoleFilterInstalled = true;
  const originalError = console.error.bind(console);
  console.error = (...args: unknown[]) => {
    if (isBenignMediaPipeWasmLog(args)) {
      return;
    }
    originalError(...args);
  };
}

if (typeof window !== 'undefined') {
  installMediaPipeConsoleFilter();
}

export function computeSmoothedHandPoint(
  prev: { x: number; y: number } | null,
  raw: { x: number; y: number },
  sensitivity = 1.8
): { x: number; y: number } {
  const reachScale = 1 + Math.max(-0.4, Math.min(1.8, (sensitivity - 1) * 0.42));
  const scaledX = Math.max(0.01, Math.min(0.99, 0.5 + (raw.x - 0.5) * reachScale));
  const scaledY = Math.max(0.01, Math.min(0.99, 0.5 + (raw.y - 0.5) * reachScale));
  if (!prev) {
    return { x: scaledX, y: scaledY };
  }
  const dist = Math.hypot(scaledX - prev.x, scaledY - prev.y);
  // Adaptive EMA: snappy on deliberate motion, steady on micro-tremors
  const alpha = Math.min(0.84, Math.max(0.32, 0.32 + dist * 6.5));
  return {
    x: prev.x + (scaledX - prev.x) * alpha,
    y: prev.y + (scaledY - prev.y) * alpha,
  };
}

export interface HandTrackerCallbacks {
  onSnapshot: (snapshot: TwoHandGestureSnapshot) => void;
  onTwoHandExplode: (explodeLevel: number) => void;
  onTwoHandSculptComplete: () => void;
  onHandHover: (nx: number, ny: number) => void;
  onHandUiPinchAttempt?: (nx: number, ny: number) => boolean;
  onHandOrbit?: (deltaYaw: number, deltaPitch: number) => void;
  onHandPinchStart: (nx: number, ny: number) => void;
  onHandPinchDrag: (dx: number, dy: number, dz?: number, nx?: number, ny?: number) => void;
  onHandPinchEnd: () => void;
  onHandSignRemovePart?: () => void;
  onHandSignDeleteSelected?: () => void;
  onHandDeleteHoldProgress?: (progress: number) => void;
  onHandDrawCursor?: (nx: number, ny: number, isDrawing: boolean) => void;
  onHandDrawStart?: (nx: number, ny: number) => void;
  onHandDrawMove?: (nx: number, ny: number) => void;
  onHandDrawEnd?: () => void;
  onHandDragDrawnStart?: (nx: number, ny: number) => void;
  onHandDragDrawnMove?: (nx: number, ny: number) => void;
  onHandDragDrawnEnd?: () => void;
  onDualHandDrawStart?: (nx1: number, ny1: number, nx2: number, ny2: number) => void;
  onDualHandDrawMove?: (nx1: number, ny1: number, nx2: number, ny2: number) => void;
  onDualHandDrawEnd?: () => void;
  onTwoHandDrawUpdate?: (hands: TrackedHand[], twoHandDistance: number) => void;
  onFistActionTrigger: () => void;
  onError: (message: string) => void;
}

export class TwoHandTrackerService {
  private videoEl: HTMLVideoElement;
  private overlayCanvas: HTMLCanvasElement;
  private callbacks: HandTrackerCallbacks;
  private stream: MediaStream | null = null;
  private landmarker: {
    detectForVideo: (
      video: HTMLVideoElement,
      timestampMs: number
    ) => {
      landmarks?: HandLandmark2D[][];
      handednesses?: Array<Array<{ categoryName?: string }>>;
    };
    close?: () => void;
  } | null = null;

  private running = false;
  private rafId = 0;
  private sculptMode = false;
  private gravityPhysicsMode = false;
  private drawMode = false;
  private wasDrawingSign = false;
  private wasDualDrawing = false;
  private wasDraggingDrawn = false;
  private sculptProgress = 0;
  private sensitivity = 1.8;
  private smoothedHands: Record<
    number,
    { indexTip: { x: number; y: number }; palmCenter: { x: number; y: number } }
  > = {};
  private uiPinchConsumed = false;

  // Hand sign state machines
  private wasPinching = false;
  private lastPinchPos = { x: 0.5, y: 0.5, depth: 0.14 };
  private lastOrbitPalmPos: { x: number; y: number } | null = null;
  private activeHandModeLabel: string | null = null;

  public setActiveHandModeLabel(label: string | null): void {
    this.activeHandModeLabel = label;
  }
  private deleteHoldStartedAt: number | null = null;
  private deleteHoldProgress = 0;
  private lastDeleteTriggerAt = 0;
  private lastPeaceRemoveAt = 0;
  private lastFistTriggerAt = 0;
  private lastSculptTriggerAt = 0;
  private lastVideoTime = -1;

  constructor(
    videoEl: HTMLVideoElement,
    overlayCanvas: HTMLCanvasElement,
    callbacks: HandTrackerCallbacks
  ) {
    this.videoEl = videoEl;
    this.overlayCanvas = overlayCanvas;
    this.callbacks = callbacks;
  }

  public getStream(): MediaStream | null {
    return this.stream;
  }

  public setSensitivity(multiplier: number): void {
    if (!Number.isFinite(multiplier)) return;
    this.sensitivity = Math.max(0.6, Math.min(3.5, multiplier));
  }

  public setSculptMode(enabled: boolean): void {
    this.sculptMode = enabled;
    if (!enabled) this.sculptProgress = 0;
  }

  public setGravityPhysicsMode(enabled: boolean): void {
    this.gravityPhysicsMode = enabled;
  }

  public setDrawMode(enabled: boolean): void {
    this.drawMode = enabled;
    if (!enabled) {
      if (this.wasDrawingSign) {
        this.wasDrawingSign = false;
        this.callbacks.onHandDrawEnd?.();
      }
      if (this.wasDualDrawing) {
        this.wasDualDrawing = false;
        this.callbacks.onDualHandDrawEnd?.();
      }
      if (this.wasDraggingDrawn) {
        this.wasDraggingDrawn = false;
        this.callbacks.onHandDragDrawnEnd?.();
      }
    }
  }

  public async start(): Promise<boolean> {
    if (this.running) return true;

    try {
      // Acquire from the unified single-stream Camera Access Hub (shares stream with Live BG, Scanner, etc.)
      this.stream = await acquireCameraStream('hand_tracker', {
        facingMode: 'user',
        width: 640,
        height: 480,
        frameRate: 60,
      });

      this.videoEl.muted = true;
      this.videoEl.playsInline = true;
      this.videoEl.autoplay = true;
      if (this.videoEl.srcObject !== this.stream) {
        this.videoEl.srcObject = this.stream;
      }

      await new Promise<void>((resolve) => {
        let settled = false;
        const done = () => {
          if (settled) return;
          settled = true;
          this.videoEl.removeEventListener('loadedmetadata', onReady);
          clearTimeout(timer);
          resolve();
        };
        const onReady = () => {
          void this.videoEl.play().catch(() => {}).finally(done);
        };
        const timer = window.setTimeout(done, 1500);
        if (this.videoEl.readyState >= 1) {
          void this.videoEl.play().catch(() => {}).finally(done);
        } else {
          this.videoEl.addEventListener('loadedmetadata', onReady, { once: true });
        }
      });

      // Suppress benign C++ stderr INFO/WARNING diagnostics that MediaPipe WASM prints via console.error
      installMediaPipeConsoleFilter();

      // Load local version-matched MediaPipe WASM & same-origin model proxy
      const vision = await import('@mediapipe/tasks-vision');
      const fileset = await vision.FilesetResolver.forVisionTasks('/mediapipe-wasm');

      const createLandmarker = async (delegate: 'GPU' | 'CPU') =>
        vision.HandLandmarker.createFromOptions(fileset, {
          baseOptions: {
            modelAssetPath: '/api/mediapipe/hand_landmarker.task',
            delegate,
          },
          runningMode: 'VIDEO',
          numHands: 2,
          minHandDetectionConfidence: 0.36,
          minHandPresenceConfidence: 0.36,
          minTrackingConfidence: 0.38,
        });

      // Automatically fall back to CPU delegate if WebGL delegate fails on the user's GPU/browser
      try {
        this.landmarker = await createLandmarker('GPU');
      } catch {
        this.landmarker = await createLandmarker('CPU');
      }

      this.running = true;
      this.lastVideoTime = -1;
      this.loop();
      return true;
    } catch (err) {
      const classified =
        err && typeof err === 'object' && 'code' in err && 'message' in err
          ? (err as { code: string; message: string })
          : classifyCameraError(err);
      this.callbacks.onError(classified.message);
      this.stop();
      return false;
    }
  }

  public stop(): void {
    this.running = false;
    this.wasPinching = false;
    cancelAnimationFrame(this.rafId);

    this.stream = null;
    this.videoEl.srcObject = null;
    releaseCameraStream('hand_tracker');

    if (this.landmarker?.close) {
      try {
        this.landmarker.close();
      } catch {
        // ignore cleanup error
      }
    }
    this.landmarker = null;

    const ctx = this.overlayCanvas.getContext('2d');
    if (ctx) {
      ctx.clearRect(0, 0, this.overlayCanvas.width, this.overlayCanvas.height);
    }
  }

  private loop = (): void => {
    if (!this.running || !this.landmarker) return;

    if (
      this.videoEl.readyState >= 2 &&
      this.videoEl.videoWidth > 0 &&
      this.videoEl.currentTime !== this.lastVideoTime
    ) {
      this.lastVideoTime = this.videoEl.currentTime;
      const now = performance.now();

      try {
        const result = this.landmarker.detectForVideo(this.videoEl, now);
        const rawHands = result.landmarks ?? [];
        const handednesses = result.handednesses ?? [];

        const trackedHands: TrackedHand[] = rawHands.map((lm, i) => {
          const label = handednesses[i]?.[0]?.categoryName === 'Left' ? 'Left' : 'Right';
          const analyzed = analyzeHandLandmarks(lm, label);
          const prevSmooth = this.smoothedHands[i] ?? null;
          const nextIndexTip = computeSmoothedHandPoint(
            prevSmooth?.indexTip ?? null,
            analyzed.indexTip,
            this.sensitivity
          );
          const nextPalm = computeSmoothedHandPoint(
            prevSmooth?.palmCenter ?? null,
            analyzed.palmCenter,
            this.sensitivity
          );
          this.smoothedHands[i] = { indexTip: nextIndexTip, palmCenter: nextPalm };
          return {
            ...analyzed,
            indexTip: nextIndexTip,
            palmCenter: nextPalm,
          };
        });
        if (trackedHands.length === 0) {
          this.smoothedHands = {};
        }

        this.drawSkeletonOverlay(trackedHands);
        this.processGestures(trackedHands, now);
      } catch {
        // skip transient video frame errors
      }
    }

    this.rafId = requestAnimationFrame(this.loop);
  };

  private drawSkeletonOverlay(hands: TrackedHand[]): void {
    const canvas = this.overlayCanvas;
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (width === 0 || height === 0) return;
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, width, height);
    if (hands.length === 0) return;

    for (const hand of hands) {
      const color = hand.isPinching ? '#f59e0b' : hand.isFist ? '#ef4444' : '#22d3ee';

      // Translucent anatomical palm polygon fill so full hand structure reads instantly
      const palmIds = [0, 1, 5, 9, 13, 17];
      ctx.save();
      ctx.beginPath();
      palmIds.forEach((idx, k) => {
        const pt = hand.landmarks[idx];
        if (!pt) return;
        const sx = (1 - pt.x) * width;
        const sy = pt.y * height;
        if (k === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      });
      ctx.closePath();
      ctx.fillStyle = hand.isPinching ? 'rgba(245, 158, 11, 0.16)' : 'rgba(34, 211, 238, 0.14)';
      ctx.fill();
      ctx.restore();

      // Thick outer glow + sharp core bones for all 21 landmarks
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      for (const [a, b] of HAND_CONNECTIONS) {
        const ptA = hand.landmarks[a];
        const ptB = hand.landmarks[b];
        if (!ptA || !ptB) continue;
        ctx.strokeStyle = hand.isPinching ? 'rgba(245, 158, 11, 0.35)' : 'rgba(34, 211, 238, 0.35)';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo((1 - ptA.x) * width, ptA.y * height);
        ctx.lineTo((1 - ptB.x) * width, ptB.y * height);
        ctx.stroke();

        ctx.strokeStyle = color;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo((1 - ptA.x) * width, ptA.y * height);
        ctx.lineTo((1 - ptB.x) * width, ptB.y * height);
        ctx.stroke();
      }
      ctx.restore();

      // Distinct joint spheres, larger wrist hub, and fingertip nodes
      hand.landmarks.forEach((pt, idx) => {
        const isTip = idx === 4 || idx === 8 || idx === 12 || idx === 16 || idx === 20;
        const isWrist = idx === 0;
        const radius = isWrist ? 6.5 : isTip ? 5 : 3.6;
        const sx = (1 - pt.x) * width;
        const sy = pt.y * height;
        ctx.beginPath();
        ctx.arc(sx, sy, radius, 0, Math.PI * 2);
        ctx.fillStyle = isWrist ? '#38bdf8' : isTip ? '#fde68a' : '#e0f2fe';
        ctx.fill();
        ctx.strokeStyle = '#07111f';
        ctx.lineWidth = 1.2;
        ctx.stroke();
      });

      // Precision Index Pointer Reticle (for clicking/grabbing/cropping/moving)
      const ix = (1 - hand.indexTip.x) * width;
      const iy = hand.indexTip.y * height;
      const signColor =
        hand.sign === 'point'
          ? '#22d3ee'
          : hand.sign === 'pinch'
            ? '#f59e0b'
            : hand.sign === 'peace'
              ? '#a855f7'
              : hand.sign === 'fist' || hand.sign === 'thumbs_down'
                ? '#ef4444'
                : '#38bdf8';
      ctx.strokeStyle = signColor;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(ix, iy, hand.sign === 'point' || hand.isPinching ? 13 : 19, 0, Math.PI * 2);
      ctx.stroke();

      // Crosshair lines around cursor
      ctx.beginPath();
      ctx.moveTo(ix - 26, iy);
      ctx.lineTo(ix - 10, iy);
      ctx.moveTo(ix + 10, iy);
      ctx.lineTo(ix + 26, iy);
      ctx.moveTo(ix, iy - 26);
      ctx.lineTo(ix, iy - 10);
      ctx.moveTo(ix, iy + 10);
      ctx.lineTo(ix, iy + 26);
      ctx.stroke();

      // Compact hand-sign tag above palm
      const px = (1 - hand.palmCenter.x) * width;
      const py = hand.palmCenter.y * height;
      const badgeLabel =
        hand.sign === 'point'
          ? 'POINT · SELECT'
          : hand.sign === 'pinch'
            ? this.activeHandModeLabel
              ? `PINCH · ${this.activeHandModeLabel}`
              : 'PINCH · MOVE / CROP'
            : hand.sign === 'peace'
              ? 'PEACE · REMOVE'
              : hand.sign === 'fist' || hand.sign === 'thumbs_down'
                ? `DELETE ${Math.round(this.deleteHoldProgress * 100)}%`
                : 'PALM · READY';
      ctx.save();
      ctx.font = 'bold 10px monospace';
      const tw = ctx.measureText(badgeLabel).width + 12;
      ctx.fillStyle = 'rgba(7, 14, 28, 0.9)';
      ctx.fillRect(px - tw / 2, py - 46, tw, 18);
      ctx.strokeStyle = signColor;
      ctx.lineWidth = 1.2;
      ctx.strokeRect(px - tw / 2, py - 46, tw, 18);
      ctx.fillStyle = signColor;
      ctx.textAlign = 'center';
      ctx.fillText(badgeLabel, px, py - 33);

      // Delete hold progress ring around palm
      if (this.deleteHoldProgress > 0.02 && (hand.sign === 'fist' || hand.sign === 'thumbs_down')) {
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(
          px,
          py,
          26,
          -Math.PI / 2,
          -Math.PI / 2 + Math.PI * 2 * this.deleteHoldProgress
        );
        ctx.stroke();
      }
      ctx.restore();

      // Force-field indicator rings around palm when Gravity Physics is enabled
      if (this.gravityPhysicsMode) {
        const isPull = hand.isPinching || hand.isFist;
        ctx.save();
        ctx.strokeStyle = isPull ? 'rgba(245, 158, 11, 0.85)' : 'rgba(56, 189, 248, 0.85)';
        ctx.lineWidth = 1.5;
        ctx.setLineDash(isPull ? [4, 4] : [8, 4]);
        ctx.beginPath();
        ctx.arc(px, py, isPull ? 30 : 42, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(px, py, isPull ? 18 : 56, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }

    // Holographic energy beam connecting both palms / index fingers during 2-hand draw or join
    if (hands.length >= 2) {
      const bothPointDraw =
        this.drawMode && hands[0].sign === 'point' && hands[1].sign === 'point';
      const bothPinchDraw = this.drawMode && hands[0].isPinching && hands[1].isPinching;
      const useTip = bothPointDraw || bothPinchDraw;
      const p1x = (1 - (useTip ? hands[0].indexTip.x : hands[0].palmCenter.x)) * width;
      const p1y = (useTip ? hands[0].indexTip.y : hands[0].palmCenter.y) * height;
      const p2x = (1 - (useTip ? hands[1].indexTip.x : hands[1].palmCenter.x)) * width;
      const p2y = (useTip ? hands[1].indexTip.y : hands[1].palmCenter.y) * height;
      ctx.strokeStyle = bothPointDraw
        ? '#22d3ee'
        : bothPinchDraw || this.sculptMode
          ? '#f59e0b'
          : '#38bdf8';
      ctx.lineWidth = useTip ? 3 : 2.5;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.moveTo(p1x, p1y);
      ctx.lineTo(p2x, p2y);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }

  private resetDeleteHold(): void {
    if (this.deleteHoldStartedAt !== null || this.deleteHoldProgress > 0) {
      this.deleteHoldStartedAt = null;
      this.deleteHoldProgress = 0;
      this.callbacks.onHandDeleteHoldProgress?.(0);
    }
  }

  private advanceDeleteHold(now: number, holdMs = 1000): boolean {
    if (now - this.lastDeleteTriggerAt < 1800) {
      this.resetDeleteHold();
      return false;
    }
    if (this.deleteHoldStartedAt === null) {
      this.deleteHoldStartedAt = now;
    }
    const elapsed = now - this.deleteHoldStartedAt;
    this.deleteHoldProgress = Math.min(1, elapsed / holdMs);
    this.callbacks.onHandDeleteHoldProgress?.(this.deleteHoldProgress);
    if (elapsed >= holdMs) {
      this.lastDeleteTriggerAt = now;
      this.deleteHoldStartedAt = null;
      this.deleteHoldProgress = 0;
      this.callbacks.onHandDeleteHoldProgress?.(0);
      this.callbacks.onHandSignDeleteSelected?.();
      return true;
    }
    return false;
  }

  private applyPalmOrbit(palm: { x: number; y: number }): void {
    if (this.lastOrbitPalmPos) {
      const orbitGain = 3.2 + this.sensitivity * 0.9;
      const dx = (palm.x - this.lastOrbitPalmPos.x) * orbitGain;
      const dy = (palm.y - this.lastOrbitPalmPos.y) * (orbitGain * 0.65);
      if (Math.abs(dx) > 0.0018 || Math.abs(dy) > 0.0018) {
        this.callbacks.onHandOrbit?.(dx, dy);
      }
    }
    this.lastOrbitPalmPos = { x: palm.x, y: palm.y };
  }

  private processGestures(hands: TrackedHand[], now: number): void {
    let twoHandDistance: number | null = null;
    let bothPinching = false;
    let gestureLabel = 'Ready';

    if (this.drawMode) {
      if (hands.length >= 2) {
        const h1 = hands[0];
        const h2 = hands[1];
        twoHandDistance = Math.hypot(
          h1.indexTip.x - h2.indexTip.x,
          h1.indexTip.y - h2.indexTip.y
        );
        bothPinching = h1.isPinching && h2.isPinching;
        const bothPointing = h1.sign === 'point' && h2.sign === 'point';

        // 1. Both hands doing Index Point -> Dual-Hand 3D Drawing!
        if (bothPointing) {
          this.resetDeleteHold();
          this.lastOrbitPalmPos = null;
          if (this.wasDrawingSign) {
            this.wasDrawingSign = false;
            this.callbacks.onHandDrawEnd?.();
          }
          if (this.wasDraggingDrawn) {
            this.wasDraggingDrawn = false;
            this.callbacks.onHandDragDrawnEnd?.();
          }
          if (!this.wasDualDrawing) {
            this.wasDualDrawing = true;
            this.callbacks.onDualHandDrawStart?.(
              h1.indexTip.x,
              h1.indexTip.y,
              h2.indexTip.x,
              h2.indexTip.y
            );
          } else {
            this.callbacks.onDualHandDrawMove?.(
              h1.indexTip.x,
              h1.indexTip.y,
              h2.indexTip.x,
              h2.indexTip.y
            );
          }
          gestureLabel = '2-Hand Sign Draw · Drawing with Both Hands';
        } else {
          if (this.wasDualDrawing) {
            this.wasDualDrawing = false;
            this.callbacks.onDualHandDrawEnd?.();
          }

          // 2. Both hands pinching -> Grab two drawn objects & bring close to trigger 3s merge popup
          if (bothPinching) {
            this.resetDeleteHold();
            this.lastOrbitPalmPos = null;
            if (this.wasDrawingSign) {
              this.wasDrawingSign = false;
              this.callbacks.onHandDrawEnd?.();
            }
            this.callbacks.onTwoHandDrawUpdate?.(hands, twoHandDistance);
            gestureLabel = '2-Hand Pinch · Hold Close 3s to Auto-Merge';
          } else {
            // 3. One hand Open Palm (orbit screen) + Other hand Index Point (draw simultaneously!)
            const palmHand = hands.find((h) => h.sign === 'open_palm');
            const pointHand = hands.find((h) => h.sign === 'point');
            if (palmHand && pointHand) {
              this.resetDeleteHold();
              this.applyPalmOrbit(palmHand.palmCenter);
              this.callbacks.onHandDrawCursor?.(
                pointHand.indexTip.x,
                pointHand.indexTip.y,
                true
              );
              if (!this.wasDrawingSign) {
                this.wasDrawingSign = true;
                this.callbacks.onHandDrawStart?.(
                  pointHand.indexTip.x,
                  pointHand.indexTip.y
                );
              } else {
                this.callbacks.onHandDrawMove?.(
                  pointHand.indexTip.x,
                  pointHand.indexTip.y
                );
              }
              gestureLabel = '2-Hand Studio · Palm Rotate + Index Draw';
            } else {
              if (this.wasDrawingSign) {
                this.wasDrawingSign = false;
                this.callbacks.onHandDrawEnd?.();
              }
              this.lastOrbitPalmPos = null;
              this.callbacks.onTwoHandDrawUpdate?.(hands, twoHandDistance);
              gestureLabel = '2-Hand Ready · Point Both to Draw · Pinch Both to Merge';
            }
          }
        }

        this.callbacks.onSnapshot({
          handCount: hands.length,
          hands,
          twoHandDistance,
          bothPinching,
          gestureLabel,
          tamilGestureLabel: gestureLabel,
          sculptProgress: 0,
        });
        return;
      }

      if (this.wasDualDrawing) {
        this.wasDualDrawing = false;
        this.callbacks.onDualHandDrawEnd?.();
      }

      if (hands.length === 1) {
        const primaryHand = hands[0];
        const sign = primaryHand.sign ?? (primaryHand.isPinching ? 'pinch' : primaryHand.isFist ? 'fist' : 'open_palm');

        this.callbacks.onHandHover(primaryHand.indexTip.x, primaryHand.indexTip.y);
        this.callbacks.onHandDrawCursor?.(
          primaryHand.indexTip.x,
          primaryHand.indexTip.y,
          sign === 'point' || sign === 'pinch'
        );

        // Index Point Sign -> Draw 3D lines or shapes!
        if (sign === 'point') {
          this.uiPinchConsumed = false;
          this.resetDeleteHold();
          this.lastOrbitPalmPos = null;
          if (this.wasDraggingDrawn) {
            this.wasDraggingDrawn = false;
            this.callbacks.onHandDragDrawnEnd?.();
          }
          gestureLabel = 'Point Sign · Drawing 3D';
          if (!this.wasDrawingSign) {
            this.wasDrawingSign = true;
            this.callbacks.onHandDrawStart?.(
              primaryHand.indexTip.x,
              primaryHand.indexTip.y
            );
          } else {
            this.callbacks.onHandDrawMove?.(
              primaryHand.indexTip.x,
              primaryHand.indexTip.y
            );
          }
        } else if (sign === 'pinch') {
          // Pinch Sign -> Click UI buttons first if hovering UI, else grab & move touched 3D object
          this.resetDeleteHold();
          this.lastOrbitPalmPos = null;
          if (this.wasDrawingSign) {
            this.wasDrawingSign = false;
            this.callbacks.onHandDrawEnd?.();
          }
          if (!this.wasDraggingDrawn && !this.uiPinchConsumed) {
            const consumedUi =
              this.callbacks.onHandUiPinchAttempt?.(
                primaryHand.indexTip.x,
                primaryHand.indexTip.y
              ) ?? false;
            this.uiPinchConsumed = consumedUi;
            if (!consumedUi) {
              this.wasDraggingDrawn = true;
              this.callbacks.onHandDragDrawnStart?.(
                primaryHand.indexTip.x,
                primaryHand.indexTip.y
              );
              gestureLabel = 'Pinch · Move Object (Hold Close 3s to Merge)';
            } else {
              gestureLabel = 'Pinch · UI Clicked';
            }
          } else if (this.uiPinchConsumed) {
            gestureLabel = 'Pinch · UI Clicked';
          } else {
            gestureLabel = 'Pinch · Move Object (Hold Close 3s to Merge)';
            this.callbacks.onHandDragDrawnMove?.(
              primaryHand.indexTip.x,
              primaryHand.indexTip.y
            );
          }
        } else if (sign === 'fist' || sign === 'thumbs_down') {
          // Fist / Thumbs Down Hold (1s) -> Delete Selected Object!
          this.uiPinchConsumed = false;
          this.lastOrbitPalmPos = null;
          if (this.wasDrawingSign) {
            this.wasDrawingSign = false;
            this.callbacks.onHandDrawEnd?.();
          }
          if (this.wasDraggingDrawn) {
            this.wasDraggingDrawn = false;
            this.callbacks.onHandDragDrawnEnd?.();
          }
          this.advanceDeleteHold(now, 1000);
          gestureLabel = `Hold ${sign === 'thumbs_down' ? 'Thumbs Down' : 'Fist'} · Delete Selected (${Math.round(this.deleteHoldProgress * 100)}%)`;
        } else if (sign === 'peace') {
          // Peace Sign -> Remove / Detach selected part
          this.uiPinchConsumed = false;
          this.resetDeleteHold();
          this.lastOrbitPalmPos = null;
          if (this.wasDrawingSign) {
            this.wasDrawingSign = false;
            this.callbacks.onHandDrawEnd?.();
          }
          if (this.wasDraggingDrawn) {
            this.wasDraggingDrawn = false;
            this.callbacks.onHandDragDrawnEnd?.();
          }
          if (now - this.lastPeaceRemoveAt > 1500) {
            this.lastPeaceRemoveAt = now;
            this.callbacks.onHandSignRemovePart?.();
          }
          gestureLabel = 'Peace Sign · Remove / Detach Selected';
        } else {
          // Open Palm -> Smoothly Rotate 3D Screen!
          this.uiPinchConsumed = false;
          this.resetDeleteHold();
          if (this.wasDrawingSign) {
            this.wasDrawingSign = false;
            this.callbacks.onHandDrawEnd?.();
          }
          if (this.wasDraggingDrawn) {
            this.wasDraggingDrawn = false;
            this.callbacks.onHandDragDrawnEnd?.();
          }
          this.applyPalmOrbit(primaryHand.palmCenter);
          gestureLabel = 'Open Palm · Rotate Screen (Point to Draw)';
        }
      } else {
        this.uiPinchConsumed = false;
        this.resetDeleteHold();
        this.lastOrbitPalmPos = null;
        if (this.wasDrawingSign) {
          this.wasDrawingSign = false;
          this.callbacks.onHandDrawEnd?.();
        }
        if (this.wasDraggingDrawn) {
          this.wasDraggingDrawn = false;
          this.callbacks.onHandDragDrawnEnd?.();
        }
      }

      this.callbacks.onSnapshot({
        handCount: hands.length,
        hands,
        twoHandDistance: null,
        bothPinching: false,
        gestureLabel,
        tamilGestureLabel: gestureLabel,
        sculptProgress: 0,
      });
      return;
    }

    // Standard Lab Mode (outside Hand Draw Studio)
    if (hands.length >= 2) {
      this.resetDeleteHold();
      this.lastOrbitPalmPos = null;
      if (this.wasPinching) {
        this.wasPinching = false;
        this.callbacks.onHandPinchEnd();
      }

      const h1 = hands[0];
      const h2 = hands[1];
      twoHandDistance = Math.hypot(
        h1.palmCenter.x - h2.palmCenter.x,
        h1.palmCenter.y - h2.palmCenter.y
      );
      bothPinching = h1.isPinching && h2.isPinching;

      if (this.gravityPhysicsMode) {
        const mode1 = h1.isFist ? 'Gravity Well' : h1.isPinching ? 'Pull' : 'Push';
        const mode2 = h2.isFist ? 'Gravity Well' : h2.isPinching ? 'Pull' : 'Push';
        gestureLabel = `2H Force · ${mode1} / ${mode2}`;
      } else if (h1.isFist && h2.isFist) {
        gestureLabel = 'Dual Fist · Trigger Action';
        if (now - this.lastFistTriggerAt > 1800) {
          this.lastFistTriggerAt = now;
          this.callbacks.onFistActionTrigger();
        }
      } else if (this.sculptMode) {
        const normalizedSpread = mapTwoHandSpreadToExplode(twoHandDistance);
        this.sculptProgress = Math.min(1, normalizedSpread);
        gestureLabel = `2-Hand Create (${Math.round(this.sculptProgress * 100)}%)`;
        if (this.sculptProgress > 0.85 && now - this.lastSculptTriggerAt > 3500) {
          this.lastSculptTriggerAt = now;
          this.sculptProgress = 0;
          this.callbacks.onTwoHandSculptComplete();
        }
      } else if (bothPinching) {
        this.callbacks.onTwoHandDrawUpdate?.(hands, now);
        gestureLabel = '2-Hand Pinch · Scale Size (Spread / Shrink)';
      } else {
        const explodeLevel = mapTwoHandSpreadToExplode(twoHandDistance);
        this.callbacks.onTwoHandExplode(explodeLevel);
        gestureLabel = `2-Hand Explode (${Math.round(explodeLevel * 100)}%)`;
      }
    } else if (hands.length === 1) {
      const h = hands[0];
      const sign = h.sign ?? (h.isPinching ? 'pinch' : h.isFist ? 'fist' : 'open_palm');
      this.callbacks.onHandHover(h.indexTip.x, h.indexTip.y);

      if (this.gravityPhysicsMode) {
        this.resetDeleteHold();
        this.lastOrbitPalmPos = null;
        if (this.wasPinching) {
          this.wasPinching = false;
          this.callbacks.onHandPinchEnd();
        }
        gestureLabel = h.isFist
          ? 'Fist · Gravity Well'
          : h.isPinching
            ? 'Pinch · Pull Parts'
            : 'Palm · Push Parts';
      } else if (sign === 'fist' || sign === 'thumbs_down') {
        this.lastOrbitPalmPos = null;
        if (this.wasPinching) {
          this.wasPinching = false;
          this.callbacks.onHandPinchEnd();
        }
        this.advanceDeleteHold(now, 1000);
        gestureLabel = `Hold ${sign === 'thumbs_down' ? 'Thumbs Down' : 'Fist'} · Delete Selected (${Math.round(this.deleteHoldProgress * 100)}%)`;
      } else if (sign === 'peace') {
        this.resetDeleteHold();
        this.lastOrbitPalmPos = null;
        if (this.wasPinching) {
          this.wasPinching = false;
          this.callbacks.onHandPinchEnd();
        }
        if (now - this.lastPeaceRemoveAt > 1500) {
          this.lastPeaceRemoveAt = now;
          this.callbacks.onHandSignRemovePart?.();
        }
        gestureLabel = 'Peace Sign · Remove / Detach Part';
      } else if (h.isPinching) {
        this.resetDeleteHold();
        this.lastOrbitPalmPos = null;
        const wrist = h.landmarks[0];
        const middleMcp = h.landmarks[9];
        const palmDepth =
          wrist && middleMcp
            ? Math.hypot(middleMcp.x - wrist.x, middleMcp.y - wrist.y)
            : 0.14;
        gestureLabel = this.activeHandModeLabel
          ? `Pinch · ${this.activeHandModeLabel}`
          : 'Pinch · Grab & Move / Crop';
        if (!this.wasPinching) {
          this.wasPinching = true;
          this.lastPinchPos = { x: h.indexTip.x, y: h.indexTip.y, depth: palmDepth };
          this.callbacks.onHandPinchStart(h.indexTip.x, h.indexTip.y);
        } else {
          const dx = (this.lastPinchPos.x - h.indexTip.x) * 4.5;
          const dy = (this.lastPinchPos.y - h.indexTip.y) * 3.5;
          // Pushing hand closer to webcam increases palmDepth => Forward (+Z)!
          const dz = (palmDepth - this.lastPinchPos.depth) * 18;
          this.lastPinchPos = { x: h.indexTip.x, y: h.indexTip.y, depth: palmDepth };
          if (Math.abs(dx) > 0.0015 || Math.abs(dy) > 0.0015 || Math.abs(dz) > 0.02) {
            this.callbacks.onHandPinchDrag(dx, dy, dz, h.indexTip.x, h.indexTip.y);
          }
        }
      } else {
        this.resetDeleteHold();
        if (this.wasPinching) {
          this.wasPinching = false;
          this.callbacks.onHandPinchEnd();
        }
        this.applyPalmOrbit(h.palmCenter);
        gestureLabel = 'Open Palm · Rotate Screen';
      }
    } else {
      this.resetDeleteHold();
      this.lastOrbitPalmPos = null;
      if (this.wasPinching) {
        this.wasPinching = false;
        this.callbacks.onHandPinchEnd();
      }
    }

    this.callbacks.onSnapshot({
      handCount: hands.length,
      hands,
      twoHandDistance,
      bothPinching,
      gestureLabel,
      tamilGestureLabel: gestureLabel,
      sculptProgress: this.sculptProgress,
    });
  }
}
