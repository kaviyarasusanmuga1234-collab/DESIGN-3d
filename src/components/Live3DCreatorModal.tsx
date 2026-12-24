import { useCallback, useEffect, useRef, useState, type ChangeEvent } from 'react';
import {
  Box,
  Camera,
  CheckCircle2,
  Cpu,
  Layers,
  Loader2,
  RefreshCw,
  Scan,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import type { BlueprintModel } from '../types/hololab';
import {
  normalizeLive3DCreatePayload,
  type Live3DCreateResult,
} from '../utils/live3dCreatorLogic';
import { useDraggablePopup } from './useDraggablePopup';

interface Live3DCreatorModalProps {
  open: boolean;
  onClose: () => void;
  onCreateBlueprintModel: (model: BlueprintModel, animateBuild?: boolean) => void;
}

type CreatorPhase = 'idle' | 'capturing' | 'analyzing' | 'ready' | 'error';

export function Live3DCreatorModal({
  open,
  onClose,
  onCreateBlueprintModel,
}: Live3DCreatorModalProps) {
  const { containerRef, DragHandleBar } = useDraggablePopup<HTMLDivElement>('live-3d-creator');
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const captureCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [cameraReady, setCameraReady] = useState(false);
  const [cameraStatusMsg, setCameraStatusMsg] = useState<string>('Initializing live camera...');
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [capturedPreviewUrl, setCapturedPreviewUrl] = useState<string | null>(null);
  const [hintText, setHintText] = useState('');
  const [autoLoadOnCreate, setAutoLoadOnCreate] = useState(true);
  const [phase, setPhase] = useState<CreatorPhase>('idle');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<Live3DCreateResult | null>(null);

  const stopCameraStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setCameraReady(false);
  }, []);

  useEffect(() => {
    if (!open) {
      stopCameraStream();
      return;
    }

    let cancelled = false;
    setErrorMsg(null);
    setCameraStatusMsg('Connecting live camera sensor...');

    const startCamera = async () => {
      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraStatusMsg(
          'Live camera unavailable in this browser — upload a photo or describe the object below.'
        );
        return;
      }
      try {
        let stream: MediaStream;
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode, width: { ideal: 960 }, height: { ideal: 720 } },
            audio: false,
          });
        } catch {
          stream = await navigator.mediaDevices.getUserMedia({
            video: { width: { ideal: 960 }, height: { ideal: 720 } },
            audio: false,
          });
        }
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
        }
        setCameraReady(true);
        setCameraStatusMsg('Live camera active — hold any object in frame and capture.');
      } catch {
        setCameraStatusMsg(
          'Camera permission blocked or no webcam detected — upload a photo or enter object details below.'
        );
      }
    };

    void startCamera();
    return () => {
      cancelled = true;
      stopCameraStream();
    };
  }, [open, facingMode, stopCameraStream]);

  if (!open) return null;

  const captureCurrentVideoFrame = (): string | null => {
    if (!cameraReady || !videoRef.current || videoRef.current.videoWidth === 0) {
      return null;
    }
    const canvas = captureCanvasRef.current ?? document.createElement('canvas');
    const vw = videoRef.current.videoWidth;
    const vh = videoRef.current.videoHeight;
    const maxDim = 768;
    const scale = Math.min(1, maxDim / Math.max(vw, vh));
    canvas.width = Math.max(64, Math.round(vw * scale));
    canvas.height = Math.max(64, Math.round(vh * scale));
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/jpeg', 0.86);
  };

  const handleUploadPhoto = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setCapturedPreviewUrl(reader.result);
        setErrorMsg(null);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleCaptureAndCreate3D = async (useExistingPreview = false) => {
    setErrorMsg(null);
    setPhase('capturing');

    const frameDataUrl = useExistingPreview
      ? capturedPreviewUrl
      : captureCurrentVideoFrame() ?? capturedPreviewUrl;

    if (frameDataUrl) {
      setCapturedPreviewUrl(frameDataUrl);
    }

    const trimmedHint = hintText.trim();
    if (!frameDataUrl && !trimmedHint) {
      setPhase('error');
      setErrorMsg(
        'Show an object on the live camera, upload a photo, or type the object name to analyze & create in 3D.'
      );
      return;
    }

    setPhase('analyzing');
    try {
      const res = await fetch('/api/live-3d-create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: frameDataUrl || undefined,
          hint: trimmedHint || undefined,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as Record<string, unknown>;
      if (!res.ok) {
        throw new Error(
          typeof json.error === 'string'
            ? json.error
            : `Live 3D analysis failed (HTTP ${res.status})`
        );
      }

      const normalized = normalizeLive3DCreatePayload(json, Date.now());
      setResult(normalized);
      setPhase('ready');

      if (autoLoadOnCreate) {
        onCreateBlueprintModel(normalized.model, true);
      }
    } catch (err) {
      setPhase('error');
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Could not analyze camera frame into 3D right now.'
      );
    }
  };

  const isBusy = phase === 'capturing' || phase === 'analyzing';

  return (
    <div
      data-testid="live-3d-creator-modal"
      role="dialog"
      aria-label="Live 3D Object Creator"
      className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
    >
      <div
        ref={containerRef}
        className="w-full max-w-2xl rounded-2xl bg-slate-950/95 border border-white/[0.12] shadow-[0_24px_72px_rgba(0,0,0,0.7)] overflow-hidden text-slate-100 my-auto"
      >
        <DragHandleBar label="Drag Live 3D Creator" />

        {/* Header */}
        <div className="px-4 py-3 bg-white/[0.02] border-b border-white/[0.08] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-sky-500/15 border border-sky-400/35 flex items-center justify-center shrink-0">
              <Scan className="w-4 h-4 text-sky-400" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h2 className="text-[13px] font-semibold text-white tracking-tight truncate">
                Live 3D Object Creating
              </h2>
              <p className="text-[11px] text-slate-400 truncate">
                Show any object on camera → Capture → AI 3D Analysis → Instant 3D Model
              </p>
            </div>
          </div>
          <button
            type="button"
            data-testid="close-live-3d-creator-btn"
            aria-label="Close Live 3D Object Creator"
            onClick={onClose}
            className="w-7 h-7 rounded-lg inline-flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/[0.08] transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-3.5 max-h-[calc(100dvh-6rem)] overflow-y-auto">
          {/* Live Camera + Captured Snapshot Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Live Camera Feed */}
            <div className="relative h-48 rounded-xl overflow-hidden bg-slate-900 border border-white/[0.1] flex items-center justify-center">
              <video
                ref={videoRef}
                muted
                playsInline
                autoPlay
                className={`w-full h-full object-cover ${cameraReady ? 'opacity-100' : 'opacity-15'}`}
              />
              <canvas ref={captureCanvasRef} className="hidden" />

              {/* Targeting reticle */}
              <div className="absolute inset-4 pointer-events-none border border-sky-400/35 rounded-lg" />
              <div className="absolute top-2.5 left-2.5 inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-slate-950/80 border border-white/[0.1] text-[10px] font-medium text-sky-300">
                <span
                  className={`w-1.5 h-1.5 rounded-full ${cameraReady ? 'bg-emerald-400 animate-pulse' : 'bg-slate-500'}`}
                />
                <span>{cameraReady ? 'Live Sensor' : 'Standby'}</span>
              </div>

              {cameraReady && (
                <button
                  type="button"
                  onClick={() =>
                    setFacingMode((prev) => (prev === 'environment' ? 'user' : 'environment'))
                  }
                  aria-label="Switch Camera Lens"
                  title="Switch Front / Rear Camera"
                  className="absolute top-2.5 right-2.5 w-7 h-7 rounded-lg bg-slate-950/80 border border-white/[0.1] text-slate-200 hover:text-white inline-flex items-center justify-center cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                </button>
              )}

              {!cameraReady && (
                <div className="absolute inset-0 flex flex-col items-center justify-center px-5 text-center gap-1.5">
                  <Camera className="w-6 h-6 text-sky-400/75" aria-hidden="true" />
                  <p className="text-[11px] text-slate-300 leading-snug">{cameraStatusMsg}</p>
                </div>
              )}

              {isBusy && (
                <div className="absolute inset-0 bg-slate-950/65 flex flex-col items-center justify-center gap-2">
                  <Loader2 className="w-6 h-6 text-sky-400 animate-spin" />
                  <span className="text-[11px] font-medium text-sky-200">
                    {phase === 'capturing'
                      ? 'Capturing frame...'
                      : 'Analyzing 3D geometry & parts...'}
                  </span>
                </div>
              )}
            </div>

            {/* Captured Frame / Upload Photo Preview */}
            <div className="relative h-48 rounded-xl overflow-hidden bg-slate-900/80 border border-white/[0.1] flex flex-col items-center justify-center p-3">
              {capturedPreviewUrl ? (
                <>
                  <img
                    src={capturedPreviewUrl}
                    alt="Captured object frame for 3D analysis"
                    data-testid="live-3d-captured-preview"
                    className="w-full h-full object-contain rounded-lg"
                  />
                  <button
                    type="button"
                    onClick={() => setCapturedPreviewUrl(null)}
                    aria-label="Clear captured frame"
                    className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-md bg-slate-950/85 border border-white/[0.12] text-[10px] text-slate-300 hover:text-white cursor-pointer"
                  >
                    Clear
                  </button>
                </>
              ) : (
                <div className="text-center space-y-2">
                  <div className="w-10 h-10 rounded-xl bg-white/[0.04] border border-white/[0.08] flex items-center justify-center mx-auto">
                    <Upload className="w-4 h-4 text-slate-400" aria-hidden="true" />
                  </div>
                  <p className="text-[11px] text-slate-400 max-w-[180px] leading-snug">
                    Captured camera frame appears here, or upload any object photo
                  </p>
                  <button
                    type="button"
                    data-testid="live-3d-upload-photo-btn"
                    onClick={() => fileInputRef.current?.click()}
                    className="h-7 px-3 rounded-lg bg-white/[0.06] hover:bg-white/[0.11] border border-white/[0.1] text-[11px] font-medium text-slate-200 inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5 text-sky-400" />
                    <span>Upload Photo</span>
                  </button>
                </div>
              )}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="hidden"
                onChange={handleUploadPhoto}
              />
            </div>
          </div>

          {/* Optional Hint + Capture & Create Controls */}
          <div className="space-y-2.5">
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                data-testid="live-3d-hint-input"
                value={hintText}
                onChange={(e) => setHintText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !isBusy) {
                    void handleCaptureAndCreate3D(false);
                  }
                }}
                placeholder="Optional hint (e.g. Wireless Mouse, Bluetooth Speaker, Coffee Mug, Drone...)"
                className="flex-1 min-w-0 h-9 px-3 rounded-lg bg-slate-900 border border-white/[0.1] text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-sky-400/70"
              />
              <button
                type="button"
                data-testid="live-3d-capture-create-btn"
                disabled={isBusy}
                onClick={() => void handleCaptureAndCreate3D(false)}
                className="h-9 px-4 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-semibold inline-flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer whitespace-nowrap shrink-0 transition-colors"
              >
                {isBusy ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5" />
                )}
                <span>
                  {isBusy
                    ? 'Creating 3D...'
                    : cameraReady
                      ? 'Capture & Create 3D'
                      : 'Analyze & Create 3D'}
                </span>
              </button>
            </div>

            <div className="flex items-center justify-between gap-2 text-[11px] text-slate-400">
              <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={autoLoadOnCreate}
                  onChange={(e) => setAutoLoadOnCreate(e.target.checked)}
                  className="accent-sky-400 rounded cursor-pointer"
                />
                <span>Auto-load created 3D model directly into scene</span>
              </label>

              {capturedPreviewUrl && !isBusy && (
                <button
                  type="button"
                  onClick={() => void handleCaptureAndCreate3D(true)}
                  className="text-sky-400 hover:text-sky-300 font-medium cursor-pointer"
                >
                  Re-analyze Photo
                </button>
              )}
            </div>
          </div>

          {/* Error Banner */}
          {errorMsg && (
            <div
              role="alert"
              data-testid="live-3d-error-banner"
              className="rounded-lg bg-rose-500/12 border border-rose-400/35 px-3 py-2 text-[11.5px] text-rose-200"
            >
              {errorMsg}
            </div>
          )}

          {/* 3D Analysis Result Card */}
          {result && (
            <div
              data-testid="live-3d-result-card"
              className="rounded-xl bg-white/[0.03] border border-emerald-400/30 p-3.5 space-y-3"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-0.5 min-w-0">
                  <div className="flex items-center gap-1.5 text-emerald-300 text-xs font-semibold">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span className="truncate">{result.analysis.detectedObject}</span>
                  </div>
                  <p className="text-[11px] text-slate-400 leading-snug">
                    {result.analysis.notes}
                  </p>
                </div>
                <span className="px-2 py-0.5 rounded-md bg-emerald-500/15 border border-emerald-400/30 text-[10.5px] font-mono-tabular text-emerald-200 shrink-0">
                  {Math.round(result.analysis.confidence * 100)}% Match
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2 text-[11px]">
                <div className="rounded-lg bg-slate-900/90 border border-white/[0.07] px-2.5 py-2">
                  <div className="text-[10px] text-slate-400">Dimensions (W×H×D)</div>
                  <div className="font-mono-tabular font-semibold text-slate-100 mt-0.5">
                    {result.analysis.estimatedDimensionsCm[0]}×
                    {result.analysis.estimatedDimensionsCm[1]}×
                    {result.analysis.estimatedDimensionsCm[2]} cm
                  </div>
                </div>
                <div className="rounded-lg bg-slate-900/90 border border-white/[0.07] px-2.5 py-2">
                  <div className="text-[10px] text-slate-400">Materials</div>
                  <div className="font-medium text-slate-100 mt-0.5 truncate">
                    {result.analysis.materialProfile}
                  </div>
                </div>
                <div className="rounded-lg bg-slate-900/90 border border-white/[0.07] px-2.5 py-2">
                  <div className="text-[10px] text-slate-400">3D Sub-Parts</div>
                  <div className="font-mono-tabular font-semibold text-sky-300 mt-0.5 flex items-center gap-1">
                    <Layers className="w-3 h-3" />
                    <span>{result.analysis.partCount} parts</span>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5 max-h-20 overflow-y-auto">
                {result.model.parts.slice(0, 12).map((part) => (
                  <span
                    key={part.id}
                    className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-slate-900 border border-white/[0.08] text-[10.5px] text-slate-300"
                  >
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: part.color }}
                    />
                    <span>{part.name}</span>
                  </span>
                ))}
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  data-testid="live-3d-open-in-viewport-btn"
                  onClick={() => {
                    onCreateBlueprintModel(result.model, true);
                    onClose();
                  }}
                  className="h-8 px-3.5 rounded-lg bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Box className="w-3.5 h-3.5" />
                  <span>Load into 3D Workspace</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
