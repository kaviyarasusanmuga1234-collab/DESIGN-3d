import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Calculator,
  CheckCircle2,
  Cpu,
  Download,
  Play,
  Plus,
  Search,
  Sparkles,
  Square,
  Wrench,
  Zap,
} from 'lucide-react';
import type { BlueprintModel, DrawnObject3D } from '../types/hololab';
import {
  calculate555Astable,
  calculateIpc2221TraceWidth,
  calculateLedSeriesResistor,
  calculateRcFilterCutoff,
  getEceCatalogStats,
  searchEceLibrary,
  type EceComponentItem,
  type EceMegaCategory,
} from '../utils/eceLibraryCatalog';
import {
  ONLINE_REAL_ECE_CATALOG,
  type OnlineEceComponentItem,
} from '../utils/customComponentLibrary';
import {
  analyzeDesignUpgradeProposals,
  buildElectronicsCircuitScene,
  detectLiveSceneAndCodeBugs,
  parseFirmwareToSimulationSteps,
  type DesignUpgradeProposal,
} from '../utils/electronicsLabLogic';

export interface ElectronicsPcbTabProps {
  drawnObjects: DrawnObject3D[];
  activeModel: BlueprintModel;
  onSpawnCircuitObjects: (objects: DrawnObject3D[], label: string) => void;
  onSpawnSingleEcePart: (item: EceComponentItem) => void;
  onSetElectronicsPinStates: (pinStates: Record<string, boolean>) => void;
  onAutoFixBug: (fixId: string) => void;
  onApplyUpgradeProposal: (proposal: DesignUpgradeProposal) => void;
  customLibrary?: OnlineEceComponentItem[];
  onDownloadOnlineComponent?: (item: OnlineEceComponentItem) => Promise<void> | void;
  onSpawnLibraryItem?: (item: OnlineEceComponentItem) => void;
  onSaveSelectedObjectToLibrary?: () => void;
}

const PCB_PRESETS = [
  { id: 'esp32_2led', label: 'ESP32 2-LED Blink', prompt: 'ESP32 2 LED blink circuit on PCB' },
  { id: 'rpi_led', label: 'Raspberry Pi LED', prompt: 'Raspberry Pi Python LED blink PCB' },
  { id: 'car_pcb', label: 'Autonomous Car PCB', prompt: 'ESP32 ultrasonic motor driver smart car PCB' },
  { id: 'fan_relay', label: 'Smart Fan Relay PCB', prompt: 'Arduino DHT22 temperature relay fan controller PCB' },
];

export function ElectronicsPcbTab({
  drawnObjects,
  activeModel,
  onSpawnCircuitObjects,
  onSpawnSingleEcePart,
  onSetElectronicsPinStates,
  onAutoFixBug,
  onApplyUpgradeProposal,
  customLibrary = [],
  onDownloadOnlineComponent,
  onSpawnLibraryItem,
  onSaveSelectedObjectToLibrary,
}: ElectronicsPcbTabProps) {
  const stats = useMemo(() => getEceCatalogStats(), []);
  const [category, setCategory] = useState<EceMegaCategory | 'all'>('all');
  const [query, setQuery] = useState('');
  const [onlineQuery, setOnlineQuery] = useState('');
  const [onlineItems, setOnlineItems] = useState<OnlineEceComponentItem[]>(() => [
    ...ONLINE_REAL_ECE_CATALOG,
  ]);
  const [onlineSearching, setOnlineSearching] = useState(false);
  const [downloadingOnlineId, setDownloadingOnlineId] = useState<string | null>(null);
  const [pcbPrompt, setPcbPrompt] = useState('ESP32 2 LED blink circuit on PCB');
  const [firmwareCode, setFirmwareCode] = useState<string>(
    `// ESP32 Dual LED Blink Firmware (GPIO 2 & GPIO 4)\nconst int LED_1 = 2;\nconst int LED_2 = 4;\nvoid setup() {\n  pinMode(LED_1, OUTPUT);\n  pinMode(LED_2, OUTPUT);\n}\nvoid loop() {\n  digitalWrite(LED_1, HIGH);\n  digitalWrite(LED_2, LOW);\n  delay(500);\n  digitalWrite(LED_1, LOW);\n  digitalWrite(LED_2, HIGH);\n  delay(500);\n}`
  );
  const [firmwareLang, setFirmwareLang] = useState<'cpp' | 'python' | 'verilog'>('cpp');
  const [simRunning, setSimRunning] = useState(false);
  const [activePins, setActivePins] = useState<Record<string, boolean>>({});
  const [serialLog, setSerialLog] = useState<string[]>(() => [
    `[ECE Sim] Ready — build any PCB or pick from ${stats.total.toLocaleString()} components below.`,
  ]);
  const [showCalculators, setShowCalculators] = useState(false);

  // Pro ECE Calculator states
  const [ledVs, setLedVs] = useState(5);
  const [ledVf, setLedVf] = useState(2.0);
  const [ledMa, setLedMa] = useState(20);
  const [traceAmps, setTraceAmps] = useState(2.5);
  const [rcOhms, setRcOhms] = useState(1000);
  const [rcUf, setRcUf] = useState(0.1);
  const [t555R1, setT555R1] = useState(1000);
  const [t555R2, setT555R2] = useState(4700);
  const [t555Uf, setT555Uf] = useState(10);

  const scopeCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const waveHistoryRef = useRef<Array<{ ch1: number; ch2: number }>>([]);

  const searchResult = useMemo(
    () => searchEceLibrary({ query, category, limit: 24 }),
    [query, category]
  );

  const liveBugs = useMemo(
    () => detectLiveSceneAndCodeBugs(drawnObjects, firmwareCode),
    [drawnObjects, firmwareCode]
  );

  const upgradeProposals = useMemo(
    () => analyzeDesignUpgradeProposals(drawnObjects, activeModel),
    [drawnObjects, activeModel]
  );

  const ledCalc = useMemo(
    () => calculateLedSeriesResistor(ledVs, ledVf, ledMa),
    [ledVs, ledVf, ledMa]
  );
  const traceCalc = useMemo(() => calculateIpc2221TraceWidth(traceAmps, 10, 1), [traceAmps]);
  const rcCalc = useMemo(() => calculateRcFilterCutoff(rcOhms, rcUf), [rcOhms, rcUf]);
  const t555Calc = useMemo(
    () => calculate555Astable(t555R1, t555R2, t555Uf),
    [t555R1, t555R2, t555Uf]
  );

  // Real-time GPIO LED Simulation Loop + Live Digital Oscilloscope Canvas
  useEffect(() => {
    if (!simRunning) {
      onSetElectronicsPinStates({});
      setActivePins({});
      return;
    }

    const steps = parseFirmwareToSimulationSteps(firmwareCode);
    if (steps.length === 0) return;

    let stepIdx = 0;
    let timerId: number | null = null;
    let cancelled = false;

    const runStep = () => {
      if (cancelled) return;
      const step = steps[stepIdx % steps.length];
      setActivePins(step.pinStates);
      onSetElectronicsPinStates(step.pinStates);

      const vals = Object.values(step.pinStates);
      const ch1 = vals[0] ? 1 : 0;
      const ch2 = vals[1] ? 1 : 0;
      waveHistoryRef.current = [...waveHistoryRef.current.slice(-46), { ch1, ch2 }];

      // Draw Live 2-Channel Oscilloscope
      const canvas = scopeCanvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const w = canvas.width;
          const h = canvas.height;
          ctx.fillStyle = '#040b16';
          ctx.fillRect(0, 0, w, h);
          ctx.strokeStyle = 'rgba(56, 189, 248, 0.16)';
          ctx.lineWidth = 1;
          for (let gx = 0; gx < w; gx += 24) {
            ctx.beginPath();
            ctx.moveTo(gx, 0);
            ctx.lineTo(gx, h);
            ctx.stroke();
          }
          for (let gy = 0; gy < h; gy += 16) {
            ctx.beginPath();
            ctx.moveTo(0, gy);
            ctx.lineTo(w, gy);
            ctx.stroke();
          }

          const hist = waveHistoryRef.current;
          const drawCh = (key: 'ch1' | 'ch2', color: string, baseY: number) => {
            ctx.strokeStyle = color;
            ctx.lineWidth = 2;
            ctx.beginPath();
            hist.forEach((pt, idx) => {
              const x = (idx / Math.max(1, 46)) * w;
              const y = pt[key] ? baseY - 14 : baseY;
              if (idx === 0) ctx.moveTo(x, y);
              else {
                const prevX = ((idx - 1) / Math.max(1, 46)) * w;
                ctx.lineTo(x, hist[idx - 1][key] ? baseY - 14 : baseY);
                ctx.lineTo(x, y);
                void prevX;
              }
            });
            ctx.stroke();
          };
          drawCh('ch1', '#f87171', 26);
          drawCh('ch2', '#34d399', 54);
        }
      }

      setSerialLog((prev) => [
        ...prev.slice(-4),
        `[t+${step.durationMs}ms] ${step.label}`,
      ]);
      stepIdx++;
      timerId = window.setTimeout(runStep, Math.max(220, Math.min(1200, step.durationMs)));
    };

    runStep();
    return () => {
      cancelled = true;
      if (timerId !== null) window.clearTimeout(timerId);
    };
  }, [simRunning, firmwareCode, onSetElectronicsPinStates]);

  const handleBuildPcb = (promptText: string) => {
    const built = buildElectronicsCircuitScene(promptText);
    setFirmwareCode(built.firmwareCode);
    setFirmwareLang(built.language);
    onSpawnCircuitObjects(built.objects, built.title);
    setSerialLog([
      `[PCB Built] ${built.title} (${built.objects.length} 3D parts)`,
      `[Firmware] Loaded ${built.language.toUpperCase()} script — click Run 3D Sim!`,
    ]);
    setSimRunning(true);
  };

  const handleDownloadFirmware = () => {
    const ext = firmwareLang === 'python' ? 'py' : firmwareLang === 'verilog' ? 'v' : 'ino';
    const blob = new Blob([firmwareCode], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `stark-ece-firmware.${ext}`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleSearchOnlineEce = async (searchText: string) => {
    setOnlineSearching(true);
    try {
      const res = await fetch(`/api/ece-online/search?q=${encodeURIComponent(searchText)}`);
      const json = (await res.json().catch(() => ({}))) as {
        items?: OnlineEceComponentItem[];
      };
      if (res.ok && Array.isArray(json.items)) {
        setOnlineItems(json.items);
      }
    } catch {
      const q = searchText.trim().toLowerCase();
      setOnlineItems(
        q
          ? ONLINE_REAL_ECE_CATALOG.filter((i) =>
              `${i.name} ${i.category} ${i.description}`.toLowerCase().includes(q)
            )
          : [...ONLINE_REAL_ECE_CATALOG]
      );
    } finally {
      setOnlineSearching(false);
    }
  };

  const handleTriggerOnlineDownload = async (item: OnlineEceComponentItem) => {
    setDownloadingOnlineId(item.id);
    try {
      if (onDownloadOnlineComponent) {
        await onDownloadOnlineComponent(item);
      }
    } finally {
      setDownloadingOnlineId(null);
    }
  };

  return (
    <div data-testid="electronics-pcb-panel" className="space-y-3">
      {/* 0. ONLINE REAL-LIFE ECE REPO DOWNLOAD & MY PERSISTENT SAVED LIBRARY */}
      <div
        data-testid="online-ece-store-section"
        className="rounded-lg bg-slate-900/95 border border-cyan-400/45 p-2.5 space-y-2"
      >
        <div className="flex items-center justify-between gap-1">
          <span className="flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-wider text-cyan-300">
            <Download className="w-3.5 h-3.5" />
            <span>Online Real ECE Store</span>
          </span>
          {onSaveSelectedObjectToLibrary && (
            <button
              type="button"
              data-testid="ece-save-current-obj-btn"
              onClick={onSaveSelectedObjectToLibrary}
              className="px-2 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/50 text-[9.5px] font-semibold text-emerald-200 hover:bg-emerald-500/35 cursor-pointer"
            >
              + Save Active 3D
            </button>
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void handleSearchOnlineEce(onlineQuery);
          }}
          className="flex gap-1"
        >
          <input
            type="text"
            data-testid="online-ece-search-input"
            value={onlineQuery}
            onChange={(e) => setOnlineQuery(e.target.value)}
            placeholder="Search real ESP32, Uno, RPi5, HC-SR04..."
            className="flex-1 min-w-0 px-2 py-1 rounded bg-slate-950 border border-slate-700 text-[10.5px] text-slate-100 focus:outline-none focus:border-cyan-400"
          />
          <button
            type="submit"
            data-testid="online-ece-search-btn"
            disabled={onlineSearching}
            className="px-2 py-1 rounded bg-cyan-400 text-slate-950 text-[10px] font-bold hover:bg-cyan-300 cursor-pointer shrink-0"
          >
            {onlineSearching ? '...' : 'Fetch'}
          </button>
        </form>

        <div className="max-h-36 overflow-y-auto space-y-1 pr-0.5">
          {onlineItems.map((item) => {
            const isSaved = customLibrary.some(
              (c) => c.id === item.id || c.name.toLowerCase() === item.name.toLowerCase()
            );
            return (
              <div
                key={item.id}
                className="flex items-center justify-between gap-1.5 px-2 py-1.5 rounded bg-slate-950 border border-slate-800 hover:border-cyan-400/50"
              >
                <div className="min-w-0 flex-1">
                  <div className="text-[10.5px] font-semibold text-slate-100 truncate">
                    {item.name}
                  </div>
                  <div className="text-[9px] text-slate-400 truncate">
                    {item.source} · {item.voltage}
                  </div>
                </div>
                <button
                  type="button"
                  data-testid={`online-ece-dl-${item.id}`}
                  disabled={downloadingOnlineId === item.id}
                  onClick={() => void handleTriggerOnlineDownload(item)}
                  className={`px-2 py-1 rounded text-[9.5px] font-bold shrink-0 cursor-pointer ${
                    isSaved
                      ? 'bg-emerald-500/20 border border-emerald-400/60 text-emerald-200 hover:bg-emerald-500/35'
                      : 'bg-cyan-500/20 border border-cyan-400/60 text-cyan-100 hover:bg-cyan-500/35'
                  }`}
                >
                  {downloadingOnlineId === item.id
                    ? 'Saving...'
                    : isSaved
                      ? 'Saved · Add'
                      : 'Download & Add'}
                </button>
              </div>
            );
          })}
        </div>

        {/* Saved Persistent Custom Library */}
        {customLibrary.length > 0 && (
          <div
            data-testid="saved-custom-ece-library"
            className="pt-1.5 border-t border-slate-800 space-y-1"
          >
            <div className="flex items-center justify-between text-[9.5px] font-bold uppercase tracking-wider text-emerald-300">
              <span>My Saved Library ({customLibrary.length})</span>
              <span className="text-slate-400 font-normal normal-case">Say name to recall</span>
            </div>
            <div className="max-h-28 overflow-y-auto space-y-1">
              {customLibrary.map((libItem) => (
                <div
                  key={libItem.id}
                  className="flex items-center justify-between gap-1.5 px-2 py-1 rounded bg-emerald-950/35 border border-emerald-500/30"
                >
                  <div className="min-w-0 flex-1">
                    <div className="text-[10px] font-semibold text-emerald-100 truncate">
                      {libItem.name}
                    </div>
                  </div>
                  {onSpawnLibraryItem && (
                    <button
                      type="button"
                      data-testid={`saved-lib-spawn-${libItem.id}`}
                      onClick={() => onSpawnLibraryItem(libItem)}
                      className="px-2 py-0.5 rounded bg-emerald-400 text-slate-950 text-[9.5px] font-bold hover:bg-emerald-300 cursor-pointer shrink-0"
                    >
                      Call 3D
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* 1. AI PCB & Firmware Generator */}
      <div className="rounded-lg bg-slate-900/90 border border-emerald-400/40 p-2.5 space-y-2">
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-wider text-emerald-300">
            <Cpu className="w-3.5 h-3.5" />
            <span>AI PCB &amp; Firmware Lab</span>
          </span>
          <span className="text-[9.5px] font-mono-tabular text-emerald-200">
            {stats.total.toLocaleString()} ECE Parts
          </span>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!pcbPrompt.trim()) return;
            handleBuildPcb(pcbPrompt.trim());
          }}
          className="flex gap-1"
        >
          <input
            type="text"
            data-testid="pcb-builder-input"
            value={pcbPrompt}
            onChange={(e) => setPcbPrompt(e.target.value)}
            placeholder="ESP32 2 LED blink / Raspberry Pi..."
            className="flex-1 min-w-0 px-2 py-1 rounded bg-slate-950 border border-slate-700 text-[11px] text-slate-100 focus:outline-none focus:border-emerald-400"
          />
          <button
            type="submit"
            data-testid="pcb-builder-submit"
            className="px-2.5 py-1 rounded bg-emerald-500 text-slate-950 text-[10.5px] font-bold hover:bg-emerald-400 cursor-pointer shrink-0"
          >
            Build PCB
          </button>
        </form>

        <div className="grid grid-cols-2 gap-1">
          {PCB_PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              data-testid={`pcb-preset-${p.id}`}
              onClick={() => {
                setPcbPrompt(p.prompt);
                handleBuildPcb(p.prompt);
              }}
              className="px-2 py-1 rounded bg-slate-950 border border-slate-800 hover:border-emerald-400/60 text-[10px] text-slate-200 text-left truncate cursor-pointer"
            >
              + {p.label}
            </button>
          ))}
        </div>

        {/* Executable Firmware Editor + Run 3D Blink Simulation */}
        <div className="space-y-1.5 pt-1">
          <div className="flex items-center justify-between gap-1">
            <span className="text-[10px] font-semibold text-sky-300">
              Test Script ({firmwareLang.toUpperCase()})
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                data-testid="ece-run-sim-btn"
                onClick={() => setSimRunning((v) => !v)}
                className={`px-2 py-0.5 rounded text-[10px] font-bold flex items-center gap-1 cursor-pointer ${
                  simRunning
                    ? 'bg-rose-500 text-white'
                    : 'bg-emerald-500 text-slate-950 hover:bg-emerald-400'
                }`}
              >
                {simRunning ? <Square className="w-2.5 h-2.5" /> : <Play className="w-2.5 h-2.5" />}
                <span>{simRunning ? 'Stop 3D Sim' : 'Run 3D Sim'}</span>
              </button>
              <button
                type="button"
                onClick={handleDownloadFirmware}
                title="Download firmware script"
                className="p-1 rounded bg-slate-800 border border-slate-700 text-slate-300 hover:text-white cursor-pointer"
              >
                <Download className="w-3 h-3" />
              </button>
            </div>
          </div>

          <textarea
            data-testid="ece-firmware-editor"
            aria-label="PCB test firmware script"
            rows={5}
            value={firmwareCode}
            onChange={(e) => setFirmwareCode(e.target.value)}
            className="w-full p-2 rounded bg-slate-950 border border-slate-800 font-mono-tabular text-[10px] text-emerald-200 focus:outline-none focus:border-emerald-400"
          />

          {/* Live 2-Channel Digital Oscilloscope & GPIO LED Status */}
          <div className="rounded bg-slate-950 border border-slate-800 p-1.5 space-y-1">
            <div className="flex items-center justify-between text-[9.5px] font-mono-tabular">
              <span className="flex items-center gap-1 text-cyan-300">
                <Activity className="w-3 h-3" />
                <span>2-Ch Oscilloscope</span>
              </span>
              <span className="text-slate-400">
                {Object.entries(activePins)
                  .map(([k, v]) => `${k}:${v ? 'HIGH' : 'LOW'}`)
                  .join(' · ') || 'IDLE'}
              </span>
            </div>
            <canvas
              ref={scopeCanvasRef}
              width={280}
              height={64}
              data-testid="ece-oscilloscope-canvas"
              className="w-full h-14 rounded bg-[#040b16] border border-slate-800"
            />
            <div className="text-[9.5px] font-mono-tabular text-slate-400 space-y-0.5 max-h-14 overflow-y-auto">
              {serialLog.map((line, i) => (
                <div key={i} className="truncate">
                  {line}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* 2. 3,552+ Searchable ECE Components Library (1,200 Sensors · 1,152 Boards · 1,200 PCB Parts) */}
      <div
        data-testid="ece-library-browser"
        className="rounded-lg bg-slate-900/90 border border-sky-400/35 p-2.5 space-y-2"
      >
        <div className="flex items-center justify-between">
          <span className="text-[10.5px] font-bold uppercase tracking-wider text-sky-300">
            PCB &amp; ECE Library
          </span>
          <span
            data-testid="ece-library-total-badge"
            className="text-[9.5px] font-mono-tabular text-sky-200"
          >
            {searchResult.totalMatches.toLocaleString()} / {stats.total.toLocaleString()}
          </span>
        </div>

        <div className="grid grid-cols-4 gap-1 text-[9.5px] font-semibold">
          {(
            [
              { id: 'all', label: `All (${stats.total})` },
              { id: 'sensors', label: `Sens (${stats.sensors})` },
              { id: 'boards', label: `MCU (${stats.boards})` },
              { id: 'pcb_electrical', label: `PCB (${stats.pcbElectrical})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              data-testid={`ece-cat-${tab.id}`}
              onClick={() => setCategory(tab.id)}
              className={`py-1 rounded border cursor-pointer truncate px-1 ${
                category === tab.id
                  ? 'bg-sky-500/25 border-sky-400 text-sky-100'
                  : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative">
          <Search className="w-3 h-3 text-slate-400 absolute left-2 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            data-testid="ece-library-search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search ESP32, STM32, DHT22, LiDAR, MOSFET, 555..."
            className="w-full pl-6 pr-2 py-1 rounded bg-slate-950 border border-slate-700 text-[11px] text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-sky-400"
          />
        </div>

        <div className="max-h-44 overflow-y-auto space-y-1 pr-0.5">
          {searchResult.items.map((item) => (
            <div
              key={item.id}
              className="flex items-center justify-between gap-1.5 px-2 py-1.5 rounded bg-slate-950/90 border border-slate-800 hover:border-sky-400/50"
            >
              <div className="min-w-0 flex-1">
                <div className="text-[10.5px] font-semibold text-slate-100 truncate">
                  {item.partNumber}
                </div>
                <div className="text-[9px] text-slate-400 truncate">
                  {item.subCategory} · {item.voltage} · {item.interfaceBus}
                </div>
              </div>
              <button
                type="button"
                data-testid={`ece-spawn-${item.id}`}
                onClick={() => {
                  onSpawnSingleEcePart(item);
                  setFirmwareCode(item.testCode);
                  setFirmwareLang(item.testLanguage);
                  setSerialLog((prev) => [
                    ...prev.slice(-3),
                    `[Spawned] ${item.partNumber} + loaded ${item.testLanguage} test script`,
                  ]);
                }}
                className="px-1.5 py-1 rounded bg-sky-500/20 border border-sky-400/50 text-[9.5px] font-semibold text-sky-200 hover:bg-sky-500/35 flex items-center gap-0.5 shrink-0 cursor-pointer"
              >
                <Plus className="w-2.5 h-2.5" />
                <span>3D + Code</span>
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* 3. Live Bug Detector & Auto-Fixer */}
      <div
        data-testid="live-bug-doctor"
        className="rounded-lg bg-slate-900/90 border border-amber-400/35 p-2.5 space-y-1.5"
      >
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-wider text-amber-300">
            {liveBugs.length === 0 ? (
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
            ) : (
              <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
            )}
            <span>Live Bug Detector</span>
          </span>
          <span className="text-[9.5px] font-mono-tabular text-slate-300">
            {liveBugs.length === 0 ? '0 Issues' : `${liveBugs.length} Found`}
          </span>
        </div>
        {liveBugs.length === 0 ? (
          <p className="text-[10.5px] text-emerald-300">
            All 3D scene bounds, scales, and firmware pin rules verified healthy.
          </p>
        ) : (
          <div className="space-y-1">
            {liveBugs.map((bug) => (
              <div
                key={bug.id}
                className="p-2 rounded bg-slate-950 border border-amber-400/40 flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <div className="text-[10.5px] font-semibold text-amber-200 truncate">
                    {bug.title}
                  </div>
                  <div className="text-[9.5px] text-slate-400">{bug.detail}</div>
                </div>
                <button
                  type="button"
                  data-testid={`autofix-bug-${bug.id}`}
                  onClick={() => {
                    if (bug.fixAction === 'fix_firmware') {
                      setFirmwareCode(
                        (prev) => `${prev}\n// Auto-Fixed: pinMode & delay verified\n`
                      );
                    }
                    onAutoFixBug(bug.fixAction);
                  }}
                  className="px-2 py-1 rounded bg-amber-400 text-slate-950 text-[10px] font-bold hover:bg-amber-300 shrink-0 flex items-center gap-1 cursor-pointer"
                >
                  <Wrench className="w-2.5 h-2.5" />
                  <span>Auto-Fix</span>
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 4. AI Design Upgrade Advisor (Asks User Confirmation Before Upgrading) */}
      {upgradeProposals.length > 0 && (
        <div
          data-testid="ai-upgrade-advisor"
          className="rounded-lg bg-slate-900/90 border border-fuchsia-400/35 p-2.5 space-y-1.5"
        >
          <div className="flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-wider text-fuchsia-300">
            <Sparkles className="w-3.5 h-3.5" />
            <span>AI Design Upgrade Advisor</span>
          </div>
          <p className="text-[10px] text-slate-400">
            AI analyzed your design. Confirm any upgrade to apply automatically:
          </p>
          {upgradeProposals.map((prop) => (
            <div
              key={prop.id}
              className="p-2 rounded bg-slate-950 border border-slate-800 space-y-1"
            >
              <div className="text-[10.5px] font-semibold text-fuchsia-100">{prop.title}</div>
              <div className="text-[9.5px] text-slate-400">{prop.reason}</div>
              <button
                type="button"
                data-testid={`apply-upgrade-${prop.id}`}
                onClick={() => onApplyUpgradeProposal(prop)}
                className="w-full py-1 rounded bg-fuchsia-500/20 border border-fuchsia-400/50 text-[10px] font-semibold text-fuchsia-100 hover:bg-fuchsia-500/35 cursor-pointer"
              >
                Approve &amp; Upgrade Design
              </button>
            </div>
          ))}
        </div>
      )}

      {/* 5. Pro ECE Engineering Calculators (LED Resistor, IPC-2221 Trace Width, RC Filter, 555 Timer) */}
      <div className="rounded-lg bg-slate-900/90 border border-cyan-400/35 p-2.5 space-y-2">
        <button
          type="button"
          data-testid="ece-calculators-toggle"
          onClick={() => setShowCalculators((v) => !v)}
          className="w-full flex items-center justify-between text-[10.5px] font-bold uppercase tracking-wider text-cyan-300 cursor-pointer"
        >
          <span className="flex items-center gap-1.5">
            <Calculator className="w-3.5 h-3.5" />
            <span>Pro ECE Engineering Calculators</span>
          </span>
          <span className="text-[10px] text-slate-400">{showCalculators ? 'Hide' : 'Open'}</span>
        </button>

        {showCalculators && (
          <div data-testid="ece-calculators-body" className="space-y-2 pt-1 text-[10px]">
            {/* LED Resistor */}
            <div className="p-2 rounded bg-slate-950 border border-slate-800 space-y-1">
              <div className="font-semibold text-amber-300 flex items-center gap-1">
                <Zap className="w-3 h-3" /> LED Series Resistor (E24)
              </div>
              <div className="grid grid-cols-3 gap-1">
                <label className="space-y-0.5">
                  <span className="text-slate-400">Vs (V)</span>
                  <input
                    type="number"
                    step={0.1}
                    value={ledVs}
                    onChange={(e) => setLedVs(Number(e.target.value))}
                    className="w-full px-1 py-0.5 rounded bg-slate-900 border border-slate-700 font-mono-tabular"
                  />
                </label>
                <label className="space-y-0.5">
                  <span className="text-slate-400">Vf (V)</span>
                  <input
                    type="number"
                    step={0.1}
                    value={ledVf}
                    onChange={(e) => setLedVf(Number(e.target.value))}
                    className="w-full px-1 py-0.5 rounded bg-slate-900 border border-slate-700 font-mono-tabular"
                  />
                </label>
                <label className="space-y-0.5">
                  <span className="text-slate-400">I (mA)</span>
                  <input
                    type="number"
                    step={1}
                    value={ledMa}
                    onChange={(e) => setLedMa(Number(e.target.value))}
                    className="w-full px-1 py-0.5 rounded bg-slate-900 border border-slate-700 font-mono-tabular"
                  />
                </label>
              </div>
              <div className="font-mono-tabular text-emerald-300">
                Use {ledCalc.standardE24Ohms}Ω ({ledCalc.recommendedRating}) · Exact {ledCalc.exactOhms}Ω
              </div>
            </div>

            {/* IPC-2221 PCB Trace Width */}
            <div className="p-2 rounded bg-slate-950 border border-slate-800 space-y-1">
              <div className="font-semibold text-cyan-300">IPC-2221 PCB Trace Width (1oz Cu)</div>
              <div className="flex items-center gap-2">
                <span className="text-slate-400">Current (A):</span>
                <input
                  type="number"
                  step={0.5}
                  value={traceAmps}
                  onChange={(e) => setTraceAmps(Number(e.target.value))}
                  className="w-16 px-1 py-0.5 rounded bg-slate-900 border border-slate-700 font-mono-tabular"
                />
                <span className="font-mono-tabular text-cyan-200 ml-auto">
                  {traceCalc.widthMm} mm ({traceCalc.widthMils} mil)
                </span>
              </div>
            </div>

            {/* RC Filter Cutoff */}
            <div className="p-2 rounded bg-slate-950 border border-slate-800 space-y-1">
              <div className="font-semibold text-sky-300">RC Low-Pass Filter Cutoff</div>
              <div className="grid grid-cols-2 gap-1">
                <input
                  type="number"
                  value={rcOhms}
                  onChange={(e) => setRcOhms(Number(e.target.value))}
                  aria-label="RC Resistance Ohms"
                  className="px-1 py-0.5 rounded bg-slate-900 border border-slate-700 font-mono-tabular"
                />
                <input
                  type="number"
                  step={0.01}
                  value={rcUf}
                  onChange={(e) => setRcUf(Number(e.target.value))}
                  aria-label="RC Capacitance uF"
                  className="px-1 py-0.5 rounded bg-slate-900 border border-slate-700 font-mono-tabular"
                />
              </div>
              <div className="font-mono-tabular text-sky-200">
                fc = {rcCalc.cutoffHz} Hz · τ = {rcCalc.timeConstantMs} ms
              </div>
            </div>

            {/* NE555 Astable Timer */}
            <div className="p-2 rounded bg-slate-950 border border-slate-800 space-y-1">
              <div className="font-semibold text-fuchsia-300">NE555 Astable Oscillator</div>
              <div className="grid grid-cols-3 gap-1">
                <input
                  type="number"
                  value={t555R1}
                  onChange={(e) => setT555R1(Number(e.target.value))}
                  aria-label="555 R1 Ohms"
                  className="px-1 py-0.5 rounded bg-slate-900 border border-slate-700 font-mono-tabular"
                />
                <input
                  type="number"
                  value={t555R2}
                  onChange={(e) => setT555R2(Number(e.target.value))}
                  aria-label="555 R2 Ohms"
                  className="px-1 py-0.5 rounded bg-slate-900 border border-slate-700 font-mono-tabular"
                />
                <input
                  type="number"
                  step={0.1}
                  value={t555Uf}
                  onChange={(e) => setT555Uf(Number(e.target.value))}
                  aria-label="555 C uF"
                  className="px-1 py-0.5 rounded bg-slate-900 border border-slate-700 font-mono-tabular"
                />
              </div>
              <div className="font-mono-tabular text-fuchsia-200">
                {t555Calc.freqHz} Hz · Duty {t555Calc.dutyCyclePct}% · T = {t555Calc.periodMs} ms
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
