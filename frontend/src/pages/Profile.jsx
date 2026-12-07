import { KeyRound, Mail, MapPin, Phone, User, IdCard, CalendarDays } from 'lucide-react'
import { useState } from 'react'
import api, { parseApiError } from '../api/client'
import LevelBadge, { LevelMedal } from '../components/LevelBadge'
import PasswordInput from '../components/PasswordInput'
import { Alert, Avatar, EmpId, Field, PageHeader, Spinner } from '../components/ui'
import { useAuth } from '../context/AuthContext'
import { fullAddress } from '../utils/identity'

const ROLE_LABEL = { ADMIN: 'Administrator', SUPERVISOR: 'Supervisor', EMPLOYEE: 'Employee' }

function Info({ icon: Icon, label, value }) {
  return (
    <div className="flex gap-3">
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-slate-100 text-slate-500"><Icon className="h-4 w-4" /></span>
      <div className="min-w-0">
        <div className="text-xs font-medium text-slate-500">{label}</div>
        <div className="break-words text-sm font-medium text-slate-900">{value || '—'}</div>
      </div>
    </div>
  )
}

function ChangePassword() {
  const [form, setForm] = useState({ current_password: '', new_password: '', confirm: '' })
  const [errors, setErrors] = useState({})
  const [msg, setMsg] = useState({ type: '', text: '' })
  const [busy, setBusy] = useState(false)
  const onChange = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }))

  const onSubmit = async (e) => {
    e.preventDefault()
    setMsg({ type: '', text: '' })
    if (form.new_password !== form.confirm) return setErrors({ confirm: 'Passwords do not match.' })
    setErrors({})
    setBusy(true)
    try {
      const { data } = await api.post('/auth/change-password/', {
        current_password: form.current_password, new_password: form.new_password,
      })
      setForm({ current_password: '', new_password: '', confirm: '' })
      setMsg({ type: 'success', text: data.detail })
    } catch (err) {
      const { message, fields } = parseApiError(err)
      setErrors(fields)
      setMsg({ type: 'error', text: message })
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={onSubmit} className="card space-y-4 p-5 sm:p-6">
      <h2 className="flex items-center gap-2 font-semibold text-slate-900"><KeyRound className="h-4 w-4 text-brand-600" /> Change password</h2>
      <Alert type={msg.type || 'error'}>{msg.text}</Alert>
      <Field label="Current password" error={errors.current_password}>
        <PasswordInput name="current_password" value={form.current_password} onChange={onChange} autoComplete="current-password" />
      </Field>
      <Field label="New password" error={errors.new_password}>
        <PasswordInput name="new_password" value={form.new_password} onChange={onChange} autoComplete="new-password" />
      </Field>
      <Field label="Confirm new password" error={errors.confirm}>
        <PasswordInput name="confirm" value={form.confirm} onChange={onChange} autoComplete="new-password" />
      </Field>
      <button className="btn-primary w-full sm:w-auto" disabled={busy || !form.current_password || !form.new_password}>
        {busy && <Spinner className="h-4 w-4" />} Update password
      </button>
    </form>
  )
}

export default function Profile() {
  const { user } = useAuth()
  const isEmployee = user.role === 'EMPLOYEE'
  return (
    <>
      <PageHeader title="My profile" subtitle="Your account details" />
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <section className="card overflow-hidden">
            <div className="h-24 bg-navy-900" />
            <div className="-mt-12 flex flex-col items-center gap-4 px-5 pb-6 sm:flex-row sm:items-end sm:px-6">
              <Avatar user={user} size="h-24 w-24" text="text-2xl" />
              <div className="flex-1 text-center sm:text-left">
                <h2 className="text-xl font-bold text-slate-900">{user.full_name}</h2>
                <div className="mt-1 flex flex-wrap items-center justify-center gap-2 sm:justify-start">
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600">{ROLE_LABEL[user.role]}</span>
                  {isEmployee && <EmpId id={user.employee_id} className="text-xs" />}
                  {isEmployee && <LevelBadge level={user.level} />}
                </div>
              </div>
              {isEmployee && <LevelMedal level={user.level} className="hidden h-16 w-16 sm:inline-block" />}
            </div>
            <div className="grid gap-5 border-t border-slate-100 p-5 sm:grid-cols-2 sm:p-6">
              <Info icon={Mail} label="Email" value={user.email} />
              <Info icon={Phone} label="Mobile" value={user.mobile && `+91 ${user.mobile}`} />
              {isEmployee && <Info icon={User} label="Father's name" value={user.father_name} />}
              {isEmployee && <Info icon={IdCard} label={user.id_type_label || 'ID proof'} value={user.id_number} />}
              {isEmployee && <Info icon={MapPin} label="Address" value={fullAddress(user)} />}
              <Info icon={CalendarDays} label="Member since" value={new Date(user.date_joined).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })} />
            </div>
          </section>
        </div>
        <ChangePassword />
      </div>
    </>
  )
}
