import { ArrowLeft, ArrowRight, CheckCircle2, ChevronLeft, ChevronRight, ClipboardList, FileText, Image as ImageIcon, PlayCircle } from 'lucide-react'
import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import api, { parseApiError } from '../../api/client'
import { Alert, Spinner } from '../../components/ui'
import { useToast } from '../../context/ToastContext'

// pdf.js is large: load the reader only on this page.
const PdfPanel = lazy(() => import('../../components/MediaViewers').then((m) => ({ default: m.PdfPanel })))
const VideoPanel = lazy(() => import('../../components/MediaViewers').then((m) => ({ default: m.VideoPanel })))
const ImagePanel = lazy(() => import('../../components/MediaViewers').then((m) => ({ default: m.ImagePanel })))

const WORKABLE = ['not_started', 'in_progress', 'rejected']

function NavCard({ to, dir, label, title, icon: Icon, primary = false }) {
  const next = dir === 'next'
  return (
    <Link to={to} title={`${label} ${title}`}
      className={`group inline-flex min-w-0 max-w-[50%] items-center gap-2 rounded-xl border px-3.5 py-2.5 text-sm transition hover:shadow-sm sm:max-w-[48%] ${next ? 'ml-auto' : ''} ${
        primary ? 'border-brand-600 bg-brand-600 text-white hover:bg-brand-700' : 'border-slate-200 bg-surface text-slate-700 hover:border-brand-300'}`}>
      {!next && <ArrowLeft className="h-4 w-4 shrink-0 text-slate-400 transition group-hover:-translate-x-0.5" />}
      <span className={`hidden shrink-0 sm:inline ${primary ? 'text-brand-100' : 'text-slate-500'}`}>{label}</span>
      {Icon && <Icon className="hidden h-4 w-4 shrink-0 sm:block" />}
      <span className="truncate font-semibold">{title}</span>
      {next && <ArrowRight className="h-4 w-4 shrink-0 transition group-hover:translate-x-0.5" />}
    </Link>
  )
}

export default function MaterialView() {
  const { code, materialId } = useParams()
  const toast = useToast()
  const [module, setModule] = useState(null)
  const [error, setError] = useState('')
  const marked = useRef(new Set())

  useEffect(() => {
    api.get(`/training/modules/${code}/`).then((r) => setModule(r.data)).catch((e) => setError(parseApiError(e).message))
  }, [code])

  const index = module ? module.materials.findIndex((m) => String(m.id) === materialId) : -1
  const material = index >= 0 ? module.materials[index] : null

  // Opening a material counts as reading / watching it.
  useEffect(() => {
    if (!module || !material || material.done_at || !WORKABLE.includes(module.status)) return
    if (marked.current.has(material.id)) return
    marked.current.add(material.id)
    api.post(`/training/modules/${code}/materials/${material.id}/done/`)
      .then(({ data }) => {
        if (data.can_take_test && !module.can_take_test) toast.success('All material done — the test is now unlocked!')
        setModule(data)
      })
      .catch((e) => toast.error(parseApiError(e).message))
  }, [code, module, material, toast])

  const back = (
    <Link to={`/training/${code}`} className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-800">
      <ArrowLeft className="h-4 w-4" /> Back to {module?.title || 'training'}
    </Link>
  )
  if (error) return <>{back}<Alert>{error}</Alert></>
  if (!module) return <div className="grid place-items-center py-20 text-brand-600"><Spinner className="h-7 w-7" /></div>
  if (!material) return <>{back}<Alert>This study material was not found.</Alert></>

  const total = module.materials.length
  const isVideo = material.kind === 'VIDEO'
  const prev = module.materials[index - 1]
  const next = module.materials[index + 1]
  const testOpen = module.can_take_test && WORKABLE.includes(module.status)
  const navIcon = (m) => (m.kind === 'VIDEO' ? PlayCircle : m.kind === 'IMAGE' ? ImageIcon : FileText)

  const testDone = ['pending_review', 'completed'].includes(module.status)
  const eyebrow = `${module.title} · Step ${index + 1} of ${total + 1}`
  const nextTo = next ? `/training/${code}/material/${next.id}` : testOpen ? `/training/${code}/test` : `/training/${code}`
  const miniBase = 'grid h-8 w-8 place-items-center rounded-lg border transition'
  const miniBtn = `${miniBase} border-slate-200 bg-surface text-slate-500 hover:border-brand-300 hover:text-brand-700`

  return (
    <div className="mx-auto -mt-2 max-w-5xl lg:-mt-4">
      {/* One slim bar: back · step circles · status and prev/next */}
      <div className="mb-3 flex items-center gap-3">
        <Link to={`/training/${code}`} className="inline-flex min-w-0 shrink items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-800">
          <ArrowLeft className="h-4 w-4 shrink-0" /><span className="truncate">{module.title}</span>
        </Link>

        <ol className="mx-auto hidden items-center sm:flex" aria-label="Steps">
          {module.materials.map((m, i) => {
            const cur = i === index
            return (
              <li key={m.id} className="flex items-center">
                {i > 0 && <span className={`h-0.5 w-5 ${m.done_at || cur ? 'bg-emerald-300' : 'bg-slate-200'}`} />}
                <Link to={`/training/${code}/material/${m.id}`} title={`Step ${i + 1}: ${m.title}`}
                  className={`grid h-7 w-7 place-items-center rounded-full text-xs font-bold transition ${
                    cur ? 'bg-brand-600 text-white ring-4 ring-brand-100' : m.done_at ? 'bg-emerald-500 text-white' : 'bg-surface text-slate-500 ring-1 ring-slate-300 hover:ring-brand-400'}`}>
                  {m.done_at && !cur ? <CheckCircle2 className="h-4 w-4" /> : i + 1}
                </Link>
              </li>
            )
          })}
          <li className="flex items-center">
            <span className="h-0.5 w-5 bg-slate-200" />
            <span title="Test" className={`grid h-7 place-items-center rounded-full px-2.5 text-xs font-bold ${
              testDone ? 'bg-emerald-500 text-white' : testOpen ? 'bg-brand-50 text-brand-700 ring-1 ring-brand-200' : 'bg-surface text-slate-400 ring-1 ring-slate-300'}`}>
              <span className="flex items-center gap-1"><ClipboardList className="h-3.5 w-3.5" /> Test</span>
            </span>
          </li>
        </ol>

        <div className="ml-auto flex shrink-0 items-center gap-2 sm:ml-0">
          {material.done_at && (
            <span className="hidden items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200 md:inline-flex">
              <CheckCircle2 className="h-3.5 w-3.5" /> {isVideo ? 'Watched' : material.kind === 'IMAGE' ? 'Viewed' : 'Read'}
            </span>
          )}
          {prev
            ? <Link to={`/training/${code}/material/${prev.id}`} className={miniBtn} title={`Previous: ${prev.title}`} aria-label="Previous step"><ChevronLeft className="h-4 w-4" /></Link>
            : <span className={`${miniBtn} pointer-events-none opacity-40`}><ChevronLeft className="h-4 w-4" /></span>}
          <Link to={nextTo} className={`${miniBase} border-brand-600 bg-brand-600 text-white hover:bg-brand-700`}
            title={next ? `Next: ${next.title}` : testOpen ? 'Take the test' : 'Back to training'} aria-label="Next step">
            <ChevronRight className="h-4 w-4" />
          </Link>
        </div>
      </div>

      <Suspense fallback={<div className="card grid h-[60vh] place-items-center text-brand-600"><Spinner className="h-8 w-8" /></div>}>
        {isVideo
          ? <VideoPanel key={material.id} material={material} eyebrow={eyebrow} />
          : material.kind === 'IMAGE'
            ? <ImagePanel key={material.id} material={material} eyebrow={eyebrow} />
            : <PdfPanel key={material.id} material={material} eyebrow={eyebrow} />}
      </Suspense>

      <nav className="mt-4 flex items-center gap-3">
        {prev
          ? <NavCard to={`/training/${code}/material/${prev.id}`} dir="prev" label="Previous:" title={prev.title} icon={navIcon(prev)} />
          : <NavCard to={`/training/${code}`} dir="prev" label="Back to" title="training overview" />}
        {next ? (
          <NavCard to={`/training/${code}/material/${next.id}`} dir="next" label="Next:" title={next.title} icon={navIcon(next)} primary />
        ) : testOpen ? (
          <NavCard to={`/training/${code}/test`} dir="next" label="Done —" title="Take the test" icon={ClipboardList} primary />
        ) : (
          <NavCard to={`/training/${code}`} dir="next" label="Finished —" title="back to overview" primary />
        )}
      </nav>
    </div>
  )
}
