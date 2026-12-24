import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Check, Copy, Download, Loader2, QrCode, Smartphone, X } from 'lucide-react';
import { useDraggablePopup } from './useDraggablePopup';

export interface QrDownloadModalProps {
  open: boolean;
  onClose: () => void;
  loading: boolean;
  error: string | null;
  title: string;
  fileName: string | null;
  sizeBytes: number | null;
  pageUrl: string | null;
  downloadUrl: string | null;
  onRetry: () => void;
}

export function QrDownloadModal({
  open,
  onClose,
  loading,
  error,
  title,
  fileName,
  sizeBytes,
  pageUrl,
  downloadUrl,
  onRetry,
}: QrDownloadModalProps) {
  const { containerRef, DragHandleBar } = useDraggablePopup<HTMLDivElement>('qr-download');
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open || !pageUrl) {
      setQrDataUrl(null);
      return;
    }
    let cancelled = false;
    void QRCode.toDataURL(pageUrl, {
      width: 240,
      margin: 2,
      color: { dark: '#020617', light: '#f8fafc' },
    })
      .then((url) => {
        if (!cancelled) setQrDataUrl(url);
      })
      .catch(() => {
        if (!cancelled) setQrDataUrl(null);
      });
    return () => {
      cancelled = true;
    };
  }, [open, pageUrl]);

  if (!open) return null;

  const kbLabel = sizeBytes ? `${(sizeBytes / 1024).toFixed(1)} KB` : 'GLB Ready';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Scan QR to Download 3D Model on Mobile"
      data-testid="qr-download-modal"
      className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        ref={containerRef}
        className="w-full max-w-md rounded-2xl bg-[#071124] border border-sky-500/40 shadow-2xl overflow-hidden text-slate-100"
        onClick={(e) => e.stopPropagation()}
      >
        <DragHandleBar label="Drag QR Download Popup" />
        <div className="px-4 py-3 bg-[#0a1830] border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <QrCode className="w-4 h-4 text-sky-400" />
            <div>
              <h2 className="text-xs font-bold tracking-wide text-white">
                Mobile QR 3D Object Download
              </h2>
              <p className="text-[10px] text-slate-400">
                Scan with your phone camera to download the .GLB 3D object directly
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close QR download modal"
            className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 flex flex-col items-center gap-4">
          {loading ? (
            <div className="py-10 flex flex-col items-center gap-2 text-sky-300">
              <Loader2 className="w-7 h-7 animate-spin" />
              <span className="text-xs font-medium">
                Packaging unified 3D scene (.GLB) for mobile download...
              </span>
            </div>
          ) : error ? (
            <div className="w-full rounded-xl bg-rose-950/50 border border-rose-500/40 p-4 text-center space-y-2">
              <p className="text-xs text-rose-200">{error}</p>
              <button
                type="button"
                onClick={onRetry}
                className="px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-xs font-semibold text-white cursor-pointer"
              >
                Retry Packaging
              </button>
            </div>
          ) : (
            <>
              <div className="p-3 rounded-2xl bg-white shadow-lg border-2 border-sky-400/50">
                {qrDataUrl ? (
                  <img
                    src={qrDataUrl}
                    alt={`QR code to download ${title}`}
                    data-testid="qr-download-image"
                    className="w-48 h-48 block"
                  />
                ) : (
                  <div className="w-48 h-48 flex items-center justify-center text-slate-700 text-xs">
                    Generating QR...
                  </div>
                )}
              </div>

              <div className="w-full rounded-xl bg-slate-900/90 border border-slate-800 px-3 py-2.5 text-center space-y-1">
                <div className="text-xs font-bold text-white truncate">{title}</div>
                <div className="flex items-center justify-center gap-2 text-[11px] text-slate-400">
                  <Smartphone className="w-3.5 h-3.5 text-emerald-400" />
                  <span>{fileName ?? 'stark-model.glb'}</span>
                  <span>·</span>
                  <span className="text-sky-300 font-semibold">{kbLabel}</span>
                </div>
              </div>

              <div className="w-full flex items-center gap-2">
                {downloadUrl && (
                  <a
                    href={downloadUrl}
                    download={fileName ?? 'stark-model.glb'}
                    data-testid="qr-direct-download-btn"
                    className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs transition-colors"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Download .GLB Now
                  </a>
                )}
                {pageUrl && (
                  <button
                    type="button"
                    onClick={() => {
                      void navigator.clipboard?.writeText(pageUrl);
                      setCopied(true);
                      setTimeout(() => setCopied(false), 1800);
                    }}
                    className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-slate-200 flex items-center gap-1 cursor-pointer"
                  >
                    {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    {copied ? 'Copied' : 'Copy Link'}
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
