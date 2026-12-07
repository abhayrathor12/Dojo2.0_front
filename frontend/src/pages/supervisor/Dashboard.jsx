import { ArrowRight, Award, CheckCheck, ClipboardCheck, Inbox, Users } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api, { parseApiError } from '../../api/client'
import { EmptyState } from '../../components/DataBits'
import LevelBadge from '../../components/LevelBadge'
import { LevelDistribution, StatTile } from '../../components/Stats'
import { Alert, Avatar, PageHeader, Spinner } from '../../components/ui'
import { useAuth } from '../../context/AuthContext'
import { fmtDate } from '../../utils/format'
import { REVIEW_STATUS, StatusChip } from '../../utils/moduleStatus'

export function ScorePill({ score, total, passed }) {
  return (
    <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-bold tabular-nums ring-1 ring-inset ${
      passed ? 'bg-emerald-50 text-emerald-700 ring-emerald-200' : 'bg-red-50 text-red-700 ring-red-200'}`}>
      {score}/{total}
    </span>
  )
}

export function timeAgo(value) {
  const mins = Math.round((Date.now() - new Date(value)) / 60000)
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins} min ago`
  const hrs = Math.round(mins / 60)
  if (hrs < 24) return `${hrs} hr${hrs === 1 ? '' : 's'} ago`
  const days = Math.round(hrs / 24)
  return days < 30 ? `${days} day${days === 1 ? '' : 's'} ago` : fmtDate(value)
}

export default function SupervisorDashboard() {
  const { user } = useAuth()
  const [data, setData] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    api.get('/supervisor/stats/').then((r) => setData(r.data)).catch((e) => setError(parseApiError(e).message))
  }, [])

  if (error) return <Alert>{error}</Alert>
  if (!data) return <div className="grid place-items-center py-20 text-brand-600"><Spinner className="h-7 w-7" /></div>

  return (
    <>
      <PageHeader title={`Welcome, ${user.first_name}`} subtitle="Review completed trainings and promote employees." />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile icon={ClipboardCheck} label="Pending reviews" value={data.pending} sub={data.pending ? 'Waiting for your decision' : 'All caught up'} to="/supervisor/reviews" />
        <StatTile icon={CheckCheck} label="Reviewed this week" value={data.reviewed_week} sub={`${data.my_reviews} reviewed by you in total`} to="/supervisor/history" />
        <StatTile icon={Award} label="Promotions this month" value={data.promotions_month} sub="Level-ups approved" to="/supervisor/history?decision=PROMOTED" />
        <StatTile icon={Users} label="Active employees" value={data.employees} sub="Across all levels" to="/supervisor/employees" />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-5">
        <section className="card lg:col-span-3">
          <div className="flex items-center justify-between px-5 pt-5 sm:px-6">
            <div>
              <h2 className="font-semibold text-slate-900">Waiting for review</h2>
              <p className="text-sm text-slate-500">Oldest submissions first.</p>
            </div>
            {data.pending > 0 && <Link to="/supervisor/reviews" className="text-sm font-semibold text-brand-600 hover:text-brand-700">View all ({data.pending})</Link>}
          </div>
          {data.pending_preview.length === 0 ? (
            <EmptyState icon={Inbox} title="No pending reviews" text="When employees submit a test, it will appear here." />
          ) : (
            <ul className="mt-3 divide-y divide-slate-100">
              {data.pending_preview.map((r) => (
                <li key={r.id}>
                  <Link to={`/supervisor/reviews/${r.id}`} className="group flex items-center gap-3 px-5 py-3.5 hover:bg-slate-50 sm:px-6">
                    <Avatar user={r.employee} size="h-10 w-10" />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-semibold text-slate-900">{r.employee.full_name}</div>
                      <div className="truncate text-xs text-slate-500">{r.module.title} · attempt {r.attempt_no} · {timeAgo(r.submitted_at)}</div>
                    </div>
                    <ScorePill {...r} />
                    <ArrowRight className="h-4 w-4 text-slate-300 group-hover:text-brand-600" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card p-5 sm:p-6 lg:col-span-2">
          <h2 className="font-semibold text-slate-900">Employees by level</h2>
          <p className="mb-5 text-sm text-slate-500">Active employees. Click a level to see them.</p>
          <LevelDistribution byLevel={data.by_level} total={data.employees} linkBase="/supervisor/employees" dojo={data.advance_dojo} />
        </section>
      </div>

      <section className="card mt-6">
        <div className="flex items-center justify-between px-5 pt-5 sm:px-6">
          <h2 className="font-semibold text-slate-900">Recent decisions</h2>
          <Link to="/supervisor/history" className="text-sm font-semibold text-brand-600 hover:text-brand-700">Full history</Link>
        </div>
        {data.recent_decisions.length === 0 ? (
          <p className="px-6 py-10 text-center text-sm text-slate-500">No reviews have been completed yet.</p>
        ) : (
          <ul className="mt-3 divide-y divide-slate-100">
            {data.recent_decisions.map((r) => (
              <li key={r.id}>
                <Link to={`/supervisor/reviews/${r.id}`} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-5 py-3 hover:bg-slate-50 sm:px-6">
                  <Avatar user={r.employee} size="h-9 w-9" />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-medium text-slate-900">{r.employee.full_name} · <span className="font-normal text-slate-500">{r.module.title}</span></div>
                    <div className="text-xs text-slate-500">{r.reviewed_by_name} · {fmtDate(r.reviewed_at, true)}</div>
                  </div>
                  {r.review_status === 'PROMOTED' && <LevelBadge level={r.level_after} showName={false} />}
                  <StatusChip map={REVIEW_STATUS} value={r.review_status} />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  )
}
