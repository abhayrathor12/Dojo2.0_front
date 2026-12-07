import { Award, Check, CheckCircle2, CircleDashed, Clock, FileSpreadsheet, FileText, PlayCircle, RotateCcw, Search, Users } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import api, { parseApiError } from '../../api/client'
import LevelBadge from '../../components/LevelBadge'
import { Alert, EmpId, PageHeader, Spinner } from '../../components/ui'
import { useToast } from '../../context/ToastContext'
import { downloadFile } from '../../utils/download'
import { fmtDate } from '../../utils/format'

const PERIODS = [['7d', 'Last 7 days'], ['last_week', 'Last week'], ['last_month', 'Last month'], ['custom', 'Custom']]
const TRAININGS = [
  ['L0', 'L0 · not started'], ['L1', 'L1'], ['L2', 'L2'], ['L3', 'L3'], ['L4', 'L4'], ['ADVANCE_DOJO', 'Advance Dojo'], ['QUALITY', 'Quality'], ['HR', 'HR'], ['EXTERNAL', 'External'],
]
const RESULT_STYLE = {
  not_started: 'bg-slate-100 text-slate-500 ring-slate-300',
  promoted: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  approved: 'bg-sky-50 text-sky-700 ring-sky-200',
  rejected: 'bg-red-50 text-red-700 ring-red-200',
  pending: 'bg-amber-50 text-amber-700 ring-amber-200',
  in_progress: 'bg-slate-100 text-slate-600 ring-slate-200',
}

function Chip({ active, onClick, children }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={active}
      className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-sm font-medium transition ${
        active ? 'border-brand-600 bg-brand-600 text-white' : 'border-slate-200 bg-surface text-slate-600 hover:border-brand-300 hover:text-brand-700'}`}>
      {active && <Check className="h-3.5 w-3.5" />}{children}
    </button>
  )
}

function Count({ icon: Icon, label, value, tone }) {
  return (
    <div className="card flex items-center gap-3 p-3.5">
      <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg ${tone}`}><Icon className="h-[18px] w-[18px]" /></span>
      <div>
        <div className="text-lg font-bold tabular-nums leading-tight text-slate-900">{value}</div>
        <div className="text-xs text-slate-500">{label}</div>
      </div>
    </div>
  )
}

/** Training activity report. Admin: /api/admin/activity; supervisor: /api/supervisor/activity. */
export default function TrainingActivity({ apiBase = '/admin/activity', employeeBase = '/admin/employees' }) {
  const toast = useToast()
  const [period, setPeriod] = useState('7d')
  const [range, setRange] = useState({ from: '', to: '' })
  const [modules, setModules] = useState(TRAININGS.map(([c]) => c))
  const [applied, setApplied] = useState(null) // the query behind the table (and exports)
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState('')

  const allOn = modules.length === TRAININGS.length
  const toggle = (c) => setModules((m) => (m.includes(c) ? m.filter((x) => x !== c) : [...m, c]))
  const customMissing = period === 'custom' && (!range.from || !range.to)
  const canSubmit = modules.length > 0 && !customMissing && !loading

  const submit = (e) => {
    e.preventDefault()
    const query = { period, modules: modules.join(','), ...(period === 'custom' ? range : {}) }
    setLoading(true)
    setError('')
    api.get(`${apiBase}/`, { params: query })
      .then((r) => { setData(r.data); setApplied(query) })
      .catch((err) => setError(parseApiError(err).message))
      .finally(() => setLoading(false))
  }

  const download = async (kind) => {
    setBusy(kind)
    try {
      await downloadFile(`${apiBase}/export/${kind}/`, applied, `training-report.${kind}`)
      toast.success(`${kind === 'pdf' ? 'PDF' : 'Excel'} downloaded.`)
    } catch {
      toast.error('Could not create the file. Please try again.')
    } finally {
      setBusy('')
    }
  }

  const s = data?.summary

  return (
    <>
      <PageHeader
        title="Report"
        subtitle="See which employees worked on chosen trainings in a period, and their results."
        actions={(
          <>
            <button className="btn-secondary" onClick={() => download('xlsx')} disabled={Boolean(busy) || !data?.rows.length} title={data ? 'Download the table as Excel' : 'Press “Show employees” first'}>
              {busy === 'xlsx' ? <Spinner className="h-4 w-4" /> : <FileSpreadsheet className="h-4 w-4 text-emerald-600" />} Excel
            </button>
            <button className="btn-secondary" onClick={() => download('pdf')} disabled={Boolean(busy) || !data?.rows.length} title={data ? 'Download the table as PDF' : 'Press “Show employees” first'}>
              {busy === 'pdf' ? <Spinner className="h-4 w-4" /> : <FileText className="h-4 w-4 text-red-600" />} PDF
            </button>
          </>
        )}
      />

      <form onSubmit={submit} className="card mb-6 space-y-4 p-4 sm:p-5">
        <div>
          <span className="label">Period</span>
          <div className="flex flex-wrap gap-2">
            {PERIODS.map(([k, l]) => <Chip key={k} active={period === k} onClick={() => setPeriod(k)}>{l}</Chip>)}
          </div>
          {period === 'custom' && (
            <div className="mt-3 grid max-w-md grid-cols-2 gap-3">
              <label className="block"><span className="label">From</span>
                <input type="date" className="input" value={range.from} max={range.to || undefined}
                  onChange={(e) => setRange((r) => ({ ...r, from: e.target.value }))} />
              </label>
              <label className="block"><span className="label">To</span>
                <input type="date" className="input" value={range.to} min={range.from || undefined}
                  onChange={(e) => setRange((r) => ({ ...r, to: e.target.value }))} />
              </label>
            </div>
          )}
        </div>

        <div>
          <div className="flex items-center justify-between">
            <span className="label">Trainings</span>
            <button type="button" className="mb-1.5 text-xs font-semibold text-brand-600 hover:text-brand-700"
              onClick={() => setModules(allOn ? [] : TRAININGS.map(([c]) => c))}>
              {allOn ? 'Clear all' : 'Select all'}
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {TRAININGS.map(([c, l]) => <Chip key={c} active={modules.includes(c)} onClick={() => toggle(c)}>{l}</Chip>)}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 border-t border-slate-100 pt-4">
          <button type="submit" className="btn-primary" disabled={!canSubmit}>
            {loading ? <Spinner className="h-4 w-4" /> : <Search className="h-4 w-4" />} Show employees
          </button>
          {modules.length === 0 && <span className="text-sm text-slate-500">Select at least one training.</span>}
          {modules.includes('L0') && <span className="text-xs text-slate-500">L0 lists every employee who has not started any training yet (period not applied).</span>}
          {customMissing && <span className="text-sm text-slate-500">Choose both From and To dates.</span>}
        </div>
      </form>

      {error && <Alert>{error}</Alert>}

      {!data && !error && (
        <div className="card grid place-items-center px-6 py-16 text-center">
          <Users className="mb-3 h-10 w-10 text-slate-300" />
          <p className="font-medium text-slate-700">Choose a period and trainings, then press “Show employees”.</p>
        </div>
      )}

      {data && (
        <div className="space-y-4">
          <p className="text-sm text-slate-500">Showing: <span className="font-medium text-slate-700">{data.filters_text}</span></p>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 xl:grid-cols-7">
            <Count icon={Users} label="Employees" value={s.employees} tone="bg-brand-50 text-brand-600" />
            <Count icon={CircleDashed} label="Not started" value={s.not_started} tone="bg-slate-100 text-slate-500" />
            <Count icon={Award} label="Promoted" value={s.promoted} tone="bg-emerald-50 text-emerald-600" />
            <Count icon={CheckCircle2} label="Approved" value={s.approved} tone="bg-sky-50 text-sky-600" />
            <Count icon={RotateCcw} label="Rejected – retake" value={s.rejected} tone="bg-red-50 text-red-600" />
            <Count icon={Clock} label="Pending review" value={s.pending} tone="bg-amber-50 text-amber-600" />
            <Count icon={PlayCircle} label="No test yet" value={s.in_progress} tone="bg-slate-100 text-slate-500" />
          </div>

          <section className="card overflow-hidden">
            {data.rows.length === 0 ? (
              <p className="px-6 py-14 text-center text-sm text-slate-500">No employees found for this period and these trainings.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[1080px] text-sm">
                  <thead>
                    <tr className="border-b border-slate-100 bg-slate-50/60 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                      <th className="px-4 py-3">#</th>
                      <th className="px-3 py-3">Emp ID</th>
                      <th className="px-3 py-3">Employee</th>
                      <th className="px-3 py-3">Level now</th>
                      <th className="px-3 py-3">Training</th>
                      <th className="px-3 py-3 text-right">Material</th>
                      <th className="px-3 py-3 text-right">Tests</th>
                      <th className="px-3 py-3">Last score</th>
                      <th className="px-3 py-3">Result</th>
                      <th className="px-3 py-3">Reviewed by</th>
                      <th className="px-4 py-3">Test date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.rows.map((r, i) => (
                      <tr key={`${r.user_id}-${r.module}`} className="hover:bg-slate-50/60">
                        <td className="px-4 py-3 tabular-nums text-slate-400">{i + 1}</td>
                        <td className="px-3 py-3"><EmpId id={r.employee_id} /></td>
                        <td className="px-3 py-3">
                          <Link to={`${employeeBase}/${r.user_id}`} className="font-medium text-slate-900 hover:text-brand-700">{r.name}</Link>
                          <div className="text-xs text-slate-500">{r.email}{r.mobile ? ` · ${r.mobile}` : ''}</div>
                        </td>
                        <td className="px-3 py-3"><LevelBadge level={r.level} showName={false} /></td>
                        <td className={`px-3 py-3 whitespace-nowrap ${r.result_key === 'not_started' ? 'italic text-slate-400' : 'text-slate-700'}`}>
                          {r.training}
                          {r.result_key === 'not_started' && <div className="text-xs not-italic text-slate-500">Joined {fmtDate(r.registered)}</div>}
                        </td>
                        <td className="px-3 py-3 text-right tabular-nums text-slate-700">{r.materials}</td>
                        <td className="px-3 py-3 text-right tabular-nums text-slate-700">{r.attempts}</td>
                        <td className="px-3 py-3 whitespace-nowrap tabular-nums text-slate-700">{r.score}</td>
                        <td className="px-3 py-3">
                          <span className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${RESULT_STYLE[r.result_key]}`}>
                            {r.result}
                          </span>
                        </td>
                        <td className="px-3 py-3 text-slate-600">{r.reviewed_by || '—'}</td>
                        <td className="px-4 py-3 whitespace-nowrap text-slate-600">{r.test_date ? fmtDate(r.test_date) : '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}
    </>
  )
}
