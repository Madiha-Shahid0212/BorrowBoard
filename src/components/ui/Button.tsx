import type { ButtonHTMLAttributes, ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
type Size = 'md' | 'sm';

const VARIANTS: Record<ButtonVariant, string> = {
  primary: 'bg-clay text-card hover:bg-clay-deep active:bg-clay-deep border border-clay hover:border-clay-deep',
  secondary: 'bg-card text-ink border border-line hover:bg-sand',
  ghost: 'text-ink-soft hover:bg-sand hover:text-ink border border-transparent',
  danger: 'bg-st-overdue text-card border border-st-overdue hover:opacity-90',
};

const SIZES: Record<Size, string> = {
  md: 'min-h-11 px-4 text-sm gap-2',
  sm: 'min-h-11 md:min-h-9 px-3 text-sm gap-1.5',
};

export function buttonClass(variant: ButtonVariant = 'primary', size: Size = 'md', extra = '') {
  return [
    'inline-flex items-center justify-center rounded font-semibold whitespace-nowrap',
    'transition-colors duration-150 ease-out select-none',
    'disabled:cursor-not-allowed disabled:opacity-50',
    VARIANTS[variant],
    SIZES[size],
    extra,
  ].join(' ');
}

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: Size;
  icon?: LucideIcon;
  children: ReactNode;
}

export function Button({ variant = 'primary', size = 'md', icon: Icon, className = '', children, type = 'button', ...rest }: Props) {
  return (
    <button type={type} className={buttonClass(variant, size, className)} {...rest}>
      {Icon && <Icon aria-hidden size={16} strokeWidth={2} />}
      {children}
    </button>
  );
}

interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  icon: LucideIcon;
  label: string;
}

/** Square icon-only button with an accessible name; 44px on mobile. */
export function IconButton({ icon: Icon, label, className = '', type = 'button', ...rest }: IconButtonProps) {
  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      className={`inline-flex size-11 shrink-0 items-center justify-center rounded border border-transparent text-ink-soft transition-colors duration-150 hover:bg-sand hover:text-ink md:size-9 ${className}`}
      {...rest}
    >
      <Icon aria-hidden size={18} strokeWidth={1.75} />
    </button>
  );
}
