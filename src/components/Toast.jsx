import React from 'react';
import { CheckCircle2, AlertCircle, X } from 'lucide-react';

export default function Toast({ toast, onDismiss }) {
  if (!toast) return null;
  const isError = toast.type === 'error';

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-5 right-5 z-50 animate-toastIn max-w-sm"
    >
      <div
        className={`flex items-center gap-2 px-4 py-4 rounded-2xl border shadow-[0_16px_40px_-14px_rgba(17,24,44,0.3)] backdrop-blur-xl type-meta font-semibold ${
          isError
            ? 'bg-[#fdf2f4]/92 border-[#f0cdd5] text-[#b44c62]'
            : 'bg-[#11182c]/92 border-white/15 text-white'
        }`}
      >
        {isError ? (
          <AlertCircle className="w-4 h-4 shrink-0 text-[#b44c62]" />
        ) : (
          <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
        )}
        <span className="leading-snug">{toast.message}</span>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss notification"
          className={`ml-2 w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer ${
            isError
              ? 'text-[#b44c62]/70 hover:text-[#b44c62] hover:bg-[#b44c62]/10'
              : 'text-white/60 hover:text-white hover:bg-white/10'
          }`}
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
