import { LogIn, Mail } from 'lucide-react'
import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { parseApiError } from '../../api/client'
import AuthShell from '../../components/AuthShell'
import PasswordInput from '../../components/PasswordInput'
import { Alert, Field, Spinner } from '../../components/ui'
import { ROLE_HOME, useAuth } from '../../context/AuthContext'

export default function Login() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [form, setForm] = useState({ email: location.state?.email ?? '', password: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const onChange = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }))

  const onSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      const user = await login(form.email.trim(), form.password)
      const from = location.state?.from
      navigate(from && from.startsWith(ROLE_HOME[user.role]) ? from : ROLE_HOME[user.role], { replace: true })
    } catch (err) {
      setError(parseApiError(err, 'Invalid email or password.').message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthShell>
      <h1 className="text-2xl font-bold tracking-tight text-slate-900">Sign in to your account</h1>
      <p className="mt-1.5 text-sm text-slate-500">Employees, supervisors and admins sign in here.</p>

      <form onSubmit={onSubmit} className="mt-8 space-y-5" noValidate>
        {location.state?.signedUp && (
          <Alert type="success">Your account has been created. Please sign in.</Alert>
        )}
        <Alert>{error}</Alert>

        <Field label="Email address">
          <div className="relative">
            <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              name="email" type="email" autoComplete="email" required autoFocus
              value={form.email} onChange={onChange}
              className="input pl-10" placeholder="you@company.com"
            />
          </div>
        </Field>

        <Field label="Password">
          <PasswordInput
            name="password" autoComplete="current-password" required
            value={form.password} onChange={onChange} placeholder="Enter your password"
          />
        </Field>

        <button type="submit" className="btn-primary w-full py-3" disabled={busy || !form.email || !form.password}>
          {busy ? <Spinner className="h-4 w-4" /> : <LogIn className="h-4 w-4" />}
          {busy ? 'Signing in…' : 'Sign in'}
        </button>
      </form>

      <p className="mt-8 text-center text-sm text-slate-600">
        New employee?{' '}
        <Link to="/signup" className="font-semibold text-brand-600 hover:text-brand-700">Create an account</Link>
      </p>
    </AuthShell>
  )
}
