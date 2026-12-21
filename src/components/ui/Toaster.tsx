import { useEffect } from 'react';
import { CircleCheck, CircleExclamationPoint, Info, X } from 'lucide-react';
import { useUi, type Toast } from '../../store/useUi';

const TONE = {
  success: { icon: CircleCheck, accent: 'text-st-available' },
  info: { icon: Info, accent: 'text-clay' },
  error: { icon: CircleExclamationPoint, accent: 'text-st-overdue' },
} as const;

function ToastItem({ toast }: { toast: Toast }) {
  const dismiss = useUi((s) => s.dismissToast);
  useEffect(() => {
    const ms = toast.action ? 9000 : toast.tone === 'error' ? 7000 : 5000;
    const t = setTimeout(() => dismiss(toast.id), ms);
    return () => clearTimeout(t);
  }, [toast, dismiss]);

  const { icon: Icon, accent } = TONE[toast.tone];
  return (
    <div className="pointer-events-auto flex w-full animate-toast-in items-start gap-3 rounded-card border border-line bg-card p-3 pr-2 shadow-sheet">
      <Icon aria-hidden size={18} className={`mt-0.5 shrink-0 ${accent}`} />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-ink">{toast.title}</p>
        {toast.body && <p className="mt-0.5 text-sm text-ink-soft">{toast.body}</p>}
        {toast.action && (
          <button
            type="button"
            className="mt-1.5 min-h-9 text-sm font-semibold text-clay underline-offset-4 hover:text-clay-deep hover:underline"
            onClick={() => {
              toast.action?.run();
              dismiss(toast.id);
            }}
          >
            {toast.action.label}
          </button>
        )}
      </div>
      <button
        type="button"
        aria-label="Dismiss"
        className="inline-flex size-8 shrink-0 items-center justify-center rounded text-ink-faint hover:bg-sand hover:text-ink"
        onClick={() => dismiss(toast.id)}
      >
        <X aria-hidden size={16} />
      </button>
    </div>
  );
}

/** Polite live region: screen readers announce every toast. */
export function Toaster() {
  const toasts = useUi((s) => s.toasts);
  return (
    <div
      aria-live="polite"
      aria-relevant="additions"
      className="pointer-events-none fixed inset-x-3 bottom-[84px] z-[60] flex flex-col items-stretch gap-2 md:inset-x-auto md:bottom-6 md:right-6 md:w-96"
    >
      {toasts.map((t) => (
        <ToastItem key={t.id} toast={t} />
      ))}
    </div>
  );
}
