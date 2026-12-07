import { Award, CheckCircle2, ClipboardCheck, Clock, FileSpreadsheet, FileText, Gauge, RotateCcw } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import api, { parseApiError } from '../../api/client'
import LevelBadge from '../../components/LevelBadge'
import { LevelDistribution, StatTile } from '../../components/Stats'
import WeeklyChart from '../../components/WeeklyChart'
import { Alert, PageHeader, Spinner } from '../../components/ui'
import { useToast } from '../../context/ToastContext'
import { downloadFile } from '../../utils/download'
import { fmtDate } from '../../utils/format'
import { PERIODS, presetRange } from '../../utils/periods'

const MODULES = [
  ['L1', 'L1 Training'], ['L2', 'L2 Training'], ['L3', 'L3 Training'], ['L4', 'L4 Training'], ['ADVANCE_DOJO', 'Advance Dojo'],
  ['QUALITY', 'Quality Training'], ['HR', 'HR Training'], ['EXTERNAL', 'External Training'],
]
const pct = (v) => (v === null || v === undefined ? '—' : `${v}%`)

function RateBar({ value }) {
  if (value === null || value === undefined) return <span className="text-slate-400">—</span>
  return (
    <div className="flex items-center gap-2">
      <div className="h-1.5 w-16 rounded-full bg-slate-100">
        <div className="h-1.5 rounded-full bg-brand-500" style={{ width: `${value}%` }} />
      </div>
      <span className="w-9 text-right tabular-nums text-slate-700">{value}%</span>
    </div>
  )
}

async function download(kind, params, toast, setBusy) {
  setBusy(kind)
  try {
    await downloadFile(`/admin/reports/export/${kind}/`, params, `training-report.${kind}`)
    toast.success(`${kind === 'pdf' ? 'PDF' : 'Excel'} report downloaded.`)
  } catch {
    toast.error('Could not create the report. Please try again.')
  } finally {
    setBusy('')
  }
}

export default function Reports() {
  const toast = useToast()
  const [params, setParams] = useSearchParams()
  const preset = params.get('range') || '30'
  const module = params.get('module') || ''
  const custom = { from: params.get('from') || '', to: params.get('to') || '' }
  const range = preset === 'custom' ? custom : presetRange(preset)
  const query = { from: range.from || undefined, to: range.to || undefined, module: module || undefined }

  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState('')

  const update = useCallback((changes) => {
    setParams((prev) => {
      const next = new URLSearchParams(prev)
      Object.entries(changes).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)))
      return next
    }, { replace: true })
  }, [setParams])

  const key = JSON.stringify(query)
  useEffect(() => {
    setData(null)
    setError('')
    api.get('/admin/reports/', { params: JSON.parse(key) })
      .then((r) => setData(r.data))
      .catch((e) => setError(parseApiError(e).message))
  }, [key])

  const s = data?.summary
  const rangeLabel = PERIODS.find(([k]) => k === preset)?.[1]

  return (
    <>
      <PageHeader
        title="Reports"
        subtitle="Training activity, results and promotions."
        actions={
          <>
            <button className="btn-secondary" onClick={() => download('xlsx', query, toast, setBusy)} disabled={Boolean(busy)}>
              {busy === 'xlsx' ? <Spinner className="h-4 w-4" /> : <FileSpreadsheet className="h-4 w-4 text-emerald-600" />} Excel
            </button>
            <button className="btn-secondary" onClick={() => download('pdf', query, toast, setBusy)} disabled={Boolean(busy)}>
              {busy === 'pdf' ? <Spinner className="h-4 w-4" /> : <FileText className="h-4 w-4 text-red-600" />} PDF
            </button>
          </>
        }
      />

      {/* Filters: one row above the charts */}
      <div className="card mb-6 grid gap-3 p-4 sm:grid-cols-2 sm:p-5 lg:grid-cols-4">
        <label className="block">
          <span className="label">Period</span>
          <select className="input" value={preset} onChange={(e) => update({ range: e.target.value === '30' ? '' : e.target.value, from: '', to: '' })}>
            {PERIODS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
          </select>
        </label>
        {preset === 'custom' && (
          <div className="grid grid-cols-2 gap-3 sm:col-span-2">
            <label className="block"><span className="label">From</span>
              <input type="date" className="input" value={custom.from} max={custom.to || undefined} onChange={(e) => update({ from: e.target.value })} />
            </label>
            <label className="block"><span className="label">To</span>
              <input type="date" className="input" value={custom.to} min={custom.from || undefined} onChange={(e) => update({ to: e.target.value })} />
            </label>
          </div>
        )}
        <label className="block">
          <span className="label">Training</span>
          <select className="input" value={module} onChange={(e) => update({ module: e.target.value })}>
            <option value="">All trainings</option>
            {MODULES.map(([c, t]) => <option key={c} value={c}>{t}</option>)}
          </select>
        </label>
      </div>

      {error && <Alert>{error}</Alert>}
      {!data && !error && <div className="grid place-items-center py-20 text-brand-600"><Spinner className="h-7 w-7" /></div>}

      {data && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
            <StatTile icon={ClipboardCheck} label="Tests submitted" value={s.submitted} sub={rangeLabel} />
            <StatTile icon={CheckCircle2} label="Pass rate" value={pct(s.pass_rate)} sub={`${s.passed} of ${s.submitted} all correct`} />
            <StatTile icon={Gauge} label="Average score" value={pct(s.avg_score)} sub="Correct answers" />
            <StatTile icon={Award} label="Promotions" value={s.promotions} sub={`${s.approvals} approvals · ${s.retakes} retakes`} />
            <StatTile icon={Clock} label="Pending review" value={s.pending_now} sub="Right now" to="/admin" />
          </div>

          <div className="grid gap-6 lg:grid-cols-5">
            <section className="card p-5 sm:p-6 lg:col-span-3">
              <h2 className="font-semibold text-slate-900">Tests submitted per week</h2>
              <p className="mb-4 text-sm text-slate-500">Hover a column for details.</p>
              <WeeklyChart data={data.weekly} extraKey="promotions" extraLabel="Promotions" />
            </section>
            <section className="card p-5 sm:p-6 lg:col-span-2">
              <h2 className="font-semibold text-slate-900">Employees by level</h2>
              <p className="mb-5 text-sm text-slate-500">Current level of all employees.</p>
              <LevelDistribution byLevel={data.by_level} total={Object.values(data.by_level).reduce((a, b) => a + b, 0)} linkBase="/admin/employees" />
            </section>
          </div>

          <section className="card overflow-hidden">
            <div className="px-5 pt-5 sm:px-6">
              <h2 className="font-semibold text-slate-900">Trainings</h2>
              <p className="text-sm text-slate-500">Status counts are current. Test figures follow the selected period.</p>
            </div>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[820px] text-sm">
                <thead>
                  <tr className="border-y border-slate-100 bg-slate-50/60 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                    <th className="px-5 py-3">Training</th>
                    <th className="px-3 py-3 text-right">Started</th>
                    <th className="px-3 py-3 text-right">In progress</th>
                    <th className="px-3 py-3 text-right">Pending</th>
                    <th className="px-3 py-3 text-right">Retake</th>
                    <th className="px-3 py-3 text-right">Completed</th>
                    <th className="px-3 py-3">Completion</th>
                    <th className="px-3 py-3 text-right">Tests</th>
                    <th className="px-3 py-3">Pass rate</th>
                    <th className="px-5 py-3 text-right">1st-try pass</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.modules.map((m) => (
                    <tr key={m.code} className="hover:bg-slate-50/60">
                      <td className="px-5 py-3 font-medium text-slate-900">{m.title}</td>
                      <td className="px-3 py-3 text-right tabular-nums">{m.started}</td>
                      <td className="px-3 py-3 text-right tabular-nums">{m.in_progress}</td>
                      <td className="px-3 py-3 text-right tabular-nums">{m.pending}</td>
                      <td className="px-3 py-3 text-right tabular-nums">{m.retake}</td>
                      <td className="px-3 py-3 text-right tabular-nums font-semibold text-slate-900">{m.completed}</td>
                      <td className="px-3 py-3"><RateBar value={m.completion_rate} /></td>
                      <td className="px-3 py-3 text-right tabular-nums">{m.submitted}</td>
                      <td className="px-3 py-3"><RateBar value={m.pass_rate} /></td>
                      <td className="px-5 py-3 text-right tabular-nums">{pct(m.first_try_pass_rate)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <div className="grid gap-6 lg:grid-cols-3">
            <section className="card lg:col-span-2">
              <div className="flex items-center justify-between px-5 pt-5 sm:px-6">
                <h2 className="font-semibold text-slate-900">Promotions <span className="font-normal text-slate-400">({data.promotions_total})</span></h2>
                {data.promotions_total > data.promotions.length && <span className="text-xs text-slate-500">Latest 100 shown · export for all</span>}
              </div>
              {data.promotions.length === 0 ? (
                <p className="px-6 py-10 text-center text-sm text-slate-500">No promotions in this period.</p>
              ) : (
                <ul className="mt-3 divide-y divide-slate-100">
                  {data.promotions.map((p, i) => (
                    <li key={i} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-5 py-3 sm:px-6">
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-sm font-medium text-slate-900">{p.employee}</div>
                        <div className="truncate text-xs text-slate-500">{p.module} · {p.score} · by {p.reviewed_by || '—'}</div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <LevelBadge level={p.from_level} showName={false} />
                        <span className="text-slate-400">→</span>
                        <LevelBadge level={p.to_level} showName={false} />
                      </div>
                      <span className="w-full text-xs text-slate-500 sm:w-28 sm:text-right">{fmtDate(p.reviewed_at)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
            <section className="card">
              <h2 className="px-5 pt-5 font-semibold text-slate-900 sm:px-6">Supervisor activity</h2>
              {data.supervisors.length === 0 ? (
                <p className="px-6 py-10 text-center text-sm text-slate-500">No reviews in this period.</p>
              ) : (
                <ul className="mt-3 divide-y divide-slate-100">
                  {data.supervisors.map((r) => (
                    <li key={r.name} className="px-5 py-3 sm:px-6">
                      <div className="flex items-center justify-between text-sm">
                        <span className="font-medium text-slate-900">{r.name}</span>
                        <span className="tabular-nums text-slate-600">{r.reviews} review{r.reviews === 1 ? '' : 's'}</span>
                      </div>
                      <div className="mt-1 flex gap-3 text-xs text-slate-500">
                        <span className="flex items-center gap-1"><Award className="h-3.5 w-3.5" /> {r.promoted} promoted</span>
                        <span className="flex items-center gap-1"><CheckCircle2 className="h-3.5 w-3.5" /> {r.approved} approved</span>
                        <span className="flex items-center gap-1"><RotateCcw className="h-3.5 w-3.5" /> {r.rejected} retakes</span>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </div>
      )}
    </>
  )
}
