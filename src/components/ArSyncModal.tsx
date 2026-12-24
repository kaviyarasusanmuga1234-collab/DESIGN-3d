import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Check, Copy, ExternalLink, Loader2, QrCode, Smartphone, X } from 'lucide-react';
import type { ArSyncSessionPayload } from '../utils/arSyncLogic';

interface ArSyncModalProps {
  open: boolean;
  loading: boolean;
  error: string | null;
  arUrl: string | null;
  payload: ArSyncSessionPayload | null;
  onClose: () => void;
  onLaunchPreview: () => void;
}

export function ArSyncModal({
  open,
  loading,
  error,
  arUrl,
  payload,
  onClose,
  onLaunchPreview,
}: ArSyncModalProps) {
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open || !arUrl) {
      setQrDataUrl(null);
      return;
    }
    let cancelled = false;
    void QRCode.toDataURL(arUrl, {
      width: 240,
      margin: 2,
      errorCorrectionLevel: 'M',
      color: {
        dark: '#050a14',
        light: '#f8fafc',
      },
    })
      .then((dataUrl) => {
        if (!cancelled) setQrDataUrl(dataUrl);
      })
      .catch(() => {
        if (!cancelled) setQrDataUrl(null);
      });

    return () => {
      cancelled = true;
    };
  }, [open, arUrl]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleCopy = async () => {
    if (!arUrl) return;
    try {
      await navigator.clipboard.writeText(arUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // clipboard unavailable
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="ar-sync-modal-title"
      data-testid="ar-sync-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-xs p-4"
    >
      <div className="w-full max-w-sm rounded-xl bg-[#071020] border border-sky-400/35 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <QrCode className="w-4 h-4 text-sky-400" aria-hidden="true" />
            <h2
              id="ar-sync-modal-title"
              className="font-display text-sm font-semibold text-slate-100"
            >
              Sync to AR
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Sync to AR"
            className="p-1 rounded text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 space-y-4">
          {payload && (
            <div className="flex items-center justify-between text-xs px-3 py-2 rounded-md bg-slate-900/90 border border-slate-800">
              <div className="min-w-0">
                <div className="font-medium text-slate-100 truncate">
                  {payload.model.name}
                </div>
                {payload.partName && (
                  <div className="text-[11px] text-sky-300 truncate">
                    {payload.partName}
                  </div>
                )}
              </div>
              <div className="text-right font-mono-tabular text-[11px] text-slate-400 shrink-0 pl-2">
                <div>{Math.round(payload.explodeLevel * 100)}% Explode</div>
                <div className="capitalize">{payload.renderMode}</div>
              </div>
            </div>
          )}

          {loading ? (
            <div className="py-12 flex flex-col items-center justify-center gap-2 text-slate-400 text-xs">
              <Loader2 className="w-6 h-6 text-sky-400 animate-spin" aria-hidden="true" />
              <span>Generating AR QR code...</span>
            </div>
          ) : error ? (
            <div className="p-3 rounded-md bg-rose-950/70 border border-rose-400/40 text-xs text-rose-200">
              {error}
            </div>
          ) : (
            <>
              {/* High-contrast Scannable QR Code */}
              <div className="flex flex-col items-center gap-2.5">
                <div className="p-2.5 rounded-lg bg-slate-50 border border-sky-400/40">
                  {qrDataUrl ? (
                    <img
                      src={qrDataUrl}
                      alt="Scan QR code to preview model in mobile WebXR AR"
                      data-testid="ar-qr-image"
                      className="w-48 h-48 block"
                    />
                  ) : (
                    <div className="w-48 h-48 flex items-center justify-center text-slate-500 text-xs">
                      Generating...
                    </div>
                  )}
                </div>
                <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                  <Smartphone className="w-3.5 h-3.5 text-sky-400" aria-hidden="true" />
                  <span>Scan on phone to open Mobile WebXR AR</span>
                </div>
              </div>

              {/* Copyable AR Link */}
              {arUrl && (
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    readOnly
                    aria-label="Mobile WebXR AR link"
                    value={arUrl}
                    className="flex-1 min-w-0 bg-slate-950 border border-slate-800 rounded-md px-2.5 py-1.5 text-[11px] font-mono-tabular text-slate-300 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleCopy}
                    aria-label="Copy AR link"
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-medium bg-slate-900 border border-slate-700 text-slate-200 hover:border-sky-400/60 cursor-pointer shrink-0"
                  >
                    {copied ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>
              )}

              {/* Direct WebXR Preview Launch */}
              <button
                type="button"
                onClick={onLaunchPreview}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-md text-xs font-semibold bg-sky-500 text-slate-950 hover:bg-sky-400 transition-colors cursor-pointer"
              >
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Launch WebXR Preview</span>
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
