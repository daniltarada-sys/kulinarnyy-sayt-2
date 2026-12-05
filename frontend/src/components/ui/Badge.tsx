import React from 'react';
import { statusLabel } from '../../utils/format';

type Tone = 'brand' | 'neutral' | 'success' | 'warning' | 'danger' | 'status';

interface BadgeProps {
  children: React.ReactNode;
  tone?: Tone;
  className?: string;
}

const toneStyles: Record<Tone, string> = {
  brand: 'bg-brand-50 text-brand-700 ring-1 ring-inset ring-brand-200',
  neutral: 'bg-ink-100 text-ink-600 ring-1 ring-inset ring-ink-200',
  success: 'bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200',
  warning: 'bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-200',
  danger: 'bg-red-50 text-red-700 ring-1 ring-inset ring-red-200',
  status: '',
};

export const Badge: React.FC<BadgeProps> = ({ children, tone = 'neutral', className = '' }) => (
  <span
    className={[
      'inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold',
      toneStyles[tone],
      className,
    ]
      .filter(Boolean)
      .join(' ')}
  >
    {children}
  </span>
);

/** Бейдж статуса модерации с русской подписью вместо сырого 'approved'. */
export const StatusBadge: React.FC<{ status: string }> = ({ status }) => {
  const tone: Tone =
    status === 'approved' ? 'success' : status === 'pending' ? 'warning' : 'danger';
  return <Badge tone={tone}>{statusLabel(status)}</Badge>;
};
