import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RotateCcw, RefreshCw, ShieldAlert } from 'lucide-react';
import {
  clearLabErrorLogs,
  extractErrorMessage,
  getLabErrorLogs,
  logLabError,
  resetCorruptedLabStorage,
} from '../utils/labErrorLogger';

export interface LabErrorBoundaryProps {
  children: ReactNode;
  scopeLabel?: string;
  variant?: 'fullscreen' | 'panel';
  containerClassName?: string;
  onResetLabState?: () => void;
}

interface LabErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
  errorStack: string;
  crashCount: number;
}

export class LabErrorBoundary extends Component<
  LabErrorBoundaryProps,
  LabErrorBoundaryState
> {
  public state: LabErrorBoundaryState = {
    hasError: false,
    errorMessage: '',
    errorStack: '',
    crashCount: 0,
  };

  public static getDerivedStateFromError(error: Error): Partial<LabErrorBoundaryState> {
    const { message, stack } = extractErrorMessage(error);
    return {
      hasError: true,
      errorMessage: message,
      errorStack: stack ?? '',
    };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    const scope = this.props.scopeLabel ?? 'Stark HoloLab';
    logLabError('react_boundary', error, {
      componentStack: errorInfo.componentStack ?? undefined,
      context: scope,
    });
    this.setState((prev) => ({ crashCount: prev.crashCount + 1 }));
  }

  private handleSoftRetry = (): void => {
    this.setState({
      hasError: false,
      errorMessage: '',
      errorStack: '',
    });
  };

  private handleResetLabState = (): void => {
    resetCorruptedLabStorage();
    clearLabErrorLogs();
    if (this.props.onResetLabState) {
      try {
        this.props.onResetLabState();
      } catch (err) {
        logLabError('state_transition', err, { context: 'onResetLabState' });
      }
    }
    this.setState({
      hasError: false,
      errorMessage: '',
      errorStack: '',
      crashCount: 0,
    });
  };

  public render(): ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    const recentLogs = getLabErrorLogs().slice(0, 5);
    const scope = this.props.scopeLabel ?? '3D Engine & HUD Workspace';

    if (this.props.variant === 'panel') {
      return (
        <div
          role="alert"
          data-testid="lab-panel-error-fallback"
          className={
            this.props.containerClassName ??
            'rounded-xl bg-slate-950/95 border border-rose-500/50 p-3 text-slate-100 shadow-lg space-y-2'
          }
        >
          <div className="flex items-center gap-2 text-rose-300 text-xs font-semibold">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span className="truncate">{scope} encountered a state transition error</span>
          </div>
          <p className="text-[11px] text-slate-300 break-words">
            {this.state.errorMessage || 'Unexpected rendering fault isolated from the 3D scene.'}
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={this.handleSoftRetry}
              className="px-2.5 py-1 rounded bg-sky-600 hover:bg-sky-500 text-[11px] font-semibold text-white cursor-pointer"
            >
              Retry Panel
            </button>
            <button
              type="button"
              onClick={this.handleResetLabState}
              className="px-2.5 py-1 rounded bg-rose-600/85 hover:bg-rose-500 text-[11px] font-semibold text-white cursor-pointer"
            >
              Reset Lab State
            </button>
          </div>
        </div>
      );
    }

    return (
      <main
        role="alert"
        data-testid="lab-error-boundary-fallback"
        className="w-screen h-screen bg-[#050a14] text-slate-100 flex items-center justify-center p-6"
      >
        <div className="w-full max-w-lg rounded-2xl bg-[#071124] border border-sky-500/40 shadow-2xl p-6 space-y-4">
          <div className="flex items-start gap-3">
            <div className="p-2.5 rounded-xl bg-rose-500/15 border border-rose-400/40 text-rose-300 shrink-0">
              <ShieldAlert className="w-6 h-6" />
            </div>
            <div className="min-w-0 flex-1">
              <h1 className="text-sm font-bold tracking-wide text-white">
                Lab Recovery Mode · {scope}
              </h1>
              <p className="mt-1 text-xs text-slate-300 leading-relaxed">
                A runtime state or WebGL transition error was safely caught before crashing the studio.
                You can reset the lab state cleanly or retry resuming your session.
              </p>
            </div>
          </div>

          <div className="rounded-xl bg-slate-950/90 border border-slate-800 p-3 space-y-1.5">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-rose-300">
              Captured Diagnostic ({this.state.crashCount}x)
            </div>
            <div className="text-xs font-mono text-rose-100 break-words">
              {this.state.errorMessage || 'Unexpected runtime fault'}
            </div>
            {recentLogs.length > 0 && (
              <div className="pt-1.5 border-t border-slate-800/80 space-y-1 max-h-28 overflow-y-auto">
                {recentLogs.map((entry) => (
                  <div
                    key={entry.id}
                    className="text-[10px] font-mono text-slate-400 flex items-center justify-between gap-2"
                  >
                    <span className="truncate">
                      [{entry.source}] {entry.message}
                    </span>
                    {entry.count > 1 && (
                      <span className="text-amber-300 shrink-0">×{entry.count}</span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              data-testid="reset-lab-state-btn"
              onClick={this.handleResetLabState}
              className="flex-1 min-w-[160px] flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Reset Lab State
            </button>
            <button
              type="button"
              data-testid="retry-lab-session-btn"
              onClick={this.handleSoftRetry}
              className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-semibold text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Resume Session
            </button>
          </div>
        </div>
      </main>
    );
  }
}
