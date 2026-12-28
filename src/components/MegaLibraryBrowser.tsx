import React, { useMemo, useState } from 'react';
import { Code2, Download, Play, Search, Sparkles } from 'lucide-react';
import {
  MEGA_ANIMATIONS_CATALOG,
  MEGA_COLORS_CATALOG,
  MEGA_ECE_CATALOG,
  MEGA_ELEMENTS_CATALOG,
  MEGA_OBJECTS_CATALOG,
  MEGA_PCB_PARTS_CATALOG,
  MEGA_SOCIAL_CATALOG,
  blendTwoHexColors,
  buildAiPcbBoard,
  type AiPcbBuildOutput,
  type MegaAnimationPreset,
  type MegaCatalogItem,
  type MegaColorSwatch,
} from '../utils/megaStudioCatalogs';
import { resolveRealHardwareImageUrl } from '../utils/eceRealAssets';
import { UniqueElementGlyph } from './UniqueElementGlyph';

export type MegaBrowserMode =
  | 'elements'
  | 'pcb'
  | 'ece'
  | 'social'
  | 'objects'
  | 'colors'
  | 'animations';

export interface MegaLibraryBrowserProps {
  mode: MegaBrowserMode;
  onSpawnItem: (item: MegaCatalogItem) => void;
  onApplyColor: (hex: string, label: string) => void;
  onApplyColorMerge: (hexA: string, hexB: string, ratio: number, label: string) => void;
  onApplyAnimation: (preset: MegaAnimationPreset) => void;
  onRunCodeBuild: (code: string) => void;
  onOpenFileImport?: () => void;
  onRunNotice?: (msg: string) => void;
}

const PAGE_SIZE = 36;

export const MegaLibraryBrowser: React.FC<MegaLibraryBrowserProps> = ({
  mode,
  onSpawnItem,
  onApplyColor,
  onApplyColorMerge,
  onApplyAnimation,
  onRunCodeBuild,
  onOpenFileImport,
  onRunNotice,
}) => {
  const [query, setQuery] = useState('');
  const [activeCat, setActiveCat] = useState('All');
  const [limit, setLimit] = useState(PAGE_SIZE);
  const [codeOpen, setCodeOpen] = useState(false);
  const [codeDraft, setCodeDraft] = useState(
    mode === 'pcb'
      ? 'pcb 100x70\nesp32\nwire #22c55e\nled #ef4444'
      : mode === 'ece'
        ? 'esp32\nbreadboard\nwire #ef4444\nfan #38bdf8'
        : mode === 'colors'
          ? 'merge #ef4444 #22c55e'
          : mode === 'animations'
            ? 'animate spinY'
            : 'box 1.2x0.8x0.5 #38bdf8\nwire #22c55e'
  );

  // Dual-color merge blender state (used in colors mode)
  const [mergeA, setMergeA] = useState('#ef4444');
  const [mergeB, setMergeB] = useState('#22c55e');
  const [mergeRatio, setMergeRatio] = useState(0.5);

  const mergedHex = useMemo(
    () => blendTwoHexColors(mergeA, mergeB, mergeRatio),
    [mergeA, mergeB, mergeRatio]
  );

  // Compute dataset & categories
  const itemDataset = useMemo(() => {
    switch (mode) {
      case 'pcb': return MEGA_PCB_PARTS_CATALOG;
      case 'ece': return MEGA_ECE_CATALOG;
      case 'social': return MEGA_SOCIAL_CATALOG;
      case 'objects': return MEGA_OBJECTS_CATALOG;
      case 'elements':
      default: return MEGA_ELEMENTS_CATALOG;
    }
  }, [mode]);

  const categories = useMemo(() => {
    const set = new Set<string>(['All']);
    if (mode === 'colors') {
      set.add('Merge');
      MEGA_COLORS_CATALOG.forEach((c) => set.add(c.family));
    } else if (mode === 'animations') {
      MEGA_ANIMATIONS_CATALOG.forEach((a) => set.add(a.category));
    } else {
      itemDataset.forEach((it) => set.add(it.category));
    }
    return Array.from(set).slice(0, 10);
  }, [mode, itemDataset]);

  const filteredItems = useMemo(() => {
    if (mode === 'colors' || mode === 'animations') return [];
    const q = query.trim().toLowerCase();
    return itemDataset.filter((it) => {
      if (activeCat !== 'All' && it.category !== activeCat) return false;
      if (!q) return true;
      return it.name.toLowerCase().includes(q) || it.category.toLowerCase().includes(q) || (it.spec?.toLowerCase().includes(q) ?? false);
    });
  }, [mode, itemDataset, query, activeCat]);

  const filteredColors = useMemo(() => {
    if (mode !== 'colors') return [];
    const q = query.trim().toLowerCase();
    return MEGA_COLORS_CATALOG.filter((c) => {
      if (activeCat !== 'All' && c.family !== activeCat) return false;
      if (!q) return true;
      return c.name.toLowerCase().includes(q) || c.family.toLowerCase().includes(q) || c.hex.toLowerCase().includes(q);
    });
  }, [mode, query, activeCat]);

  const filteredAnims = useMemo(() => {
    if (mode !== 'animations') return [];
    const q = query.trim().toLowerCase();
    return MEGA_ANIMATIONS_CATALOG.filter((a) => {
      if (activeCat !== 'All' && a.category !== activeCat) return false;
      if (!q) return true;
      return a.name.toLowerCase().includes(q) || a.category.toLowerCase().includes(q);
    });
  }, [mode, query, activeCat]);

  const totalCount =
    mode === 'colors'
      ? MEGA_COLORS_CATALOG.length
      : mode === 'animations'
        ? MEGA_ANIMATIONS_CATALOG.length
        : itemDataset.length;

  const filteredCount =
    mode === 'colors'
      ? filteredColors.length
      : mode === 'animations'
        ? filteredAnims.length
        : filteredItems.length;

  const labelTitle =
    mode === 'elements' ? 'Elements'
    : mode === 'pcb' ? 'PCB Parts'
    : mode === 'ece' ? 'ECE Components'
    : mode === 'social' ? 'Social Icons'
    : mode === 'objects' ? 'Photos & Fans'
    : mode === 'colors' ? 'Colors & Merges'
    : 'Animations & FX';

  return (
    <div data-testid={`mega-browser-${mode}`} className="space-y-2.5 pt-2 border-t border-[#22273a]">
      {/* Header + Code Input Toggle */}
      <div className="flex items-center justify-between gap-2">
        <div className="text-[10.5px] font-semibold uppercase tracking-wider text-sky-300 truncate">
          {labelTitle} ({totalCount}+)
        </div>
        <div className="flex items-center gap-1 shrink-0">
          {(mode === 'pcb' || mode === 'ece') && onOpenFileImport && (
            <button
              type="button"
              onClick={onOpenFileImport}
              title="Import Open-Source KiCad / GLB / JSON Component"
              className="h-6 px-1.5 rounded bg-[#181d2e] border border-[#2a314a] hover:border-emerald-400/60 text-[9.5px] text-emerald-200 inline-flex items-center gap-1 cursor-pointer"
            >
              <Download className="w-2.5 h-2.5" /> Import
            </button>
          )}
          <button
            type="button"
            data-testid={`mega-code-toggle-${mode}`}
            onClick={() => setCodeOpen((v) => !v)}
            className={`h-6 px-1.5 rounded border text-[9.5px] inline-flex items-center gap-1 cursor-pointer ${
              codeOpen
                ? 'bg-[#7c3aed]/25 border-[#7c3aed]/60 text-[#ddd6fe]'
                : 'bg-[#181d2e] border-[#2a314a] text-slate-300 hover:text-white'
            }`}
          >
            <Code2 className="w-2.5 h-2.5" /> Code
          </button>
        </div>
      </div>

      {/* Inline Coding Input Builder (available in EVERY builder!) */}
      {codeOpen && (
        <div
          data-testid={`mega-code-box-${mode}`}
          className="p-2 rounded-lg bg-[#0d1019] border border-[#7c3aed]/45 space-y-1.5"
        >
          <div className="text-[9.5px] text-slate-400">
            Code / DSL input (e.g. <code className="text-sky-300">esp32</code>, <code className="text-sky-300">wire #22c55e</code>, <code className="text-sky-300">box 1x1x1 #ef4444</code>)
          </div>
          <textarea
            rows={3}
            value={codeDraft}
            onChange={(e) => setCodeDraft(e.target.value)}
            className="w-full rounded bg-[#141826] border border-[#262c42] px-2 py-1.5 font-mono text-[10px] text-slate-100 focus:outline-none focus:border-violet-500 resize-none"
          />
          <button
            type="button"
            data-testid={`mega-code-run-${mode}`}
            onClick={() => onRunCodeBuild(codeDraft)}
            className="w-full h-7 rounded-md bg-[#7c3aed] hover:bg-[#6d28d9] text-white text-[10.5px] font-semibold inline-flex items-center justify-center gap-1 cursor-pointer"
          >
            <Play className="w-3 h-3" /> Run Code &amp; Add to 3D
          </button>
        </div>
      )}

      {/* Dual-Color Merge Blender inside Colors mode */}
      {mode === 'colors' && (
        <div className="p-2 rounded-lg bg-[#141826] border border-[#262c42] space-y-1.5">
          <div className="flex items-center justify-between text-[10px] font-medium text-slate-200">
            <span>Merge Two Colors</span>
            <button
              type="button"
              data-testid="mega-merge-red-green-btn"
              onClick={() => {
                setMergeA('#ef4444');
                setMergeB('#22c55e');
                setMergeRatio(0.5);
                onApplyColorMerge('#ef4444', '#22c55e', 0.5, 'Red + Green Merge');
              }}
              className="px-1.5 py-0.5 rounded bg-gradient-to-r from-red-500 to-green-500 text-[9px] font-bold text-white cursor-pointer"
            >
              Red + Green
            </button>
          </div>
          <div className="flex items-center gap-2">
            <input type="color" aria-label="Merge Color A" value={mergeA} onChange={(e) => setMergeA(e.target.value)} className="w-8 h-6 rounded border-0 bg-transparent cursor-pointer" />
            <div
              className="flex-1 h-5 rounded border border-white/20"
              style={{ background: `linear-gradient(90deg, ${mergeA}, ${mergedHex}, ${mergeB})` }}
            />
            <input type="color" aria-label="Merge Color B" value={mergeB} onChange={(e) => setMergeB(e.target.value)} className="w-8 h-6 rounded border-0 bg-transparent cursor-pointer" />
          </div>
          <div className="flex items-center gap-2">
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={mergeRatio}
              onChange={(e) => setMergeRatio(parseFloat(e.target.value))}
              className="flex-1 accent-violet-500 cursor-pointer"
            />
            <button
              type="button"
              data-testid="mega-apply-merge-btn"
              onClick={() => onApplyColorMerge(mergeA, mergeB, mergeRatio, `Merge ${mergeA}+${mergeB}`)}
              className="h-6 px-2 rounded bg-violet-600 hover:bg-violet-500 text-white text-[9.5px] font-semibold cursor-pointer"
            >
              Apply
            </button>
          </div>
        </div>
      )}

      {/* Search Bar */}
      <div className="relative">
        <Search className="w-3 h-3 text-slate-400 absolute left-2 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          data-testid={`mega-search-${mode}`}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setLimit(PAGE_SIZE);
          }}
          placeholder={`Search ${totalCount}+ ${labelTitle.toLowerCase()}…`}
          className="w-full h-7 pl-6 pr-2 rounded-md bg-[#161a29] border border-[#252b40] text-[10.5px] text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-sky-400/70"
        />
      </div>

      {/* Category Filter Row */}
      <div className="flex items-center gap-1 overflow-x-auto dock-scroll pb-1">
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => {
              setActiveCat(cat);
              setLimit(PAGE_SIZE);
            }}
            className={`px-2 py-0.5 rounded text-[9.5px] font-medium whitespace-nowrap shrink-0 cursor-pointer ${
              activeCat === cat
                ? 'bg-[#7c3aed] text-white'
                : 'bg-[#161a29] text-slate-400 hover:text-slate-100 border border-[#252b40]'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* ===== COLORS & MERGES GRID ===== */}
      {mode === 'colors' && (
        <div className="grid grid-cols-6 gap-1">
          {filteredColors.slice(0, limit).map((col: MegaColorSwatch) => (
            <button
              key={col.id}
              type="button"
              draggable
              onDragStart={(e) => {
                e.dataTransfer.setData('application/x-mega-color', JSON.stringify(col));
                e.dataTransfer.effectAllowed = 'copy';
              }}
              title={`${col.name}${col.isMerge && col.hexB ? ` (${col.hex} → ${col.hexB})` : ` (${col.hex})`}`}
              onClick={() =>
                col.isMerge && col.hexB
                  ? onApplyColorMerge(col.hex, col.hexB, 0.5, col.name)
                  : onApplyColor(col.hex, col.name)
              }
              style={{
                background: col.isMerge && col.hexB
                  ? `linear-gradient(135deg, ${col.hex} 0%, ${col.hexB} 100%)`
                  : col.hex,
              }}
              className="h-7 rounded border border-white/20 hover:scale-110 transition-transform cursor-grab active:cursor-grabbing"
            />
          ))}
        </div>
      )}

      {/* ===== ANIMATIONS & EFFECTS GRID ===== */}
      {mode === 'animations' && (
        <div className="grid grid-cols-2 gap-1.5">
          {filteredAnims.slice(0, limit).map((an: MegaAnimationPreset) => (
            <button
              key={an.id}
              type="button"
              draggable
              onDragStart={(e) => {
                e.dataTransfer.setData('application/x-mega-anim', JSON.stringify(an));
                e.dataTransfer.effectAllowed = 'copy';
              }}
              onClick={() => onApplyAnimation(an)}
              title={`Drag or click to apply: ${an.name}`}
              className="p-1.5 rounded-lg bg-[#161a29] border border-[#252b40] hover:border-violet-400/70 text-left flex flex-col gap-0.5 cursor-grab active:cursor-grabbing"
            >
              <div className="text-[9.5px] font-medium text-slate-100 truncate">{an.name}</div>
              <div className="flex items-center justify-between text-[8.5px] font-mono-tabular text-sky-300">
                <span>{an.category}</span>
                <span>{an.badge}</span>
              </div>
            </button>
          ))}
        </div>
      )}

      {/* ===== 3D ITEMS / PCB PARTS / ECE / OBJECTS & FANS GRID ===== */}
      {mode !== 'colors' && mode !== 'animations' && (
        <div className="grid grid-cols-3 gap-1.5">
          {filteredItems.slice(0, limit).map((item: MegaCatalogItem) => {
            const realPhotoUrl = resolveRealHardwareImageUrl(item.imageKey);
            return (
              <button
                key={item.id}
                type="button"
                draggable
                data-testid={`mega-item-${item.id}`}
                onDragStart={(e) => {
                  const json = JSON.stringify(item);
                  e.dataTransfer.setData('application/x-mega-item', json);
                  // External drag-out payloads so text/JSON/HTML can be dragged into external apps
                  e.dataTransfer.setData('application/json', json);
                  e.dataTransfer.setData('text/plain', `${item.name} (${item.category}) — ${item.shape} ${item.color}`);
                  e.dataTransfer.setData('text/html', `<span><strong>${item.name}</strong> — ${item.description}</span>`);
                  e.dataTransfer.effectAllowed = 'copy';
                  onRunNotice?.(`Drag onto 3D viewport or outside app: ${item.name}.`);
                }}
                onClick={() => onSpawnItem(item)}
                title={`${item.name} — ${item.description}`}
                className="px-1 py-1.5 rounded-lg border border-[#252b40] bg-[#161a29] hover:border-sky-400/70 hover:bg-[#1b2236] flex flex-col items-center justify-center gap-1 cursor-grab active:cursor-grabbing"
              >
                <div className="w-11 h-11 rounded-md overflow-hidden bg-[#121625] border border-white/10 flex items-center justify-center">
                  {realPhotoUrl ? (
                    <img
                      src={realPhotoUrl}
                      alt={item.name}
                      draggable={false}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <UniqueElementGlyph
                      id={item.id}
                      seed={item.seed ?? 1}
                      category={item.category}
                      color={item.color}
                      colorB={item.colorB}
                      shape={item.shape}
                      monogram={item.monogram}
                      mode={mode === 'social' ? 'social' : 'element'}
                      size={32}
                    />
                  )}
                </div>
                <span className="w-full text-center text-[8.5px] font-medium text-slate-200 leading-tight line-clamp-2">
                  {item.name}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Show More Pagination */}
      {filteredCount > limit && (
        <button
          type="button"
          onClick={() => setLimit((prev) => prev + 48)}
          className="w-full h-7 rounded-md bg-[#181d2e] border border-[#2a314a] hover:border-sky-400/60 text-[10px] font-medium text-sky-200 cursor-pointer"
        >
          Show more ({filteredCount - limit} remaining of {filteredCount})
        </button>
      )}
    </div>
  );
};

export interface AiPcbBuilderWidgetProps {
  onBuildPcb: (built: AiPcbBuildOutput) => void;
}

export const AiPcbBuilderWidget: React.FC<AiPcbBuilderWidgetProps> = ({ onBuildPcb }) => {
  const [prompt, setPrompt] = useState('ESP32 smart fan controller PCB with OLED and breadboard');
  const [lastNetlist, setLastNetlist] = useState('');

  const runBuild = (p: string) => {
    const clean = p.trim();
    if (!clean) return;
    const out = buildAiPcbBoard(clean);
    setLastNetlist(out.netlistCode);
    onBuildPcb(out);
  };

  return (
    <div
      data-testid="ai-pcb-builder-widget"
      className="p-2.5 rounded-lg bg-[#0d1019] border border-emerald-500/40 space-y-2"
    >
      <div className="flex items-center gap-1.5 text-[10.5px] font-semibold text-emerald-300">
        <Sparkles className="w-3.5 h-3.5" />
        <span>AI PCB Board Builder</span>
      </div>
      <textarea
        rows={2}
        data-testid="ai-pcb-prompt-input"
        value={prompt}
        onChange={(e) => setPrompt(e.target.value)}
        placeholder="e.g. Raspberry Pi 5 fan & relay PCB with sensor"
        className="w-full rounded bg-[#141826] border border-[#262c42] px-2 py-1.5 text-[10.5px] text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-emerald-400 resize-none"
      />
      <div className="flex flex-wrap gap-1">
        {[
          'ESP32 Fan + OLED PCB',
          'Raspberry Pi 5 Sensor PCB',
          'Arduino Relay + Breadboard',
        ].map((chip) => (
          <button
            key={chip}
            type="button"
            onClick={() => {
              setPrompt(chip);
              runBuild(chip);
            }}
            className="px-1.5 py-0.5 rounded bg-[#161a29] border border-[#252b40] hover:border-emerald-400/50 text-[9px] text-slate-300 cursor-pointer"
          >
            {chip}
          </button>
        ))}
      </div>
      <button
        type="button"
        data-testid="ai-pcb-build-btn"
        onClick={() => runBuild(prompt)}
        className="w-full h-7 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white text-[10.5px] font-semibold cursor-pointer"
      >
        Build 3D PCB Board with AI
      </button>
      {lastNetlist && (
        <pre className="max-h-24 overflow-y-auto dock-scroll rounded bg-[#090c14] border border-[#22273a] p-1.5 font-mono text-[8.5px] text-emerald-200 whitespace-pre-wrap">
          {lastNetlist}
        </pre>
      )}
    </div>
  );
};
