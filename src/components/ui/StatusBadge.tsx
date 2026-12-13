import * as React from 'react';
import { cn } from '../../lib/utils';

export type StatusVariant =
  | 'success'
  | 'warning'
  | 'danger'
  | 'info'
  | 'neutral'
  | 'accent'
  | 'draft'
  | 'pending'
  | 'submitted'
  | 'verified'
  | 'rejected'
  | 'failed'
  | 'attention';

export interface StatusBadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: StatusVariant;
  children: React.ReactNode;
}

/**
 * Phase 3 & Prompt 12 Colour Independence Specification:
 * - A 2px left border in the status colour.
 * - A short shape/symbol preceding the label:
 *   ● for success / verified / available
 *   ◆ for warning / pending / in-review
 *   ▲ for danger / discrepancy / quarantined / rejected / failed / requires attention
 *   ■ for info / submitted / collected
 *   ○ for neutral / draft / forecast / simulated
 *   ★ for accent
 * Does not rely on colour alone.
 */
const variantConfig: Record<StatusVariant, { symbol: string; classes: string }> = {
  success: {
    symbol: '●',
    classes: 'border-success/25 bg-success/10 text-success',
  },
  verified: {
    symbol: '●',
    classes: 'border-success/25 bg-success/10 text-success',
  },
  warning: {
    symbol: '◆',
    classes: 'border-warning/25 bg-warning/10 text-warning',
  },
  pending: {
    symbol: '◆',
    classes: 'border-warning/25 bg-warning/10 text-warning',
  },
  danger: {
    symbol: '▲',
    classes: 'border-danger/25 bg-danger/10 text-danger',
  },
  rejected: {
    symbol: '▲',
    classes: 'border-danger/25 bg-danger/10 text-danger',
  },
  failed: {
    symbol: '▲',
    classes: 'border-danger/25 bg-danger/10 text-danger',
  },
  attention: {
    symbol: '▲',
    classes: 'border-danger/25 bg-danger/10 text-danger',
  },
  info: {
    symbol: '■',
    classes: 'border-info/25 bg-info/10 text-info',
  },
  submitted: {
    symbol: '■',
    classes: 'border-info/25 bg-info/10 text-info',
  },
  neutral: {
    symbol: '○',
    classes: 'border-rule bg-bg-sunken/80 text-ink-muted',
  },
  draft: {
    symbol: '○',
    classes: 'border-rule bg-bg-sunken/80 text-ink-muted',
  },
  accent: {
    symbol: '★',
    classes: 'border-accent/25 bg-accent/10 text-accent',
  },
};

export const StatusBadge: React.FC<StatusBadgeProps> = ({
  variant = 'neutral',
  className,
  children,
  ...props
}) => {
  const config = variantConfig[variant] || variantConfig.neutral;

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[10.5px] font-sans font-semibold uppercase tracking-[0.05em] whitespace-nowrap select-none leading-none motion-badge-crossfade',
        config.classes,
        className
      )}
      {...props}
    >
      <span className="text-[9px] leading-none shrink-0" aria-hidden="true">
        {config.symbol}
      </span>
      <span>{children}</span>
    </span>
  );
};
