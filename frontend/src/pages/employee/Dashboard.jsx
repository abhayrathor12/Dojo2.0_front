import {
  ArrowRight, BadgeCheck, Briefcase, CheckCircle2, ClipboardCheck, Globe2, Hourglass, Layers, Lock, Trophy,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api, { parseApiError } from '../../api/client'
import { LEVELS, LevelMedal } from '../../components/LevelBadge'
import { Alert, Spinner } from '../../components/ui'
import { useAuth } from '../../context/AuthContext'
import { StatusChip } from '../../utils/moduleStatus'

const MODULE_STYLE = {
  L1: { icon: Layers, tint: 'bg-brand-50 text-brand-700' },
  L2: { icon: Layers, tint: 'bg-brand-50 text-brand-700' },
  L3: { icon: Layers, tint: 'bg-brand-50 text-brand-700' },
  L4: { icon: Layers, tint: 'bg-brand-50 text-brand-700' },
  ADVANCE_DOJO: { icon: Trophy, tint: 'bg-amber-50 text-amber-700' },
  QUALITY: { icon: ClipboardCheck, tint: 'bg-brand-50 text-brand-700' },
  HR: { icon: Briefcase, tint: 'bg-brand-50 text-brand-700' },
  EXTERNAL: { icon: Globe2, tint: 'bg-brand-50 text-brand-700' },
}

const FOOTER = {
  not_started: 'Start training',
  in_progress: 'Continue training',
  pending_review: 'View result',
  rejected: 'Retake test',
  completed: 'Review material',
}

function ModuleCard({ m }) {
  const style = MODULE_STYLE[m.code] ?? MODULE_STYLE.L1
  const closed = m.status === 'locked' || m.status === 'unavailable'
  const Icon = m.status === 'locked' ? Lock : m.status === 'completed' ? CheckCircle2 : m.status === 'unavailable' ? Hourglass : style.icon

  const body = (
    <div className={`card group flex h-full flex-col p-5 transition ${closed ? 'opacity-70' : 'hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-md'} ${m.status === 'rejected' ? 'border-red-200' : ''}`}>
      <div className="flex items-start justify-between gap-3">
        <span className={`grid h-11 w-11 place-items-center rounded-xl ${closed ? 'bg-slate-100 text-slate-400' : m.status === 'completed' ? 'bg-emerald-50 text-emerald-600' : style.tint}`}>
          <Icon className="h-5 w-5" />
        </span>
        <div className="flex flex-wrap justify-end gap-1.5">
          {m.is_optional && (
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600 ring-1 ring-inset ring-slate-200">Optional</span>
          )}
          <StatusChip value={m.status} />
        </div>
      </div>
      <h3 className="mt-4 font-semibold text-slate-900">{m.title}</h3>
      <p className="mt-1 flex-1 text-sm text-slate-500">{m.description}</p>
      {!closed && m.status !== 'completed' && (
        <div className="mt-4">
          <div className="mb-1 flex justify-between text-xs text-slate-500"><span>Progress</span><span className="tabular-nums">{m.steps_done}/{m.steps_total} steps</span></div>
          <div className="h-1.5 rounded-full bg-slate-100">
            <div className="h-1.5 rounded-full bg-brand-600 transition-all" style={{ width: `${(m.steps_done / m.steps_total) * 100}%` }} />
          </div>
        </div>
      )}
      <div className="mt-4 border-t border-slate-100 pt-3 text-sm">
        {m.status === 'locked' ? (
          <span className="flex items-center gap-1.5 text-slate-500"><Lock className="h-3.5 w-3.5" /> {m.lock_reason}</span>
        ) : m.status === 'unavailable' ? (
          <span className="flex items-center gap-1.5 text-slate-500"><Hourglass className="h-3.5 w-3.5" /> Content is being prepared</span>
        ) : (
          <span className={`flex items-center gap-1.5 font-semibold ${m.status === 'rejected' ? 'text-red-600' : 'text-brand-600'}`}>
            {FOOTER[m.status]}
            <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
          </span>
        )}
      </div>
    </div>
  )

  return closed ? <div aria-disabled>{body}</div> : <Link to={`/training/${m.code}`}>{body}</Link>
}

export default function EmployeeDashboard() {
  const { user, refreshUser } = useAuth()
  const [modules, setModules] = useState(null)
  const [error, setError] = useState('')

  // Level may have changed since login (supervisor promotion) - refresh the profile.
  useEffect(() => { refreshUser().catch(() => {}) }, [refreshUser])

  useEffect(() => {
    api.get('/training/modules/')
      .then((r) => setModules(r.data))
      .catch((e) => setError(parseApiError(e).message))
  }, [])

  const levelNo = Number(user.level[1])
  const nextLevel = levelNo < 4 ? `L${levelNo + 1}` : null
  const levelModules = modules?.filter((m) => m.category === 'LEVEL') ?? []
  const generalModules = modules?.filter((m) => m.category === 'GENERAL') ?? []
  const dojo = modules?.find((m) => m.code === 'ADVANCE_DOJO')
  const preview = user.role === 'ADMIN'

  return (
    <div className="space-y-6">
      {preview ? (
        <section className="rounded-2xl bg-navy-900 px-4 py-4 text-white shadow-sm sm:px-6">
          <p className="text-xs text-navy-200">Employee preview</p>
          <h1 className="text-lg font-bold leading-tight sm:text-xl">This is the page employees see after they sign in</h1>
          <p className="mt-0.5 text-xs text-navy-200 sm:text-sm">Every training is open here so you can check the material and the test questions. Nothing you open is recorded.</p>
        </section>
      ) : (
      <section className="relative overflow-hidden rounded-2xl bg-navy-900 px-4 py-4 text-white shadow-sm sm:px-6">
        <div className="pointer-events-none absolute inset-y-0 right-0 w-1/2 opacity-[0.06] [background-image:linear-gradient(#fff_1px,transparent_1px),linear-gradient(90deg,#fff_1px,transparent_1px)] [background-size:28px_28px]" />
        <div className="relative flex flex-col gap-4 md:flex-row md:items-center md:gap-8">
          <div className="flex min-w-0 flex-1 items-center gap-4">
            <LevelMedal level={user.level} className="h-14 w-14" />
            <div className="min-w-0">
              <p className="text-xs text-navy-200">Hello, {user.first_name} 👋</p>
              <h1 className="text-lg font-bold leading-tight sm:text-xl">
                You are at {user.level} · {LEVELS[user.level]?.name}
              </h1>
              <p className="mt-0.5 text-xs text-navy-200 sm:text-sm">
                {nextLevel ? `Complete ${nextLevel} Training to get promoted to ${nextLevel}.`
                  : dojo && dojo.status !== 'completed' ? 'You have reached the highest level. Your next training is Advance Dojo.'
                  : 'You have reached the highest level. Great work!'}
              </p>
            </div>
          </div>
          <div className="w-full md:w-64 md:shrink-0">
            <div className="mb-1.5 flex justify-between text-xs font-medium text-navy-200">
              <span>Level progress</span><span>{levelNo} / 4</span>
            </div>
            <div className="h-2 rounded-full bg-navy-700">
              <div className="h-2 rounded-full bg-brand-500 transition-all" style={{ width: `${(levelNo / 4) * 100}%` }} />
            </div>
          </div>
        </div>
      </section>
      )}

      <Alert>{error}</Alert>
      {!modules && !error && <div className="grid place-items-center py-12 text-brand-600"><Spinner className="h-7 w-7" /></div>}

      {modules && (
        <>
          <section>
            <div className="mb-4 flex items-center gap-2">
              <BadgeCheck className="h-5 w-5 text-brand-600" />
              <h2 className="text-lg font-semibold text-slate-900">Level trainings</h2>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-5">
              {levelModules.map((m) => <ModuleCard key={m.code} m={m} />)}
            </div>
          </section>
          <section>
            <div className="mb-4 flex items-center gap-2">
              <ClipboardCheck className="h-5 w-5 text-brand-600" />
              <h2 className="text-lg font-semibold text-slate-900">Other trainings</h2>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {generalModules.map((m) => <ModuleCard key={m.code} m={m} />)}
            </div>
          </section>
        </>
      )}
    </div>
  )
}
