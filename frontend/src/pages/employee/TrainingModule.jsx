import {
  ArrowLeft, ArrowRight, Award, BookOpen, CheckCircle2, ClipboardList, Clock, FileText, Image as ImageIcon, Link2, Lock,
  MessageSquareText, PlayCircle, RotateCcw, Sparkles, XCircle,
} from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import api, { parseApiError } from '../../api/client'
import { Alert, Spinner } from '../../components/ui'
import { sourceLabel } from '../../components/VideoEmbed'
import { fmtDate } from '../../utils/format'
import { REVIEW_STATUS, StatusChip } from '../../utils/moduleStatus'


function ProgressRing({ done, total }) {
  const r = 34
  const c = 2 * Math.PI * r
  const pct = total ? done / total : 0
  const complete = done === total && total > 0
  return (
    <div className="relative h-24 w-24 shrink-0">
      <svg viewBox="0 0 80 80" className="h-full w-full -rotate-90">
        <circle cx="40" cy="40" r={r} fill="none" stroke="var(--color-slate-200)" strokeWidth="7" />
        <circle cx="40" cy="40" r={r} fill="none" strokeWidth="7" strokeLinecap="round"
          stroke={complete ? '#059669' : '#1d4ed8'} strokeDasharray={c} strokeDashoffset={c * (1 - pct)}
          className="transition-[stroke-dashoffset] duration-500" />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">
        <div>
          <div className="text-xl font-bold tabular-nums text-slate-900">{done}/{total}</div>
          <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">steps</div>
        </div>
      </div>
    </div>
  )
}

function StatusBanner({ module }) {
  const last = module.attempts[0]
  const remark = last?.remarks && (
    <div className="mt-3 rounded-xl bg-surface/80 p-3 text-sm ring-1 ring-black/5">
      <div className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-slate-500">
        <MessageSquareText className="h-3.5 w-3.5" /> Supervisor remarks{last.reviewed_by_name && ` · ${last.reviewed_by_name}`}
      </div>
      <p className="whitespace-pre-line text-slate-800">{last.remarks}</p>
    </div>
  )
  const variants = {
    pending_review: {
      box: 'border-amber-200 bg-amber-50', icon: Clock, iconCls: 'text-amber-600', titleCls: 'text-amber-900', textCls: 'text-amber-800',
      title: 'Test submitted — waiting for supervisor review',
      text: <>You scored <b>{last?.score} / {last?.total}</b> on {fmtDate(last?.submitted_at, true)}. Your supervisor will review your result{module.awards_level ? ' and decide on your promotion' : ''}.</>,
    },
    rejected: {
      box: 'border-red-200 bg-red-50', icon: RotateCcw, iconCls: 'text-red-600', titleCls: 'text-red-900', textCls: 'text-red-800',
      title: 'Your supervisor has asked you to retake the test',
      text: 'Go through the material again if you need to, then retake the test below.', remark,
    },
    completed: {
      box: 'border-emerald-200 bg-emerald-50', icon: Award, iconCls: 'text-emerald-600', titleCls: 'text-emerald-900', textCls: 'text-emerald-800',
      title: `Training completed${last?.review_status === 'PROMOTED' && last.level_after ? ` — you were promoted to ${last.level_after}` : ''}`,
      text: 'Well done! You can still open the material any time to revise.', remark,
    },
  }
  const v = variants[module.status]
  if (!v) return null
  return (
    <div className={`rounded-2xl border p-4 sm:p-5 ${v.box}`}>
      <div className="flex gap-3">
        <v.icon className={`mt-0.5 h-5 w-5 shrink-0 ${v.iconCls}`} />
        <div className="min-w-0 flex-1">
          <p className={`font-semibold ${v.titleCls}`}>{v.title}</p>
          <p className={`mt-0.5 text-sm ${v.textCls}`}>{v.text}</p>
          {v.remark}
        </div>
      </div>
    </div>
  )
}

/** One numbered step in the vertical list; a line joins it to the next step. */
function StepRow({ m, index, onOpen }) {
  const isVideo = m.kind === 'VIDEO'
  const done = Boolean(m.done_at)
  const isImage = m.kind === 'IMAGE'
  const Icon = isVideo ? (m.source === 'LINK' ? Link2 : PlayCircle) : isImage ? ImageIcon : FileText
  return (
    <li className="relative flex gap-3 pb-4 sm:gap-4">
      <span className={`absolute top-10 bottom-0 left-[17px] w-0.5 ${done ? 'bg-emerald-300' : 'bg-slate-200'}`} />
      <span className={`relative z-10 grid h-9 w-9 shrink-0 place-items-center rounded-full text-sm font-bold ring-4 ring-slate-50 ${
        done ? 'bg-emerald-500 text-white' : 'bg-surface text-slate-500 ring-1 ring-slate-300'}`}>
        {done ? <CheckCircle2 className="h-5 w-5" /> : index + 1}
      </span>
      <div className={`card flex min-w-0 flex-1 flex-col gap-3 p-4 transition hover:shadow-md sm:flex-row sm:items-center ${done ? '' : 'hover:border-brand-200'}`}>
        <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700`}>
          <Icon className="h-5 w-5" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="text-xs font-medium text-slate-500">Step {index + 1} · {sourceLabel(m)}</div>
          <div className="font-semibold leading-snug text-slate-900">{m.title}</div>
          <div className={`mt-0.5 text-xs ${done ? 'font-medium text-emerald-700' : 'text-slate-400'}`}>
            {done ? `✓ ${isVideo ? 'Watched' : isImage ? 'Viewed' : 'Read'} on ${fmtDate(m.done_at, true)}` : isVideo ? 'Marked as watched when you open it' : isImage ? 'Marked as viewed when you open it' : 'Marked as read when you open it'}
          </div>
        </div>
        <button className={`shrink-0 sm:w-40 ${done ? 'btn-secondary' : 'btn-primary'}`} onClick={() => onOpen(m)}>
          {isVideo ? <PlayCircle className="h-4 w-4" /> : isImage ? <ImageIcon className="h-4 w-4" /> : <BookOpen className="h-4 w-4" />}
          {done ? (isVideo ? 'Watch again' : isImage ? 'View again' : 'Read again') : isVideo ? 'Watch video' : isImage ? 'View image' : 'Read PDF'}
        </button>
      </div>
    </li>
  )
}

function TestStep({ module, doneCount, onStart }) {
  const n = module.materials.length + 1
  const submitted = ['pending_review', 'completed'].includes(module.status)
  return (
    <li className="relative flex gap-3 sm:gap-4">
      <span className={`relative z-10 grid h-9 w-9 shrink-0 place-items-center rounded-full text-sm font-bold ring-4 ring-slate-50 ${
        submitted ? 'bg-emerald-500 text-white' : module.can_take_test ? 'bg-brand-600 text-white' : 'bg-surface text-slate-400 ring-1 ring-slate-300'}`}>
        {submitted ? <CheckCircle2 className="h-5 w-5" /> : module.can_take_test ? n : <Lock className="h-4 w-4" />}
      </span>
      <div className="min-w-0 flex-1"><TestCard module={module} doneCount={doneCount} onStart={onStart} /></div>
    </li>
  )
}

function TestCard({ module, doneCount, onStart }) {
  const total = module.materials.length
  const submitted = ['pending_review', 'completed'].includes(module.status)
  const unlocked = module.can_take_test

  if (unlocked) {
    return (
      <section className="relative overflow-hidden rounded-2xl bg-navy-900 p-5 text-white shadow-sm sm:p-6">
                <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center">
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-brand-600"><Sparkles className="h-6 w-6" /></span>
          <div className="flex-1">
            <div className="text-xs font-semibold uppercase tracking-wide text-navy-200">Final step · Test</div>
            <h3 className="text-lg font-bold">{module.status === 'rejected' ? 'Ready for your retake' : 'You are ready for the test'}</h3>
            <p className="text-sm text-navy-200">{module.question_count} multiple-choice question{module.question_count === 1 ? '' : 's'} · answer every one correctly to pass</p>
          </div>
          <button className="btn bg-surface px-5 py-3 text-brand-700 shadow-sm hover:bg-brand-50" onClick={onStart}>
            <ClipboardList className="h-4 w-4" /> {module.status === 'rejected' ? 'Retake test' : 'Start test'} <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </section>
    )
  }
  return (
    <section className="card flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:p-6">
      <span className={`grid h-12 w-12 shrink-0 place-items-center rounded-2xl ${submitted ? 'bg-emerald-50 text-emerald-600' : 'bg-slate-100 text-slate-400'}`}>
        {submitted ? <CheckCircle2 className="h-6 w-6" /> : <Lock className="h-6 w-6" />}
      </span>
      <div className="flex-1">
        <div className="text-xs font-semibold uppercase tracking-wide text-slate-400">Final step · Test</div>
        <h3 className="font-semibold text-slate-900">{submitted ? 'Test submitted' : 'Test locked'}</h3>
        {submitted ? (
          <p className="text-sm text-slate-500">{module.question_count} question{module.question_count === 1 ? '' : 's'} · see your result below.</p>
        ) : (
          <>
            <p className="text-sm text-slate-500">Open all the study material to unlock the test.</p>
            <div className="mt-2 flex items-center gap-2">
              <div className="h-1.5 w-40 rounded-full bg-slate-100">
                <div className="h-1.5 rounded-full bg-brand-600 transition-all" style={{ width: `${total ? (doneCount / total) * 100 : 0}%` }} />
              </div>
              <span className="text-xs font-medium tabular-nums text-slate-500">{doneCount}/{total} done</span>
            </div>
          </>
        )}
      </div>
    </section>
  )
}

function Attempts({ attempts }) {
  return (
    <section className="card">
      <h2 className="px-5 pt-5 font-semibold text-slate-900">Your test attempts</h2>
      {attempts.length === 0 ? (
        <div className="px-5 pt-2 pb-6 text-sm text-slate-500">No attempts yet. Your results and your supervisor's remarks will appear here.</div>
      ) : (
        <ol className="relative mt-4 space-y-5 px-5 pb-5">
          <span className="absolute top-2 bottom-6 left-[27px] w-px bg-slate-200" />
          {attempts.map((a) => (
            <li key={a.id} className="relative flex gap-3">
              <span className={`relative z-10 grid h-6 w-6 shrink-0 place-items-center rounded-full ring-4 ring-surface ${a.passed ? 'bg-emerald-500' : 'bg-red-500'}`}>
                {a.passed ? <CheckCircle2 className="h-3.5 w-3.5 text-white" /> : <XCircle className="h-3.5 w-3.5 text-white" />}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-slate-900">Attempt {a.attempt_no} · <span className="tabular-nums">{a.score}/{a.total}</span></span>
                  <StatusChip map={REVIEW_STATUS} value={a.review_status} />
                </div>
                <div className="text-xs text-slate-500">Submitted {fmtDate(a.submitted_at, true)}</div>
                {a.remarks && (
                  <p className="mt-2 rounded-lg bg-slate-50 p-2.5 text-sm text-slate-700">
                    <span className="mb-0.5 block text-xs font-semibold text-slate-500">{a.reviewed_by_name || 'Supervisor'} says</span>
                    {a.remarks}
                  </p>
                )}
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  )
}

export default function TrainingModule() {
  const { code } = useParams()
  const navigate = useNavigate()
  const [module, setModule] = useState(null)
  const [error, setError] = useState('')

  const load = useCallback(() => {
    api.get(`/training/modules/${code}/`).then((r) => setModule(r.data)).catch((e) => setError(parseApiError(e).message))
  }, [code])
  useEffect(() => { load() }, [load])

  // Materials open on their own page inside the app (marked done there).
  const open = (m) => navigate(`/training/${code}/material/${m.id}`)

  const back = (
    <Link to="/dashboard" className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-800">
      <ArrowLeft className="h-4 w-4" /> My trainings
    </Link>
  )
  if (error) return <>{back}<Alert>{error}</Alert></>
  if (!module) return <div className="grid place-items-center py-20 text-brand-600"><Spinner className="h-7 w-7" /></div>

  const doneCount = module.materials.filter((m) => m.done_at).length
  const testDone = ['pending_review', 'completed'].includes(module.status)
  const totalSteps = module.materials.length + 1
  const steps = module.status === 'completed' ? totalSteps : doneCount + (testDone ? 1 : 0)
  const pdfCount = module.materials.filter((m) => m.kind === 'PDF').length
  const imageCount = module.materials.filter((m) => m.kind === 'IMAGE').length
  const videoCount = module.materials.length - pdfCount - imageCount

  return (
    <>
      {back}
      {/* Header */}
      <section className="card mb-6 overflow-hidden">
        <div className="h-1 bg-brand-600" />
        <div className="flex flex-col gap-5 p-5 sm:flex-row sm:items-center sm:p-6">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold uppercase tracking-wide text-brand-600">
                {module.category === 'LEVEL' ? (module.awards_level ? `Level training · leads to ${module.awards_level}` : `Level training · after ${module.required_level}`) : module.is_optional ? 'Optional training' : 'Training'}
              </span>
              <StatusChip value={module.status} />
            </div>
            <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">{module.title}</h1>
            {module.description && <p className="mt-1.5 max-w-2xl text-sm text-slate-500">{module.description}</p>}
            <div className="mt-4 flex flex-wrap gap-2 text-xs font-medium text-slate-600">
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-2.5 py-1.5"><FileText className="h-3.5 w-3.5 text-brand-600" /> {pdfCount} PDF{pdfCount === 1 ? '' : 's'}</span>
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-2.5 py-1.5"><PlayCircle className="h-3.5 w-3.5 text-brand-600" /> {videoCount} video{videoCount === 1 ? '' : 's'}</span>
              {imageCount > 0 && <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-2.5 py-1.5"><ImageIcon className="h-3.5 w-3.5 text-brand-600" /> {imageCount} image{imageCount === 1 ? '' : 's'}</span>}
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-2.5 py-1.5"><ClipboardList className="h-3.5 w-3.5 text-brand-500" /> {module.question_count}-question test</span>
            </div>
          </div>
          <ProgressRing done={steps} total={totalSteps} />
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <StatusBanner module={module} />

          <section>
            <div className="mb-3 flex items-end justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">Steps</h2>
                <p className="text-sm text-slate-500">Open each item in order. It is marked done as soon as you open it.</p>
              </div>
              <span className="shrink-0 text-sm font-medium tabular-nums text-slate-500">{doneCount}/{module.materials.length} done</span>
            </div>
            <ol>
              {module.materials.map((m, i) => (
                <StepRow key={m.id} m={m} index={i} onOpen={open} />
              ))}
              <TestStep module={module} doneCount={doneCount} onStart={() => navigate(`/training/${code}/test`)} />
            </ol>
          </section>
        </div>

        <aside className="lg:sticky lg:top-24 lg:self-start">
          <Attempts attempts={module.attempts} />
        </aside>
      </div>

    </>
  )
}
