import {
  ArrowLeft, ArrowRight, Award, BookOpen, CheckCircle2, ClipboardList, FileText, Image as ImageIcon, Link2, Mail, MessageSquareText, Phone, PlayCircle, RotateCcw, ThumbsUp, XCircle,
} from 'lucide-react'
import { lazy, Suspense, useCallback, useEffect, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import api, { parseApiError } from '../../api/client'
import LevelBadge from '../../components/LevelBadge'
import { ConfirmDialog } from '../../components/Modal'
import { Alert, Avatar, EmpId, Field, Spinner } from '../../components/ui'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { fmtDate } from '../../utils/format'
import { REVIEW_STATUS, StatusChip } from '../../utils/moduleStatus'

// pdf.js is large: load the viewers only when a material is opened.
const PdfViewer = lazy(() => import('../../components/MediaViewers').then((m) => ({ default: m.PdfViewer })))
const VideoViewer = lazy(() => import('../../components/MediaViewers').then((m) => ({ default: m.VideoViewer })))
const ImageViewer = lazy(() => import('../../components/MediaViewers').then((m) => ({ default: m.ImageViewer })))


function DecisionPanel({ review, onDecided }) {
  const toast = useToast()
  const [remarks, setRemarks] = useState('')
  const [pending, setPending] = useState(null) // decision awaiting confirmation
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const canPromote = review.allowed_decisions.includes('PROMOTE')
  const canApprove = review.allowed_decisions.includes('APPROVE')
  const name = review.employee.full_name

  const ask = (decision) => {
    setError('')
    if (decision === 'REJECT' && !remarks.trim()) {
      setError('Please write remarks so the employee knows what to improve.')
      return
    }
    setPending(decision)
  }

  const confirm = async () => {
    setBusy(true)
    try {
      const { data } = await api.post(`/supervisor/reviews/${review.id}/decide/`, { decision: pending, remarks })
      const msg = pending === 'PROMOTE' ? `${name} promoted to ${data.level_after}.`
        : pending === 'APPROVE' ? `${review.module.title} approved for ${name}.` : `Retake requested from ${name}.`
      toast.success(msg)
      setPending(null)
      onDecided(data)
    } catch (e) {
      const { message, fields } = parseApiError(e)
      setError(fields.remarks || fields.decision || message)
      setPending(null)
    } finally {
      setBusy(false)
    }
  }

  // Built only for the chosen decision: general trainings have no awards_level.
  const confirmText = (() => {
    const award = review.module.awards_level
    if (pending === 'PROMOTE') {
      return {
        title: `Promote ${name} to ${award}?`, label: `Promote to ${award}`,
        message: `${name} will move from ${review.employee.level} to ${award}${award === 'L4' ? ', the highest level.' : ` and L${Number(award[1]) + 1} Training will unlock.`}`,
      }
    }
    if (pending === 'APPROVE') return { title: `Approve ${review.module.title}?`, label: 'Approve', message: `${review.module.title} will be marked as completed for ${name}.` }
    if (pending === 'REJECT') return { title: 'Ask for a retake?', label: 'Request retake', message: `${name} will see your remarks and can take the test again.` }
    return {}
  })()

  return (
    <section className="card p-5 sm:p-6">
      <h2 className="font-semibold text-slate-900">Your decision</h2>
      <p className="mt-1 text-sm text-slate-500">
        {review.passed ? 'All answers are correct.' : `${review.total - review.score} answer${review.total - review.score === 1 ? ' was' : 's were'} wrong.`} The decision is yours.
      </p>
      <div className="mt-4 space-y-4">
        {error && <Alert>{error}</Alert>}
        <Field label="Remarks for the employee" hint="Shown to the employee. Required when asking for a retake.">
          <textarea rows={4} value={remarks} onChange={(e) => { setRemarks(e.target.value); setError('') }} className="input resize-none"
            placeholder={review.passed ? 'e.g. Great work, keep it up!' : 'e.g. Please read the safety handbook again before retaking.'} />
        </Field>
        <div className="grid gap-2">
          {canPromote && (
            <button className="btn bg-emerald-600 py-3 text-white hover:bg-emerald-700" onClick={() => ask('PROMOTE')}>
              <Award className="h-4 w-4" /> Promote to {review.module.awards_level}
            </button>
          )}
          {canApprove && (
            <button className="btn bg-emerald-600 py-3 text-white hover:bg-emerald-700" onClick={() => ask('APPROVE')}>
              <ThumbsUp className="h-4 w-4" /> Approve training
            </button>
          )}
          <button className="btn border border-red-200 bg-surface py-3 text-red-600 hover:bg-red-50" onClick={() => ask('REJECT')}>
            <RotateCcw className="h-4 w-4" /> Request retake
          </button>
        </div>
      </div>
      <ConfirmDialog
        open={Boolean(pending)} onClose={() => setPending(null)} onConfirm={confirm} busy={busy}
        danger={pending === 'REJECT'} title={confirmText.title} confirmLabel={confirmText.label} message={confirmText.message}
      />
    </section>
  )
}

function DecisionSummary({ review }) {
  const promoted = review.review_status === 'PROMOTED'
  const rejected = review.review_status === 'REJECTED'
  return (
    <section className={`card p-5 sm:p-6 ${rejected ? 'border-red-200' : 'border-emerald-200'}`}>
      <div className="flex items-start gap-3">
        <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-full ${rejected ? 'bg-red-50 text-red-600' : 'bg-emerald-50 text-emerald-600'}`}>
          {rejected ? <RotateCcw className="h-5 w-5" /> : promoted ? <Award className="h-5 w-5" /> : <ThumbsUp className="h-5 w-5" />}
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="font-semibold text-slate-900">
            {promoted ? `Promoted to ${review.level_after}` : rejected ? 'Retake requested' : 'Training approved'}
          </h2>
          <p className="text-sm text-slate-500">by {review.reviewed_by_name || '—'} · {fmtDate(review.reviewed_at, true)}</p>
        </div>
      </div>
      {review.remarks && (
        <div className="mt-4 rounded-xl bg-slate-50 p-3 text-sm text-slate-700">
          <div className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-slate-500"><MessageSquareText className="h-3.5 w-3.5" /> Remarks</div>
          <p className="whitespace-pre-line">{review.remarks}</p>
        </div>
      )}
    </section>
  )
}

export default function ReviewDetail() {
  const { id } = useParams()
  const { user } = useAuth()
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const [review, setReview] = useState(null)
  const [error, setError] = useState('')
  const [viewing, setViewing] = useState(null)

  const load = useCallback(() => {
    api.get(`/supervisor/reviews/${id}/`).then((r) => setReview(r.data)).catch((e) => setError(parseApiError(e, 'Review not found.').message))
  }, [id])
  useEffect(() => { load() }, [load])

  const back = (
    <button onClick={() => navigate(-1)} className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-800">
      <ArrowLeft className="h-4 w-4" /> Back
    </button>
  )
  if (error) return <>{back}<Alert>{error}</Alert></>
  if (!review) return <div className="grid place-items-center py-20 text-brand-600"><Spinner className="h-7 w-7" /></div>

  const emp = review.employee_profile
  const isPending = review.review_status === 'PENDING'
  // Admin's own review page is read-only; in the Supervisor view the admin works like a supervisor.
  const isAdmin = user.role === 'ADMIN' && !pathname.startsWith('/supervisor')
  const employeeLink = isAdmin ? `/admin/employees/${emp.id}` : `/supervisor/employees/${emp.id}`
  const reviewBase = isAdmin ? '/admin/reviews' : '/supervisor/reviews'

  return (
    <>
      {back}
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="text-xs font-semibold uppercase tracking-wide text-slate-400">Review · attempt {review.attempt_no}</div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">{review.module.title}</h1>
        </div>
        <div><StatusChip map={REVIEW_STATUS} value={review.review_status} /></div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {/* Employee */}
          <section className="card flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:p-6">
            <Avatar user={emp} size="h-16 w-16" text="text-lg" />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2 text-lg font-semibold text-slate-900">{emp.full_name} <EmpId id={emp.employee_id} className="text-xs" /></div>
              <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-500">
                <span className="flex items-center gap-1.5"><Mail className="h-3.5 w-3.5" /> {emp.email}</span>
                {emp.mobile && <span className="flex items-center gap-1.5"><Phone className="h-3.5 w-3.5" /> {emp.mobile}</span>}
              </div>
              <div className="mt-2 flex items-center gap-2 text-xs text-slate-500">Current level <LevelBadge level={emp.level} /></div>
            </div>
            <Link to={employeeLink} className="btn-secondary shrink-0">All progress <ArrowRight className="h-4 w-4" /></Link>
          </section>

          {/* Score + steps */}
          <section className="card p-5 sm:p-6">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
              <div className={`grid h-24 w-24 shrink-0 place-items-center rounded-2xl ${review.passed ? 'bg-emerald-50' : 'bg-red-50'}`}>
                <div className="text-center">
                  <div className={`text-3xl font-bold tabular-nums ${review.passed ? 'text-emerald-700' : 'text-red-600'}`}>{review.score}/{review.total}</div>
                  <div className="text-xs font-medium text-slate-500">{review.percent}%</div>
                </div>
              </div>
              <div className="flex-1">
                <div className={`inline-flex items-center gap-1.5 text-sm font-semibold ${review.passed ? 'text-emerald-700' : 'text-red-600'}`}>
                  {review.passed ? <CheckCircle2 className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}
                  {review.passed ? 'Passed — all answers correct' : 'Not passed'}
                </div>
                <div className="mt-1 text-sm text-slate-500">Submitted {fmtDate(review.submitted_at, true)}</div>
                <div className="mt-2 text-sm text-slate-500">
                  Opened {review.materials_done.filter((m) => m.done_at).length} of {review.materials_done.length} study items before the test.
                </div>
              </div>
            </div>
          </section>

          {/* Study material */}
          <section className="card">
            <div className="px-5 pt-5 sm:px-6">
              <h2 className="flex items-center gap-2 font-semibold text-slate-900"><BookOpen className="h-4 w-4 text-brand-600" /> Study material</h2>
              <p className="text-sm text-slate-500">What the employee studied for this training. Open any item to view it.</p>
            </div>
            <ul className="mt-3 divide-y divide-slate-100">
              {review.materials_done.map((m, i) => {
                const isVideo = m.kind === 'VIDEO'
                const Icon = isVideo ? (m.source === 'LINK' ? Link2 : PlayCircle) : m.kind === 'IMAGE' ? ImageIcon : FileText
                return (
                  <li key={m.id} className="flex flex-wrap items-center gap-3 px-5 py-3 sm:px-6">
                    <span className="w-5 text-center text-xs font-bold text-slate-300">{i + 1}</span>
                    <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-brand-50 text-brand-700`}>
                      <Icon className="h-4 w-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-medium text-slate-900">{m.title}</div>
                      <div className={`text-xs ${m.done_at ? 'text-emerald-700' : 'text-slate-400'}`}>
                        {m.done_at ? `✓ Opened by employee ${fmtDate(m.done_at, true)}` : 'Not opened by the employee'}
                      </div>
                    </div>
                    <button className="btn-secondary px-3 py-2" onClick={() => setViewing(m)}>
                      {isVideo ? <PlayCircle className="h-4 w-4" /> : <BookOpen className="h-4 w-4" />} View
                    </button>
                  </li>
                )
              })}
            </ul>
          </section>

          {/* Answers */}
          <section>
            <h2 className="mb-3 flex items-center gap-2 font-semibold text-slate-900"><ClipboardList className="h-4 w-4 text-brand-600" /> Answers</h2>
            <ol className="space-y-3">
              {review.answers.map((a, i) => (
                <li key={i} className={`card border-l-4 p-4 sm:p-5 ${a.is_correct ? 'border-l-emerald-500' : 'border-l-red-500'}`}>
                  <div className="flex items-start gap-3">
                    <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-slate-100 text-xs font-bold text-slate-600">{i + 1}</span>
                    <p className="flex-1 pt-0.5 font-medium text-slate-900">{a.question}</p>
                    {a.is_correct
                      ? <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" aria-label="Correct" />
                      : <XCircle className="h-5 w-5 shrink-0 text-red-500" aria-label="Wrong" />}
                  </div>
                  <div className="mt-3 grid gap-2 text-sm sm:grid-cols-2 sm:pl-10">
                    <div className={`rounded-lg px-3 py-2 ${a.is_correct ? 'bg-emerald-50 text-emerald-800' : 'bg-red-50 text-red-800'}`}>
                      <div className="text-xs font-semibold opacity-70">Employee answered</div>{a.selected}
                    </div>
                    {!a.is_correct && (
                      <div className="rounded-lg bg-slate-50 px-3 py-2 text-slate-700">
                        <div className="text-xs font-semibold text-slate-500">Correct answer</div>{a.correct}
                      </div>
                    )}
                  </div>
                </li>
              ))}
            </ol>
          </section>
        </div>

        <aside className="space-y-6 lg:sticky lg:top-24 lg:self-start">
          {isPending
            ? (review.allowed_decisions.length > 0 && !isAdmin
              ? <DecisionPanel review={review} onDecided={setReview} />
              : <section className="card p-5 text-sm text-slate-500">Waiting for a supervisor's decision.</section>)
            : <DecisionSummary review={review} />}

          {review.other_attempts.length > 0 && (
            <section className="card">
              <h2 className="px-5 pt-5 font-semibold text-slate-900">Other attempts</h2>
              <ul className="mt-2 divide-y divide-slate-100">
                {review.other_attempts.map((a) => (
                  <li key={a.id}>
                    <Link to={`${reviewBase}/${a.id}`} className="block px-5 py-3 hover:bg-slate-50">
                      <div className="flex items-center justify-between gap-2 text-sm">
                        <span className="font-medium text-slate-900">Attempt {a.attempt_no} · {a.score}/{a.total}</span>
                        <StatusChip map={REVIEW_STATUS} value={a.review_status} />
                      </div>
                      <div className="text-xs text-slate-500">{fmtDate(a.submitted_at)}{a.reviewed_by_name && ` · ${a.reviewed_by_name}`}</div>
                      {a.remarks && <p className="mt-1 line-clamp-2 text-xs text-slate-600">“{a.remarks}”</p>}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </aside>
      </div>

      {viewing && (
        <Suspense fallback={<div className="fixed inset-0 z-50 grid place-items-center bg-navy-950/70 text-white"><Spinner className="h-8 w-8" /></div>}>
          {viewing.kind === 'VIDEO'
            ? <VideoViewer material={viewing} onClose={() => setViewing(null)} />
            : viewing.kind === 'IMAGE'
              ? <ImageViewer material={viewing} onClose={() => setViewing(null)} />
              : <PdfViewer material={viewing} onClose={() => setViewing(null)} />}
        </Suspense>
      )}
    </>
  )
}
