import { ArrowRight, CheckCircle2, CircleDashed, FileText, HelpCircle, PlayCircle } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api, { parseApiError } from '../../api/client'
import { Alert, PageHeader, Spinner } from '../../components/ui'
import { fmtDate } from '../../utils/format'

function Check({ ok, icon: Icon, label }) {
  return (
    <li className={`flex items-center gap-2 text-sm ${ok ? 'text-slate-700' : 'text-amber-700'}`}>
      <Icon className={`h-4 w-4 ${ok ? 'text-emerald-600' : 'text-amber-500'}`} />
      <span className="flex-1">{label}</span>
      {ok ? <CheckCircle2 className="h-4 w-4 text-emerald-600" /> : <span className="text-xs font-semibold">Missing</span>}
    </li>
  )
}

export default function TrainingList() {
  const [modules, setModules] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    api.get('/admin/modules/').then((r) => setModules(r.data)).catch((e) => setError(parseApiError(e).message))
  }, [])

  return (
    <>
      <PageHeader
        title="Training content"
        subtitle="Each training has study material (PDFs, videos and images) and a multiple-choice test. Employees must answer every question correctly to pass."
      />
      <Alert>{error}</Alert>
      {!modules && !error && <div className="grid place-items-center py-16 text-brand-600"><Spinner className="h-7 w-7" /></div>}
      {modules && (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {modules.map((m) => {
            const pdfs = m.materials.filter((x) => x.kind === 'PDF').length
            const images = m.materials.filter((x) => x.kind === 'IMAGE').length
            const videos = m.materials.length - pdfs - images
            return (
              <Link key={m.id} to={`/admin/training/${m.id}`} className="card group flex flex-col p-5 transition hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-md">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                      {m.category === 'LEVEL' ? (m.awards_level ? `Awards ${m.awards_level}` : `Opens at ${m.required_level}`) : m.is_optional ? 'Optional training' : 'General training'}
                    </div>
                    <h3 className="mt-1 font-semibold text-slate-900">{m.title}</h3>
                  </div>
                  <span className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold ${m.is_ready ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>
                    {m.is_ready ? <CheckCircle2 className="h-3.5 w-3.5" /> : <CircleDashed className="h-3.5 w-3.5" />}
                    {m.is_ready ? 'Ready' : 'Incomplete'}
                  </span>
                </div>
                <ul className="mt-4 flex-1 space-y-2 rounded-xl bg-slate-50 p-3">
                  <Check ok={m.materials.length > 0} icon={FileText} label={`${pdfs} PDF${pdfs === 1 ? '' : 's'}`} />
                  <Check ok={m.materials.length > 0} icon={PlayCircle} label={`${videos} video${videos === 1 ? '' : 's'}${images ? ` · ${images} image${images === 1 ? '' : 's'}` : ''}`} />
                  <Check ok={m.question_count > 0} icon={HelpCircle} label={`Test · ${m.question_count} question${m.question_count === 1 ? '' : 's'}`} />
                </ul>
                <div className="mt-4 flex items-center justify-between text-sm">
                  <span className="text-xs text-slate-400">Updated {fmtDate(m.updated_at)}</span>
                  <span className="inline-flex items-center gap-1 font-semibold text-brand-600">
                    Manage <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
                  </span>
                </div>
              </Link>
            )
          })}
        </div>
      )}
    </>
  )
}
