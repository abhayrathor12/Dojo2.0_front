import { useState } from 'react'

/**
 * Donut for a part-to-whole split (<= 5 segments).
 * Segments: [{ key, label, value, color }] in a validated order (adjacent hues separable).
 * 2px surface gap between segments, legend with label + value + % (never colour alone), hover highlight.
 */
export function DonutChart({ segments, centerLabel = 'Total', size = 180 }) {
  const [hover, setHover] = useState(null)
  const total = segments.reduce((s, x) => s + x.value, 0)
  const r = 70
  const stroke = 22
  const c = 2 * Math.PI * r
  let offset = 0
  const active = hover !== null ? segments[hover] : null

  return (
    <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-center">
      <div className="relative shrink-0" style={{ width: size, height: size }}>
        <svg viewBox="0 0 180 180" className="h-full w-full -rotate-90" role="img"
          aria-label={segments.map((s) => `${s.label} ${s.value}`).join(', ')}>
          <circle cx="90" cy="90" r={r} fill="none" stroke="var(--color-slate-100)" strokeWidth={stroke} />
          {total > 0 && segments.map((s, i) => {
            if (!s.value) return null
            const len = (s.value / total) * c
            const gap = segments.filter((x) => x.value).length > 1 ? 2 : 0
            const el = (
              <circle
                key={s.key} cx="90" cy="90" r={r} fill="none" stroke={s.color}
                strokeWidth={hover === i ? stroke + 4 : stroke}
                strokeDasharray={`${Math.max(len - gap, 0.01)} ${c - Math.max(len - gap, 0.01)}`}
                strokeDashoffset={-offset}
                className="cursor-pointer transition-[stroke-width] duration-150"
                opacity={hover === null || hover === i ? 1 : 0.35}
                onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}
                onTouchStart={() => setHover(i)}
              />
            )
            offset += len
            return el
          })}
        </svg>
        <div className="pointer-events-none absolute inset-0 grid place-items-center text-center">
          <div>
            <div className="text-2xl font-bold tabular-nums text-slate-900">{active ? active.value : total}</div>
            <div className="max-w-[6.5rem] text-xs font-medium text-slate-500">{active ? active.label : centerLabel}</div>
          </div>
        </div>
      </div>
      <ul className="w-full space-y-2">
        {segments.map((s, i) => (
          <li key={s.key}
            className={`flex items-center gap-3 rounded-lg px-2 py-1.5 text-sm transition ${hover === i ? 'bg-slate-50' : ''}`}
            onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
            <span className="h-3 w-3 shrink-0 rounded-sm" style={{ background: s.color }} />
            <span className="flex-1 text-slate-700">{s.label}</span>
            <span className="font-semibold tabular-nums text-slate-900">{s.value}</span>
            <span className="w-10 text-right text-xs tabular-nums text-slate-400">{total ? Math.round((s.value / total) * 100) : 0}%</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

/** Horizontal bars, one hue; label left, value right (magnitude per category). */
export function BarList({ rows, max: maxProp, suffix = '' }) {
  const [hover, setHover] = useState(null)
  const max = maxProp ?? Math.max(1, ...rows.map((r) => r.value))
  return (
    <ul className="space-y-3">
      {rows.map((r, i) => (
        <li key={r.key} className="grid grid-cols-[minmax(0,8.5rem)_1fr_auto] items-center gap-3 text-sm sm:grid-cols-[10rem_1fr_auto]"
          onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}
          title={`${r.label}: ${r.value}${suffix}`}>
          <span className="truncate text-slate-700">{r.label}</span>
          <div className="h-3 rounded-full bg-slate-100">
            <div className={`h-3 rounded-full transition-all ${hover === i ? 'bg-brand-700' : 'bg-brand-500'}`}
              style={{ width: r.value ? `max(${(r.value / max) * 100}%, 6px)` : 0 }} />
          </div>
          <span className="w-16 text-right tabular-nums">
            <b className="text-slate-900">{r.value}</b>{r.sub && <span className="ml-1 text-xs text-slate-400">{r.sub}</span>}
          </span>
        </li>
      ))}
    </ul>
  )
}
