import {
  ArrowLeft, Award, BadgeCheck, CalendarDays, Camera, Clock, CreditCard, Hash, IdCard, KeyRound, Mail, MapPin, Pencil,
  Phone, Power, User, UserRound,
} from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import api, { parseApiError } from '../../api/client'
import { StatusPill } from '../../components/DataBits'
import LevelBadge, { LevelMedal } from '../../components/LevelBadge'
import ProgressPanel from '../../components/ProgressPanel'
import Modal, { ConfirmDialog } from '../../components/Modal'
import { Alert, Avatar, EmpId, Field, Spinner } from '../../components/ui'
import { useToast } from '../../context/ToastContext'
import { fmtDate } from '../../utils/format'
import { formatIdInput, ID_TYPES, IdTypePicker, INDIAN_STATES } from '../../utils/identity'
import { ResetPasswordModal } from './Supervisors'

function Info({ icon: Icon, label, value, className = '' }) {
  return (
    <div className={`flex min-w-0 gap-2.5 ${className}`}>
      <Icon className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
      <div className="min-w-0">
        <div className="text-[11px] font-medium uppercase tracking-wide text-slate-500">{label}</div>
        <div className="break-words text-sm font-medium text-slate-900">{value || '—'}</div>
      </div>
    </div>
  )
}

function DetailGroup({ title, children }) {
  return (
    <div className="min-w-0">
      <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-brand-700">{title}</h3>
      <div className="grid gap-x-6 gap-y-3.5 sm:grid-cols-2">{children}</div>
    </div>
  )
}

/** Every field the employee gave at sign-up plus account details (admin sees full ID numbers). */
function FullDetails({ emp }) {
  const aadhaar = emp.aadhaar_full ? formatIdInput('AADHAAR', emp.aadhaar_full) : ''
  const pan = emp.pan_full || ''
  return (
    <section className="card mb-6 overflow-hidden">
      <div className="border-b border-slate-100 px-5 py-4 sm:px-6">
        <h2 className="font-semibold text-slate-900">Employee details</h2>
        <p className="text-sm text-slate-500">Everything the employee entered at sign-up, plus account information.</p>
      </div>
      <div className="grid gap-6 p-5 sm:p-6 lg:grid-cols-[200px_1fr]">
        <div className="flex flex-col items-center gap-2 lg:items-start">
          {emp.photo ? (
            <a href={emp.photo} target="_blank" rel="noreferrer" title="Open full photo">
              <img src={emp.photo} alt={emp.full_name} className="h-48 w-48 rounded-2xl object-cover ring-1 ring-slate-200" />
            </a>
          ) : (
            <div className="grid h-48 w-48 place-items-center rounded-2xl bg-slate-100 text-slate-400"><Camera className="h-10 w-10" /></div>
          )}
          <span className="text-xs text-slate-500">{emp.photo ? 'Click to open full size' : 'No photo uploaded'}</span>
        </div>
        <div className="grid gap-7 xl:grid-cols-2">
          <DetailGroup title="Personal">
            <Info icon={Hash} label="Employee ID" value={emp.employee_id} />
            <Info icon={UserRound} label="Full name" value={emp.full_name} />
            <Info icon={User} label="First name" value={emp.first_name} />
            <Info icon={User} label="Last name" value={emp.last_name} />
            <Info icon={User} label="Father's name" value={emp.father_name} className="sm:col-span-2" />
          </DetailGroup>
          <DetailGroup title="Contact">
            <Info icon={Mail} label="Email" value={emp.email} className="sm:col-span-2" />
            <Info icon={Phone} label="Mobile" value={emp.mobile && `+91 ${emp.mobile}`} />
          </DetailGroup>
          <DetailGroup title="ID proof">
            <Info icon={BadgeCheck} label="ID given at sign-up" value={emp.id_type_label} className="sm:col-span-2" />
            <Info icon={IdCard} label="Aadhaar number" value={aadhaar || 'Not given'} />
            <Info icon={CreditCard} label="PAN number" value={pan || 'Not given'} />
          </DetailGroup>
          <DetailGroup title="Address">
            <Info icon={MapPin} label="Address" value={emp.address} className="sm:col-span-2" />
            <Info icon={MapPin} label="State" value={emp.state} />
            <Info icon={MapPin} label="PIN code" value={emp.pincode} />
          </DetailGroup>
          <DetailGroup title="Account">
            <Info icon={Award} label="Current level" value={`${emp.level}`} />
            <Info icon={Power} label="Status" value={emp.is_active ? 'Active' : 'Inactive'} />
            <Info icon={BadgeCheck} label="Trainings completed" value={String(emp.completed_trainings ?? 0)} />
            <Info icon={CalendarDays} label="Registered on" value={fmtDate(emp.date_joined, true)} />
            <Info icon={Clock} label="Last login" value={emp.last_login ? fmtDate(emp.last_login, true) : 'Never'} />
          </DetailGroup>
        </div>
      </div>
    </section>
  )
}

const FIELDS = ['first_name', 'last_name', 'email', 'mobile', 'father_name', 'id_type', 'id_number', 'address', 'state', 'pincode']

function EditEmployee({ employee, open, onClose, onSaved }) {
  const toast = useToast()
  const [form, setForm] = useState({})
  const [photo, setPhoto] = useState(null)
  const [preview, setPreview] = useState('')
  const [errors, setErrors] = useState({})
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!open) return
    const f = Object.fromEntries(FIELDS.map((k) => [k, employee[k] ?? '']))
    f.id_type = employee.id_type || 'AADHAAR'
    f.id_number = formatIdInput(f.id_type, employee.id_number_full || '')
    setForm(f)
    setPhoto(null)
    setPreview('')
    setErrors({})
    setMessage('')
  }, [open, employee])

  const onChange = (e) => {
    let { name, value } = e.target
    if (name === 'mobile') value = value.replace(/\D/g, '').slice(0, 10)
    if (name === 'id_number') value = formatIdInput(form.id_type, value)
    if (name === 'pincode') value = value.replace(/\D/g, '').slice(0, 6)
    setForm((f) => ({ ...f, [name]: value }))
  }

  const onPhoto = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    setPhoto(file)
    setPreview(URL.createObjectURL(file))
  }

  const submit = async (e) => {
    e.preventDefault()
    const data = new FormData()
    FIELDS.forEach((k) => data.append(k, k === 'id_number' ? form[k].replace(/\s/g, '') : form[k].trim()))
    if (photo) data.append('photo', photo)
    setBusy(true)
    try {
      const res = await api.patch(`/admin/employees/${employee.id}/`, data)
      toast.success('Employee details updated.')
      onSaved(res.data)
      onClose()
    } catch (err) {
      const { message: msg, fields } = parseApiError(err)
      setErrors(fields)
      setMessage(msg)
    } finally {
      setBusy(false)
    }
  }

  const input = (name, props = {}) => (
    <input name={name} value={form[name] ?? ''} onChange={onChange} className={`input ${errors[name] ? 'input-error' : ''}`} {...props} />
  )

  return (
    <Modal
      open={open} onClose={onClose} busy={busy} size="max-w-2xl" title="Edit employee details" subtitle={employee.full_name}
      footer={
        <>
          <button className="btn-secondary" onClick={onClose} disabled={busy}>Cancel</button>
          <button type="submit" form="edit-employee" className="btn-primary" disabled={busy}>
            {busy && <Spinner className="h-4 w-4" />} Save changes
          </button>
        </>
      }
    >
      <form id="edit-employee" onSubmit={submit} className="space-y-4" noValidate>
        <Alert>{message}</Alert>
        <div className="flex items-center gap-4">
          {preview ? <img src={preview} alt="" className="h-16 w-16 rounded-full object-cover" /> : <Avatar user={employee} size="h-16 w-16" text="text-lg" />}
          <label className="btn-secondary cursor-pointer">
            <Camera className="h-4 w-4" /> Change photo
            <input type="file" accept="image/*" onChange={onPhoto} className="sr-only" />
          </label>
          {errors.photo && <p className="field-error">{errors.photo}</p>}
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="First name" error={errors.first_name}>{input('first_name')}</Field>
          <Field label="Last name" error={errors.last_name}>{input('last_name')}</Field>
          <Field label="Email" error={errors.email}>{input('email', { type: 'email' })}</Field>
          <Field label="Mobile" error={errors.mobile}>{input('mobile', { inputMode: 'numeric' })}</Field>
          <Field label="Father's name" error={errors.father_name}>{input('father_name')}</Field>
          <div className="sm:col-span-2">
            <span className="label">ID proof</span>
            <IdTypePicker value={form.id_type} onChange={(t) => setForm((f) => ({ ...f, id_type: t, id_number: formatIdInput(t, f.id_number) }))} />
          </div>
          <Field label={`${ID_TYPES[form.id_type || 'AADHAAR'].label} number`} error={errors.id_number} className="sm:col-span-2">
            {input('id_number', { placeholder: ID_TYPES[form.id_type || 'AADHAAR'].placeholder })}
          </Field>
        </div>
        <Field label="Address" error={errors.address}>
          <textarea name="address" rows={2} value={form.address ?? ''} onChange={onChange} className={`input resize-none ${errors.address ? 'input-error' : ''}`} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="State" error={errors.state}>
            <select name="state" value={form.state ?? ''} onChange={onChange} className={`input ${errors.state ? 'input-error' : ''}`}>
              <option value="">Select state</option>
              {INDIAN_STATES.map((st) => <option key={st} value={st}>{st}</option>)}
            </select>
          </Field>
          <Field label="PIN code" error={errors.pincode}>{input('pincode', { inputMode: 'numeric' })}</Field>
        </div>
      </form>
    </Modal>
  )
}

export default function EmployeeDetail() {
  const { id } = useParams()
  const toast = useToast()
  const [emp, setEmp] = useState(null)
  const [error, setError] = useState('')
  const [editOpen, setEditOpen] = useState(false)
  const [resetOpen, setResetOpen] = useState(false)
  const [toggleOpen, setToggleOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [progress, setProgress] = useState(null)

  useEffect(() => {
    api.get(`/supervisor/employees/${id}/`).then((r) => setProgress(r.data.modules)).catch(() => setProgress([]))
  }, [id])

  const load = useCallback(() => {
    api.get(`/admin/employees/${id}/`).then((r) => setEmp(r.data)).catch((e) => setError(parseApiError(e, 'Employee not found.').message))
  }, [id])
  useEffect(() => { load() }, [load])

  const toggle = async () => {
    setBusy(true)
    try {
      await api.post(`/admin/employees/${id}/set-active/`, { is_active: !emp.is_active })
      toast.success(`${emp.full_name} ${emp.is_active ? 'deactivated' : 'activated'}.`)
      setToggleOpen(false)
      load()
    } catch (e) {
      toast.error(parseApiError(e).message)
    } finally {
      setBusy(false)
    }
  }

  const back = (
    <Link to="/admin/employees" className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-800">
      <ArrowLeft className="h-4 w-4" /> Back to employees
    </Link>
  )

  if (error) return <>{back}<Alert>{error}</Alert></>
  if (!emp) return <div className="grid place-items-center py-20 text-brand-600"><Spinner className="h-7 w-7" /></div>

  return (
    <>
      {back}
      <section className="card mb-6 overflow-hidden">
        <div className="flex flex-col gap-4 p-4 sm:p-5 lg:flex-row lg:items-center">
          <div className="flex min-w-0 flex-1 items-center gap-4">
            <Avatar user={emp} size="h-16 w-16" text="text-xl" />
            <div className="min-w-0 flex-1">
              <h1 className="break-words text-xl font-bold leading-tight text-slate-900">{emp.full_name}</h1>
              <div className="mt-1.5 flex flex-wrap items-center gap-2">
                <EmpId id={emp.employee_id} className="text-xs" />
                <LevelBadge level={emp.level} />
                <StatusPill active={emp.is_active} />
              </div>
            </div>
            <LevelMedal level={emp.level} className="hidden h-14 w-14 sm:inline-block lg:hidden" />
          </div>
          <div className="flex flex-wrap items-center gap-2 [&>button]:flex-1 lg:[&>button]:flex-none">
            <LevelMedal level={emp.level} className="mr-2 hidden h-14 w-14 lg:inline-block" />
            <button className="btn-secondary" onClick={() => setEditOpen(true)}><Pencil className="h-4 w-4" /> Edit</button>
            <button className="btn-secondary" onClick={() => setResetOpen(true)}><KeyRound className="h-4 w-4" /> Reset password</button>
            <button
              className={`btn border ${emp.is_active ? 'border-red-200 bg-surface text-red-600 hover:bg-red-50' : 'border-emerald-200 bg-surface text-emerald-700 hover:bg-emerald-50'}`}
              onClick={() => setToggleOpen(true)}
            >
              <Power className="h-4 w-4" /> {emp.is_active ? 'Deactivate' : 'Activate'}
            </button>
          </div>
        </div>
      </section>

      <FullDetails emp={emp} />

      {progress ? <ProgressPanel modules={progress} reviewLinkBase="/admin/reviews" /> : <div className="card grid place-items-center py-10 text-brand-600"><Spinner className="h-6 w-6" /></div>}

      <EditEmployee open={editOpen} employee={emp} onClose={() => setEditOpen(false)} onSaved={setEmp} />
      <ResetPasswordModal user={resetOpen ? emp : null} endpoint="/admin/employees" onClose={() => setResetOpen(false)} />
      <ConfirmDialog
        open={toggleOpen} onClose={() => setToggleOpen(false)} onConfirm={toggle} busy={busy} danger={emp.is_active}
        title={emp.is_active ? 'Deactivate employee?' : 'Activate employee?'}
        confirmLabel={emp.is_active ? 'Deactivate' : 'Activate'}
        message={emp.is_active
          ? `${emp.full_name} will not be able to sign in until the account is activated again. Their data is kept.`
          : `${emp.full_name} will be able to sign in again.`}
      />
    </>
  )
}
