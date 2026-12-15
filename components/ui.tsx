import type { ReactNode } from 'react'
import Link from 'next/link'
import { cn } from '@/lib/utils'

const TONES = {
  neutral: 'border-line bg-canvas text-ink-500',
  brand: 'border-secondary-100 bg-secondary-50 text-secondary-700',
  ok: 'border-ok/20 bg-ok-50 text-ok',
  warn: 'border-warn/20 bg-warn-50 text-warn',
  bad: 'border-bad/20 bg-bad-50 text-bad',
  info: 'border-info/20 bg-info-50 text-info',
} as const

export type Tone = keyof typeof TONES

export function Badge({ tone = 'neutral', children, className }: { tone?: Tone; children: ReactNode; className?: string }) {
  return <span className={cn('badge', TONES[tone], className)}>{children}</span>
}

export function Card({ children, className, as: Tag = 'div' }: { children: ReactNode; className?: string; as?: 'div' | 'article' | 'section' }) {
  return <Tag className={cn('card', className)}>{children}</Tag>
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  action,
  className,
}: {
  eyebrow?: string
  title: string
  description?: string
  action?: ReactNode
  className?: string
}) {
  return (
    <div className={cn('mb-6 flex flex-wrap items-end justify-between gap-4', className)}>
      <div className="max-w-2xl">
        {eyebrow && <p className="mb-2 text-[15px] font-semibold uppercase tracking-[0.12em] text-secondary">{eyebrow}</p>}
        <h2 className="text-[27.5px] font-semibold leading-tight sm:text-[32.5px]">{title}</h2>
        {description && <p className="mt-2 text-[17.5px] leading-relaxed text-ink-500">{description}</p>}
      </div>
      {action}
    </div>
  )
}

export function PageHeader({ eyebrow, title, description, actions }: { eyebrow?: string; title: string; description?: string; actions?: ReactNode }) {
  return (
    <header className="mb-6 flex flex-wrap items-start justify-between gap-4 border-b border-line pb-5">
      <div className="max-w-3xl">
        {eyebrow && <p className="mb-1.5 text-[16.5px] font-semibold uppercase tracking-[0.12em] text-ink-400">{eyebrow}</p>}
        <h1 className="text-[30px] font-semibold leading-tight sm:text-[35px]">{title}</h1>
        {description && <p className="mt-2 text-[17px] leading-relaxed text-ink-500">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </header>
  )
}

export function Stat({ label, value, hint, tone = 'neutral' }: { label: string; value: ReactNode; hint?: string; tone?: 'neutral' | 'brand' | 'ok' | 'warn' | 'bad' }) {
  const accent = { neutral: 'text-ink', brand: 'text-secondary-700', ok: 'text-ok', warn: 'text-warn', bad: 'text-bad' }[tone]
  return (
    <div className="card px-4 py-3.5">
      <p className="text-[16.5px] font-medium uppercase tracking-[0.06em] text-ink-400">{label}</p>
      <p className={cn('num mt-1.5 text-[27.5px] font-semibold leading-none', accent)}>{value}</p>
      {hint && <p className="mt-1.5 text-[15px] leading-snug text-ink-400">{hint}</p>}
    </div>
  )
}

export function Empty({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="rounded-card border border-dashed border-line bg-white px-6 py-12 text-center">
      <p className="text-[19px] font-medium text-ink">{title}</p>
      {children && <div className="mx-auto mt-2 max-w-md text-[16.5px] leading-relaxed text-ink-500">{children}</div>}
      {action && <div className="mt-4 flex justify-center">{action}</div>}
    </div>
  )
}

export function Callout({ tone = 'info', title, children }: { tone?: Tone; title?: string; children: ReactNode }) {
  const border = {
    neutral: 'border-line bg-canvas',
    brand: 'border-secondary-100 bg-secondary-50',
    ok: 'border-ok/20 bg-ok-50',
    warn: 'border-warn/20 bg-warn-50',
    bad: 'border-bad/20 bg-bad-50',
    info: 'border-info/20 bg-info-50',
  }[tone]
  const text = { neutral: 'text-ink', brand: 'text-secondary-700', ok: 'text-ok', warn: 'text-warn', bad: 'text-bad', info: 'text-info' }[tone]
  return (
    <div className={cn('rounded-xl border px-4 py-3.5', border)}>
      {title && <p className={cn('mb-1 text-[15.5px] font-semibold', text)}>{title}</p>}
      <div className="text-[16.5px] leading-relaxed text-ink-700">{children}</div>
    </div>
  )
}

export function KeyValue({ items, columns = 2 }: { items: [string, ReactNode][]; columns?: 1 | 2 | 3 }) {
  return (
    <dl className={cn('grid gap-x-6 gap-y-3.5', columns === 1 ? '' : columns === 3 ? 'sm:grid-cols-3' : 'sm:grid-cols-2')}>
      {items.map(([key, value]) => (
        <div key={key}>
          <dt className="text-[15.5px] font-medium uppercase tracking-[0.05em] text-ink-400">{key}</dt>
          <dd className="mt-0.5 text-[17px] leading-snug text-ink">{value}</dd>
        </div>
      ))}
    </dl>
  )
}

export function LinkButton({ href, children, variant = 'secondary', className }: { href: string; children: ReactNode; variant?: 'primary' | 'secondary' | 'ghost'; className?: string }) {
  const styles = variant === 'primary' ? 'btn-primary' : variant === 'ghost' ? 'btn-ghost' : 'btn-secondary'
  return (
    <Link href={href} className={cn(styles, className)}>
      {children}
    </Link>
  )
}

export function DemoNotice({ className }: { className?: string }) {
  return (
    <div className={cn('flex items-center gap-2 rounded-lg border border-warn/20 bg-warn-50 px-3 py-2 text-[15px] text-warn', className)}>
      <span className="font-semibold uppercase tracking-[0.06em]">Demo data</span>
      <span className="text-ink-500">Not a live procurement opportunity. Buyers, references and links are fictional.</span>
    </div>
  )
}