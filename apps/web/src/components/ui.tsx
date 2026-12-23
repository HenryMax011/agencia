import type { ButtonHTMLAttributes, ReactNode } from 'react'

export function Panel({
  children,
  className = '',
  soft = false,
}: {
  children: ReactNode
  className?: string
  soft?: boolean
}) {
  return <div className={`${soft ? 'surface-soft' : 'surface'} ${className}`}>{children}</div>
}

export function Badge({
  children,
  tone = 'default',
}: {
  children: ReactNode
  tone?: 'default' | 'accent' | 'success' | 'warn' | 'danger'
}) {
  const map = {
    default: 'badge',
    accent: 'badge badge-accent',
    success: 'badge badge-success',
    warn: 'badge badge-warn',
    danger: 'badge badge-danger',
  }
  return <span className={map[tone]}>{children}</span>
}

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger'
}

export function Button({
  variant = 'secondary',
  className = '',
  children,
  ...props
}: ButtonProps) {
  const variants = {
    primary: 'btn btn-primary',
    secondary: 'btn btn-secondary',
    ghost: 'btn btn-ghost',
    danger: 'btn btn-danger',
  }
  return (
    <button className={`${variants[variant]} ${className}`} type="button" {...props}>
      {children}
    </button>
  )
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string
  description: string
  action?: ReactNode
}) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
      <div className="relative mb-5 h-16 w-16">
        <div className="absolute inset-0 rounded-3xl border border-accent/30 bg-accent/10" />
        <div className="absolute inset-3 rounded-2xl border border-dashed border-line" />
        <div className="absolute top-2 right-2 h-2 w-2 rounded-full bg-accent" />
      </div>
      <h3 className="font-display text-2xl font-bold tracking-tight text-text">{title}</h3>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-muted">{description}</p>
      {action ? <div className="mt-6">{action}</div> : null}
    </div>
  )
}

export function SectionTitle({
  title,
  hint,
  action,
}: {
  title: string
  hint?: string
  action?: ReactNode
}) {
  return (
    <div className="mb-4 flex items-center justify-between gap-3">
      <div>
        <h3 className="font-display text-lg font-bold tracking-tight text-text">{title}</h3>
        {hint ? <p className="mt-0.5 text-xs text-muted">{hint}</p> : null}
      </div>
      {action}
    </div>
  )
}
