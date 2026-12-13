import * as React from 'react';
import { cn } from '../../lib/utils';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'terracotta' | 'forest';
  size?: 'default' | 'sm' | 'lg';
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'primary', size = 'default', children, disabled, ...props }, ref) => {
    return (
      <button
        ref={ref}
        disabled={disabled}
        className={cn(
          'inline-flex items-center justify-center gap-2 whitespace-nowrap text-[13px] font-sans font-semibold transition-all duration-200 select-none tracking-[0.01em]',
          'min-h-[42px] px-4 rounded-lg outline-none touch-manipulation active:translate-y-px',
          'focus-visible:outline-2 focus-visible:outline-terracotta focus-visible:outline-offset-2',
          'disabled:pointer-events-none disabled:opacity-40 disabled:shadow-none',
          size === 'sm' && 'min-h-[36px] px-3 text-[12px] rounded-md',
          size === 'lg' && 'min-h-[50px] px-6 text-[14px] rounded-xl',
          variant === 'primary' && [
            'bg-forest-gradient text-white border border-forest/80 shadow-[0_1px_0_rgba(255,255,255,0.14)_inset,0_8px_18px_-12px_rgba(21,36,16,0.7)]',
            'hover:brightness-[1.07] hover:border-forest hover:shadow-soft',
          ],
          variant === 'secondary' && [
            'bg-white/90 text-ink border border-soft-border shadow-[0_1px_0_rgba(255,255,255,0.8)_inset]',
            'hover:bg-cream/45 hover:border-forest/30 hover:text-forest',
          ],
          variant === 'terracotta' && [
            'bg-terracotta-gradient text-white border border-terracotta/80 shadow-[0_1px_0_rgba(255,255,255,0.18)_inset,0_8px_18px_-12px_rgba(184,78,52,0.75)]',
            'hover:brightness-[1.05] hover:border-terracotta-deep',
          ],
          variant === 'forest' && [
            'bg-canopy-gradient text-cream border border-canopy/80 shadow-[0_1px_0_rgba(255,255,255,0.1)_inset]',
            'hover:text-white hover:brightness-110',
          ],
          variant === 'ghost' && [
            'bg-transparent text-ink-muted border border-transparent',
            'hover:bg-forest/5 hover:text-forest',
          ],
          variant === 'danger' && [
            'bg-danger text-white border border-danger/90 shadow-[0_1px_0_rgba(255,255,255,0.12)_inset]',
            'hover:brightness-110',
          ],
          className
        )}
        {...props}
      >
        {children}
      </button>
    );
  }
);

Button.displayName = 'Button';
