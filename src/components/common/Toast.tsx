import React, { useEffect } from 'react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';

interface ToastProps {
  type: 'success' | 'error' | 'info';
  text: string;
  onClose: () => void;
  durationMs?: number;
}

export const Toast: React.FC<ToastProps> = ({ type, text, onClose, durationMs = 4200 }) => {
  useEffect(() => {
    const t = window.setTimeout(onClose, durationMs);
    return () => window.clearTimeout(t);
  }, [text, durationMs, onClose]);

  const palette =
    type === 'success'
      ? 'border-emerald-400/50 bg-emerald-950/95 text-emerald-100'
      : type === 'error'
        ? 'border-rose-400/60 bg-rose-950/95 text-rose-100'
        : 'border-saffron-400/50 bg-maroon-900/95 text-saffron-100';

  const Icon = type === 'success' ? CheckCircle2 : type === 'error' ? AlertCircle : Info;

  return (
    <div
      className={`fixed bottom-5 left-1/2 z-[60] flex max-w-[92vw] -translate-x-1/2 items-center gap-2.5 rounded-xl border px-4 py-3 text-sm font-medium shadow-2xl backdrop-blur ${palette}`}
      role="status"
      aria-live="polite"
    >
      <Icon className="h-5 w-5 shrink-0" />
      <span>{text}</span>
      <button
        type="button"
        onClick={onClose}
        className="ml-1 rounded p-0.5 opacity-70 hover:opacity-100"
        aria-label="Dismiss message"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
};
