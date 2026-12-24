import { Orbit, RotateCcw, Zap } from 'lucide-react';
import type {
  CollisionImpactMetrics,
  ImpactIntensityLevel,
} from '../utils/collisionMetricsLogic';

interface ImpactIntensityPanelProps {
  metrics: CollisionImpactMetrics;
  gravityPhysics: boolean;
  onToggleGravityPhysics: () => void;
  onTriggerCollisionPulse: () => void;
  onResetMetrics: () => void;
}

const LEVEL_TEXT_STYLES: Record<ImpactIntensityLevel, string> = {
  Idle: 'text-slate-400',
  Low: 'text-sky-300',
  Moderate: 'text-amber-300',
  High: 'text-orange-400',
  Critical: 'text-rose-400',
};

const LEVEL_BAR_STYLES: Record<ImpactIntensityLevel, string> = {
  Idle: 'bg-slate-600',
  Low: 'bg-sky-400',
  Moderate: 'bg-amber-400',
  High: 'bg-orange-400',
  Critical: 'bg-rose-500',
};

export function ImpactIntensityPanel({
  metrics,
  gravityPhysics,
  onToggleGravityPhysics,
  onTriggerCollisionPulse,
  onResetMetrics,
}: ImpactIntensityPanelProps) {
  const {
    impactIntensity,
    peakIntensity,
    intensityLevel,
    rollingForceN,
    peakForceN,
    frequencyHz,
    peakFrequencyHz,
    totalCollisions,
    lastMaterialPair,
    intensityHistory,
  } = metrics;

  const meterScale = Math.max(0, Math.min(1, impactIntensity / 100));
  const peakLeftPercent = Math.max(0, Math.min(99, peakIntensity));
  const levelTextClass = LEVEL_TEXT_STYLES[intensityLevel];
  const barColorClass = LEVEL_BAR_STYLES[intensityLevel];

  return (
    <section
      aria-label="Collision Impact Intensity"
      data-testid="impact-intensity-panel"
      className="space-y-2 pb-2.5 border-b border-slate-800"
    >
      {/* Header Row */}
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-[11px] font-semibold text-slate-200 tracking-wide">
          Impact Intensity
        </h3>
        <div className="flex items-center gap-2 text-[10px]">
          <span
            data-testid="impact-intensity-level"
            className={`font-semibold ${levelTextClass}`}
          >
            {intensityLevel}
          </span>
          {totalCollisions > 0 && (
            <button
              type="button"
              data-testid="impact-metrics-reset-btn"
              onClick={onResetMetrics}
              aria-label="Reset impact intensity metrics"
              title="Reset counters"
              className="p-0.5 rounded text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* Primary Real-Time Counter + Mini Trend Sparkline */}
      <div className="flex items-end justify-between gap-2">
        <div className="flex items-baseline gap-1">
          <span
            data-testid="impact-intensity-value"
            className={`font-mono-tabular text-2xl font-semibold leading-none ${
              impactIntensity > 0 ? levelTextClass : 'text-slate-100'
            }`}
          >
            {impactIntensity}
          </span>
          <span className="font-mono-tabular text-[11px] text-slate-500">/100</span>
          {peakIntensity > 0 && (
            <span className="ml-1.5 font-mono-tabular text-[10px] text-slate-400">
              Peak {peakIntensity}
            </span>
          )}
        </div>

        {/* 16-bar real-time trend histogram */}
        <svg
          width="88"
          height="24"
          viewBox="0 0 88 24"
          role="img"
          aria-label={`Recent impact intensity trend, peak ${peakIntensity}`}
          className="shrink-0 overflow-visible"
        >
          {intensityHistory.map((val, idx) => {
            const h = Math.max(2, Math.round((Math.min(100, val) / 100) * 22));
            const x = idx * 5.5;
            const y = 24 - h;
            const fill =
              val >= 85
                ? '#f43f5e'
                : val >= 60
                  ? '#fb923c'
                  : val >= 30
                    ? '#fbbf24'
                    : val > 0
                      ? '#38bdf8'
                      : '#1e293b';
            return (
              <rect
                key={idx}
                x={x}
                y={y}
                width="3.8"
                height={h}
                rx="1"
                fill={fill}
              />
            );
          })}
        </svg>
      </div>

      {/* Compositor-Only Real-Time Intensity Bar with Peak Hold Marker */}
      <div className="relative h-1.5 w-full rounded-sm bg-slate-900 overflow-hidden border border-slate-800">
        <div
          className={`h-full w-full origin-left transition-transform duration-150 ${barColorClass}`}
          style={{ transform: `scaleX(${meterScale})` }}
        />
        {peakIntensity > 0 && (
          <div
            aria-hidden="true"
            className="absolute top-0 bottom-0 w-0.5 bg-slate-200/80"
            style={{ left: `${peakLeftPercent}%` }}
          />
        )}
      </div>

      {/* 3-Column Force / Frequency / Hits Quantitative Strip */}
      <div className="grid grid-cols-3 divide-x divide-slate-800/90 pt-0.5">
        <div className="pr-1.5">
          <div className="text-[10px] text-slate-400">Force</div>
          <div
            data-testid="impact-force-value"
            className="font-mono-tabular text-xs font-semibold text-slate-100 whitespace-nowrap"
          >
            {Math.round(rollingForceN)} N
          </div>
          <div className="font-mono-tabular text-[9.5px] text-slate-500 whitespace-nowrap">
            Max {Math.round(peakForceN)} N
          </div>
        </div>

        <div className="px-1.5">
          <div className="text-[10px] text-slate-400">Frequency</div>
          <div
            data-testid="impact-frequency-value"
            className="font-mono-tabular text-xs font-semibold text-slate-100 whitespace-nowrap"
          >
            {frequencyHz.toFixed(1)} Hz
          </div>
          <div className="font-mono-tabular text-[9.5px] text-slate-500 whitespace-nowrap">
            Max {peakFrequencyHz.toFixed(1)}
          </div>
        </div>

        <div className="pl-1.5 min-w-0">
          <div className="text-[10px] text-slate-400">Collisions</div>
          <div
            data-testid="impact-total-count"
            className="font-mono-tabular text-xs font-semibold text-slate-100 whitespace-nowrap"
          >
            {totalCollisions}
          </div>
          <div className="text-[9.5px] text-slate-500 truncate">
            {lastMaterialPair ?? (gravityPhysics ? 'Drifting' : 'Standby')}
          </div>
        </div>
      </div>

      {/* Direct Gravity Physics & Collision Impulse Controls */}
      <div className="grid grid-cols-2 gap-1.5 pt-0.5">
        <button
          type="button"
          data-testid="inspector-gravity-toggle"
          aria-pressed={gravityPhysics}
          onClick={onToggleGravityPhysics}
          className={`inline-flex items-center justify-center gap-1 py-1.5 px-2 rounded text-[10.5px] font-semibold border transition-colors whitespace-nowrap cursor-pointer ${
            gravityPhysics
              ? 'bg-amber-500/20 border-amber-400 text-amber-200 hover:bg-amber-500/30'
              : 'bg-slate-900 border-slate-800 text-slate-200 hover:border-sky-400/60 hover:text-sky-200'
          }`}
        >
          <Orbit className="w-3 h-3 shrink-0" aria-hidden="true" />
          <span>{gravityPhysics ? 'Gravity: On' : 'Start Gravity'}</span>
        </button>

        <button
          type="button"
          data-testid="inspector-collision-pulse-btn"
          onClick={onTriggerCollisionPulse}
          className="inline-flex items-center justify-center gap-1 py-1.5 px-2 rounded text-[10.5px] font-semibold bg-sky-500/20 border border-sky-400/45 text-sky-200 hover:bg-sky-500/30 transition-colors whitespace-nowrap cursor-pointer"
        >
          <Zap className="w-3 h-3 shrink-0" aria-hidden="true" />
          <span>Pulse Impact</span>
        </button>
      </div>
    </section>
  );
}
