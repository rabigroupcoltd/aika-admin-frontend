import { clsx, type ClassValue } from 'clsx';
import { AlertCircle, Inbox, Loader2 } from 'lucide-react';
import type {
  ButtonHTMLAttributes,
  ComponentType,
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
} from 'react';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

type IconType = ComponentType<{ className?: string }>;

export function Card({
  children,
  className,
  padded = true,
}: {
  children: ReactNode;
  className?: string;
  padded?: boolean;
}) {
  return (
    <div
      className={cn(
        'rounded-2xl border border-aiko-dark-200/80 bg-white shadow-card',
        'dark:border-aiko-dark-800 dark:bg-aiko-dark-900',
        padded && 'p-5',
        className,
      )}>
      {children}
    </div>
  );
}

export function CardHeader({
  title,
  subtitle,
  action,
  icon: Icon,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
  icon?: IconType;
}) {
  return (
    <div className="mb-4 flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
      <div className="flex min-w-0 items-start gap-3">
        {Icon ? (
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-aiko-green-50 text-aiko-green-600 dark:bg-aiko-green-900/40 dark:text-aiko-green-300">
            <Icon className="h-[18px] w-[18px]" />
          </span>
        ) : null}
        <div className="min-w-0">
          <h3 className="text-[15px] font-semibold tracking-tight text-aiko-dark-900 dark:text-white">
            {title}
          </h3>
          {subtitle ? (
            <p className="mt-0.5 text-sm text-aiko-dark-500 dark:text-aiko-dark-400">{subtitle}</p>
          ) : null}
        </div>
      </div>
      {action}
    </div>
  );
}

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'outline';
type ButtonSize = 'sm' | 'md';

const BUTTON_VARIANTS: Record<ButtonVariant, string> = {
  primary:
    'bg-aiko-green-600 text-white shadow-sm hover:bg-aiko-green-700 active:bg-aiko-green-800',
  secondary:
    'bg-aiko-green-50 text-aiko-green-700 hover:bg-aiko-green-100 dark:bg-aiko-green-900/40 dark:text-aiko-green-200 dark:hover:bg-aiko-green-900/60',
  outline:
    'border border-aiko-dark-200 bg-white text-aiko-dark-700 shadow-sm hover:border-aiko-dark-300 hover:bg-aiko-dark-50 dark:border-aiko-dark-700 dark:bg-aiko-dark-900 dark:text-aiko-dark-200 dark:hover:bg-aiko-dark-800',
  ghost:
    'text-aiko-dark-600 hover:bg-aiko-dark-100 dark:text-aiko-dark-300 dark:hover:bg-aiko-dark-800',
  danger: 'bg-red-600 text-white shadow-sm hover:bg-red-700 active:bg-red-800',
};

const BUTTON_SIZES: Record<ButtonSize, string> = {
  sm: 'h-8 rounded-lg px-3 text-xs',
  md: 'h-10 rounded-xl px-4 text-sm',
};

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  loading,
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
}) {
  return (
    <button
      {...props}
      disabled={props.disabled || loading}
      className={cn(
        'inline-flex items-center justify-center gap-2 font-semibold',
        'transition-all duration-150 disabled:cursor-not-allowed disabled:opacity-50',
        BUTTON_SIZES[size],
        BUTTON_VARIANTS[variant],
        className,
      )}>
      {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
      {children}
    </button>
  );
}

export type Tone = 'green' | 'amber' | 'red' | 'blue' | 'neutral';

const TONES: Record<Tone, string> = {
  green:
    'bg-aiko-green-50 text-aiko-green-700 ring-aiko-green-600/15 dark:bg-aiko-green-900/40 dark:text-aiko-green-200 dark:ring-aiko-green-400/20',
  amber:
    'bg-amber-50 text-amber-800 ring-amber-600/20 dark:bg-amber-900/30 dark:text-amber-200 dark:ring-amber-400/20',
  red: 'bg-red-50 text-red-700 ring-red-600/15 dark:bg-red-900/30 dark:text-red-200 dark:ring-red-400/20',
  blue: 'bg-blue-50 text-blue-700 ring-blue-600/15 dark:bg-blue-900/30 dark:text-blue-200 dark:ring-blue-400/20',
  neutral:
    'bg-aiko-dark-100 text-aiko-dark-700 ring-aiko-dark-500/15 dark:bg-aiko-dark-800 dark:text-aiko-dark-300 dark:ring-aiko-dark-400/15',
};

const TONE_DOTS: Record<Tone, string> = {
  green: 'bg-aiko-green-500',
  amber: 'bg-amber-500',
  red: 'bg-red-500',
  blue: 'bg-blue-500',
  neutral: 'bg-aiko-dark-400',
};

export function Badge({
  children,
  tone = 'neutral',
  dot = true,
}: {
  children: ReactNode;
  tone?: Tone;
  dot?: boolean;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset',
        TONES[tone],
      )}>
      {dot ? <span className={cn('h-1.5 w-1.5 rounded-full', TONE_DOTS[tone])} /> : null}
      {children}
    </span>
  );
}

const FIELD =
  'h-10 rounded-xl border border-aiko-dark-200 bg-white px-3 text-sm text-aiko-dark-900 shadow-sm transition-colors ' +
  'placeholder:text-aiko-dark-400 hover:border-aiko-dark-300 ' +
  'focus:border-aiko-green-500 focus:outline-none focus:ring-4 focus:ring-aiko-green-500/15 ' +
  'disabled:cursor-not-allowed disabled:bg-aiko-dark-50 ' +
  'dark:border-aiko-dark-700 dark:bg-aiko-dark-900 dark:text-white dark:hover:border-aiko-dark-600';

export function Input({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={cn('w-full', FIELD, className)} />;
}

export function Select({
  className,
  children,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement> & { children: ReactNode }) {
  return (
    <select {...props} className={cn(FIELD, 'cursor-pointer pr-8', className)}>
      {children}
    </select>
  );
}

export function Table({ children }: { children: ReactNode }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[640px] text-left text-sm">{children}</table>
    </div>
  );
}

export function Th({ children, className }: { children?: ReactNode; className?: string }) {
  return (
    <th
      className={cn(
        'border-b border-aiko-dark-200/80 bg-aiko-dark-50/70 px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wider',
        'text-aiko-dark-500 first:rounded-tl-2xl last:rounded-tr-2xl',
        'dark:border-aiko-dark-800 dark:bg-aiko-dark-800/40 dark:text-aiko-dark-400',
        className,
      )}>
      {children}
    </th>
  );
}

export function Td({ children, className }: { children?: ReactNode; className?: string }) {
  return (
    <td
      className={cn(
        'border-b border-aiko-dark-100 px-4 py-3.5 align-middle',
        'text-aiko-dark-800 dark:border-aiko-dark-800/70 dark:text-aiko-dark-200',
        className,
      )}>
      {children}
    </td>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return (
    <div className={cn('animate-pulse rounded-lg bg-aiko-dark-100 dark:bg-aiko-dark-800', className)} />
  );
}

export function Spinner({ label }: { label?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-14 text-sm text-aiko-dark-500">
      <span className="relative flex h-9 w-9 items-center justify-center">
        <span className="absolute inset-0 rounded-full border-2 border-aiko-green-100 dark:border-aiko-green-900/60" />
        <Loader2 className="h-9 w-9 animate-spin text-aiko-green-600" strokeWidth={2} />
      </span>
      {label ?? 'Loading…'}
    </div>
  );
}

export function EmptyState({
  title,
  hint,
  icon: Icon = Inbox,
  action,
}: {
  title: string;
  hint?: string;
  icon?: IconType;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center px-4 py-14 text-center">
      <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-aiko-dark-100 text-aiko-dark-400 dark:bg-aiko-dark-800 dark:text-aiko-dark-500">
        <Icon className="h-6 w-6" />
      </span>
      <p className="text-sm font-semibold text-aiko-dark-800 dark:text-aiko-dark-100">{title}</p>
      {hint ? <p className="mt-1 max-w-sm text-sm text-aiko-dark-500">{hint}</p> : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="flex flex-col items-center px-4 py-14 text-center">
      <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-red-50 text-red-500 dark:bg-red-900/30">
        <AlertCircle className="h-6 w-6" />
      </span>
      <p className="text-sm font-semibold text-aiko-dark-800 dark:text-aiko-dark-100">
        Something went wrong
      </p>
      <p className="mt-1 max-w-sm text-sm text-aiko-dark-500">{message}</p>
      {onRetry ? (
        <Button variant="outline" size="sm" className="mt-4" onClick={onRetry}>
          Try again
        </Button>
      ) : null}
    </div>
  );
}

export function PageHeader({
  title,
  subtitle,
  action,
  icon: Icon,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
  icon?: IconType;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="flex min-w-0 items-center gap-3">
        {Icon ? (
          <span className="hidden h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-aiko-green-400 to-aiko-green-700 text-white shadow-lift sm:flex">
            <Icon className="h-5 w-5" />
          </span>
        ) : null}
        <div className="min-w-0">
          <h1 className="text-2xl font-bold tracking-tight text-aiko-dark-900 dark:text-white">
            {title}
          </h1>
          {subtitle ? (
            <p className="mt-0.5 text-sm text-aiko-dark-500 dark:text-aiko-dark-400">{subtitle}</p>
          ) : null}
        </div>
      </div>
      {action}
    </div>
  );
}

export function Avatar({
  name,
  src,
  size = 'md',
  className,
}: {
  name: string | null | undefined;
  src?: string | null;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}) {
  const initials =
    (name ?? '')
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join('') || '?';
  const sizes = { sm: 'h-7 w-7 text-[11px]', md: 'h-9 w-9 text-xs', lg: 'h-12 w-12 text-sm' };

  return src ? (
    <img
      src={src}
      alt={name ?? ''}
      className={cn('shrink-0 rounded-full object-cover', sizes[size], className)}
    />
  ) : (
    <span
      aria-hidden
      className={cn(
        'flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-aiko-green-400 to-aiko-green-700 font-bold text-white',
        sizes[size],
        className,
      )}>
      {initials}
    </span>
  );
}
