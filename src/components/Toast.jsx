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
        className={`flex items-center gap-2.5 px-4 py-3 rounded-2xl border shadow-[0_14px_34px_-12px_rgba(23,35,68,0.22)] backdrop-blur-md text-[13px] font-medium ${
          isError
            ? 'bg-[#fdf2f4]/95 border-[#f0cdd5] text-[#b44c62]'
            : 'bg-white/95 border-[#e5e7ef] text-[#172344]'
        }`}
      >
        {isError ? (
          <AlertCircle className="w-4 h-4 shrink-0 text-[#b44c62]" />
        ) : (
          <CheckCircle2 className="w-4 h-4 shrink-0 text-[#398466]" />
        )}
        <span className="leading-snug">{toast.message}</span>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss notification"
          className="ml-1 p-1 rounded-lg text-[#98a2b3] hover:text-[#172344] hover:bg-[#f4f5fa] cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
