import { FileSpreadsheet, FileText, KeyRound, MoreVertical, Pencil, Plus, Power, ShieldCheck } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import api, { parseApiError } from '../../api/client'
import { EmptyState, SearchInput, StatusPill, TableSkeleton } from '../../components/DataBits'
import Modal, { ConfirmDialog } from '../../components/Modal'
import PasswordInput from '../../components/PasswordInput'
import { Alert, Avatar, Field, PageHeader, Spinner } from '../../components/ui'
import { useToast } from '../../context/ToastContext'
import { downloadFile } from '../../utils/download'
import { fmtDate } from '../../utils/format'

const EMPTY = { first_name: '', last_name: '', email: '', password: '' }

function SupervisorForm({ open, onClose, editing, onSaved }) {
  const toast = useToast()
  const [form, setForm] = useState(EMPTY)
  const [errors, setErrors] = useState({})
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!open) return
    setForm(editing ? { first_name: editing.first_name, last_name: editing.last_name, email: editing.email, password: '' } : EMPTY)
    setErrors({})
    setMessage('')
  }, [open, editing])

  const onChange = (e) => {
    let { name, value } = e.target
    setForm((f) => ({ ...f, [name]: value }))
  }

  const submit = async (e) => {
    e.preventDefault()
    setBusy(true)
    setMessage('')
    const payload = {
      first_name: form.first_name.trim(), last_name: form.last_name.trim(),
      email: form.email.trim(),
    }
    if (!editing) payload.password = form.password
    try {
      const { data } = editing
        ? await api.patch(`/admin/supervisors/${editing.id}/`, payload)
        : await api.post('/admin/supervisors/', payload)
      toast.success(editing ? 'Supervisor updated.' : `Supervisor ${data.full_name} created.`)
      onSaved()
      onClose()
    } catch (err) {
      const { message: msg, fields } = parseApiError(err)
      setErrors(fields)
      setMessage(msg)
    } finally {
      setBusy(false)
    }
  }

  const err = (k) => (errors[k] ? 'input-error' : '')
  return (
    <Modal
      open={open} onClose={onClose} busy={busy}
      title={editing ? 'Edit supervisor' : 'Add supervisor'}
      subtitle={editing ? editing.email : 'The supervisor signs in on the same login page with these details.'}
      footer={
        <>
          <button type="button" className="btn-secondary" onClick={onClose} disabled={busy}>Cancel</button>
          <button type="submit" form="supervisor-form" className="btn-primary" disabled={busy}>
            {busy && <Spinner className="h-4 w-4" />} {editing ? 'Save changes' : 'Create supervisor'}
          </button>
        </>
      }
    >
      <form id="supervisor-form" onSubmit={submit} className="space-y-4" noValidate>
        <Alert>{message}</Alert>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="First name" error={errors.first_name}>
            <input name="first_name" value={form.first_name} onChange={onChange} className={`input ${err('first_name')}`} required autoFocus />
          </Field>
          <Field label="Last name" error={errors.last_name}>
            <input name="last_name" value={form.last_name} onChange={onChange} className={`input ${err('last_name')}`} />
          </Field>
        </div>
        <Field label="Email address" error={errors.email}>
          <input name="email" type="email" value={form.email} onChange={onChange} className={`input ${err('email')}`} required />
        </Field>
        {!editing && (
          <Field label="Password" error={errors.password} hint="At least 8 characters. Share it with the supervisor securely.">
            <PasswordInput name="password" value={form.password} onChange={onChange} autoComplete="new-password" className={err('password')} />
          </Field>
        )}
      </form>
    </Modal>
  )
}

export function ResetPasswordModal({ user, endpoint, onClose }) {
  const toast = useToast()
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => { setPassword(''); setError('') }, [user])

  const submit = async (e) => {
    e.preventDefault()
    setBusy(true)
    try {
      const { data } = await api.post(`${endpoint}/${user.id}/reset-password/`, { password })
      toast.success(data.detail)
      onClose()
    } catch (err) {
      const { message, fields } = parseApiError(err)
      setError(fields.password || message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal
      open={Boolean(user)} onClose={onClose} busy={busy} size="max-w-md"
      title="Reset password" subtitle={user ? `Set a new password for ${user.full_name}` : ''}
      footer={
        <>
          <button className="btn-secondary" onClick={onClose} disabled={busy}>Cancel</button>
          <button type="submit" form="reset-form" className="btn-primary" disabled={busy || !password}>
            {busy && <Spinner className="h-4 w-4" />} Reset password
          </button>
        </>
      }
    >
      <form id="reset-form" onSubmit={submit}>
        <Field label="New password" error={error} hint="At least 8 characters.">
          <PasswordInput value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" autoFocus />
        </Field>
      </form>
    </Modal>
  )
}

function RowMenu({ onEdit, onReset, onToggle, active }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  useEffect(() => {
    if (!open) return
    const close = (e) => !ref.current?.contains(e.target) && setOpen(false)
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [open])

  const item = 'flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-sm hover:bg-slate-50'
  return (
    <div className="relative" ref={ref}>
      <button onClick={() => setOpen((o) => !o)} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100" aria-label="Actions">
        <MoreVertical className="h-4 w-4" />
      </button>
      {open && (
        <div className="absolute right-0 z-20 mt-1 w-48 overflow-hidden rounded-xl border border-slate-200 bg-surface py-1 shadow-lg">
          <button className={item} onClick={() => { setOpen(false); onEdit() }}><Pencil className="h-4 w-4 text-slate-400" /> Edit details</button>
          <button className={item} onClick={() => { setOpen(false); onReset() }}><KeyRound className="h-4 w-4 text-slate-400" /> Reset password</button>
          <button className={`${item} ${active ? 'text-red-600' : 'text-emerald-700'}`} onClick={() => { setOpen(false); onToggle() }}>
            <Power className="h-4 w-4" /> {active ? 'Deactivate' : 'Activate'}
          </button>
        </div>
      )}
    </div>
  )
}

export default function Supervisors() {
  const toast = useToast()
  const [rows, setRows] = useState(null)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [exporting, setExporting] = useState('')

  // Exports what the list shows (same search and status filter).
  const exportList = async (kind) => {
    setExporting(kind)
    try {
      await downloadFile(`/admin/supervisors/export/${kind}/`, { search: search || undefined, status: status || undefined }, `supervisors.${kind}`)
      toast.success(`${kind === 'pdf' ? 'PDF' : 'Excel'} downloaded.`)
    } catch {
      toast.error('Could not export the supervisor list. Please try again.')
    } finally {
      setExporting('')
    }
  }
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [resetting, setResetting] = useState(null)
  const [toggling, setToggling] = useState(null)
  const [busy, setBusy] = useState(false)

  const load = useCallback(() => {
    const params = { search: search || undefined, status: status || undefined }
    api.get('/admin/supervisors/', { params })
      .then((r) => { setRows(r.data); setError('') })
      .catch((e) => setError(parseApiError(e).message))
  }, [search, status])

  useEffect(() => { load() }, [load])

  const openAdd = () => { setEditing(null); setFormOpen(true) }
  const openEdit = (s) => { setEditing(s); setFormOpen(true) }

  const confirmToggle = async () => {
    setBusy(true)
    try {
      await api.post(`/admin/supervisors/${toggling.id}/set-active/`, { is_active: !toggling.is_active })
      toast.success(`${toggling.full_name} ${toggling.is_active ? 'deactivated' : 'activated'}.`)
      setToggling(null)
      load()
    } catch (e) {
      toast.error(parseApiError(e).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <PageHeader
        title="Supervisors"
        subtitle="Supervisors review completed trainings and promote employees."
        actions={(
          <>
            <button className="btn-secondary" onClick={() => exportList('xlsx')} disabled={Boolean(exporting)}>
              {exporting === 'xlsx' ? <Spinner className="h-4 w-4" /> : <FileSpreadsheet className="h-4 w-4 text-emerald-600" />} Excel
            </button>
            <button className="btn-secondary" onClick={() => exportList('pdf')} disabled={Boolean(exporting)}>
              {exporting === 'pdf' ? <Spinner className="h-4 w-4" /> : <FileText className="h-4 w-4 text-red-600" />} PDF
            </button>
            <button className="btn-primary" onClick={openAdd}><Plus className="h-4 w-4" /> Add supervisor</button>
          </>
        )}
      />

      <div className="card">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:p-5">
          <SearchInput value={search} onChange={setSearch} placeholder="Search name or email" className="flex-1" />
          <select value={status} onChange={(e) => setStatus(e.target.value)} className="input sm:w-44">
            <option value="">All statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </div>

        {error && <div className="p-5"><Alert>{error}</Alert></div>}
        {!rows && !error && <TableSkeleton rows={4} />}
        {rows && rows.length === 0 && (
          <EmptyState
            icon={ShieldCheck}
            title={search || status ? 'No supervisors match your filters' : 'No supervisors yet'}
            text={search || status ? 'Try a different search.' : 'Add your first supervisor so trainings can be reviewed.'}
            action={!search && !status && <button className="btn-primary" onClick={openAdd}><Plus className="h-4 w-4" /> Add supervisor</button>}
          />
        )}

        {rows && rows.length > 0 && (
          <>
            {/* Desktop table */}
            <table className="hidden w-full text-sm md:table">
              <thead>
                <tr className="border-b border-slate-100 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <th className="px-5 py-3">Supervisor</th>
                  <th className="px-5 py-3">Added on</th>
                  <th className="px-5 py-3">Last login</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="w-12 px-5 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50/60">
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-3">
                        <Avatar user={s} size="h-9 w-9" />
                        <div className="min-w-0">
                          <div className="font-medium text-slate-900">{s.full_name}</div>
                          <div className="truncate text-xs text-slate-500">{s.email}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3 text-slate-600">{fmtDate(s.date_joined)}</td>
                    <td className="px-5 py-3 text-slate-600">{s.last_login ? fmtDate(s.last_login, true) : 'Never'}</td>
                    <td className="px-5 py-3"><StatusPill active={s.is_active} /></td>
                    <td className="px-5 py-3">
                      <RowMenu active={s.is_active} onEdit={() => openEdit(s)} onReset={() => setResetting(s)} onToggle={() => setToggling(s)} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Mobile cards */}
            <ul className="divide-y divide-slate-100 md:hidden">
              {rows.map((s) => (
                <li key={s.id} className="flex items-start gap-3 p-4">
                  <Avatar user={s} size="h-10 w-10" />
                  <div className="min-w-0 flex-1">
                    <div className="font-medium text-slate-900">{s.full_name}</div>
                    <div className="truncate text-xs text-slate-500">{s.email}</div>
                    <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <StatusPill active={s.is_active} />
                      <span>Added {fmtDate(s.date_joined)}</span>
                    </div>
                  </div>
                  <RowMenu active={s.is_active} onEdit={() => openEdit(s)} onReset={() => setResetting(s)} onToggle={() => setToggling(s)} />
                </li>
              ))}
            </ul>
          </>
        )}
      </div>

      <SupervisorForm open={formOpen} onClose={() => setFormOpen(false)} editing={editing} onSaved={load} />
      <ResetPasswordModal user={resetting} endpoint="/admin/supervisors" onClose={() => setResetting(null)} />
      <ConfirmDialog
        open={Boolean(toggling)} onClose={() => setToggling(null)} onConfirm={confirmToggle} busy={busy}
        danger={toggling?.is_active}
        title={toggling?.is_active ? 'Deactivate supervisor?' : 'Activate supervisor?'}
        confirmLabel={toggling?.is_active ? 'Deactivate' : 'Activate'}
        message={toggling?.is_active
          ? `${toggling?.full_name} will no longer be able to sign in. You can activate the account again at any time.`
          : `${toggling?.full_name} will be able to sign in again.`}
      />
    </>
  )
}
