import {
  ClipboardCheck, ShieldCheck, UserPlus, Users,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api, { parseApiError } from '../../api/client'
import LevelBadge from '../../components/LevelBadge'
import { BarList, DonutChart } from '../../components/Charts'
import { LevelDistribution, StatTile } from '../../components/Stats'
import { Alert, Avatar, PageHeader, Spinner } from '../../components/ui'
import { fmtDate } from '../../utils/format'

// Validated order: adjacent hues stay separable (red never touches amber).
const OUTCOMES = [
  { key: 'PROMOTED', label: 'Promoted', color: '#059669' },
  { key: 'REJECTED', label: 'Retake requested', color: '#dc2626' },
  { key: 'APPROVED', label: 'Approved', color: '#2f6bf0' },
  { key: 'PENDING', label: 'Pending review', color: '#d97706' },
]

export default function AdminDashboard() {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    api.get('/admin/stats/').then((r) => setData(r.data)).catch((e) => setError(parseApiError(e).message))
  }, [])

  if (error) return <Alert>{error}</Alert>
  if (!data) return <div className="grid place-items-center py-20 text-brand-600"><Spinner className="h-7 w-7" /></div>

  const { employees, supervisors, recent_employees: recent } = data
  const completedMax = Math.max(1, employees.total)

  return (
    <>
      <PageHeader title="Admin dashboard" subtitle="Overview of employees, supervisors, reviews and training progress." />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile icon={Users} label="Total employees" value={employees.total} sub={`${employees.active} active`} to="/admin/employees" />
        <StatTile icon={UserPlus} label="New this week" value={employees.new_this_week} sub="Self-registered sign-ups" to="/admin/employees" />
        <StatTile icon={ShieldCheck} label="Supervisors" value={supervisors.total} sub={`${supervisors.active} active`} to="/admin/supervisors" />
        <StatTile icon={ClipboardCheck} label="Pending reviews" value={data.pending_reviews} sub={data.pending_reviews ? 'Tests waiting for a supervisor' : 'All tests reviewed'} to="/admin/report" />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-5">
        <section className="card p-5 sm:p-6 lg:col-span-3">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <h2 className="font-semibold text-slate-900">Employees by level</h2>
              <p className="text-sm text-slate-500">Click a level to see those employees.</p>
            </div>
          </div>
          <LevelDistribution byLevel={employees.by_level} total={employees.total} linkBase="/admin/employees" dojo={employees.advance_dojo} />
        </section>

        <section className="card lg:col-span-2">
          <div className="flex items-center justify-between px-5 pt-5 sm:px-6">
            <h2 className="font-semibold text-slate-900">Recent sign-ups</h2>
            <Link to="/admin/employees" className="text-sm font-semibold text-brand-600 hover:text-brand-700">View all</Link>
          </div>
          {recent.length === 0 ? (
            <p className="px-6 py-10 text-center text-sm text-slate-500">No employees have registered yet.</p>
          ) : (
            <ul className="mt-3 divide-y divide-slate-100">
              {recent.map((u) => (
                <li key={u.id}>
                  <Link to={`/admin/employees/${u.id}`} className="flex items-center gap-3 px-5 py-3 hover:bg-slate-50 sm:px-6">
                    <Avatar user={u} size="h-9 w-9" />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-medium text-slate-900">{u.full_name}</div>
                      <div className="text-xs text-slate-500">{fmtDate(u.date_joined)}</div>
                    </div>
                    <LevelBadge level={u.level} showName={false} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <section className="card p-5 sm:p-6">
          <div className="mb-5 flex items-start justify-between gap-3">
            <div>
              <h2 className="font-semibold text-slate-900">Test review outcomes</h2>
              <p className="text-sm text-slate-500">All submitted tests by supervisor decision.</p>
            </div>
            <Link to="/admin/report" className="shrink-0 text-sm font-semibold text-brand-600 hover:text-brand-700">Report</Link>
          </div>
          <DonutChart centerLabel="Tests" segments={OUTCOMES.map((o) => ({ ...o, value: data.review_outcomes[o.key] ?? 0 }))} />
        </section>
        <section className="card p-5 sm:p-6">
          <div className="mb-5">
            <h2 className="font-semibold text-slate-900">Completions by training</h2>
            <p className="text-sm text-slate-500">Employees who have completed each training (out of {employees.total}).</p>
          </div>
          <BarList
            max={completedMax}
            rows={data.completions.map((m) => ({
              key: m.code, label: m.title, value: m.completed,
              sub: employees.total ? `${Math.round((m.completed / employees.total) * 100)}%` : '',
            }))}
          />
        </section>
      </div>
    </>
  )
}
