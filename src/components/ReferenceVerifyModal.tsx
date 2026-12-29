import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  Globe,
  Loader2,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import {
  IRON_MAN_MARK_VI_ASSET_URL,
  type ReferenceVerifyPayload,
} from '../utils/rigAndPipelineLogic';

export interface ReferenceVerifyModalProps {
  open: boolean;
  initialQuery?: string;
  onClose: () => void;
  onConfirmSpawn: (payload: ReferenceVerifyPayload) => void;
}

const QUICK_REFERENCE_CHIPS = [
  'car tire',
  'Iron Man Mark VI',
  'Arduino Uno PCB',
  'quadcopter drone',
  'sports wheel rim',
];

export const ReferenceVerifyModal: React.FC<ReferenceVerifyModalProps> = ({
  open,
  initialQuery = 'car tire',
  onClose,
  onConfirmSpawn,
}) => {
  const [query, setQuery] = useState<string>(initialQuery);
  const [loading, setLoading] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<ReferenceVerifyPayload | null>(null);

  const runSearch = async (q: string) => {
    const clean = q.trim();
    if (!clean) return;
    setLoading(true);
    setErrorMsg(null);
    setResult(null);

    try {
      const resp = await fetch('/api/reference-search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: clean }),
      });
      const payload = (await resp.json()) as ReferenceVerifyPayload & { error?: string };
      if (!resp.ok) {
        throw new Error(payload.error || 'Google Search verification failed.');
      }
      setResult(payload);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to reach reference search API.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open) {
      setQuery(initialQuery || 'car tire');
      void runSearch(initialQuery || 'car tire');
    }
  }, [open, initialQuery]);

  if (!open) return null;

  const isIronMan = /iron\s*man|mark\s*(vi|6)/i.test(result?.name || query);

  return (
    <div
      data-testid="reference-verify-modal"
      className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-[760px] max-h-[88vh] flex flex-col rounded-xl bg-[#0e111a] border border-[#2c344f] shadow-[0_32px_80px_rgba(0,0,0,0.82)] overflow-hidden text-slate-100">
        {/* Header */}
        <header className="px-4 py-3 bg-[#121625] border-b border-[#22273a] flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-sky-500/20 border border-sky-400/50 flex items-center justify-center shrink-0">
              <Globe className="w-4 h-4 text-sky-300" />
            </div>
            <div className="min-w-0">
              <h2 className="text-[14px] font-semibold text-white truncate">
                Google Search Reference Verification
              </h2>
              <p className="text-[11px] text-slate-400 truncate">
                Verify real-world product structure &amp; sources before confirming your 3D model
              </p>
            </div>
          </div>
          <button
            type="button"
            data-testid="reference-verify-close-btn"
            onClick={onClose}
            className="w-8 h-8 rounded-lg hover:bg-white/[0.08] text-slate-400 hover:text-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </header>

        {/* Search Input */}
        <div className="p-4 border-b border-[#22273a] space-y-2.5 shrink-0">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void runSearch(query);
            }}
            className="flex items-center gap-2"
          >
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                data-testid="reference-verify-input"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder='Search real object (e.g. "car tire", "Iron Man Mark VI")'
                className="w-full h-9 rounded-lg bg-[#141826] border border-[#2a314a] pl-9 pr-3 text-[12.5px] text-white focus:outline-none focus:border-sky-400"
              />
            </div>
            <button
              type="submit"
              data-testid="reference-verify-search-btn"
              disabled={loading}
              className="h-9 px-4 rounded-lg bg-[#7c3aed] hover:bg-[#6d28d9] disabled:opacity-60 text-white text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Search className="w-3.5 h-3.5" />}
              Verify
            </button>
          </form>

          <div className="flex flex-wrap gap-1.5">
            {QUICK_REFERENCE_CHIPS.map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() => {
                  setQuery(chip);
                  void runSearch(chip);
                }}
                className="px-2.5 py-1 rounded-md bg-[#161a29] hover:bg-[#1e253b] border border-[#252b40] text-[10.5px] text-slate-300 cursor-pointer"
              >
                {chip}
              </button>
            ))}
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {loading && (
            <div className="py-12 flex flex-col items-center justify-center gap-2 text-slate-300">
              <Loader2 className="w-6 h-6 animate-spin text-sky-400" />
              <span className="text-[12.5px]">Searching Google &amp; verifying 3D proportions...</span>
            </div>
          )}

          {!loading && errorMsg && (
            <div className="rounded-xl bg-rose-500/15 border border-rose-400/50 p-4 text-[12px] text-rose-200 space-y-2">
              <div className="font-semibold">Reference lookup error</div>
              <div>{errorMsg}</div>
              <button
                type="button"
                onClick={() => {
                  const fallbackArch = /iron\s*man|mark\s*(vi|6)/i.test(query)
                    ? 'iron_man'
                    : /tire|tyre|wheel/i.test(query)
                      ? 'tire'
                      : 'object';
                  onConfirmSpawn({
                    query,
                    name: query,
                    summary: 'Spawned using built-in structural template.',
                    proportions: 'Standard 1:1',
                    recommendedArchetype: fallbackArch,
                    parts: [],
                    colors: [],
                    materials: [],
                    sources: [],
                  });
                  onClose();
                }}
                className="h-8 px-3 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-100 text-[11px] font-medium cursor-pointer"
              >
                Create 3D Template Directly
              </button>
            </div>
          )}

          {!loading && result && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5">
                {isIronMan && (
                  <div className="sm:col-span-4 rounded-xl bg-[#07090f] border border-[#252d47] overflow-hidden flex items-center justify-center">
                    <img
                      src={IRON_MAN_MARK_VI_ASSET_URL}
                      alt="Iron Man Mark VI Reference"
                      className="w-full max-h-[220px] object-contain"
                    />
                  </div>
                )}
                <div className={`${isIronMan ? 'sm:col-span-8' : 'sm:col-span-12'} p-3.5 rounded-xl bg-[#111524] border border-[#222940] space-y-2`}>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-[15px] font-semibold text-white">{result.name}</div>
                      <div className="text-[11px] text-sky-300 font-mono mt-0.5">
                        {result.proportions} · Archetype: {result.recommendedArchetype}
                      </div>
                    </div>
                    <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                  </div>
                  <p className="text-[12px] text-slate-300 leading-relaxed">{result.summary}</p>
                  {result.colors.length > 0 && (
                    <div className="flex items-center gap-2 pt-1">
                      <span className="text-[10.5px] text-slate-400">Palette:</span>
                      {result.colors.map((hex) => (
                        <span
                          key={hex}
                          title={hex}
                          className="w-5 h-5 rounded border border-white/25 inline-block"
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Structural Parts & Materials */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3 rounded-xl bg-[#111524] border border-[#222940] space-y-2">
                  <div className="text-[11px] font-semibold uppercase text-slate-300">
                    Verified Sub-Parts
                  </div>
                  <ul className="space-y-1 text-[11.5px] text-slate-200 list-disc list-inside">
                    {result.parts.map((part) => (
                      <li key={part}>{part}</li>
                    ))}
                  </ul>
                </div>
                <div className="p-3 rounded-xl bg-[#111524] border border-[#222940] space-y-2">
                  <div className="text-[11px] font-semibold uppercase text-slate-300">
                    Surface Materials
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {result.materials.map((mat) => (
                      <span
                        key={mat}
                        className="px-2 py-1 rounded bg-[#181e33] border border-[#2a3352] text-[11px] text-slate-200"
                      >
                        {mat}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Google Search Grounded Source Links */}
              {result.sources.length > 0 && (
                <div className="p-3 rounded-xl bg-[#111524] border border-[#222940] space-y-2">
                  <div className="text-[11px] font-semibold uppercase text-sky-300">
                    Google Search Reference Sources ({result.sources.length})
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {result.sources.map((src) => (
                      <a
                        key={src.url}
                        href={src.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-2.5 py-1 rounded-lg bg-[#161c30] hover:bg-[#1f2845] border border-sky-400/35 text-[11px] text-sky-200 inline-flex items-center gap-1"
                      >
                        <span className="max-w-[200px] truncate">{src.title}</span>
                        <ExternalLink className="w-3 h-3 shrink-0" />
                      </a>
                    ))}
                  </div>
                </div>
              )}

              {/* Actions */}
              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => void runSearch(query)}
                  className="h-9 px-3.5 rounded-lg bg-[#161a29] hover:bg-[#1f263c] border border-[#2b3450] text-[12px] font-medium text-slate-200 cursor-pointer"
                >
                  Re-Search
                </button>
                <button
                  type="button"
                  data-testid="reference-verify-confirm-btn"
                  onClick={() => {
                    onConfirmSpawn(result);
                    onClose();
                  }}
                  className="h-9 px-4 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[12.5px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Sparkles className="w-4 h-4" />
                  Confirm Match &amp; Create 3D
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
