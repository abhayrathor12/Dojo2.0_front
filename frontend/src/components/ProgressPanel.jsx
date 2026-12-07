import { ArrowRight, CheckCircle2, MessageSquareText, XCircle } from 'lucide-react'
import { Link } from 'react-router-dom'
import { fmtDate } from '../utils/format'
import { MODULE_STATUS, REVIEW_STATUS, StatusChip } from '../utils/moduleStatus'

/** Per-module training progress for one employee (admin + supervisor views). */
export default function ProgressPanel({ modules, reviewLinkBase }) {
  const done = modules.filter((m) => m.status === 'completed').length
  return (
    <section className="card">
      <div className="flex items-center justify-between gap-3 px-5 pt-5 sm:px-6">
        <h2 className="font-semibold text-slate-900">Training progress</h2>
        <span className="text-sm text-slate-500"><b className="text-slate-900">{done}</b> of {modules.length} completed</span>
      </div>
      <ul className="mt-3 divide-y divide-slate-100">
        {modules.map((m) => {
          const a = m.latest_attempt
          const st = MODULE_STATUS[m.status]
          return (
            <li key={m.code} className="px-5 py-4 sm:px-6">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                <div className="min-w-0 flex-1">
                  <div className="font-medium text-slate-900">{m.title}{m.is_optional && <span className="ml-1.5 text-xs font-normal text-slate-400">(optional)</span>}</div>
                  <div className="mt-1 flex items-center gap-2">
                    <div className="h-1.5 w-24 rounded-full bg-slate-100">
                      <div className={`h-1.5 rounded-full ${m.steps_done === m.steps_total ? 'bg-emerald-500' : 'bg-brand-600'}`} style={{ width: `${(m.steps_done / m.steps_total) * 100}%` }} />
                    </div>
                    <span className="text-xs tabular-nums text-slate-500">{m.steps_done}/{m.steps_total} steps</span>
                  </div>
                </div>
                {st && <StatusChip value={m.status} />}
              </div>
              {a && (
                <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 rounded-xl bg-slate-50 px-3 py-2.5 text-xs text-slate-600">
                  <span className="flex items-center gap-1.5 font-semibold text-slate-800">
                    {a.passed ? <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" /> : <XCircle className="h-3.5 w-3.5 text-red-500" />}
                    Attempt {a.attempt_no}: {a.score}/{a.total}
                  </span>
                  <span>Submitted {fmtDate(a.submitted_at)}</span>
                  <StatusChip map={REVIEW_STATUS} value={a.review_status} />
                  {a.reviewed_by_name && <span>by {a.reviewed_by_name}</span>}
                  {reviewLinkBase && (
                    <Link to={`${reviewLinkBase}/${a.id}`} className="ml-auto inline-flex items-center gap-1 font-semibold text-brand-600 hover:text-brand-700">
                      {a.review_status === 'PENDING' ? 'Review now' : 'View'} <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  )}
                  {a.remarks && (
                    <p className="flex w-full gap-1.5 text-slate-700"><MessageSquareText className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" /> {a.remarks}</p>
                  )}
                </div>
              )}
            </li>
          )
        })}
      </ul>
    </section>
  )
}
