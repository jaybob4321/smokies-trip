import type { ButtonHTMLAttributes, ReactNode } from 'react'
import type { Warning } from '../lib/schedule'

export function cx(...a: (string | false | null | undefined)[]) { return a.filter(Boolean).join(' ') }

type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'ghost' | 'quiet' | 'danger'; size?: 'sm' | 'md' }
export function Button({ variant = 'ghost', size = 'md', className, ...rest }: BtnProps) {
  return (
    <button
      {...rest}
      className={cx(
        'inline-flex items-center justify-center gap-1.5 rounded-md font-semibold transition-colors disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap',
        size === 'sm' ? 'text-[13px] px-2 py-1' : 'text-sm px-3 py-1.5',
        variant === 'primary' && 'bg-spruce text-surface hover:opacity-90',
        variant === 'ghost' && 'border border-line bg-surface text-ink hover:bg-sunk',
        variant === 'quiet' && 'text-muted hover:text-ink hover:bg-sunk',
        variant === 'danger' && 'text-bad hover:bg-bad/10',
        className,
      )}
    />
  )
}

export function Badge({ children, tone = 'neutral', title }: { children: ReactNode; tone?: 'neutral' | 'ok' | 'warn' | 'bad' | 'haze' | 'moss' | 'ember'; title?: string }) {
  const tones = {
    neutral: 'bg-sunk text-muted',
    ok: 'bg-ok/10 text-ok',
    warn: 'bg-warn/15 text-warn',
    bad: 'bg-bad/10 text-bad',
    haze: 'bg-haze/10 text-haze',
    moss: 'bg-moss/15 text-moss',
    ember: 'bg-ember/10 text-ember',
  }
  return <span title={title} className={cx('inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[12px] font-semibold leading-tight', tones[tone])}>{children}</span>
}

export function Est() {
  return <span title="Estimate — not a verified price" className="ml-1 rounded border border-line px-1 text-[10px] font-semibold uppercase tracking-wide text-muted">est</span>
}

export function Section({ title, eyebrow, actions, children, className }: { title?: ReactNode; eyebrow?: string; actions?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cx('rounded-lg border border-line bg-surface', className)}>
      {(title || actions) && (
        <header className="flex flex-wrap items-end justify-between gap-2 border-b border-line px-4 py-3">
          <div className="min-w-0">
            {eyebrow && <div className="eyebrow">{eyebrow}</div>}
            {title && <h2 className="font-display text-xl font-semibold leading-tight">{title}</h2>}
          </div>
          {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </header>
      )}
      <div className="p-4">{children}</div>
    </section>
  )
}

export function Field({ label, children, hint, htmlFor }: { label: string; children: ReactNode; hint?: ReactNode; htmlFor?: string }) {
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <label htmlFor={htmlFor} className="text-[13px] font-semibold text-muted">{label}</label>
      {children}
      {hint && <div className="text-[12px] text-muted">{hint}</div>}
    </div>
  )
}

export function Warnings({ items, compact }: { items: Warning[]; compact?: boolean }) {
  if (!items.length) return null
  const tone = { info: 'border-haze/40 bg-haze/5 text-ink', warn: 'border-warn/50 bg-warn/10 text-ink', bad: 'border-bad/50 bg-bad/10 text-ink' }
  const mark = { info: 'i', warn: '!', bad: '×' }
  const col = { info: 'bg-haze', warn: 'bg-warn', bad: 'bg-bad' }
  return (
    <ul className={cx('flex flex-col', compact ? 'gap-1' : 'gap-1.5')}>
      {items.map((w, i) => (
        <li key={i} className={cx('flex items-start gap-2 rounded border px-2 py-1 text-[13px]', tone[w.level])}>
          <span className={cx('mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-full text-[11px] font-bold text-surface', col[w.level])}>{mark[w.level]}</span>
          <span>{w.text}</span>
        </li>
      ))}
    </ul>
  )
}

export function Meter({ value, max, over }: { value: number; max: number; over?: boolean }) {
  const pct = Math.min(100, (value / Math.max(1, max)) * 100)
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-sunk" role="meter" aria-valuenow={Math.round(value)} aria-valuemax={max}>
      <div className={cx('h-full rounded-full transition-all', over ? 'bg-bad' : pct > 90 ? 'bg-warn' : 'bg-spruce')} style={{ width: pct + '%' }} />
    </div>
  )
}

const P = { fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const }
export const Icon = {
  play: (c = '') => <svg className={c} width="16" height="16" viewBox="0 0 24 24"><path d="M7 4.5v15l12-7.5z" fill="currentColor" /></svg>,
  pause: (c = '') => <svg className={c} width="16" height="16" viewBox="0 0 24 24"><rect x="6" y="4.5" width="4" height="15" rx="1" fill="currentColor" /><rect x="14" y="4.5" width="4" height="15" rx="1" fill="currentColor" /></svg>,
  restart: (c = '') => <svg className={c} width="16" height="16" viewBox="0 0 24 24" {...P}><path d="M3 12a9 9 0 1 0 3-6.7" /><path d="M3 3v6h6" /></svg>,
  skip: (c = '') => <svg className={c} width="16" height="16" viewBox="0 0 24 24"><path d="M5 5v14l10-7z" fill="currentColor" /><rect x="16" y="5" width="3" height="14" rx="1" fill="currentColor" /></svg>,
  up: (c = '') => <svg className={c} width="14" height="14" viewBox="0 0 24 24" {...P}><path d="m6 15 6-6 6 6" /></svg>,
  down: (c = '') => <svg className={c} width="14" height="14" viewBox="0 0 24 24" {...P}><path d="m6 9 6 6 6-6" /></svg>,
  plus: (c = '') => <svg className={c} width="14" height="14" viewBox="0 0 24 24" {...P}><path d="M12 5v14M5 12h14" /></svg>,
  trash: (c = '') => <svg className={c} width="14" height="14" viewBox="0 0 24 24" {...P}><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" /></svg>,
  grip: (c = '') => <svg className={c} width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><circle cx="9" cy="6" r="1.6" /><circle cx="15" cy="6" r="1.6" /><circle cx="9" cy="12" r="1.6" /><circle cx="15" cy="12" r="1.6" /><circle cx="9" cy="18" r="1.6" /><circle cx="15" cy="18" r="1.6" /></svg>,
  car: (c = '') => <svg className={c} width="16" height="16" viewBox="0 0 24 24" {...P}><path d="M5 16V11l2-5h10l2 5v5M3 16h18v3h-3M6 19H3" /><circle cx="7.5" cy="16" r="1.5" /><circle cx="16.5" cy="16" r="1.5" /></svg>,
  boot: (c = '') => <svg className={c} width="16" height="16" viewBox="0 0 24 24" {...P}><circle cx="13" cy="4" r="2" /><path d="m9 21 3-7 3 3v4M7 12l3-5 4 2 3 4M10 7l-2 6" /></svg>,
  bed: (c = '') => <svg className={c} width="16" height="16" viewBox="0 0 24 24" {...P}><path d="M3 18V7M3 14h18v4M21 14v-2a3 3 0 0 0-3-3h-7v5" /><circle cx="7" cy="11" r="2" /></svg>,
  clock: (c = '') => <svg className={c} width="14" height="14" viewBox="0 0 24 24" {...P}><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>,
  map: (c = '') => <svg className={c} width="16" height="16" viewBox="0 0 24 24" {...P}><path d="m9 4-6 2v14l6-2 6 2 6-2V4l-6 2z" /><path d="M9 4v14M15 6v14" /></svg>,
  sun: (c = '') => <svg className={c} width="14" height="14" viewBox="0 0 24 24" {...P}><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></svg>,
  close: (c = '') => <svg className={c} width="16" height="16" viewBox="0 0 24 24" {...P}><path d="M6 6l12 12M18 6 6 18" /></svg>,
}
