import { useEffect, useMemo, useRef, useState } from 'react';
import { BookOpen, Mic, MicOff, Play, Search, X } from 'lucide-react';
import type { LiveVoiceStatus, VoiceToolCommand } from '../types/hololab';
import {
  VOICE_COMMAND_CATALOG,
  VOICE_COMMAND_CATEGORIES,
  filterVoiceCommands,
  groupVoiceCommandsByCategory,
  type VoiceCommandCategory,
} from '../utils/voiceCommandReferenceLogic';
import { useDraggablePopup } from './useDraggablePopup';

interface VoiceCommandReferenceModalProps {
  open: boolean;
  voiceStatus: LiveVoiceStatus;
  onClose: () => void;
  onToggleVoice: () => void;
  onTryCommand: (command: VoiceToolCommand) => void;
}

type CategoryFilter = 'All' | VoiceCommandCategory;

const FILTER_TABS: readonly { id: CategoryFilter; label: string }[] = [
  { id: 'All', label: 'All' },
  { id: 'Model Creation', label: 'Creation' },
  { id: 'Part Modification', label: 'Parts' },
  { id: 'Lab Control', label: 'Lab Control' },
];

export function VoiceCommandReferenceModal({
  open,
  voiceStatus,
  onClose,
  onToggleVoice,
  onTryCommand,
}: VoiceCommandReferenceModalProps) {
  const { containerRef, DragHandleBar } = useDraggablePopup<HTMLDivElement>('voice-reference');
  const [selectedCategory, setSelectedCategory] =
    useState<CategoryFilter>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [lastTriedId, setLastTriedId] = useState<string | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!open) return;
    closeButtonRef.current?.focus();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const filteredCommands = useMemo(
    () =>
      filterVoiceCommands(VOICE_COMMAND_CATALOG, {
        category: selectedCategory,
        query: searchQuery,
      }),
    [selectedCategory, searchQuery]
  );

  const groupedCommands = useMemo(
    () => groupVoiceCommandsByCategory(filteredCommands),
    [filteredCommands]
  );

  const isVoiceConnected = voiceStatus === 'connected';

  const handleTry = (id: string, command: VoiceToolCommand) => {
    onTryCommand(command);
    setLastTriedId(id);
    window.setTimeout(() => {
      setLastTriedId((cur) => (cur === id ? null : cur));
    }, 1200);
  };

  return (
    <div
      aria-hidden={!open}
      className={`fixed inset-0 z-50 flex justify-end transition-all duration-200 ${
        open
          ? 'visible opacity-100 pointer-events-auto'
          : 'invisible opacity-0 pointer-events-none'
      }`}
    >
      {/* Click-outside Scrim (solid rgba, zero backdrop-filter over WebGL) */}
      <div
        onClick={onClose}
        className="fixed inset-0 bg-slate-950/60"
        aria-hidden="true"
      />

      {/* Slide-in Drawer Panel */}
      <div
        ref={containerRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="voice-command-ref-title"
        data-testid="voice-command-modal"
        data-open={String(open)}
        className={`relative z-10 h-full w-full max-w-[420px] flex flex-col bg-[#071020] border-l border-sky-400/30 shadow-2xl transform transition-transform duration-200 ease-out motion-reduce:transition-none ${
          open ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        <DragHandleBar label="Drag Voice Command Reference" />
        {/* Drawer Header */}
        <div className="flex items-center justify-between gap-3 px-4 py-3.5 border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <BookOpen className="w-4 h-4 text-sky-400 shrink-0" aria-hidden="true" />
            <div className="min-w-0">
              <h2
                id="voice-command-ref-title"
                className="font-display text-sm font-semibold text-slate-100 truncate"
              >
                Voice Command Reference
              </h2>
              <p className="text-[11px] text-slate-400 truncate">
                Tamil &amp; English · Gemini Live Voice
              </p>
            </div>
          </div>

          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="Close Voice Command Reference"
            className="p-1.5 rounded text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Search & Category Filter Bar */}
        <div className="px-4 pt-3 pb-2.5 space-y-2.5 border-b border-slate-800/80 shrink-0">
          <div className="relative">
            <Search
              className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label="Search voice commands"
              placeholder="Search Tamil, Tanglish, or English..."
              className="w-full bg-slate-950 border border-slate-700 rounded-md pl-8 pr-8 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-sky-400"
            />
            {searchQuery.length > 0 && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="p-1 rounded text-slate-400 hover:text-slate-100 absolute right-1.5 top-1/2 -translate-y-1/2 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            )}
          </div>

          <div
            role="tablist"
            aria-label="Voice command categories"
            className="grid grid-cols-4 gap-1 p-1 rounded-md bg-slate-900 border border-slate-800"
          >
            {FILTER_TABS.map((tab) => {
              const active = selectedCategory === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedCategory(tab.id)}
                  className={`py-1.5 px-1.5 rounded text-[11px] font-medium transition-colors whitespace-nowrap truncate cursor-pointer ${
                    active
                      ? 'bg-sky-500 text-slate-950 font-semibold'
                      : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Scrollable Categorized Commands List */}
        <div
          data-testid="voice-command-list"
          className="flex-1 overflow-y-auto dock-scroll px-4 py-3 space-y-4"
        >
          {groupedCommands.length === 0 ? (
            <div className="py-10 text-center space-y-2">
              <div className="text-xs text-slate-300">
                No matching voice commands.
              </div>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedCategory('All');
                }}
                className="px-3 py-1.5 rounded-md text-xs font-medium bg-slate-900 border border-slate-700 text-sky-300 hover:border-sky-400/60 cursor-pointer"
              >
                Reset Filter
              </button>
            </div>
          ) : (
            groupedCommands.map((group) => (
              <section
                key={group.category}
                aria-label={group.category}
                className="space-y-2"
              >
                <div className="flex items-center justify-between border-b border-slate-800/80 pb-1">
                  <h3 className="text-xs font-semibold text-sky-300">
                    {group.category}
                  </h3>
                  <span className="font-mono-tabular text-[10px] text-slate-500">
                    {group.items.length}{' '}
                    {group.items.length === 1 ? 'command' : 'commands'}
                  </span>
                </div>

                <div className="space-y-2">
                  {group.items.map((item) => {
                    const justRan = lastTriedId === item.id;
                    return (
                      <div
                        key={item.id}
                        data-testid={`voice-cmd-${item.id}`}
                        className="rounded-md bg-slate-900/85 border border-slate-800 px-3 py-2.5 space-y-1.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-slate-200">
                              {item.title}
                            </div>
                            <div className="mt-0.5 text-[13px] font-medium text-amber-200 leading-snug">
                              &ldquo;{item.tamilPhrase}&rdquo;
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => handleTry(item.id, item.sampleCommand)}
                            aria-label={`Try ${item.title}`}
                            className={`inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-semibold border transition-colors shrink-0 cursor-pointer ${
                              justRan
                                ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
                                : 'bg-slate-950 border-slate-700 text-sky-300 hover:border-sky-400 hover:bg-sky-500/15'
                            }`}
                          >
                            <Play className="w-2.5 h-2.5" aria-hidden="true" />
                            <span>{justRan ? 'Ran' : 'Try'}</span>
                          </button>
                        </div>

                        <div className="font-mono-tabular text-[11px] text-sky-300/90 leading-snug">
                          {item.transliteration}
                        </div>

                        <div className="text-[11px] text-slate-400 leading-snug">
                          {item.englishPhrase}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            ))
          )}
        </div>

        {/* Drawer Footer: Live Voice Toggle + Category Count Summary */}
        <div className="px-4 py-3 border-t border-slate-800 flex items-center justify-between gap-3 shrink-0 bg-[#050c19]">
          <span className="font-mono-tabular text-[11px] text-slate-400">
            {filteredCommands.length === VOICE_COMMAND_CATALOG.length
              ? `${VOICE_COMMAND_CATEGORIES.length} categories · ${VOICE_COMMAND_CATALOG.length} commands`
              : `${filteredCommands.length} of ${VOICE_COMMAND_CATALOG.length} commands`}
          </span>

          <button
            type="button"
            onClick={onToggleVoice}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              isVoiceConnected
                ? 'bg-amber-500 text-slate-950 hover:bg-amber-400'
                : 'bg-sky-500 text-slate-950 hover:bg-sky-400'
            }`}
          >
            {isVoiceConnected ? (
              <>
                <MicOff className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Stop Live Voice</span>
              </>
            ) : (
              <>
                <Mic className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Start Live Voice</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
