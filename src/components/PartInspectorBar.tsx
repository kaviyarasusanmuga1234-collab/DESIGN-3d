import { Camera, MoveUpRight, RotateCcw, SlidersHorizontal, X } from 'lucide-react';
import type { BlueprintPart, PartOverride } from '../types/hololab';

interface PartInspectorBarProps {
  part: BlueprintPart;
  override?: PartOverride;
  selectedCount?: number;
  selectedPartNames?: string[];
  onCaptureView: () => void;
  onToggleRemove: () => void;
  onOpenRedesign: () => void;
  onClearSelection: () => void;
}

export function PartInspectorBar({
  part,
  override,
  selectedCount = 1,
  selectedPartNames,
  onCaptureView,
  onToggleRemove,
  onOpenRedesign,
  onClearSelection,
}: PartInspectorBarProps) {
  const isRemoved = Boolean(override?.removed);
  const isMulti = selectedCount > 1;
  const groupSubtitle =
    isMulti && selectedPartNames && selectedPartNames.length > 0
      ? selectedPartNames.slice(0, 3).join(', ') +
        (selectedPartNames.length > 3 ? ` +${selectedPartNames.length - 3}` : '')
      : part.specs;

  return (
    <div
      data-testid="part-inspector-bar"
      className="rounded-xl bg-white/[0.03] border border-white/[0.08] p-3 space-y-2.5"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="text-[12px] font-semibold text-slate-100 leading-tight truncate">
            {isMulti ? `${selectedCount} Parts Selected` : part.name}
          </div>
          <div className="text-[11px] font-mono-tabular text-slate-400 truncate mt-0.5">
            {groupSubtitle}
          </div>
        </div>
        <button
          type="button"
          onClick={onClearSelection}
          aria-label="Close part inspector"
          className="w-6 h-6 rounded-md inline-flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/[0.08] transition-colors cursor-pointer shrink-0"
        >
          <X className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </div>

      <div className="grid grid-cols-2 gap-1.5">
        <button
          type="button"
          onClick={onCaptureView}
          className="col-span-2 h-8 inline-flex items-center justify-center gap-1.5 px-3 rounded-lg text-[11.5px] font-semibold leading-none bg-sky-500 text-slate-950 hover:bg-sky-400 transition-colors whitespace-nowrap cursor-pointer"
        >
          <Camera className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>Capture View</span>
        </button>

        <button
          type="button"
          onClick={onToggleRemove}
          className={`h-8 inline-flex items-center justify-center gap-1.5 px-2.5 rounded-lg text-[11.5px] font-medium leading-none border transition-colors whitespace-nowrap cursor-pointer ${
            isRemoved
              ? 'bg-amber-500/18 border-amber-400/40 text-amber-200 hover:bg-amber-500/25'
              : 'bg-white/[0.04] border-white/[0.08] text-slate-200 hover:bg-white/[0.08]'
          }`}
        >
          {isRemoved ? (
            <>
              <RotateCcw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Attach</span>
            </>
          ) : (
            <>
              <MoveUpRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Remove</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={onOpenRedesign}
          className="h-8 inline-flex items-center justify-center gap-1.5 px-2.5 rounded-lg text-[11.5px] font-medium leading-none bg-white/[0.04] border border-white/[0.08] text-slate-200 hover:bg-white/[0.08] transition-colors whitespace-nowrap cursor-pointer"
        >
          <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>{isMulti ? 'Edit Group' : 'Edit'}</span>
        </button>
      </div>
    </div>
  );
}
