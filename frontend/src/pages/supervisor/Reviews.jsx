import {
  ArrowRight, Award, CheckCircle2, ClipboardCheck, FileSpreadsheet, FileText, Gauge, History, ListChecks, RotateCcw, ThumbsUp,
} from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import api, { parseApiError } from '../../api/client'
import { EmptyState, Pagination, SearchInput, TableSkeleton } from '../../components/DataBits'
import LevelBadge from '../../components/LevelBadge'
import { StatTile } from '../../components/Stats'
import { Alert, Avatar, EmpId, PageHeader, Spinner } from '../../components/ui'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { downloadFile } from '../../utils/download'
import { fmtDate } from '../../utils/format'
import { REVIEW_STATUS, StatusChip } from '../../utils/moduleStatus'
import { PERIODS, presetRange } from '../../utils/periods'
import { ScorePill, timeAgo } from './Dashboard'

const PAGE_SIZE = 20
const MODULES = [
  ['L1', 'L1 Training'], ['L2', 'L2 Training'], ['L3', 'L3 Training'], ['L4', 'L4 Training'], ['ADVANCE_DOJO', 'Advance Dojo'],
  ['QUALITY', 'Quality Training'], ['HR', 'HR Training'], ['EXTERNAL', 'External Training'],
]
const pct = (v) => (v === null || v === undefined ? '—' : `${v}%`)

function Select({ label, value, onChange, children }) {
  return (
    <label className="block min-w-0">
      <span className="label">{label}</span>
      <select className="input" value={value} onChange={(e) => onChange(e.target.value)}>{children}</select>
    </label>
  )
}

/** mode="pending" -> review queue; mode="history" -> report-style history with filters, totals and export. */
export default function Reviews({ mode = 'pending' }) {
  const pending = mode === 'pending'
  const toast = useToast()
  const { user } = useAuth()
  const { pathname } = useLocation()
  // Admin's own (read-only) review pages, unless the admin is working in the Supervisor view.
  const reviewBase = user.role === 'ADMIN' && !pathname.startsWith('/supervisor') ? '/admin/reviews' : '/supervisor/reviews'
  const [params, setParams] = useSearchParams()
  const get = (k, d = '') => params.get(k) || d
  const search = get('search')
  const module = get('module')
  const decision = get('decision')
  const reviewer = get('reviewer') || (get('mine') ? 'me' : '')
  const level = get('level')
  const period = get('range', 'all')
  const page = Number(get('page', '1'))
  const range = period === 'custom' ? { from: get('from'), to: get('to') } : presetRange(period)

  const [data, setData] = useState(null)
  const [summary, setSummary] = useState(null)
  const [reviewers, setReviewers] = useState([])
  const [error, setError] = useState('')
  const [busy, setBusy] = useState('')

  const update = useCallback((changes) => {
    setParams((prev) => {
      const next = new URLSearchParams(prev)
      Object.entries(changes).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)))
      next.delete('mine')
      if (!('page' in changes)) next.delete('page')
      return next
    }, { replace: true })
  }, [setParams])

  const filters = pending
    ? { status: 'pending', search: search || undefined, module: module || undefined }
    : {
        status: 'reviewed', search: search || undefined, module: module || undefined, decision: decision || undefined,
        reviewer: reviewer || undefined, level: level || undefined, from: range.from || undefined, to: range.to || undefined,
      }
  const key = JSON.stringify(filters)

  useEffect(() => {
    if (pending) return
    api.get('/supervisor/reviewers/').then((r) => setReviewers(r.data)).catch(() => {})
  }, [pending])

  useEffect(() => {
    const f = JSON.parse(key)
    setData(null)
    api.get('/supervisor/reviews/', { params: { ...f, page, page_size: PAGE_SIZE } })
      .then((r) => { setData(r.data); setError('') })
      .catch((e) => {
        if (e.response?.status === 404 && page > 1) update({ page: '' })
        else setError(parseApiError(e).message)
      })
    if (!pending) {
      setSummary(null)
      api.get('/supervisor/reviews/summary/', { params: f }).then((r) => setSummary(r.data)).catch(() => {})
    }
  }, [key, page, pending, update])

  const exportFile = async (kind) => {
    setBusy(kind)
    try {
      await downloadFile(`/supervisor/reviews/export/${kind}/`, JSON.parse(key), `${pending ? 'pending-reviews' : 'review-history'}.${kind}`)
      toast.success(`${kind === 'pdf' ? 'PDF' : 'Excel'} downloaded.`)
    } catch {
      toast.error('Could not create the file. Please try again.')
    } finally {
      setBusy('')
    }
  }

  const filtered = Boolean(search || module || decision || reviewer || level || (!pending && period !== 'all'))

  return (
    <>
      <PageHeader
        title={pending ? 'Pending reviews' : 'Review history'}
        subtitle={pending ? 'Employees who finished the study material and the test. Oldest first.' : 'Filter by date, training, decision, supervisor or level, then export.'}
        actions={(
          <>
            <button className="btn-secondary" onClick={() => exportFile('xlsx')} disabled={Boolean(busy) || (pending && data?.count === 0)}>
              {busy === 'xlsx' ? <Spinner className="h-4 w-4" /> : <FileSpreadsheet className="h-4 w-4 text-emerald-600" />} Excel
            </button>
            <button className="btn-secondary" onClick={() => exportFile('pdf')} disabled={Boolean(busy) || (pending && data?.count === 0)}>
              {busy === 'pdf' ? <Spinner className="h-4 w-4" /> : <FileText className="h-4 w-4 text-red-600" />} PDF
            </button>
          </>
        )}
      />

      {!pending && (
        <>
          <div className="card mb-6 p-4 sm:p-5">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
              <Select label="Period" value={period} onChange={(v) => update({ range: v === 'all' ? '' : v, from: '', to: '' })}>
                {PERIODS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
              </Select>
              {period === 'custom' && (
                <div className="grid grid-cols-2 gap-3 sm:col-span-2">
                  <label className="block"><span className="label">From</span>
                    <input type="date" className="input" value={get('from')} max={get('to') || undefined} onChange={(e) => update({ from: e.target.value })} />
                  </label>
                  <label className="block"><span className="label">To</span>
                    <input type="date" className="input" value={get('to')} min={get('from') || undefined} onChange={(e) => update({ to: e.target.value })} />
                  </label>
                </div>
              )}
              <Select label="Training" value={module} onChange={(v) => update({ module: v })}>
                <option value="">All trainings</option>
                {MODULES.map(([c, t]) => <option key={c} value={c}>{t}</option>)}
              </Select>
              <Select label="Decision" value={decision} onChange={(v) => update({ decision: v })}>
                <option value="">All decisions</option>
                <option value="PROMOTED">Promoted</option>
                <option value="APPROVED">Approved</option>
                <option value="REJECTED">Retake requested</option>
              </Select>
              <Select label="Reviewed by" value={reviewer} onChange={(v) => update({ reviewer: v })}>
                <option value="">All supervisors</option>
                <option value="me">Me</option>
                {reviewers.filter((r) => r.id !== user.id).map((r) => <option key={r.id} value={String(r.id)}>{r.name}{r.is_active ? '' : ' (inactive)'}</option>)}
              </Select>
              <Select label="Employee level" value={level} onChange={(v) => update({ level: v })}>
                <option value="">All levels</option>
                {['L0', 'L1', 'L2', 'L3', 'L4'].map((l) => <option key={l} value={l}>{l}</option>)}
              </Select>
            </div>
            <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center">
              <SearchInput value={search} onChange={(v) => update({ search: v })} placeholder="Search name, Emp ID or email" className="flex-1" />
              {filtered && <button className="btn-ghost" onClick={() => setParams({}, { replace: true })}>Clear filters</button>}
            </div>
          </div>

          <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-5">
            {summary ? (
              <>
                <StatTile icon={ListChecks} label="Reviews" value={summary.total} sub={PERIODS.find(([k]) => k === period)?.[1]} />
                <StatTile icon={Award} label="Promotions" value={summary.promoted} />
                <StatTile icon={ThumbsUp} label="Approvals" value={summary.approved} />
                <StatTile icon={RotateCcw} label="Retakes" value={summary.rejected} />
                <StatTile icon={Gauge} label="Pass rate" value={pct(summary.pass_rate)} sub={`Avg score ${pct(summary.avg_score)}`} />
              </>
            ) : Array.from({ length: 5 }).map((_, i) => <div key={i} className="card h-[106px] animate-pulse bg-slate-50" />)}
          </div>
        </>
      )}

      <div className="card">
        {pending && (
          <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:p-5">
            <SearchInput value={search} onChange={(v) => update({ search: v })} placeholder="Search name, Emp ID or email" className="flex-1" />
            <select value={module} onChange={(e) => update({ module: e.target.value })} className="input sm:w-52" aria-label="Training">
              <option value="">All trainings</option>
              {MODULES.map(([c, t]) => <option key={c} value={c}>{t}</option>)}
            </select>
          </div>
        )}

        {error && <div className="p-5"><Alert>{error}</Alert></div>}
        {!data && !error && <TableSkeleton />}
        {data && data.results.length === 0 && (
          <EmptyState
            icon={pending ? ClipboardCheck : History}
            title={filtered ? 'Nothing matches your filters' : pending ? 'All caught up!' : 'No reviews yet'}
            text={filtered ? 'Try a different period or filter.' : pending ? 'There are no tests waiting for review.' : 'Completed reviews will be listed here.'}
          />
        )}

        {data && data.results.length > 0 && (
          <>
            <table className="hidden w-full text-sm md:table">
              <thead>
                <tr className="border-b border-slate-100 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <th className="px-5 py-3">Employee</th>
                  <th className="px-5 py-3">Training</th>
                  <th className="px-5 py-3">Score</th>
                  <th className="px-5 py-3">{pending ? 'Submitted' : 'Decision'}</th>
                  {!pending && <th className="hidden px-5 py-3 lg:table-cell">Reviewed</th>}
                  <th className="w-24 px-5 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.results.map((r) => (
                  <tr key={r.id} className="group relative hover:bg-slate-50/70">
                    <td className="px-5 py-3">
                      <Link to={`${reviewBase}/${r.id}`} className="flex items-center gap-3 after:absolute after:inset-0">
                        <Avatar user={r.employee} size="h-9 w-9" />
                        <div className="min-w-0">
                          <div className="font-medium text-slate-900">{r.employee.full_name}</div>
                          <div className="mt-0.5 flex items-center gap-1.5"><EmpId id={r.employee.employee_id} /><LevelBadge level={r.employee.level} showName={false} /></div>
                        </div>
                      </Link>
                    </td>
                    <td className="px-5 py-3">
                      <div className="font-medium text-slate-800">{r.module.title}</div>
                      <div className="text-xs text-slate-500">Attempt {r.attempt_no}</div>
                    </td>
                    <td className="px-5 py-3"><ScorePill {...r} /></td>
                    <td className="px-5 py-3">
                      {pending ? (
                        <span className="text-slate-600" title={fmtDate(r.submitted_at, true)}>{timeAgo(r.submitted_at)}</span>
                      ) : (
                        <div className="flex flex-wrap items-center gap-1.5">
                          <StatusChip map={REVIEW_STATUS} value={r.review_status} />
                          {r.review_status === 'PROMOTED' && <span className="text-xs text-slate-500">{r.level_before} → {r.level_after}</span>}
                        </div>
                      )}
                    </td>
                    {!pending && (
                      <td className="hidden px-5 py-3 text-slate-600 lg:table-cell">
                        <div>{fmtDate(r.reviewed_at, true)}</div>
                        <div className="text-xs text-slate-500">by {r.reviewed_by_name || '—'}</div>
                      </td>
                    )}
                    <td className="px-5 py-3 text-right">
                      <span className={`inline-flex items-center gap-1 text-sm font-semibold ${pending ? 'text-brand-600' : 'text-slate-500 group-hover:text-brand-600'}`}>
                        {pending ? 'Review' : 'View'} <ArrowRight className="h-4 w-4" />
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <ul className="divide-y divide-slate-100 md:hidden">
              {data.results.map((r) => (
                <li key={r.id}>
                  <Link to={`${reviewBase}/${r.id}`} className="flex items-start gap-3 p-4 active:bg-slate-50">
                    <Avatar user={r.employee} size="h-11 w-11" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate font-medium text-slate-900">{r.employee.full_name}</span>
                        <ScorePill {...r} />
                      </div>
                      <div className="truncate text-sm text-slate-600"><EmpId id={r.employee.employee_id} className="mr-1.5" />{r.module.title} · attempt {r.attempt_no}</div>
                      <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                        {pending ? <span>Submitted {timeAgo(r.submitted_at)}</span> : (
                          <>
                            <StatusChip map={REVIEW_STATUS} value={r.review_status} />
                            <span>{fmtDate(r.reviewed_at)} · {r.reviewed_by_name}</span>
                          </>
                        )}
                      </div>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
            <Pagination page={page} pageSize={PAGE_SIZE} count={data.count} onPage={(p) => update({ page: String(p) })} />
          </>
        )}
      </div>
      {!pending && summary && summary.total > 0 && (
        <p className="mt-3 flex items-center gap-1.5 text-xs text-slate-500"><CheckCircle2 className="h-3.5 w-3.5" /> Exports include every review that matches the filters, not just this page.</p>
      )}
    </>
  )
}
