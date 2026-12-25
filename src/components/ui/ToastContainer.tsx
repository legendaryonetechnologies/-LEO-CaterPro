import React from 'react';
import { CheckCircle2, AlertCircle, AlertTriangle, Info, X } from 'lucide-react';
import { useCaterStore } from '@/store/useCaterStore';
import { cn } from '@/utils/format';

export const ToastContainer: React.FC = () => {
  const toasts = useCaterStore((s) => s.toasts);
  const dismiss = useCaterStore((s) => s.dismissToast);

  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed bottom-4 right-4 z-[60] flex flex-col gap-2 w-full max-w-sm pointer-events-none no-print"
      aria-live="polite"
    >
      {toasts.map((t) => {
        const Icon =
          t.type === 'success'
            ? CheckCircle2
            : t.type === 'error'
              ? AlertCircle
              : t.type === 'warning'
                ? AlertTriangle
                : Info;
        return (
          <div
            key={t.id}
            className={cn(
              'pointer-events-auto flex items-start gap-3 px-4 py-3 rounded-xl border shadow-lg bg-ivory dark:bg-[#1e2a23]',
              t.type === 'success' && 'border-sage/35',
              t.type === 'error' && 'border-clay-red/35',
              t.type === 'warning' && 'border-ochre/35',
              t.type === 'info' && 'border-slate-teal/35'
            )}
          >
            <Icon
              className={cn(
                'h-5 w-5 shrink-0 mt-0.5',
                t.type === 'success' && 'text-sage',
                t.type === 'error' && 'text-clay-red',
                t.type === 'warning' && 'text-ochre',
                t.type === 'info' && 'text-slate-teal'
              )}
            />
            <div className="flex-1 min-w-0">
              <div className="text-sm font-semibold text-bark dark:text-cream">{t.title}</div>
              {t.description && (
                <div className="text-xs text-bark-muted dark:text-cream/70 mt-0.5">
                  {t.description}
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismiss(t.id)}
              aria-label="Dismiss notification"
              className="text-bark-muted hover:text-bark dark:text-cream/60"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
