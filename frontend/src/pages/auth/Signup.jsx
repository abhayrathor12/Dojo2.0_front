import { ArrowLeft, Camera, Check, UserPlus } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import api, { parseApiError } from '../../api/client'
import AuthShell from '../../components/AuthShell'
import PasswordInput from '../../components/PasswordInput'
import { Alert, Field, Spinner } from '../../components/ui'
import { formatIdInput, ID_TYPES, idError, IdTypePicker, INDIAN_STATES, pincodeError } from '../../utils/identity'

const EMPTY = {
  first_name: '', last_name: '', mobile: '', email: '', father_name: '',
  id_type: 'AADHAAR', id_number: '', address: '', state: '', pincode: '', password: '', confirm_password: '',
}
const MAX_PHOTO = 3 * 1024 * 1024

function validate(form, photo) {
  const e = {}
  const req = (k, msg) => { if (!form[k].trim()) e[k] = msg }
  req('first_name', 'First name is required.')
  req('last_name', 'Last name is required.')
  req('father_name', "Father's name is required.")
  req('address', 'Address is required.')
  if (!/^[6-9]\d{9}$/.test(form.mobile)) e.mobile = 'Enter a valid 10-digit mobile number.'
  if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) e.email = 'Enter a valid email address.'
  const idErr = idError(form.id_type, form.id_number)
  if (idErr) e.id_number = idErr
  if (!form.state) e.state = 'Please choose your state.'
  const pinErr = pincodeError(form.pincode)
  if (pinErr) e.pincode = pinErr
  if (!photo) e.photo = 'Please upload your photo.'
  if (form.password.length < 8) e.password = 'Password must be at least 8 characters.'
  if (form.password !== form.confirm_password) e.confirm_password = 'Passwords do not match.'
  return e
}

function Section({ step, title, children }) {
  return (
    <section className="card p-5 sm:p-6">
      <div className="mb-5 flex items-center gap-3">
        <span className="grid h-7 w-7 place-items-center rounded-full bg-brand-600 text-xs font-bold text-white">{step}</span>
        <h2 className="text-base font-semibold text-slate-900">{title}</h2>
      </div>
      {children}
    </section>
  )
}

export default function Signup() {
  const navigate = useNavigate()
  const [form, setForm] = useState(EMPTY)
  const [photo, setPhoto] = useState(null)
  const [preview, setPreview] = useState('')
  const [errors, setErrors] = useState({})
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => () => preview && URL.revokeObjectURL(preview), [preview])

  const onChange = (e) => {
    let { name, value } = e.target
    if (name === 'mobile') value = value.replace(/\D/g, '').slice(0, 10)
    if (name === 'id_number') value = formatIdInput(form.id_type, value)
    if (name === 'pincode') value = value.replace(/\D/g, '').slice(0, 6)
    setForm((f) => ({ ...f, [name]: value }))
    if (errors[name]) setErrors(({ [name]: _, ...rest }) => rest)
  }

  const onPhoto = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith('image/')) return setErrors((x) => ({ ...x, photo: 'Please choose an image file.' }))
    if (file.size > MAX_PHOTO) return setErrors((x) => ({ ...x, photo: 'Photo must be smaller than 3 MB.' }))
    setPhoto(file)
    setPreview(URL.createObjectURL(file))
    setErrors(({ photo: _, ...rest }) => rest)
  }

  const onSubmit = async (e) => {
    e.preventDefault()
    setMessage('')
    const clientErrors = validate(form, photo)
    setErrors(clientErrors)
    if (Object.keys(clientErrors).length) {
      setMessage('Please correct the highlighted fields.')
      return
    }
    const data = new FormData()
    Object.entries(form).forEach(([k, v]) => data.append(k, k === 'id_number' ? v.replace(/\s/g, '') : v.trim?.() ?? v))
    data.append('photo', photo)
    setBusy(true)
    try {
      await api.post('/auth/signup/', data)
      navigate('/user-login', { replace: true, state: { signedUp: true, email: form.email.trim().toLowerCase() } })
    } catch (err) {
      const { message: msg, fields } = parseApiError(err)
      setErrors(fields)
      setMessage(msg)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } finally {
      setBusy(false)
    }
  }

  const input = (name, props = {}) => (
    <input name={name} value={form[name]} onChange={onChange}
      className={`input ${errors[name] ? 'input-error' : ''}`} {...props} />
  )

  return (
    <AuthShell wide>
      <Link to="/user-login" className="mb-5 inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-brand-700">
        <ArrowLeft className="h-4 w-4" /> Back to sign in
      </Link>
      <h1 className="text-2xl font-bold tracking-tight text-slate-900">Create your employee account</h1>
      <p className="mt-1.5 text-sm text-slate-500">
        Fill in your details to start your training journey. Already have an account?{' '}
        <Link to="/user-login" className="font-semibold text-brand-600 hover:text-brand-700">Sign in</Link>
      </p>

      <form onSubmit={onSubmit} className="mt-6 space-y-5" noValidate>
        <Alert>{message}</Alert>

        <Section step="1" title="Personal details">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="First name" error={errors.first_name}>{input('first_name', { autoComplete: 'given-name', placeholder: 'Ravi' })}</Field>
            <Field label="Last name" error={errors.last_name}>{input('last_name', { autoComplete: 'family-name', placeholder: 'Kumar' })}</Field>
            <Field label="Father's name" error={errors.father_name}>{input('father_name', { placeholder: "Father's full name" })}</Field>
            <Field label="Mobile number" error={errors.mobile}>
              <div className="flex">
                <span className="inline-flex items-center rounded-l-xl border border-r-0 border-slate-300 bg-slate-50 px-3 text-sm text-slate-500">+91</span>
                <input name="mobile" value={form.mobile} onChange={onChange} inputMode="numeric" autoComplete="tel-national"
                  placeholder="9876543210" className={`input rounded-l-none ${errors.mobile ? 'input-error' : ''}`} />
              </div>
            </Field>
            <Field label="Email address" error={errors.email} className="sm:col-span-2">
              {input('email', { type: 'email', autoComplete: 'email', placeholder: 'you@company.com' })}
            </Field>
          </div>
        </Section>

        <Section step="2" title="ID proof & address">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <span className="label">ID proof</span>
              <IdTypePicker value={form.id_type} onChange={(t) => {
                setForm((f) => ({ ...f, id_type: t, id_number: formatIdInput(t, f.id_number) }))
                setErrors(({ id_number: _, ...rest }) => rest)
              }} />
            </div>
            <Field label={`${ID_TYPES[form.id_type].label} number`} error={errors.id_number} className="sm:col-span-2"
              hint={`${ID_TYPES[form.id_type].hint}. Stored securely and shown masked.`}>
              {input('id_number', { inputMode: ID_TYPES[form.id_type].inputMode, placeholder: ID_TYPES[form.id_type].placeholder, autoComplete: 'off' })}
            </Field>
            <Field label="Address" error={errors.address} className="sm:col-span-2">
              <textarea name="address" value={form.address} onChange={onChange} rows={2} autoComplete="street-address"
                placeholder="House no., street, area, city"
                className={`input resize-none ${errors.address ? 'input-error' : ''}`} />
            </Field>
            <Field label="State" error={errors.state}>
              <select name="state" value={form.state} onChange={onChange} autoComplete="address-level1"
                className={`input ${errors.state ? 'input-error' : ''} ${form.state ? '' : 'text-slate-400'}`}>
                <option value="">Select state</option>
                {INDIAN_STATES.map((st) => <option key={st} value={st} className="text-slate-900">{st}</option>)}
              </select>
            </Field>
            <Field label="PIN code" error={errors.pincode}>
              {input('pincode', { inputMode: 'numeric', placeholder: '411001', autoComplete: 'postal-code' })}
            </Field>
          </div>
        </Section>

        <Section step="3" title="Your photo">
          <div className="flex flex-col items-center gap-4 sm:flex-row">
            <div className={`grid h-24 w-24 shrink-0 place-items-center overflow-hidden rounded-full border-2 border-dashed ${errors.photo ? 'border-red-300 bg-red-50' : 'border-slate-300 bg-slate-50'}`}>
              {preview ? <img src={preview} alt="Preview" className="h-full w-full object-cover" /> : <Camera className="h-8 w-8 text-slate-400" />}
            </div>
            <div className="text-center sm:text-left">
              <label className="btn-secondary cursor-pointer">
                <Camera className="h-4 w-4" />
                {photo ? 'Change photo' : 'Upload photo'}
                <input type="file" accept="image/*" onChange={onPhoto} className="sr-only" />
              </label>
              <p className="mt-2 text-xs text-slate-500">Clear face photo · JPG or PNG · max 3 MB</p>
              {errors.photo && <p className="field-error">{errors.photo}</p>}
            </div>
          </div>
        </Section>

        <Section step="4" title="Set your password">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Password" error={errors.password} hint="At least 8 characters, not too common.">
              <PasswordInput name="password" value={form.password} onChange={onChange} autoComplete="new-password"
                className={errors.password ? 'input-error' : ''} />
            </Field>
            <Field label="Confirm password" error={errors.confirm_password}>
              <PasswordInput name="confirm_password" value={form.confirm_password} onChange={onChange} autoComplete="new-password"
                className={errors.confirm_password ? 'input-error' : ''} />
            </Field>
          </div>
        </Section>

        <div className="flex flex-col-reverse items-center gap-4 pt-1 sm:flex-row sm:justify-between">
          <p className="text-sm text-slate-600">
            Already registered?{' '}
            <Link to="/user-login" className="font-semibold text-brand-600 hover:text-brand-700">Sign in</Link>
          </p>
          <button type="submit" className="btn-primary w-full px-6 py-3 sm:w-auto" disabled={busy}>
            {busy ? <Spinner className="h-4 w-4" /> : <UserPlus className="h-4 w-4" />}
            {busy ? 'Creating account…' : 'Create account'}
          </button>
        </div>
        <p className="flex items-center justify-center gap-1.5 text-xs text-slate-500 sm:justify-start">
          <Check className="h-3.5 w-3.5 text-emerald-600" /> New accounts start at level L0 and can sign in immediately.
        </p>
      </form>
    </AuthShell>
  )
}
