import { AlertCircle, CheckCircle2, Loader2 } from 'lucide-react'

import logoDark from '../assets/technoviz-logo-dark.png'
import logoLight from '../assets/technoviz-logo.png'

/**
 * TechnoViz brand lockup with the "Dojo 2.0" product line.
 * light = on navy backgrounds (white wordmark); otherwise navy wordmark, white in dark mode.
 * size = 'md' | 'lg'; tagline = show "Dojo 2.0 · Training & Skill Development".
 */
export function Logo({ light = false, size = 'md', tagline = true }) {
  const lg = size === 'lg'
  const img = `w-auto ${lg ? 'h-20' : tagline ? 'h-11' : 'h-8'}`
  return (
    <div className="inline-flex flex-col items-start leading-none">
      {light ? (
        <img src={logoLight} alt="TechnoViz Automation" className={img} />
      ) : (
        <>
          <img src={logoDark} alt="TechnoViz Automation" className={`${img} dark:hidden`} />
          <img src={logoLight} alt="TechnoViz Automation" className={`${img} hidden dark:block`} />
        </>
      )}
      {tagline && (
        <div className={`mt-2.5 flex items-center gap-1.5 whitespace-nowrap font-medium ${lg ? 'text-sm' : 'text-[11px]'} ${light ? 'text-navy-200' : 'text-slate-500'}`}>
          <span className="rounded bg-brand-600 px-1.5 py-0.5 font-bold text-white">Dojo 2.0</span>
          Training &amp; Skill Development
        </div>
      )}
    </div>
  )
}

/** System employee code (EMP001) as a small mono pill. */
export function EmpId({ id, className = '' }) {
  if (!id) return null
  return (
    <span className={`inline-flex items-center rounded-md bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-semibold tracking-wide text-slate-600 ring-1 ring-inset ring-slate-200 ${className}`}>
      {id}
    </span>
  )
}

export function Spinner({ className = 'h-5 w-5' }) {
  return <Loader2 className={`animate-spin ${className}`} />
}

export function FullPageLoader() {
  return (
    <div className="grid min-h-dvh place-items-center text-brand-600">
      <Spinner className="h-8 w-8" />
    </div>
  )
}

export function Alert({ type = 'error', children }) {
  if (!children) return null
  const styles = type === 'success'
    ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
    : 'border-red-200 bg-red-50 text-red-700'
  const Icon = type === 'success' ? CheckCircle2 : AlertCircle
  return (
    <div role="alert" className={`flex items-start gap-2.5 rounded-xl border px-3.5 py-3 text-sm ${styles}`}>
      <Icon className="mt-0.5 h-4 w-4 shrink-0" />
      <div>{children}</div>
    </div>
  )
}

export function Avatar({ user, size = 'h-10 w-10', text = 'text-sm' }) {
  const initials = `${user?.first_name?.[0] ?? ''}${user?.last_name?.[0] ?? ''}`.toUpperCase() || '?'
  if (user?.photo) {
    return <img src={user.photo} alt={user.full_name} className={`${size} shrink-0 rounded-full object-cover ring-2 ring-surface`} />
  }
  return (
    <span className={`${size} ${text} grid shrink-0 place-items-center rounded-full bg-brand-100 font-semibold text-brand-700 ring-2 ring-surface`}>
      {initials}
    </span>
  )
}

export function PageHeader({ title, subtitle, actions }) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  )
}

export function Field({ label, error, hint, children, className = '' }) {
  return (
    <div className={className}>
      {label && <label className="label">{label}</label>}
      {children}
      {error ? <p className="field-error">{error}</p> : hint ? <p className="mt-1 text-xs text-slate-500">{hint}</p> : null}
    </div>
  )
}
