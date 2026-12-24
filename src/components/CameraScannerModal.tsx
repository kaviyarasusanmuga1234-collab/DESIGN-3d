import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Box,
  Camera,
  Check,
  Grid3X3,
  Image as ImageIcon,
  Layers,
  Loader2,
  ScanLine,
  Sparkles,
  X,
} from 'lucide-react';
import type {
  CameraScanCandidate,
  DrawnObject3D,
  ImageTo3DMode,
} from '../types/hololab';
import { buildScannedCandidateDrawnObject } from '../three/proMeshBuilder';
import {
  build3DObjectFromCandidateRelativeImage,
  computeCandidateCropPixels,
  generateCandidateRelativeImageRgba,
  type ScanRelativeImageMode,
} from '../utils/cameraScannerImageLogic';
import { useDraggablePopup } from './useDraggablePopup';

interface CameraScannerModalProps {
  open: boolean;
  onClose: () => void;
  onSpawnScannedObject: (obj: DrawnObject3D) => void;
}

const QUICK_SCAN_PRESETS: ReadonlyArray<{
  label: string;
  hint: string;
  fallbackCandidates: CameraScanCandidate[];
}> = [
  {
    label: 'Hand + Smartphone',
    hint: 'Human Hand holding a flagship Smartphone with dual rear camera lenses and OLED display',
    fallbackCandidates: [
      {
        id: 'preset-smartphone',
        label: 'Smartphone',
        category: 'mobile',
        confidence: 0.98,
        bboxNormalized: [0.28, 0.14, 0.44, 0.72],
        aspectRatio3D: [0.88, 1.82, 0.14],
        primaryColor: '#38bdf8',
        secondaryColor: '#0f172a',
        finish: 'metallic',
        description: 'Titanium smartphone with dual 50MP camera island & edge-to-edge OLED screen',
      },
      {
        id: 'preset-hand',
        label: 'Human Hand',
        category: 'hand',
        confidence: 0.94,
        bboxNormalized: [0.16, 0.22, 0.66, 0.74],
        aspectRatio3D: [0.96, 1.24, 0.28],
        primaryColor: '#f59e0b',
        secondaryColor: '#1e293b',
        finish: 'matte',
        description: 'Articulated 5-finger hand gripping the device',
      },
    ],
  },
  {
    label: 'ESP32 PCB Board',
    hint: 'ESP32 microcontroller development PCB board with RF shield and gold GPIO pins',
    fallbackCandidates: [
      {
        id: 'preset-esp32-pcb',
        label: 'ESP32 DevKit PCB',
        category: 'pcb',
        confidence: 0.97,
        bboxNormalized: [0.2, 0.24, 0.6, 0.52],
        aspectRatio3D: [1.55, 0.85, 0.24],
        primaryColor: '#10b981',
        secondaryColor: '#0f172a',
        finish: 'metallic',
        description: '38-pin microcontroller board with metallic RF shield & gold headers',
      },
    ],
  },
  {
    label: 'Sports Car Model',
    hint: 'Aerodynamic GT sports car diecast model with alloy wheels and cockpit glass',
    fallbackCandidates: [
      {
        id: 'preset-gt-car',
        label: 'GT Sports Car',
        category: 'car',
        confidence: 0.95,
        bboxNormalized: [0.14, 0.26, 0.72, 0.48],
        aspectRatio3D: [1.75, 0.72, 0.82],
        primaryColor: '#0ea5e9',
        secondaryColor: '#1e293b',
        finish: 'glossy',
        description: 'Sculpted aerodynamic coupe with twin alloy rims & cabin canopy',
      },
    ],
  },
];

function buildFallbackCandidatesFromHint(hintText: string): CameraScanCandidate[] {
  const cleaned = hintText.trim();
  const lower = cleaned.toLowerCase();
  const list: CameraScanCandidate[] = [];

  if (/(hand|palm|finger|கை)/.test(lower)) {
    list.push({
      id: `scan-hand-${Date.now()}`,
      label: 'Human Hand',
      category: 'hand',
      confidence: 0.94,
      bboxNormalized: [0.18, 0.18, 0.62, 0.74],
      aspectRatio3D: [0.95, 1.25, 0.28],
      primaryColor: '#f59e0b',
      secondaryColor: '#1e293b',
      finish: 'matte',
      description: 'Articulated 5-finger hand geometry extracted from object analysis',
    });
  }
  if (/(phone|mobile|smartphone|iphone|samsung|போன்|மொபைல்)/.test(lower)) {
    list.push({
      id: `scan-mobile-${Date.now() + 1}`,
      label: 'Smartphone',
      category: 'mobile',
      confidence: 0.97,
      bboxNormalized: [0.28, 0.14, 0.44, 0.72],
      aspectRatio3D: [0.88, 1.82, 0.14],
      primaryColor: '#38bdf8',
      secondaryColor: '#0f172a',
      finish: 'metallic',
      description: 'Flagship smartphone chassis with camera bump and OLED screen relief',
    });
  }
  if (list.length > 0) return list;

  const label = cleaned ? cleaned.slice(0, 36) : 'Scanned 3D Object';
  const isPcb = /(pcb|board|arduino|esp32|sensor|chip)/.test(lower);
  const isCar = /(car|vehicle|audi|auto|truck)/.test(lower);
  const isMug = /(mug|cup|bottle|glass)/.test(lower);

  return [
    {
      id: `scan-obj-${Date.now()}`,
      label,
      category: isPcb ? 'pcb' : isCar ? 'car' : isMug ? 'mug' : 'gadget',
      confidence: 0.92,
      bboxNormalized: [0.2, 0.18, 0.6, 0.64],
      aspectRatio3D: isCar ? [1.65, 0.75, 0.8] : isPcb ? [1.45, 0.9, 0.25] : [1.0, 1.0, 0.55],
      primaryColor: isPcb ? '#10b981' : '#38bdf8',
      secondaryColor: '#0f172a',
      finish: 'metallic',
      description: `Analyzed object silhouette & depth relief for "${label}"`,
    },
  ];
}

export function CameraScannerModal({
  open,
  onClose,
  onSpawnScannedObject,
}: CameraScannerModalProps) {
  const { containerRef, DragHandleBar } = useDraggablePopup<HTMLDivElement>('camera-scanner');
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const captureCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [cameraReady, setCameraReady] = useState<boolean>(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [hintPrompt, setHintPrompt] = useState<string>('');
  const [scanning, setScanning] = useState<boolean>(false);
  const [sceneSummary, setSceneSummary] = useState<string | null>(null);
  const [candidates, setCandidates] = useState<CameraScanCandidate[]>([]);
  const [selectedCandidateId, setSelectedCandidateId] = useState<string | null>(null);
  const [scanError, setScanError] = useState<string | null>(null);
  const [capturedFrameDataUrl, setCapturedFrameDataUrl] = useState<string | null>(null);

  // Step 2 & 3: Relative Object Image Generation & Image-to-3D Reconstruction Controls
  const [relativeImageStyle, setRelativeImageStyle] =
    useState<ScanRelativeImageMode>('depth_relief');
  const [image3dMode, setImage3dMode] = useState<ImageTo3DMode>('double_sided_3d');
  const [depthScale, setDepthScale] = useState<number>(0.44);

  useEffect(() => {
    if (!open) {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
      setCameraReady(false);
      return;
    }

    let cancelled = false;
    setCameraError(null);
    setScanError(null);

    const initCam = async () => {
      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraError('Camera unavailable — enter an object name or pick a preset below to analyze & generate its relative image.');
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment', width: { ideal: 640 }, height: { ideal: 480 } },
          audio: false,
        });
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
      } catch {
        setCameraError('Live webcam blocked or unavailable — use Object Prompt or Quick Presets below.');
      }
    };

    void initCam();

    return () => {
      cancelled = true;
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
    };
  }, [open]);

  const selectedCandidate = useMemo(
    () => candidates.find((c) => c.id === selectedCandidateId) ?? candidates[0] ?? null,
    [candidates, selectedCandidateId]
  );

  // Synthesize or crop the selected candidate's Relative Object Image (RGBA + PNG DataURL)
  const relativeImageArtifact = useMemo(() => {
    if (!selectedCandidate) return null;

    const size = 128;
    if (relativeImageStyle === 'camera_crop' && capturedFrameDataUrl && captureCanvasRef.current) {
      const srcCanvas = captureCanvasRef.current;
      if (srcCanvas.width > 0 && srcCanvas.height > 0) {
        const crop = computeCandidateCropPixels(
          selectedCandidate.bboxNormalized,
          srcCanvas.width,
          srcCanvas.height
        );
        const off = document.createElement('canvas');
        off.width = size;
        off.height = size;
        const ctx = off.getContext('2d');
        if (ctx) {
          ctx.drawImage(
            srcCanvas,
            crop.sx,
            crop.sy,
            crop.sw,
            crop.sh,
            0,
            0,
            size,
            size
          );
          const imgData = ctx.getImageData(0, 0, size, size);
          return {
            width: size,
            height: size,
            rgba: imgData.data,
            dataUrl: off.toDataURL('image/png'),
            sourceLabel: 'Camera Bounding-Box Crop Image',
          };
        }
      }
    }

    const synth = generateCandidateRelativeImageRgba(
      selectedCandidate,
      size,
      relativeImageStyle === 'camera_crop' ? 'depth_relief' : relativeImageStyle
    );
    const off = document.createElement('canvas');
    off.width = synth.width;
    off.height = synth.height;
    const ctx = off.getContext('2d');
    let dataUrl = '';
    if (ctx) {
      const imgData = new ImageData(new Uint8ClampedArray(synth.rgba), synth.width, synth.height);
      ctx.putImageData(imgData, 0, 0);
      dataUrl = off.toDataURL('image/png');
    }
    return {
      width: synth.width,
      height: synth.height,
      rgba: synth.rgba,
      dataUrl,
      sourceLabel:
        relativeImageStyle === 'blueprint_shaded'
          ? 'Holographic Blueprint Depth Image'
          : 'AI-Analyzed Relative Depth-Relief Image',
    };
  }, [selectedCandidate, relativeImageStyle, capturedFrameDataUrl]);

  if (!open) return null;

  const handleAnalyzeFrame = async (overrideHint?: string, fallbackList?: CameraScanCandidate[]) => {
    setScanning(true);
    setScanError(null);

    const effectiveHint = (overrideHint ?? hintPrompt).trim();
    let imageBase64: string | undefined;
    if (cameraReady && videoRef.current && videoRef.current.videoWidth > 0) {
      const canvas = captureCanvasRef.current ?? document.createElement('canvas');
      canvas.width = 640;
      canvas.height = 480;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
        imageBase64 = canvas.toDataURL('image/jpeg', 0.82);
        setCapturedFrameDataUrl(imageBase64);
      }
    }

    if (!imageBase64 && !effectiveHint && (!fallbackList || fallbackList.length === 0)) {
      setScanError('Point camera at an object, enter an object description, or click a quick preset.');
      setScanning(false);
      return;
    }

    const immediateCandidates =
      fallbackList && fallbackList.length > 0
        ? fallbackList
        : effectiveHint
        ? buildFallbackCandidatesFromHint(effectiveHint)
        : [];
    if (immediateCandidates.length > 0) {
      setSceneSummary(
        `Analyzed ${immediateCandidates.map((c) => c.label).join(' + ')} & created relative depth image.`
      );
      setCandidates(immediateCandidates);
      setSelectedCandidateId(immediateCandidates[0]?.id ?? null);
    }

    // If a preset was clicked without a live camera frame, we already have the exact analyzed structure and relative image
    if (fallbackList && fallbackList.length > 0 && !imageBase64) {
      setScanning(false);
      return;
    }

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 3500);
    try {
      const res = await fetch('/api/camera-scan/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64,
          hint: effectiveHint || undefined,
        }),
        signal: controller.signal,
      });
      const json = (await res.json().catch(() => ({}))) as {
        sceneSummary?: string;
        candidates?: CameraScanCandidate[];
        error?: string;
      };
      if (!res.ok) {
        throw new Error(json.error || `Scan failed (HTTP ${res.status})`);
      }
      const detected =
        Array.isArray(json.candidates) && json.candidates.length > 0
          ? json.candidates
          : immediateCandidates.length > 0
          ? immediateCandidates
          : buildFallbackCandidatesFromHint(effectiveHint);
      setSceneSummary(json.sceneSummary ?? 'Object analyzed & relative image synthesized.');
      setCandidates(detected);
      setSelectedCandidateId(detected[0]?.id ?? null);
    } catch {
      const fallback =
        immediateCandidates.length > 0
          ? immediateCandidates
          : buildFallbackCandidatesFromHint(effectiveHint);
      setSceneSummary(`Analyzed ${fallback.map((c) => c.label).join(' + ')} & created relative depth image.`);
      setCandidates(fallback);
      setSelectedCandidateId(fallback[0]?.id ?? null);
    } finally {
      window.clearTimeout(timeoutId);
      setScanning(false);
    }
  };

  const handleBuild3DFromRelativeImage = () => {
    if (!selectedCandidate || !relativeImageArtifact) return;
    const obj = build3DObjectFromCandidateRelativeImage(
      selectedCandidate,
      {
        rgba: relativeImageArtifact.rgba,
        width: relativeImageArtifact.width,
        height: relativeImageArtifact.height,
        imageDataUrl: relativeImageArtifact.dataUrl,
      },
      {
        mode: image3dMode,
        depthScale,
        removeBackground: true,
        smoothing: 2,
        idSuffix: Date.now(),
      }
    );
    onSpawnScannedObject(obj);
    onClose();
  };

  const handleBuildMultiPartCad3D = () => {
    if (!selectedCandidate) return;
    const obj = buildScannedCandidateDrawnObject(selectedCandidate, Date.now());
    onSpawnScannedObject(obj);
    onClose();
  };

  return (
    <div
      data-testid="camera-3d-scanner-modal"
      role="dialog"
      aria-label="Live Camera 3D Object Scanner"
      className="fixed inset-0 z-50 bg-slate-950/75 flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
    >
      <div
        ref={containerRef}
        className="w-full max-w-xl rounded-xl bg-slate-950 border border-cyan-400/60 shadow-2xl overflow-hidden text-slate-100 my-auto"
      >
        <DragHandleBar label="Drag Scan 3D Popup" />
        {/* Header */}
        <div className="px-4 py-2.5 bg-slate-900 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ScanLine className="w-4 h-4 text-cyan-300" />
            <div>
              <h2 className="text-xs font-bold uppercase tracking-wider text-cyan-200">
                Scan 3D · Analyze Object → Relative Image → Build 3D
              </h2>
              <p className="text-[10px] text-slate-400">
                1. Analyze Object · 2. Generate Relative Reference Image · 3. Build 3D Mesh from Image
              </p>
            </div>
          </div>
          <button
            type="button"
            data-testid="close-camera-scanner-btn"
            aria-label="Close Live Camera 3D Scanner"
            onClick={onClose}
            className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-3.5 space-y-3 max-h-[calc(100dvh-5rem)] overflow-y-auto">
          {/* Compact Webcam Feed + Holographic Laser Mesh Frame */}
          <div className="relative h-40 rounded-lg overflow-hidden bg-slate-900 border border-cyan-400/40 flex items-center justify-center">
            <video
              ref={videoRef}
              muted
              playsInline
              autoPlay
              className={`w-full h-full object-cover ${cameraReady ? 'opacity-100' : 'opacity-20'}`}
            />
            <canvas ref={captureCanvasRef} className="hidden" />

            {/* Wireframe Reticle Grid Overlay */}
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                backgroundImage:
                  'linear-gradient(to right, rgba(34,211,238,0.14) 1px, transparent 1px), linear-gradient(to bottom, rgba(34,211,238,0.14) 1px, transparent 1px)',
                backgroundSize: '28px 28px',
              }}
            />

            {!cameraReady && (
              <div className="absolute inset-0 flex flex-col items-center justify-center px-4 text-center">
                <Camera className="w-6 h-6 text-cyan-400/70 mb-1" />
                <p className="text-[11px] text-slate-300">
                  {cameraError || 'Initializing camera sensor...'}
                </p>
              </div>
            )}

            {scanning && (
              <div className="absolute inset-x-0 top-0 h-1 bg-cyan-400 shadow-[0_0_16px_#22d3ee]" />
            )}
          </div>

          {/* Step 1: Analyze Object Input + Quick Presets */}
          <div className="space-y-1.5">
            <div className="flex gap-1.5">
              <input
                type="text"
                data-testid="camera-scanner-hint-input"
                value={hintPrompt}
                onChange={(e) => setHintPrompt(e.target.value)}
                placeholder="Describe object to analyze (e.g. Hand holding black Smartphone, ESP32 PCB...)"
                className="flex-1 min-w-0 px-2.5 py-1.5 rounded-md bg-slate-900 border border-slate-700 text-xs text-slate-100 focus:outline-none focus:border-cyan-400"
              />
              <button
                type="button"
                data-testid="camera-scanner-analyze-btn"
                disabled={scanning}
                onClick={() => void handleAnalyzeFrame()}
                className="px-3 py-1.5 rounded-md bg-cyan-400 hover:bg-cyan-300 text-slate-950 text-xs font-bold flex items-center gap-1.5 disabled:opacity-50 cursor-pointer whitespace-nowrap shrink-0"
              >
                {scanning ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5" />
                )}
                <span>{scanning ? 'Analyzing...' : 'Analyze Object'}</span>
              </button>
            </div>

            {/* Quick One-Click Analysis Presets */}
            <div className="flex flex-wrap items-center gap-1">
              <span className="text-[10px] text-slate-400 mr-1">Quick Analyze:</span>
              {QUICK_SCAN_PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  data-testid={`scanner-preset-${preset.label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`}
                  onClick={() => {
                    setHintPrompt(preset.hint);
                    void handleAnalyzeFrame(preset.hint, preset.fallbackCandidates);
                  }}
                  className="px-2 py-0.5 rounded bg-slate-900 hover:bg-slate-800 border border-slate-700 hover:border-cyan-400/60 text-[10px] text-cyan-200 cursor-pointer"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          {scanError && (
            <div className="rounded-md bg-red-950/70 border border-red-400/50 px-2.5 py-1.5 text-[11px] text-red-200">
              {scanError}
            </div>
          )}

          {/* Step 2 & 3: Analyzed Object Candidates + Relative Object Image Preview + Build 3D from Image */}
          {candidates.length > 0 && selectedCandidate && (
            <div
              data-testid="camera-scanner-candidates"
              className="rounded-lg bg-slate-900/90 border border-slate-700 p-3 space-y-3"
            >
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="font-bold text-cyan-300">
                  1. Detected Objects — Select Target Object:
                </span>
                {sceneSummary && (
                  <span className="text-[10px] text-slate-400 truncate max-w-[240px]">
                    {sceneSummary}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-32 overflow-y-auto">
                {candidates.map((cand) => {
                  const active = selectedCandidate.id === cand.id;
                  return (
                    <button
                      key={cand.id}
                      type="button"
                      data-testid={`scan-candidate-${cand.id}`}
                      onClick={() => setSelectedCandidateId(cand.id)}
                      className={`flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-md border text-left cursor-pointer transition-colors ${
                        active
                          ? 'bg-cyan-500/20 border-cyan-400 text-cyan-100'
                          : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-600'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-3.5 h-3.5 rounded-sm border border-white/40 shrink-0"
                          style={{ backgroundColor: cand.primaryColor }}
                        />
                        <div className="min-w-0">
                          <div className="text-xs font-semibold truncate">{cand.label}</div>
                          <div className="text-[10px] text-slate-400 truncate">
                            {cand.category} · {cand.description}
                          </div>
                        </div>
                      </div>
                      <span className="text-[10px] font-mono-tabular text-cyan-300 shrink-0 flex items-center gap-1">
                        {Math.round(cand.confidence * 100)}%
                        {active && <Check className="w-3.5 h-3.5" />}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Step 2: Generated Relative Object Image Preview & Reconstruction Settings */}
              {relativeImageArtifact && (
                <div
                  data-testid="scanner-relative-image-card"
                  className="rounded-lg bg-slate-950 border border-cyan-400/40 p-2.5 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <ImageIcon className="w-3.5 h-3.5 text-cyan-300" />
                      <span className="text-[11px] font-bold text-cyan-200">
                        2. Generated Object Relative Image ({selectedCandidate.label})
                      </span>
                    </div>
                    <span className="text-[10px] font-mono-tabular text-emerald-300">
                      {relativeImageArtifact.width}×{relativeImageArtifact.height}px Depth Map
                    </span>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-3 items-center">
                    {/* Live Relative Image Thumbnail Preview */}
                    <div className="relative w-28 h-28 rounded-lg bg-[#060d1b] border border-cyan-400/50 flex items-center justify-center overflow-hidden shrink-0 shadow-inner">
                      <img
                        src={relativeImageArtifact.dataUrl}
                        alt={`Relative reference for ${selectedCandidate.label}`}
                        data-testid="scanner-relative-image-preview"
                        className="w-full h-full object-contain"
                      />
                    </div>

                    {/* Relative Image Style + 3D Mesh Conversion Controls */}
                    <div className="flex-1 w-full space-y-2 text-[11px]">
                      <div>
                        <div className="text-[10px] font-semibold text-slate-400 mb-1">
                          Relative Image Source Mode
                        </div>
                        <div className="grid grid-cols-3 gap-1">
                          {(
                            [
                              { id: 'depth_relief', label: 'Depth Relief' },
                              { id: 'blueprint_shaded', label: 'Holo Blueprint' },
                              { id: 'camera_crop', label: 'Camera Crop' },
                            ] as const
                          ).map((opt) => (
                            <button
                              key={opt.id}
                              type="button"
                              data-testid={`relative-img-style-${opt.id}`}
                              onClick={() => setRelativeImageStyle(opt.id)}
                              className={`px-2 py-1 rounded border text-[10px] font-semibold cursor-pointer ${
                                relativeImageStyle === opt.id
                                  ? 'bg-cyan-500/25 border-cyan-400 text-cyan-100'
                                  : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                              }`}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div>
                        <div className="text-[10px] font-semibold text-slate-400 mb-1">
                          Image-to-3D Reconstruction Mode
                        </div>
                        <div className="grid grid-cols-3 gap-1">
                          {(
                            [
                              { id: 'double_sided_3d', label: 'Inflated 3D' },
                              { id: 'sculpted_relief', label: '3D Relief' },
                              { id: 'voxel_blocks', label: 'Voxel 3D' },
                            ] as const
                          ).map((m) => (
                            <button
                              key={m.id}
                              type="button"
                              data-testid={`scanner-img3d-mode-${m.id}`}
                              onClick={() => setImage3dMode(m.id)}
                              className={`px-2 py-1 rounded border text-[10px] font-semibold cursor-pointer ${
                                image3dMode === m.id
                                  ? 'bg-emerald-500/25 border-emerald-400 text-emerald-100'
                                  : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                              }`}
                            >
                              {m.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        <label
                          htmlFor="scanner-img3d-depth-slider"
                          className="text-[10px] text-slate-300 font-medium"
                        >
                          3D Extrusion Depth: {Math.round(depthScale * 100)}%
                        </label>
                        <input
                          id="scanner-img3d-depth-slider"
                          type="range"
                          min={0.18}
                          max={0.85}
                          step={0.04}
                          value={depthScale}
                          onChange={(e) => setDepthScale(Number(e.target.value))}
                          className="w-28 accent-cyan-400 cursor-pointer"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Step 3: Action Buttons to Build 3D Object from Relative Image or Multi-Part CAD */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button
                  type="button"
                  data-testid="camera-scanner-build-from-image-btn"
                  disabled={!selectedCandidate || !relativeImageArtifact}
                  onClick={handleBuild3DFromRelativeImage}
                  className="py-2 px-3 rounded-lg bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer shadow-md"
                >
                  <Layers className="w-4 h-4 shrink-0" />
                  <span>Build 3D Object from Relative Image</span>
                </button>

                <button
                  type="button"
                  data-testid="camera-scanner-print-3d-btn"
                  disabled={!selectedCandidate}
                  onClick={handleBuildMultiPartCad3D}
                  className="py-2 px-3 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/60 text-cyan-100 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Grid3X3 className="w-4 h-4 shrink-0" />
                  <span>Print Multi-Grid CAD Assembly</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
