import React from 'react';

export function cx(...parts: (string | false | null | undefined)[]): string {
  return parts.filter(Boolean).join(' ');
}

export function Panel({
  children,
  className,
  title,
  right,
  pad = true,
}: {
  children: React.ReactNode;
  className?: string;
  title?: React.ReactNode;
  right?: React.ReactNode;
  pad?: boolean;
}) {
  return (
    <section className={cx('rounded-2xl border border-white/10 bg-panel/80 shadow-lg shadow-black/20', className)}>
      {(title || right) && (
        <header className="flex items-center justify-between gap-2 border-b border-white/10 px-3 py-2 sm:px-4">
          <h2 className="text-[13px] font-semibold tracking-tight text-slate-200">{title}</h2>
          {right}
        </header>
      )}
      <div className={pad ? 'p-3 sm:p-4' : ''}>{children}</div>
    </section>
  );
}

export function Stat({
  label,
  value,
  sub,
  tone = 'default',
  small,
}: {
  label: string;
  value: React.ReactNode;
  sub?: React.ReactNode;
  tone?: 'default' | 'good' | 'bad' | 'warn' | 'accent';
  small?: boolean;
}) {
  const toneClass =
    tone === 'good' ? 'text-emerald-400' : tone === 'bad' ? 'text-red-400' : tone === 'warn' ? 'text-amber-300' : tone === 'accent' ? 'text-sky-300' : 'text-slate-100';
  return (
    <div className="min-w-0">
      <div className="text-[10px] uppercase tracking-wide text-slate-400 sm:text-[11px]">{label}</div>
      <div className={cx('font-semibold tabular-nums', toneClass, small ? 'text-sm' : 'text-base sm:text-lg')}>{value}</div>
      {sub !== undefined && <div className="text-[10px] text-slate-500 sm:text-[11px]">{sub}</div>}
    </div>
  );
}

export function Bar({
  value,
  max = 100,
  color = '#38BDF8',
  label,
  height = 6,
  showValue,
}: {
  value: number;
  max?: number;
  color?: string;
  label?: string;
  height?: number;
  showValue?: string;
}) {
  const pct = Math.max(0, Math.min(100, (value / max) * 100));
  return (
    <div className="w-full">
      {label && (
        <div className="mb-1 flex items-center justify-between text-[11px] text-slate-400">
          <span>{label}</span>
          {showValue && <span className="tabular-nums text-slate-300">{showValue}</span>}
        </div>
      )}
      <div className="w-full overflow-hidden rounded-full bg-white/10" style={{ height }}>
        <div className="h-full rounded-full transition-all duration-500" style={{ width: `${pct}%`, background: color }} />
      </div>
    </div>
  );
}

export function Button({
  children,
  onClick,
  variant = 'default',
  disabled,
  className,
  title,
}: {
  children: React.ReactNode;
  onClick?: () => void;
  variant?: 'default' | 'primary' | 'ghost' | 'danger' | 'success';
  disabled?: boolean;
  className?: string;
  title?: string;
}) {
  const base =
    'inline-flex items-center justify-center gap-1 rounded-xl px-3 py-2 text-xs font-semibold transition active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40 sm:text-[13px]';
  const styles: Record<string, string> = {
    default: 'bg-white/10 text-slate-100 hover:bg-white/20 border border-white/10',
    primary: 'bg-sky-500 text-white hover:bg-sky-400 shadow-lg shadow-sky-500/20',
    ghost: 'bg-transparent text-slate-300 hover:bg-white/10',
    danger: 'bg-red-500/90 text-white hover:bg-red-500',
    success: 'bg-emerald-500 text-white hover:bg-emerald-400',
  };
  return (
    <button type="button" title={title} onClick={onClick} disabled={disabled} className={cx(base, styles[variant], className)}>
      {children}
    </button>
  );
}

export function Chip({
  children,
  color,
  className,
}: {
  children: React.ReactNode;
  color?: string;
  className?: string;
}) {
  return (
    <span
      className={cx('inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-medium sm:text-[11px]', className)}
      style={color ? { borderColor: `${color}55`, color, background: `${color}18` } : undefined}
    >
      {children}
    </span>
  );
}

export function Modal({
  open,
  onClose,
  title,
  children,
  wide,
  footer,
  dismissible = true,
}: {
  open: boolean;
  onClose?: () => void;
  title: React.ReactNode;
  children: React.ReactNode;
  wide?: boolean;
  footer?: React.ReactNode;
  dismissible?: boolean;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-0 backdrop-blur-sm sm:items-center sm:p-6">
      <div
        className={cx(
          'animate-rise flex max-h-[92vh] w-full flex-col overflow-hidden rounded-t-3xl border border-white/15 bg-[#0D1728] shadow-2xl sm:rounded-3xl',
          wide ? 'sm:max-w-4xl' : 'sm:max-w-lg',
        )}
      >
        <header className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-3">
          <h3 className="text-sm font-bold text-slate-100 sm:text-base">{title}</h3>
          {dismissible && onClose && (
            <button type="button" onClick={onClose} className="rounded-lg px-2 py-1 text-slate-400 hover:bg-white/10 hover:text-white">
              ✕
            </button>
          )}
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3">{children}</div>
        {footer && <footer className="border-t border-white/10 px-4 py-3">{footer}</footer>}
      </div>
    </div>
  );
}

export function Sparkline({
  data,
  color = '#38BDF8',
  height = 36,
  width = 160,
  fill = true,
}: {
  data: number[];
  color?: string;
  height?: number;
  width?: number;
  fill?: boolean;
}) {
  if (!data || data.length < 2) {
    return <div className="flex h-9 items-center text-[11px] text-slate-500">데이터 없음</div>;
  }
  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;
  const pts = data.map((v, i) => {
    const x = (i / (data.length - 1)) * width;
    const y = height - ((v - min) / range) * (height - 4) - 2;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });
  const path = `M${pts.join(' L')}`;
  const area = `${path} L${width},${height} L0,${height} Z`;
  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="h-9 w-full" preserveAspectRatio="none">
      {fill && <path d={area} fill={`${color}22`} />}
      <path d={path} fill="none" stroke={color} strokeWidth={1.6} strokeLinecap="round" />
    </svg>
  );
}

export function Divider({ className }: { className?: string }) {
  return <div className={cx('h-px w-full bg-white/10', className)} />;
}

export function fmt(n: number, digits = 0): string {
  return n.toLocaleString('ko-KR', { maximumFractionDigits: digits, minimumFractionDigits: digits });
}

export function fmtWon(n: number): string {
  const v = Math.round(n);
  if (Math.abs(v) >= 10000) return `${(v / 10000).toFixed(2)}조`;
  return `${v.toLocaleString('ko-KR')}억`;
}
