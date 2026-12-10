import { CalendarDays, ChevronRight, FileSpreadsheet, FileText, LayoutGrid, List, Mail, Phone, Users } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import api, { parseApiError } from '../../api/client'
import { EmptyState, Pagination, SearchInput, StatusPill, TableSkeleton } from '../../components/DataBits'
import LevelBadge, { LEVELS, LevelMedal } from '../../components/LevelBadge'
import { Alert, Avatar, EmpId, PageHeader, Spinner } from '../../components/ui'
import { useToast } from '../../context/ToastContext'
import { downloadFile } from '../../utils/download'
import { fmtDate } from '../../utils/format'

const PAGE_SIZE = 20
const LEVEL_TABS = ['', 'L0', 'L1', 'L2', 'L3', 'L4', 'ADVANCE_DOJO']
const tabName = (lvl) => (lvl === 'ADVANCE_DOJO' ? 'Advance Dojo' : `${lvl} · ${LEVELS[lvl].name}`)
const VIEW_KEY = 'dojo-employee-view'

function ViewToggle({ view, onChange }) {
  const opts = [['grid', LayoutGrid, 'Grid view'], ['list', List, 'List view']]
  return (
    <div className="hidden rounded-xl bg-slate-100 p-1 md:flex" role="radiogroup" aria-label="View">
      {opts.map(([k, Icon, label]) => (
        <button key={k} type="button" role="radio" aria-checked={view === k} title={label} aria-label={label} onClick={() => onChange(k)}
          className={`grid h-8 w-9 place-items-center rounded-lg transition ${view === k ? 'bg-surface text-brand-700 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}>
          <Icon className="h-4 w-4" />
        </button>
      ))}
    </div>
  )
}

function EmployeeCard({ u, to }) {
  return (
    <Link to={to} className="group flex min-w-0 flex-col rounded-2xl border border-slate-200 bg-surface p-4 transition hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-md">
      <div className="flex items-start gap-3">
        <Avatar user={u} size="h-12 w-12" />
        <div className="min-w-0 flex-1">
          <div className="break-words font-semibold leading-snug text-slate-900 group-hover:text-brand-700">{u.full_name}</div>
          <div className="mt-1 flex flex-wrap items-center gap-1.5"><EmpId id={u.employee_id} /><StatusPill active={u.is_active} /></div>
        </div>
        <LevelMedal level={u.level} className="h-10 w-10" />
      </div>
      <div className="mt-4 space-y-1.5 text-xs text-slate-500">
        <div className="flex items-center gap-2"><Mail className="h-3.5 w-3.5 shrink-0" /><span className="truncate">{u.email}</span></div>
        <div className="flex items-center gap-2"><Phone className="h-3.5 w-3.5 shrink-0" />{u.mobile || '—'}</div>
        <div className="flex items-center gap-2"><CalendarDays className="h-3.5 w-3.5 shrink-0" />Joined {fmtDate(u.date_joined)}</div>
      </div>
      <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
        <LevelBadge level={u.level} />
        <ChevronRight className="h-4 w-4 text-slate-300 group-hover:text-brand-600" />
      </div>
    </Link>
  )
}

function GridSkeleton() {
  return (
    <div className="grid gap-4 p-4 sm:grid-cols-2 sm:p-5 lg:grid-cols-3 2xl:grid-cols-4">
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="animate-pulse rounded-2xl border border-slate-200 p-4">
          <div className="flex gap-3"><div className="h-12 w-12 rounded-full bg-slate-200" /><div className="flex-1 space-y-2"><div className="h-3 w-2/3 rounded bg-slate-200" /><div className="h-3 w-1/3 rounded bg-slate-100" /></div></div>
          <div className="mt-5 space-y-2"><div className="h-2.5 w-3/4 rounded bg-slate-100" /><div className="h-2.5 w-1/2 rounded bg-slate-100" /></div>
        </div>
      ))}
    </div>
  )
}

export default function Employees({ apiBase = '/admin/employees', linkBase = '/admin/employees', subtitle = 'Every employee account, with level and training progress.', canExport = false }) {
  const [params, setParams] = useSearchParams()
  const level = params.get('level') || ''
  const search = params.get('search') || ''
  const status = params.get('status') || ''
  const ordering = params.get('ordering') || 'newest'
  const page = Number(params.get('page') || 1)

  const [data, setData] = useState(null)
  const [counts, setCounts] = useState(null)
  const [error, setError] = useState('')
  const [view, setViewState] = useState(() => (localStorage.getItem(VIEW_KEY) === 'list' ? 'list' : 'grid'))
  const setView = (v) => { setViewState(v); localStorage.setItem(VIEW_KEY, v) }
  const toast = useToast()
  const [exporting, setExporting] = useState('')

  // Exports exactly what the page shows: the selected level, status, search and sort.
  const exportList = async (kind) => {
    setExporting(kind)
    try {
      const params = { level: level || undefined, search: search || undefined, status: status || undefined, ordering }
      await downloadFile(`${apiBase}/export/${kind}/`, params, `employees.${kind}`)
      toast.success(`${kind === 'pdf' ? 'PDF' : 'Excel'} downloaded.`)
    } catch {
      toast.error('Could not export the employee list. Please try again.')
    } finally {
      setExporting('')
    }
  }
  const exportScope = level === 'ADVANCE_DOJO' ? 'employees who completed Advance Dojo' : level ? `${level} · ${LEVELS[level].name} employees` : 'all employees'

  const update = useCallback((changes) => {
    setParams((prev) => {
      const next = new URLSearchParams(prev)
      Object.entries(changes).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)))
      if (!('page' in changes)) next.delete('page')
      return next
    }, { replace: true })
  }, [setParams])

  useEffect(() => {
    setData(null)
    const common = { search: search || undefined, status: status || undefined }
    Promise.all([
      api.get(`${apiBase}/`, { params: { ...common, level: level || undefined, ordering, page, page_size: PAGE_SIZE } }),
      api.get(`${apiBase}/level-counts/`, { params: common }),
    ])
      .then(([list, c]) => { setData(list.data); setCounts(c.data); setError('') })
      .catch((e) => {
        // A page beyond the end (e.g. after filtering) -> go back to page 1.
        if (e.response?.status === 404 && page > 1) update({ page: '' })
        else setError(parseApiError(e).message)
      })
  }, [apiBase, level, search, status, ordering, page, update])

  const filtered = Boolean(search || status || level)

  return (
    <>
      <PageHeader
        title="Employees" subtitle={subtitle}
        actions={canExport && (
          <>
            <span className="hidden self-center text-xs text-slate-500 xl:inline">Exports {exportScope}{search || status ? ' (filtered)' : ''}</span>
            <button className="btn-secondary" onClick={() => exportList('xlsx')} disabled={Boolean(exporting)} title={`Export ${exportScope} to Excel`}>
              {exporting === 'xlsx' ? <Spinner className="h-4 w-4" /> : <FileSpreadsheet className="h-4 w-4 text-emerald-600" />} Excel
            </button>
            <button className="btn-secondary" onClick={() => exportList('pdf')} disabled={Boolean(exporting)} title={`Export ${exportScope} to PDF`}>
              {exporting === 'pdf' ? <Spinner className="h-4 w-4" /> : <FileText className="h-4 w-4 text-red-600" />} PDF
            </button>
          </>
        )}
      />

      {/* Level tabs */}
      <div className="-mx-4 mb-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        <div className="flex w-max gap-2">
          {LEVEL_TABS.map((lvl) => {
            const active = level === lvl
            const n = counts ? (lvl ? counts[lvl] : counts.all) : null
            return (
              <button
                key={lvl || 'all'}
                onClick={() => update({ level: lvl })}
                className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-sm font-semibold transition ${
                  active ? 'border-brand-600 bg-brand-600 text-white shadow-sm' : 'border-slate-200 bg-surface text-slate-600 hover:border-slate-300'}`}
              >
                {lvl ? tabName(lvl) : 'All levels'}
                {n !== null && (
                  <span className={`rounded-full px-1.5 text-xs tabular-nums ${active ? 'bg-surface/20' : 'bg-slate-100 text-slate-500'}`}>{n}</span>
                )}
              </button>
            )
          })}
        </div>
      </div>

      <div className="card">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:p-5">
          <SearchInput value={search} onChange={(v) => update({ search: v })} placeholder="Search name, Emp ID, email or mobile" className="flex-1" />
          <div className="grid grid-cols-2 gap-3 sm:flex">
            <select value={status} onChange={(e) => update({ status: e.target.value })} className="input sm:w-40" aria-label="Status">
              <option value="">All statuses</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
            <select value={ordering} onChange={(e) => update({ ordering: e.target.value === 'newest' ? '' : e.target.value })} className="input sm:w-44" aria-label="Sort">
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
              <option value="name">Name A–Z</option>
              <option value="level">Highest level</option>
              <option value="level_asc">Lowest level</option>
            </select>
          </div>
          <ViewToggle view={view} onChange={setView} />
        </div>

        {error && <div className="p-5"><Alert>{error}</Alert></div>}
        {!data && !error && (view === 'grid' ? <GridSkeleton /> : <TableSkeleton />)}
        {data && data.results.length === 0 && (
          <EmptyState
            icon={Users}
            title={filtered ? 'No employees match your filters' : 'No employees yet'}
            text={filtered ? 'Try another level or search term.' : 'Employees appear here after an admin or supervisor adds them.'}
            action={filtered && <button className="btn-secondary" onClick={() => setParams({}, { replace: true })}>Clear filters</button>}
          />
        )}

        {data && data.results.length > 0 && (
          <>
            {view === 'grid' && (
              <div className="hidden gap-4 p-4 sm:p-5 md:grid md:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
                {data.results.map((u) => <EmployeeCard key={u.id} u={u} to={`${linkBase}/${u.id}`} />)}
              </div>
            )}
            <table className={`hidden w-full text-sm ${view === 'list' ? 'md:table' : ''}`}>
              <thead>
                <tr className="border-b border-slate-100 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <th className="px-5 py-3">Emp ID</th>
                  <th className="px-5 py-3">Employee</th>
                  <th className="px-5 py-3">Mobile</th>
                  <th className="px-5 py-3">Level</th>
                  <th className="hidden px-5 py-3 lg:table-cell">Registered</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="w-10 px-5 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.results.map((u) => (
                  <tr key={u.id} className="group relative hover:bg-slate-50/70">
                    <td className="px-5 py-3"><EmpId id={u.employee_id} /></td>
                    <td className="px-5 py-3">
                      <Link to={`${linkBase}/${u.id}`} className="flex items-center gap-3 after:absolute after:inset-0">
                        <Avatar user={u} size="h-9 w-9" />
                        <div className="min-w-0">
                          <div className="font-medium text-slate-900 group-hover:text-brand-700">{u.full_name}</div>
                          <div className="truncate text-xs text-slate-500">{u.email}</div>
                        </div>
                      </Link>
                    </td>
                    <td className="px-5 py-3 text-slate-600">{u.mobile || '—'}</td>
                    <td className="px-5 py-3"><LevelBadge level={u.level} /></td>
                    <td className="hidden px-5 py-3 text-slate-600 lg:table-cell">{fmtDate(u.date_joined)}</td>
                    <td className="px-5 py-3"><StatusPill active={u.is_active} /></td>
                    <td className="px-5 py-3 text-slate-300 group-hover:text-brand-600"><ChevronRight className="h-4 w-4" /></td>
                  </tr>
                ))}
              </tbody>
            </table>

            <ul className="divide-y divide-slate-100 md:hidden">
              {data.results.map((u) => (
                <li key={u.id}>
                  <Link to={`${linkBase}/${u.id}`} className="flex items-center gap-3 p-4 active:bg-slate-50">
                    <Avatar user={u} size="h-11 w-11" />
                    <div className="min-w-0 flex-1">
                      <div className="font-medium text-slate-900">{u.full_name}</div>
                      <div className="truncate text-xs text-slate-500">{u.email}</div>
                      <div className="mt-1.5 flex flex-wrap items-center gap-2">
                        <EmpId id={u.employee_id} />
                        <LevelBadge level={u.level} />
                        {!u.is_active && <StatusPill active={false} />}
                      </div>
                    </div>
                    <ChevronRight className="h-4 w-4 text-slate-300" />
                  </Link>
                </li>
              ))}
            </ul>
            <Pagination page={page} pageSize={PAGE_SIZE} count={data.count} onPage={(p) => update({ page: String(p) })} />
          </>
        )}
      </div>
    </>
  )
}
