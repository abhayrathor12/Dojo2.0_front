import { Trophy } from 'lucide-react'
import { Link } from 'react-router-dom'
import LevelBadge, { LEVELS } from './LevelBadge'

export function StatTile({ icon: Icon, label, value, sub, to }) {
  const body = (
    <div className="card flex h-full items-start gap-4 p-5 transition hover:border-brand-200 hover:shadow-md">
      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-600">
        <Icon className="h-5 w-5" />
      </span>
      <div className="min-w-0">
        <div className="text-sm font-medium text-slate-500">{label}</div>
        <div className="mt-0.5 text-2xl font-bold tabular-nums text-slate-900">{value}</div>
        {sub && <div className="mt-0.5 text-xs text-slate-500">{sub}</div>}
      </div>
    </div>
  )
  return to ? <Link to={to}>{body}</Link> : body
}

/** Single-hue horizontal bars: magnitude per level, value printed as text. */
export function LevelDistribution({ byLevel, total, linkBase, dojo }) {
  const max = Math.max(1, ...Object.values(byLevel), dojo?.completed ?? 0)
  return (
    <div className="space-y-3">
      {Object.entries(byLevel).map(([level, n]) => {
        const pct = total ? Math.round((n / total) * 100) : 0
        return (
          <Link
            key={level}
            to={`${linkBase}?level=${level}`}
            className="group grid grid-cols-[7.5rem_1fr_4.5rem] items-center gap-3 rounded-lg py-1 sm:grid-cols-[9rem_1fr_5rem]"
            title={`${level} · ${LEVELS[level].name}: ${n} employee${n === 1 ? '' : 's'} (${pct}%)`}
          >
            <LevelBadge level={level} />
            <div className="h-3 rounded-full bg-slate-100">
              <div
                className="h-3 rounded-full bg-brand-500 transition-all group-hover:bg-brand-600"
                style={{ width: n ? `max(${(n / max) * 100}%, 6px)` : 0 }}
              />
            </div>
            <div className="text-right text-sm tabular-nums">
              <span className="font-semibold text-slate-900">{n}</span>
              <span className="ml-1 text-slate-400">{pct}%</span>
            </div>
          </Link>
        )
      })}
      {dojo && (
        // Advance Dojo: the training after L4 (employees stay L4), so it is listed under the levels.
        <Link
          to={`${linkBase}?level=ADVANCE_DOJO`}
          className="group grid grid-cols-[7.5rem_1fr_4.5rem] items-center gap-3 rounded-lg border-t border-dashed border-slate-200 pt-3 sm:grid-cols-[9rem_1fr_5rem]"
          title={`Advance Dojo completed: ${dojo.completed} of ${dojo.eligible} L4 employee${dojo.eligible === 1 ? '' : 's'} · ${dojo.in_training} in training`}
        >
          <span className="inline-flex w-fit items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-700 ring-1 ring-inset ring-amber-200">
            <Trophy className="h-3.5 w-3.5" /> Advance Dojo
          </span>
          <div>
            <div className="h-3 rounded-full bg-slate-100">
              <div
                className="h-3 rounded-full bg-amber-500 transition-all group-hover:bg-amber-600"
                style={{ width: dojo.completed ? `max(${(dojo.completed / max) * 100}%, 6px)` : 0 }}
              />
            </div>
            <div className="mt-1 text-[11px] text-slate-500">
              {dojo.completed} of {dojo.eligible} L4 completed · {dojo.in_training} in training
            </div>
          </div>
          <div className="text-right text-sm tabular-nums">
            <span className="font-semibold text-slate-900">{dojo.completed}</span>
            <span className="ml-1 text-slate-400">{total ? Math.round((dojo.completed / total) * 100) : 0}%</span>
          </div>
        </Link>
      )}
    </div>
  )
}
