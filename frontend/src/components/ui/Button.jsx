import { Loader2 } from 'lucide-react';

const VARIANTS = {
  ink: 'bg-ink text-white hover:bg-neutral-800 border border-ink',
  peach: 'bg-peach text-ink hover:brightness-95 border border-peach',
  lavender: 'bg-lavender text-ink hover:brightness-95 border border-lavender',
  soft: 'bg-white text-ink hover:bg-sand border border-line',
  ghost: 'bg-transparent text-ink hover:bg-sand border border-transparent',
  danger: 'bg-coral text-white hover:brightness-95 border border-coral',
  dangerSoft: 'bg-coral-soft text-ink hover:brightness-95 border border-coral/30',
};

const SIZES = {
  sm: 'h-9 px-4 text-xs',
  md: 'h-11 px-5 text-sm',
  lg: 'h-12 px-6 text-sm',
};

export default function Button({
  children,
  variant = 'ink',
  size = 'md',
  loading = false,
  disabled = false,
  className = '',
  type = 'button',
  ...props
}) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center gap-2 rounded-full font-medium transition-colors duration-150 disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap ${
        VARIANTS[variant] || VARIANTS.ink
      } ${SIZES[size] || SIZES.md} ${className}`}
      {...props}
    >
      {loading && <Loader2 className="w-4 h-4 animate-spin" />}
      {children}
    </button>
  );
}
