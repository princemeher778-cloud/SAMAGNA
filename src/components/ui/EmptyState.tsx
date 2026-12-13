import * as React from 'react';
import { cn } from '../../lib/utils';
import { Button } from './Button';

export interface EmptyStateProps extends React.HTMLAttributes<HTMLDivElement> {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  title,
  description,
  actionLabel,
  onAction,
  className,
  ...props
}) => {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center rounded-xl border border-dashed border-rule bg-gradient-to-b from-white to-cream/25 p-10 text-center shadow-none select-none',
        className
      )}
      {...props}
    >
      <span className="mb-3 inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-forest/15 bg-forest/5 text-forest" aria-hidden="true">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 7h18M5 7l1.5 12h11L19 7M9 7V5h6v2" />
        </svg>
      </span>
      <span className="font-sans text-[11px] font-semibold uppercase tracking-[0.09em] text-ink-muted mb-1.5 block">
        {title}
      </span>
      <p className="text-[14px] text-ink max-w-md mb-5 leading-relaxed">
        {description}
      </p>
      {actionLabel && (
        <Button variant="secondary" size="sm" onClick={onAction}>
          {actionLabel}
        </Button>
      )}
    </div>
  );
};
