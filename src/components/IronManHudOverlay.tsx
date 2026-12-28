import type { BlueprintModel, LiveVoiceStatus, ObjectActionType } from '../types/hololab';

interface IronManHudOverlayProps {
  wearMode: boolean;
  activeModel: BlueprintModel;
  activeAction: ObjectActionType;
  explodeLevel: number;
  voiceStatus: LiveVoiceStatus;
  voiceSpeaking: boolean;
  userTranscript: string;
  assistantTranscript: string;
  statusBanner: { kind: 'info' | 'error'; text: string } | null;
  onDismissBanner: () => void;
}

export function IronManHudOverlay({
  wearMode,
  activeModel,
  activeAction,
  explodeLevel,
  voiceStatus,
  voiceSpeaking,
  userTranscript,
  assistantTranscript,
  statusBanner,
  onDismissBanner,
}: IronManHudOverlayProps) {
  return (
    <div className="pointer-events-none fixed inset-0 z-20 overflow-hidden">
      {/* Subtle Iron Man Optical HUD Frame strictly when Wear Mode is enabled */}
      {wearMode && (
        <div data-testid="ironman-hud-frame" className="absolute inset-4">
          <svg
            className="w-full h-full"
            viewBox="0 0 1400 860"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <path
              d="M 320 96 L 320 24 L 420 24"
              fill="none"
              stroke="#38bdf8"
              strokeWidth="2"
              strokeOpacity="0.72"
            />
            <path
              d="M 1372 96 L 1372 24 L 1270 24"
              fill="none"
              stroke="#38bdf8"
              strokeWidth="2"
              strokeOpacity="0.72"
            />
            <path
              d="M 320 764 L 320 836 L 420 836"
              fill="none"
              stroke="#f59e0b"
              strokeWidth="2"
              strokeOpacity="0.65"
            />
            <path
              d="M 1372 764 L 1372 836 L 1270 836"
              fill="none"
              stroke="#f59e0b"
              strokeWidth="2"
              strokeOpacity="0.65"
            />
            <circle
              cx="840"
              cy="430"
              r="185"
              fill="none"
              stroke="#38bdf8"
              strokeWidth="1"
              strokeDasharray="4 14"
              strokeOpacity="0.32"
            />
          </svg>

          <div className="absolute top-12 right-8 text-right font-mono-tabular text-xs text-sky-200/85">
            <div className="font-display text-sm text-amber-300">{activeModel.name}</div>
            <div>
              {Math.round(explodeLevel * 100)}% · {activeAction}
            </div>
          </div>
        </div>
      )}

      {/* Compact Voice Caption Strip (only when Live Voice is active) */}
      {(voiceStatus === 'connected' || userTranscript || assistantTranscript) && (
        <div className="fixed top-12 right-4 max-w-xs bg-[#070f1e]/92 border border-amber-400/35 rounded-md px-3 py-2 text-xs">
          <div className="font-medium text-amber-300">
            {voiceSpeaking ? 'Voice Speaking' : 'Voice Listening'}
          </div>
          {userTranscript && (
            <div className="text-slate-300 truncate mt-0.5">{userTranscript}</div>
          )}
          {assistantTranscript && (
            <div className="text-sky-200 line-clamp-2 mt-0.5">{assistantTranscript}</div>
          )}
        </div>
      )}

      {/* Compact Status / Error Banner */}
      {statusBanner && (
        <div
          role="status"
          className={`pointer-events-auto fixed bottom-14 left-1/2 -translate-x-1/2 z-40 max-w-md px-3.5 py-2 rounded-md border text-xs flex items-center gap-2.5 shadow-lg ${
            statusBanner.kind === 'error'
              ? 'bg-[#2a0c12]/95 border-rose-500/45 text-rose-200'
              : 'bg-[#08172b]/95 border-sky-400/35 text-sky-100'
          }`}
        >
          <span>{statusBanner.text}</span>
          <button
            type="button"
            onClick={onDismissBanner}
            aria-label="Dismiss message"
            className="text-slate-300 hover:text-white font-semibold cursor-pointer px-1"
          >
            ✕
          </button>
        </div>
      )}
    </div>
  );
}
