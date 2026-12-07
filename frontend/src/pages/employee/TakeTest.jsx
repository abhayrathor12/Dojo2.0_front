import { ArrowLeft, CheckCircle2, Circle, Clock, Send, XCircle } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import api, { parseApiError } from '../../api/client'
import { ConfirmDialog } from '../../components/Modal'
import { Alert, Spinner } from '../../components/ui'

function Result({ attempt, code, title }) {
  const pct = attempt.percent
  const r = 52
  const c = 2 * Math.PI * r
  return (
    <div className="mx-auto max-w-lg">
      <div className="card p-6 text-center sm:p-8">
        <div className="relative mx-auto h-36 w-36">
          <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90">
            <circle cx="60" cy="60" r={r} fill="none" stroke="var(--color-slate-200)" strokeWidth="10" />
            <circle cx="60" cy="60" r={r} fill="none" strokeWidth="10" strokeLinecap="round"
              stroke={attempt.passed ? '#10b981' : '#ef4444'} strokeDasharray={c} strokeDashoffset={c * (1 - pct / 100)} />
          </svg>
          <div className="absolute inset-0 grid place-items-center">
            <div>
              <div className="text-3xl font-bold tabular-nums text-slate-900">{attempt.score}/{attempt.total}</div>
              <div className="text-xs font-medium text-slate-500">{pct}% correct</div>
            </div>
          </div>
        </div>
        <div className={`mt-5 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-semibold ${attempt.passed ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'}`}>
          {attempt.passed ? <CheckCircle2 className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}
          {attempt.passed ? 'All answers correct' : 'Some answers were not correct'}
        </div>
        <h1 className="mt-4 text-xl font-bold text-slate-900">Test submitted</h1>
        <p className="mt-2 text-sm text-slate-500">
          Your result for <b className="text-slate-700">{title}</b> has been sent to your supervisor. They will review it and
          {attempt.passed ? ' decide on the next step.' : ' may ask you to retake the test.'}
        </p>
        <div className="mt-5 flex items-center justify-center gap-2 rounded-xl bg-amber-50 px-4 py-3 text-sm font-medium text-amber-800">
          <Clock className="h-4 w-4" /> Status: pending supervisor review
        </div>
        <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
          <Link to={`/training/${code}`} className="btn-secondary">Back to training</Link>
          <Link to="/dashboard" className="btn-primary">Go to my trainings</Link>
        </div>
      </div>
    </div>
  )
}

export default function TakeTest() {
  const { code } = useParams()
  const [test, setTest] = useState(null)
  const [error, setError] = useState('')
  const [answers, setAnswers] = useState({})
  const [confirm, setConfirm] = useState(false)
  const [busy, setBusy] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const [result, setResult] = useState(null)

  useEffect(() => {
    api.get(`/training/modules/${code}/test/`).then((r) => setTest(r.data)).catch((e) => setError(parseApiError(e).message))
  }, [code])

  const back = (
    <Link to={`/training/${code}`} className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-800">
      <ArrowLeft className="h-4 w-4" /> Back to training
    </Link>
  )
  if (result) return <Result attempt={result} code={code} title={test.module.title} />
  if (error) return <>{back}<Alert>{error}</Alert></>
  if (!test) return <div className="grid place-items-center py-20 text-brand-600"><Spinner className="h-7 w-7" /></div>

  const total = test.questions.length
  const answered = test.questions.filter((q) => answers[q.id]).length
  const complete = answered === total

  const submit = async () => {
    setBusy(true)
    setSubmitError('')
    try {
      const { data } = await api.post(`/training/modules/${code}/test/submit/`, { answers })
      setConfirm(false)
      setResult(data)
      window.scrollTo({ top: 0 })
    } catch (e) {
      const { message, fields } = parseApiError(e)
      setSubmitError(fields.answers || message)
      setConfirm(false)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="mx-auto max-w-3xl pb-24">
      {back}
      <div className="mb-5">
        <div className="text-xs font-semibold uppercase tracking-wide text-slate-400">Test</div>
        <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">{test.module.title}</h1>
        <p className="mt-1 text-sm text-slate-500">Choose one answer for each question. You need every answer correct to pass.</p>
      </div>

      {submitError && <div className="mb-4"><Alert>{submitError}</Alert></div>}

      <ol className="space-y-4">
        {test.questions.map((q, i) => (
          <li key={q.id} className="card p-4 sm:p-6">
            <fieldset>
              <legend className="flex gap-3">
                <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-full text-xs font-bold ${answers[q.id] ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-600'}`}>{i + 1}</span>
                <span className="pt-0.5 font-medium text-slate-900">{q.text}</span>
              </legend>
              <div className="mt-4 grid gap-2 sm:pl-10">
                {q.options.map((o, j) => {
                  const selected = answers[q.id] === o.id
                  return (
                    <label key={o.id} className={`flex cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 text-sm transition ${
                      selected ? 'border-brand-500 bg-brand-50 text-brand-900 ring-1 ring-brand-500' : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50'}`}>
                      <input type="radio" name={`q-${q.id}`} className="sr-only" checked={selected} onChange={() => setAnswers((a) => ({ ...a, [q.id]: o.id }))} />
                      {selected ? <CheckCircle2 className="h-5 w-5 shrink-0 text-brand-600" /> : <Circle className="h-5 w-5 shrink-0 text-slate-300" />}
                      <span className="font-semibold text-slate-400">{String.fromCharCode(65 + j)}.</span>
                      <span className="flex-1">{o.text}</span>
                    </label>
                  )
                })}
              </div>
            </fieldset>
          </li>
        ))}
      </ol>

      {/* Sticky submit bar */}
      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-slate-200 bg-surface/95 px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur lg:left-64">
        <div className="mx-auto flex max-w-3xl items-center gap-4">
          <div className="min-w-0 flex-1">
            <div className="text-sm font-semibold text-slate-900">{answered} of {total} answered</div>
            <div className="mt-1 h-1.5 rounded-full bg-slate-100">
              <div className="h-1.5 rounded-full bg-brand-600 transition-all" style={{ width: `${(answered / total) * 100}%` }} />
            </div>
          </div>
          <button className="btn-primary" disabled={!complete} onClick={() => setConfirm(true)}>
            <Send className="h-4 w-4" /> Submit
          </button>
        </div>
      </div>

      <ConfirmDialog
        open={confirm} onClose={() => setConfirm(false)} onConfirm={submit} busy={busy}
        title="Submit your test?" confirmLabel="Submit test"
        message="You can't change your answers after submitting. Your result will be sent to your supervisor for review."
      />
    </div>
  )
}
