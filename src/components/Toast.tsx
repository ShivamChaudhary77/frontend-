import { useEffect } from 'react';

export interface ToastMessage {
  kind: 'success' | 'error';
  text: string;
}

interface ToastProps {
  toast: ToastMessage | null;
  onDismiss: () => void;
  durationMs?: number;
}

/** Transient popup feedback for the Refresh button — auto-dismisses, or close it manually. */
export function Toast({ toast, onDismiss, durationMs = 6000 }: ToastProps) {
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(onDismiss, durationMs);
    return () => clearTimeout(timer);
  }, [toast, onDismiss, durationMs]);

  if (!toast) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className={
        toast.kind === 'success'
          ? 'fixed bottom-4 right-4 z-[100] max-w-sm rounded-lg border border-green-300 bg-green-50 px-4 py-3 text-sm text-green-900 shadow-lg dark:border-green-800 dark:bg-green-950 dark:text-green-100'
          : 'fixed bottom-4 right-4 z-[100] max-w-sm rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-900 shadow-lg dark:border-red-800 dark:bg-red-950 dark:text-red-100'
      }
    >
      <div className="flex items-start justify-between gap-3">
        <span>{toast.text}</span>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss"
          className="shrink-0 text-current opacity-60 hover:opacity-100"
        >
          ✕
        </button>
      </div>
    </div>
  );
}
