import { useEffect, useMemo, useRef, useState } from 'react'

const H = 200
const PAD = { top: 12, right: 8, bottom: 28, left: 32 }

function niceMax(v) {
  if (v <= 4) return 4
  const step = 10 ** Math.floor(Math.log10(v))
  return Math.ceil(v / step) * step
}

const fmtWeek = (iso) => new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })

/**
 * Single-series column chart (tests submitted per week).
 * One hue, thin rounded columns anchored to the baseline, recessive grid,
 * hover tooltip on a full-height hit target, and a data table fallback.
 */
export default function WeeklyChart({ data, valueKey = 'submitted', label = 'Tests submitted', extraKey, extraLabel }) {
  const [hover, setHover] = useState(null)
  const [width, setWidth] = useState(640)
  const box = useRef(null)
  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setWidth(Math.max(280, Math.round(e.contentRect.width))))
    ro.observe(box.current)
    return () => ro.disconnect()
  }, [])
  const max = useMemo(() => niceMax(Math.max(0, ...data.map((d) => d[valueKey]))), [data, valueKey])
  const ticks = [0, max / 2, max]
  const innerW = width - PAD.left - PAD.right
  const innerH = H - PAD.top - PAD.bottom
  const slot = data.length ? innerW / data.length : innerW
  const barW = Math.max(4, Math.min(28, slot * 0.6))
  const labelEvery = Math.ceil(data.length / Math.max(1, Math.floor(innerW / 56)))
  const y = (v) => PAD.top + innerH - (v / max) * innerH
  const total = data.reduce((s, d) => s + d[valueKey], 0)

  return (
    <div>
      <div className="relative w-full min-w-0 overflow-hidden" ref={box}>
        <svg width={width} height={H} role="img" aria-label={`${label} per week, ${total} in total`} className="block">
          {ticks.map((t) => (
            <g key={t}>
              <line x1={PAD.left} x2={width - PAD.right} y1={y(t)} y2={y(t)} stroke="var(--color-slate-200)" strokeDasharray={t ? '3 3' : undefined} />
              <text x={PAD.left - 8} y={y(t)} dy="0.32em" textAnchor="end" className="fill-slate-400 text-[11px] tabular-nums">{t}</text>
            </g>
          ))}
          {data.map((d, i) => {
            const cx = PAD.left + slot * i + slot / 2
            const v = d[valueKey]
            const h = (v / max) * innerH
            const r = Math.min(4, barW / 2, h)
            const x0 = cx - barW / 2
            const yTop = PAD.top + innerH - h
            const path = h > 0
              ? `M${x0},${PAD.top + innerH} V${yTop + r} Q${x0},${yTop} ${x0 + r},${yTop} H${x0 + barW - r} Q${x0 + barW},${yTop} ${x0 + barW},${yTop + r} V${PAD.top + innerH} Z`
              : null
            return (
              <g key={d.week_start}>
                {hover === i && <rect x={cx - slot / 2} y={PAD.top} width={slot} height={innerH} fill="var(--color-brand-50)" />}
                {path && <path d={path} fill={hover === i ? '#1a40b0' : '#2f6bf0'} />}
                {i % labelEvery === 0 && (
                  <text x={cx} y={H - 8} textAnchor="middle" className="fill-slate-400 text-[11px]">{fmtWeek(d.week_start)}</text>
                )}
                <rect
                  x={cx - slot / 2} y={PAD.top} width={slot} height={innerH} fill="transparent"
                  onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}
                  onTouchStart={() => setHover(i)}
                />
              </g>
            )
          })}
        </svg>
        {hover !== null && data[hover] && (
          <div
            className="pointer-events-none absolute z-10 -translate-x-1/2 whitespace-nowrap rounded-lg border border-slate-200 bg-surface px-3 py-2 text-xs shadow-lg"
            style={{ left: Math.min(Math.max(PAD.left + slot * hover + slot / 2, 70), width - 70), top: 0 }}
          >
            <div className="font-semibold text-slate-900">Week of {fmtWeek(data[hover].week_start)}</div>
            <div className="mt-0.5 flex items-center gap-1.5 text-slate-600">
              <span className="h-2 w-2 rounded-sm bg-brand-500" /> {label}: <b className="tabular-nums text-slate-900">{data[hover][valueKey]}</b>
            </div>
            {extraKey && <div className="text-slate-600">{extraLabel}: <b className="tabular-nums text-slate-900">{data[hover][extraKey]}</b></div>}
          </div>
        )}
      </div>
      <details className="mt-2 text-sm">
        <summary className="cursor-pointer text-xs font-medium text-slate-500 hover:text-slate-700">View as table</summary>
        <div className="mt-2 max-h-60 overflow-auto rounded-lg border border-slate-100">
          <table className="w-full text-xs">
            <thead className="sticky top-0 bg-slate-50 text-left text-slate-500">
              <tr><th className="px-3 py-2">Week of</th><th className="px-3 py-2 text-right">{label}</th>{extraKey && <th className="px-3 py-2 text-right">{extraLabel}</th>}</tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.map((d) => (
                <tr key={d.week_start}>
                  <td className="px-3 py-1.5">{fmtWeek(d.week_start)}</td>
                  <td className="px-3 py-1.5 text-right tabular-nums">{d[valueKey]}</td>
                  {extraKey && <td className="px-3 py-1.5 text-right tabular-nums">{d[extraKey]}</td>}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  )
}
