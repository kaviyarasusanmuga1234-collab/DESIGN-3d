import { useEffect, useRef, useState } from 'react';
import * as d3 from 'd3';
import type {
  CategorySliceDatum,
  LabAnalyticsSnapshot,
  ModelComplexityDatum,
  StructuralIntegrityStatus,
} from '../utils/analyticsLogic';

interface AnalyticsDashboardProps {
  analytics: LabAnalyticsSnapshot;
  onSelectModel: (modelId: string) => void;
}

const DONUT_PALETTE = [
  '#38bdf8',
  '#2dd4bf',
  '#34d399',
  '#818cf8',
  '#fb7185',
  '#94a3b8',
];

function getCategoryColor(category: string, index: number): string {
  if (category.toLowerCase() === 'fasteners') return '#f59e0b';
  return DONUT_PALETTE[index % DONUT_PALETTE.length];
}

function getIntegrityStatusColor(status: StructuralIntegrityStatus): string {
  switch (status) {
    case 'nominal':
      return '#34d399';
    case 'modified':
      return '#38bdf8';
    case 'custom':
      return '#f59e0b';
    case 'strained':
      return '#fb7185';
  }
}

export function AnalyticsDashboard({
  analytics,
  onSelectModel,
}: AnalyticsDashboardProps) {
  const [filterMode, setFilterMode] = useState<'all' | 'ai'>('all');
  const gaugeSvgRef = useRef<SVGSVGElement | null>(null);
  const prevGaugeRef = useRef<{ presetFraction: number; scoreFraction: number } | null>(
    null
  );
  const barSvgRef = useRef<SVGSVGElement | null>(null);
  const donutSvgRef = useRef<SVGSVGElement | null>(null);

  const visibleModels: ModelComplexityDatum[] =
    filterMode === 'ai' ? analytics.generatedModels : analytics.models;
  const { summary, structuralIntegrity } = analytics;

  // Render D3 Semicircular Structural Integrity Gauge (Original Preset vs. Custom-Designed Parts)
  useEffect(() => {
    const svgEl = gaugeSvgRef.current;
    if (!svgEl) return;

    const svg = d3.select(svgEl);
    svg.interrupt();
    svg.selectAll('*').remove();

    const width = 236;
    const height = 128;
    const cx = width / 2;
    const cy = 108;
    const startAngle = -Math.PI / 2;
    const endAngle = Math.PI / 2;
    const totalSpan = Math.PI;

    const outerR = 78;
    const outerInnerR = 64;
    const innerR = 57;
    const innerInnerR = 52;

    const totalParts = Math.max(1, structuralIntegrity.totalParts);
    const targetPresetFraction = structuralIntegrity.originalPresetCount / totalParts;
    const targetScoreFraction = Math.max(
      0,
      Math.min(1, structuralIntegrity.scorePct / 100)
    );

    const prev = prevGaugeRef.current;
    const fromPresetFraction = prev ? prev.presetFraction : targetPresetFraction;
    const fromScoreFraction = prev ? prev.scoreFraction : targetScoreFraction;
    prevGaugeRef.current = {
      presetFraction: targetPresetFraction,
      scoreFraction: targetScoreFraction,
    };

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const duration = prev && !reducedMotion ? 300 : 0;

    svg.attr('viewBox', `0 0 ${width} ${height}`).attr('height', height);

    const g = svg.append('g').attr('transform', `translate(${cx},${cy})`);

    const outerTrackArc = d3
      .arc<unknown>()
      .innerRadius(outerInnerR)
      .outerRadius(outerR)
      .startAngle(startAngle)
      .endAngle(endAngle)
      .cornerRadius(3);

    const innerTrackArc = d3
      .arc<unknown>()
      .innerRadius(innerInnerR)
      .outerRadius(innerR)
      .startAngle(startAngle)
      .endAngle(endAngle)
      .cornerRadius(2);

    // Outer & inner base tracks
    g.append('path')
      .attr('d', outerTrackArc({}) ?? '')
      .attr('fill', '#0f172a')
      .attr('stroke', '#1e293b')
      .attr('stroke-width', 1);

    g.append('path')
      .attr('d', innerTrackArc({}) ?? '')
      .attr('fill', '#0f172a');

    // Precision radial tick marks at 0%, 25%, 50%, 75%, 100%
    const tickValues = [0, 25, 50, 75, 100];
    const angleScale = d3
      .scaleLinear()
      .domain([0, 100])
      .range([startAngle, endAngle]);

    const tickGroup = g.append('g').attr('class', 'gauge-ticks');
    tickValues.forEach((tv) => {
      const a = angleScale(tv) - Math.PI / 2;
      const r1 = outerR + 3;
      const r2 = outerR + (tv % 50 === 0 ? 8 : 6);
      tickGroup
        .append('line')
        .attr('x1', Math.cos(a) * r1)
        .attr('y1', Math.sin(a) * r1)
        .attr('x2', Math.cos(a) * r2)
        .attr('y2', Math.sin(a) * r2)
        .attr('stroke', tv % 50 === 0 ? '#475569' : '#334155')
        .attr('stroke-width', tv % 50 === 0 ? 1.25 : 1);

      if (tv === 0 || tv === 50 || tv === 100) {
        const labelR = outerR + 14;
        tickGroup
          .append('text')
          .attr('x', Math.cos(a) * labelR)
          .attr('y', Math.sin(a) * labelR + (tv === 50 ? 2 : 3))
          .attr('text-anchor', tv === 0 ? 'end' : tv === 100 ? 'start' : 'middle')
          .attr('fill', '#64748b')
          .attr('font-size', '8.5px')
          .attr('font-family', 'JetBrains Mono, monospace')
          .text(`${tv}`);
      }
    });

    // Dynamic outer arcs: Original Preset (cyan) vs. Custom-Designed (amber)
    const presetArcGen = d3
      .arc<number>()
      .innerRadius(outerInnerR)
      .outerRadius(outerR)
      .startAngle(startAngle)
      .endAngle((f) => startAngle + Math.max(0, Math.min(1, f)) * totalSpan)
      .cornerRadius(2);

    const customArcGen = d3
      .arc<number>()
      .innerRadius(outerInnerR)
      .outerRadius(outerR)
      .startAngle((f) => {
        const gap = f > 0.01 && f < 0.99 ? 0.03 : 0;
        return startAngle + Math.max(0, Math.min(1, f)) * totalSpan + gap;
      })
      .endAngle(endAngle)
      .cornerRadius(2);

    const scoreArcGen = d3
      .arc<number>()
      .innerRadius(innerInnerR)
      .outerRadius(innerR)
      .startAngle(startAngle)
      .endAngle((f) => startAngle + Math.max(0, Math.min(1, f)) * totalSpan)
      .cornerRadius(2);

    const statusColor = getIntegrityStatusColor(structuralIntegrity.status);

    const presetPath = g
      .append('path')
      .attr('data-segment', 'original-preset')
      .attr('fill', '#38bdf8')
      .attr('fill-opacity', 0.92);

    const customPath = g
      .append('path')
      .attr('data-segment', 'custom-designed')
      .attr('fill', '#f59e0b')
      .attr('fill-opacity', 0.95);

    const scorePath = g
      .append('path')
      .attr('data-segment', 'integrity-score')
      .attr('fill', statusColor)
      .attr('fill-opacity', 0.95);

    // Precision pointer needle riding along the integrity arc
    const needleGroup = g.append('g').attr('data-segment', 'integrity-needle');
    needleGroup
      .append('path')
      .attr('d', `M -3 ${-innerInnerR + 4} L 0 ${-outerInnerR + 2} L 3 ${-innerInnerR + 4} Z`)
      .attr('fill', '#f8fafc');

    const applyGaugeFrame = (presetFrac: number, scoreFrac: number) => {
      presetPath
        .attr('d', presetFrac > 0.001 ? (presetArcGen(presetFrac) ?? '') : '')
        .attr('visibility', presetFrac > 0.001 ? 'visible' : 'hidden');
      customPath
        .attr('d', presetFrac < 0.999 ? (customArcGen(presetFrac) ?? '') : '')
        .attr('visibility', presetFrac < 0.999 ? 'visible' : 'hidden');
      scorePath.attr('d', scoreFrac > 0.001 ? (scoreArcGen(scoreFrac) ?? '') : '');
      const deg = -90 + Math.max(0, Math.min(1, scoreFrac)) * 180;
      needleGroup.attr('transform', `rotate(${deg})`);
    };

    if (duration === 0) {
      applyGaugeFrame(targetPresetFraction, targetScoreFraction);
    } else {
      const interpPreset = d3.interpolateNumber(
        fromPresetFraction,
        targetPresetFraction
      );
      const interpScore = d3.interpolateNumber(
        fromScoreFraction,
        targetScoreFraction
      );
      applyGaugeFrame(fromPresetFraction, fromScoreFraction);
      svg
        .transition()
        .duration(duration)
        .ease(d3.easeCubicOut)
        .tween('gauge-sweep', () => (t) => {
          applyGaugeFrame(interpPreset(t), interpScore(t));
        });
    }

    // Center tabular integrity score & explicit semantic status label
    g.append('text')
      .attr('y', -18)
      .attr('text-anchor', 'middle')
      .attr('fill', '#f8fafc')
      .attr('font-size', '21px')
      .attr('font-weight', '700')
      .attr('font-family', 'JetBrains Mono, monospace')
      .text(`${structuralIntegrity.scorePct}%`);

    g.append('text')
      .attr('y', -4)
      .attr('text-anchor', 'middle')
      .attr('fill', statusColor)
      .attr('font-size', '9.5px')
      .attr('font-weight', '600')
      .attr('letter-spacing', '0.04em')
      .text(structuralIntegrity.statusLabel);
  }, [structuralIntegrity]);

  // Render D3 Horizontal Complexity Distribution Bar Chart
  useEffect(() => {
    const svgEl = barSvgRef.current;
    if (!svgEl) return;

    const svg = d3.select(svgEl);
    svg.selectAll('*').remove();

    if (visibleModels.length === 0) return;

    const width = 236;
    const rowHeight = 26;
    const margin = { top: 8, right: 34, bottom: 16, left: 78 };
    const innerWidth = width - margin.left - margin.right;
    const innerHeight = Math.max(26, visibleModels.length * rowHeight);
    const height = innerHeight + margin.top + margin.bottom;

    svg.attr('viewBox', `0 0 ${width} ${height}`).attr('height', height);

    const g = svg
      .append('g')
      .attr('transform', `translate(${margin.left},${margin.top})`);

    const x = d3.scaleLinear().domain([0, 100]).range([0, innerWidth]);
    const y = d3
      .scaleBand<string>()
      .domain(visibleModels.map((d) => d.id))
      .range([0, innerHeight])
      .padding(0.28);

    // Subtle vertical reference ticks
    const ticks = [0, 50, 100];
    g.selectAll('.grid-line')
      .data(ticks)
      .enter()
      .append('line')
      .attr('x1', (t) => x(t))
      .attr('x2', (t) => x(t))
      .attr('y1', 0)
      .attr('y2', innerHeight)
      .attr('stroke', '#1e293b')
      .attr('stroke-width', 1)
      .attr('stroke-dasharray', '2,2');

    // Bottom axis labels
    g.selectAll('.tick-label')
      .data(ticks)
      .enter()
      .append('text')
      .attr('x', (t) => x(t))
      .attr('y', innerHeight + 12)
      .attr('text-anchor', (t) =>
        t === 0 ? 'start' : t === 100 ? 'end' : 'middle'
      )
      .attr('fill', '#64748b')
      .attr('font-size', '9px')
      .attr('font-family', 'JetBrains Mono, monospace')
      .text((t) => `${t}`);

    // Track background bars
    const rows = g
      .selectAll('.model-row')
      .data(visibleModels, (d) => (d as ModelComplexityDatum).id)
      .enter()
      .append('g')
      .attr('class', 'model-row')
      .style('cursor', 'pointer')
      .on('click', (_event, d) => {
        onSelectModel(d.id);
      });

    rows
      .append('rect')
      .attr('x', 0)
      .attr('y', (d) => y(d.id) ?? 0)
      .attr('width', innerWidth)
      .attr('height', y.bandwidth())
      .attr('rx', 3)
      .attr('fill', '#0f172a');

    // Value bars (gold for AI-generated, cyan for presets)
    rows
      .append('rect')
      .attr('x', 0)
      .attr('y', (d) => y(d.id) ?? 0)
      .attr('width', (d) => Math.max(4, x(d.score)))
      .attr('height', y.bandwidth())
      .attr('rx', 3)
      .attr('fill', (d) => (d.isAiGenerated ? '#f59e0b' : '#38bdf8'))
      .attr('fill-opacity', (d) => (d.isActive ? 0.95 : 0.62))
      .attr('stroke', (d) => (d.isActive ? '#f8fafc' : 'none'))
      .attr('stroke-width', (d) => (d.isActive ? 1 : 0));

    // Left model labels
    rows
      .append('text')
      .attr('x', -6)
      .attr('y', (d) => (y(d.id) ?? 0) + y.bandwidth() / 2 + 3)
      .attr('text-anchor', 'end')
      .attr('fill', (d) => (d.isActive ? '#f8fafc' : '#94a3b8'))
      .attr('font-size', '9.5px')
      .attr('font-weight', (d) => (d.isActive ? '600' : '400'))
      .text((d) =>
        d.shortName.length > 11 ? `${d.shortName.slice(0, 10)}…` : d.shortName
      );

    // Right numeric complexity score
    rows
      .append('text')
      .attr('x', innerWidth + 5)
      .attr('y', (d) => (y(d.id) ?? 0) + y.bandwidth() / 2 + 3)
      .attr('text-anchor', 'start')
      .attr('fill', (d) => (d.isAiGenerated ? '#fbbf24' : '#7dd3fc'))
      .attr('font-size', '9.5px')
      .attr('font-family', 'JetBrains Mono, monospace')
      .text((d) => `${d.score}`);
  }, [visibleModels, onSelectModel]);

  // Render D3 Active Model Assembly Category Donut Chart
  useEffect(() => {
    const svgEl = donutSvgRef.current;
    if (!svgEl) return;

    const svg = d3.select(svgEl);
    svg.selectAll('*').remove();

    const size = 98;
    const radius = size / 2 - 4;
    svg.attr('viewBox', `0 0 ${size} ${size}`);

    const g = svg
      .append('g')
      .attr('transform', `translate(${size / 2},${size / 2})`);

    const pie = d3
      .pie<CategorySliceDatum>()
      .value((d) => d.count)
      .sort(null)
      .padAngle(0.03);

    const arc = d3
      .arc<d3.PieArcDatum<CategorySliceDatum>>()
      .innerRadius(radius * 0.58)
      .outerRadius(radius)
      .cornerRadius(2);

    const arcs = pie(analytics.activeCategories);

    g.selectAll('path')
      .data(arcs)
      .enter()
      .append('path')
      .attr('d', arc)
      .attr('fill', (d, i) => getCategoryColor(d.data.category, i))
      .attr('fill-opacity', 0.9);

    g.append('text')
      .attr('y', -1)
      .attr('text-anchor', 'middle')
      .attr('fill', '#f8fafc')
      .attr('font-size', '15px')
      .attr('font-weight', '700')
      .attr('font-family', 'JetBrains Mono, monospace')
      .text(`${analytics.summary.activePartCount}`);

    g.append('text')
      .attr('y', 11)
      .attr('text-anchor', 'middle')
      .attr('fill', '#64748b')
      .attr('font-size', '8px')
      .attr('letter-spacing', '0.08em')
      .text('PARTS');
  }, [analytics.activeCategories, analytics.summary.activePartCount]);

  return (
    <div data-testid="analytics-dashboard" className="space-y-3">
      {/* 2x2 Compact KPI Summary */}
      <div className="grid grid-cols-2 gap-1.5">
        <div className="rounded-md bg-slate-900/90 border border-slate-800 px-2.5 py-2">
          <div className="text-[10px] text-slate-400">Models</div>
          <div className="flex items-baseline justify-between mt-0.5">
            <span className="font-mono-tabular text-sm font-semibold text-slate-100">
              {summary.totalModels}
            </span>
            <span className="font-mono-tabular text-[10px] text-amber-300">
              {summary.generatedCount} AI
            </span>
          </div>
        </div>

        <div className="rounded-md bg-slate-900/90 border border-slate-800 px-2.5 py-2">
          <div className="text-[10px] text-slate-400">Avg Complexity</div>
          <div className="flex items-baseline justify-between mt-0.5">
            <span className="font-mono-tabular text-sm font-semibold text-sky-300">
              {summary.avgComplexity}
            </span>
            <span className="font-mono-tabular text-[10px] text-slate-500">
              /100
            </span>
          </div>
        </div>

        <div className="rounded-md bg-slate-900/90 border border-slate-800 px-2.5 py-2">
          <div className="text-[10px] text-slate-400">Fasteners</div>
          <div className="flex items-baseline justify-between mt-0.5">
            <span className="font-mono-tabular text-sm font-semibold text-amber-300">
              {summary.activeFastenerCount}
            </span>
            <span className="font-mono-tabular text-[10px] text-slate-400">
              of {summary.activePartCount}p
            </span>
          </div>
        </div>

        <div className="rounded-md bg-slate-900/90 border border-slate-800 px-2.5 py-2">
          <div className="text-[10px] text-slate-400">Custom Parts</div>
          <div className="flex items-baseline justify-between mt-0.5">
            <span className="font-mono-tabular text-sm font-semibold text-amber-300">
              {structuralIntegrity.customDesignedCount}
            </span>
            <span className="font-mono-tabular text-[10px] text-slate-400">
              of {structuralIntegrity.totalParts}p
            </span>
          </div>
        </div>
      </div>

      {/* D3 Structural Integrity Gauge (Custom-Designed vs. Original Preset Distribution) */}
      <div
        data-testid="structural-integrity-card"
        data-integrity-score={structuralIntegrity.scorePct}
        data-integrity-status={structuralIntegrity.status}
        data-preset-count={structuralIntegrity.originalPresetCount}
        data-custom-count={structuralIntegrity.customDesignedCount}
        data-preset-pct={structuralIntegrity.originalPresetPct}
        data-custom-pct={structuralIntegrity.customDesignedPct}
        className="rounded-md bg-slate-900/80 border border-slate-800 p-2.5 space-y-2"
      >
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-semibold text-slate-200">
            Structural Integrity
          </span>
          <span className="font-mono-tabular text-[10px] text-slate-400">
            {structuralIntegrity.redesignedCount > 0
              ? `${structuralIntegrity.redesignedCount} edited`
              : structuralIntegrity.detachedCount > 0
                ? `${structuralIntegrity.detachedCount} detached`
                : 'Factory spec'}
          </span>
        </div>

        <svg
          ref={gaugeSvgRef}
          data-testid="d3-structural-integrity-gauge"
          role="img"
          aria-label={`Structural integrity ${structuralIntegrity.scorePct} percent, ${structuralIntegrity.originalPresetCount} original preset parts and ${structuralIntegrity.customDesignedCount} custom-designed parts`}
          className="w-full block overflow-visible"
        />

        <div className="flex items-center justify-between text-[10px] pt-1.5 border-t border-slate-800/80">
          <span className="inline-flex items-center gap-1.5 text-slate-300">
            <span className="w-2 h-2 rounded-xs bg-sky-400 inline-block shrink-0" />
            <span>Preset</span>
            <span className="font-mono-tabular text-sky-300">
              {structuralIntegrity.originalPresetCount} ({structuralIntegrity.originalPresetPct}%)
            </span>
          </span>
          <span className="inline-flex items-center gap-1.5 text-slate-300">
            <span className="w-2 h-2 rounded-xs bg-amber-500 inline-block shrink-0" />
            <span>Custom</span>
            <span className="font-mono-tabular text-amber-300">
              {structuralIntegrity.customDesignedCount} ({structuralIntegrity.customDesignedPct}%)
            </span>
          </span>
        </div>

        {structuralIntegrity.modifiedPartNames.length > 0 && (
          <div className="text-[10px] text-slate-400 truncate">
            Redesigned: {structuralIntegrity.modifiedPartNames.join(', ')}
          </div>
        )}
      </div>

      {/* D3 Complexity Distribution Bar Chart */}
      <div className="rounded-md bg-slate-900/80 border border-slate-800 p-2.5 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-semibold text-slate-200">
            Complexity Score
          </span>
          <div className="flex items-center gap-0.5 p-0.5 rounded bg-slate-950 border border-slate-800">
            <button
              type="button"
              onClick={() => setFilterMode('all')}
              className={`px-2 py-0.5 rounded text-[10px] font-medium cursor-pointer ${
                filterMode === 'all'
                  ? 'bg-sky-500 text-slate-950'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              All
            </button>
            <button
              type="button"
              onClick={() => setFilterMode('ai')}
              className={`px-2 py-0.5 rounded text-[10px] font-medium cursor-pointer ${
                filterMode === 'ai'
                  ? 'bg-amber-500 text-slate-950'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              AI ({summary.generatedCount})
            </button>
          </div>
        </div>

        {visibleModels.length === 0 ? (
          <div className="py-4 text-center text-[11px] text-slate-500">
            No AI models yet. Create one in Models.
          </div>
        ) : (
          <svg
            ref={barSvgRef}
            data-testid="d3-complexity-chart"
            role="img"
            aria-label="Model complexity distribution chart"
            className="w-full block overflow-visible"
          />
        )}

        <div className="flex items-center justify-between text-[10px] text-slate-500 pt-1 border-t border-slate-800/80">
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-xs bg-amber-500 inline-block" />
            AI Model
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-xs bg-sky-400 inline-block" />
            Preset
          </span>
          <span>Click bar to load</span>
        </div>
      </div>

      {/* D3 Assembly Breakdown Donut Chart */}
      <div className="rounded-md bg-slate-900/80 border border-slate-800 p-2.5 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-semibold text-slate-200">
            Assembly Breakdown
          </span>
          <span className="font-mono-tabular text-[10px] text-sky-300">
            Explode {summary.explodePct}%
          </span>
        </div>

        <div className="flex items-center gap-2.5">
          <svg
            ref={donutSvgRef}
            data-testid="d3-assembly-donut"
            role="img"
            aria-label="Active assembly category breakdown"
            className="w-[98px] h-[98px] shrink-0"
          />
          <div className="flex-1 min-w-0 space-y-1">
            {analytics.activeCategories.map((slice, idx) => (
              <div
                key={slice.category}
                className="flex items-center justify-between gap-1.5 text-[10px]"
              >
                <span className="inline-flex items-center gap-1.5 min-w-0 text-slate-300">
                  <span
                    className="w-2 h-2 rounded-xs shrink-0"
                    style={{
                      backgroundColor: getCategoryColor(slice.category, idx),
                    }}
                  />
                  <span className="truncate">{slice.category}</span>
                </span>
                <span className="font-mono-tabular text-slate-400 shrink-0">
                  {slice.count}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Tier Distribution Footer */}
      <div className="grid grid-cols-4 gap-1">
        {analytics.tierBuckets.map((bucket) => (
          <div
            key={bucket.tier}
            className="rounded bg-slate-900/90 border border-slate-800 py-1.5 text-center"
          >
            <div className="font-mono-tabular text-xs font-semibold text-slate-100">
              {bucket.count}
            </div>
            <div className="text-[9px] text-slate-400">{bucket.label}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
