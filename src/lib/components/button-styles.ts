import type { ButtonVariant } from './types';

const base =
  'inline-flex items-center justify-center gap-2 min-h-target px-4 rounded-md text-base font-semibold disabled:opacity-60 disabled:cursor-not-allowed';

const variants: Record<ButtonVariant, string> = {
  primary: 'bg-primary text-on-primary hover:bg-primary-hover',
  secondary: 'bg-surface text-ink border border-control-border hover:bg-surface-muted',
  danger: 'bg-danger text-on-danger hover:bg-danger-hover',
  'danger-secondary': 'bg-surface text-danger border border-danger hover:bg-danger-soft',
};

export function buttonClasses(variant: ButtonVariant): string {
  return `${base} ${variants[variant]}`;
}

export const iconButtonClasses =
  'inline-flex items-center justify-center size-target rounded-md text-ink hover:bg-surface-muted disabled:opacity-60 disabled:cursor-not-allowed';
