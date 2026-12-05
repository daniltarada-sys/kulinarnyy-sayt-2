import React from 'react';
import { useToastStore, type ToastKind } from '../../store/toastStore';

const kindStyles: Record<ToastKind, { box: string; icon: string }> = {
  success: { box: 'border-emerald-200 bg-emerald-50 text-emerald-800', icon: '✓' },
  error: { box: 'border-red-200 bg-red-50 text-red-800', icon: '!' },
  info: { box: 'border-ink-200 bg-white text-ink-800', icon: 'i' },
};

/** Контейнер уведомлений: заменяет alert() по всему приложению. */
export const Toaster: React.FC = () => {
  const toasts = useToastStore((s) => s.toasts);
  const remove = useToastStore((s) => s.remove);

  if (toasts.length === 0) return null;

  return (
    <div
      className="pointer-events-none fixed bottom-6 right-4 z-[200] flex w-[min(22rem,calc(100vw-2rem))] flex-col gap-3"
      role="status"
      aria-live="polite"
    >
      {toasts.map((t) => {
        const style = kindStyles[t.kind];
        return (
          <div
            key={t.id}
            className={`pointer-events-auto flex items-start gap-3 rounded-2xl border px-4 py-3 shadow-card animate-slide-in-right ${style.box}`}
          >
            <span
              aria-hidden="true"
              className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white/70 text-xs font-bold"
            >
              {style.icon}
            </span>
            <p className="flex-1 text-sm font-medium leading-snug">{t.message}</p>
            <button
              type="button"
              onClick={() => remove(t.id)}
              aria-label="Закрыть уведомление"
              className="rounded-full px-1 text-lg leading-none opacity-50 transition-opacity hover:opacity-100"
            >
              ×
            </button>
          </div>
        );
      })}
    </div>
  );
};
