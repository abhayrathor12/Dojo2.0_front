import {
  ArrowDown, ArrowLeft, ArrowUp, Eye, FileText, Image as ImageIcon, Link2, Pencil, PlayCircle, Plus, Trash2, Upload, Video,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import api, { parseApiError } from '../../api/client'
import { EmptyState } from '../../components/DataBits'
import Modal, { ConfirmDialog } from '../../components/Modal'
import { Alert, Field, Spinner } from '../../components/ui'
import VideoEmbed, { sourceLabel } from '../../components/VideoEmbed'
import { useToast } from '../../context/ToastContext'
import { fmtDate, fmtSize } from '../../utils/format'

const ACCEPT = {
  PDF: 'application/pdf,.pdf', VIDEO: 'video/mp4,video/webm,video/ogg,.mp4,.webm,.ogg,.m4v',
  IMAGE: 'image/jpeg,image/png,image/webp,image/gif,.jpg,.jpeg,.png,.webp,.gif',
}
const HINT = { PDF: 'PDF · max 25 MB', VIDEO: 'MP4 / WebM / OGG · max 500 MB', IMAGE: 'JPG / PNG / WebP / GIF · max 10 MB' }
const NAME = { PDF: 'PDF', VIDEO: 'video', IMAGE: 'image' }
const KIND_ICON = { PDF: FileText, VIDEO: Video, IMAGE: ImageIcon }

/* ---------- Add / edit modal: choose type -> details ---------- */
function MaterialModal({ target, moduleId, onClose, onDone }) {
  const toast = useToast()
  const editing = target?.material
  const [kind, setKind] = useState(null)
  const [source, setSource] = useState('FILE')
  const [title, setTitle] = useState('')
  const [file, setFile] = useState(null)
  const [url, setUrl] = useState('')
  const [progress, setProgress] = useState(null)
  const [errors, setErrors] = useState({})
  const [message, setMessage] = useState('')

  useEffect(() => {
    if (!target) return
    setKind(editing?.kind ?? null)
    setSource(editing?.source ?? 'FILE')
    setTitle(editing?.title ?? '')
    setUrl(editing?.source === 'LINK' ? editing.url : '')
    setFile(null)
    setProgress(null)
    setErrors({})
    setMessage('')
  }, [target, editing])

  if (!target) return null
  const busy = progress !== null

  const submit = async (e) => {
    e.preventDefault()
    const errs = {}
    if (!title.trim()) errs.title = 'Please enter a title.'
    if (source === 'LINK' && !url.trim()) errs.url = 'Paste the video link.'
    const needsFile = source === 'FILE' && (!editing || editing.source !== 'FILE')
    if (needsFile && !file) errs.file = 'Please choose a file.'
    if (Object.keys(errs).length) return setErrors(errs)

    const data = new FormData()
    if (!editing) data.append('kind', kind)
    data.append('title', title.trim())
    data.append('source', kind === 'VIDEO' ? source : 'FILE')
    if (source === 'LINK') data.append('url', url.trim())
    if (source === 'FILE' && file) data.append('file', file)
    setProgress(0)
    try {
      const opts = { onUploadProgress: (ev) => ev.total && setProgress(Math.round((ev.loaded / ev.total) * 100)) }
      if (editing) await api.patch(`/admin/materials/${editing.id}/`, data, opts)
      else await api.post(`/admin/modules/${moduleId}/materials/`, data, opts)
      toast.success(editing ? 'Material updated.' : `${kind === 'PDF' ? 'PDF' : kind === 'IMAGE' ? 'Image' : 'Video'} added.`)
      onDone()
      onClose()
    } catch (err) {
      const { message: msg, fields } = parseApiError(err)
      setErrors(fields)
      setMessage(msg)
      setProgress(null)
    }
  }

  // Step 1: choose the type (new material only)
  if (!kind) {
    return (
      <Modal open onClose={onClose} title="Add study material" subtitle="What would you like to add?" size="max-w-2xl">
        <div className="grid gap-3 sm:grid-cols-3">
          {[
            { k: 'PDF', icon: FileText, label: 'PDF document', text: 'Upload a PDF to read', tint: 'bg-brand-50 text-brand-700' },
            { k: 'VIDEO', icon: PlayCircle, label: 'Video', text: 'Upload a video or paste a link', tint: 'bg-brand-50 text-brand-700' },
            { k: 'IMAGE', icon: ImageIcon, label: 'Image', text: 'Upload a photo or diagram', tint: 'bg-brand-50 text-brand-700' },
          ].map(({ k, icon: Icon, label, text, tint }) => (
            <button key={k} onClick={() => setKind(k)}
              className="group flex flex-col items-center gap-3 rounded-2xl border-2 border-slate-200 p-6 text-center transition hover:border-brand-400 hover:bg-brand-50/40">
              <span className={`grid h-14 w-14 place-items-center rounded-2xl ${tint}`}><Icon className="h-7 w-7" /></span>
              <span className="font-semibold text-slate-900">{label}</span>
              <span className="text-xs text-slate-500">{text}</span>
            </button>
          ))}
        </div>
      </Modal>
    )
  }

  const isVideo = kind === 'VIDEO'
  return (
    <Modal
      open onClose={onClose} busy={busy} size="max-w-lg"
      title={`${editing ? 'Edit' : 'Add'} ${NAME[kind]}`}
      subtitle={editing ? 'Change the title, or replace the file / link.' : isVideo ? 'Upload a video file or paste a link.' : HINT[kind]}
      footer={
        <>
          {!editing && <button className="btn-ghost sm:mr-auto" onClick={() => setKind(null)} disabled={busy}><ArrowLeft className="h-4 w-4" /> Back</button>}
          <button className="btn-secondary" onClick={onClose} disabled={busy}>Cancel</button>
          <button type="submit" form="material-form" className="btn-primary" disabled={busy}>
            {busy ? <Spinner className="h-4 w-4" /> : <Upload className="h-4 w-4" />}
            {busy ? (source === 'FILE' && file ? `Uploading ${progress}%` : 'Saving…') : editing ? 'Save' : 'Add'}
          </button>
        </>
      }
    >
      <form id="material-form" onSubmit={submit} className="space-y-4" noValidate>
        <Alert>{message}</Alert>
        <Field label="Title shown to employees" error={errors.title}>
          <input value={title} onChange={(e) => setTitle(e.target.value)} className={`input ${errors.title ? 'input-error' : ''}`}
            placeholder={isVideo ? 'e.g. Machine safety walkthrough' : kind === 'IMAGE' ? 'e.g. Workstation layout' : 'e.g. Safety handbook'} autoFocus />
        </Field>

        {isVideo && (
          <div>
            <div className="label">Video source</div>
            <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1">
              {[['FILE', Upload, 'Upload video'], ['LINK', Link2, 'Video link']].map(([v, Icon, l]) => (
                <button key={v} type="button" onClick={() => { setSource(v); setErrors({}) }}
                  className={`flex items-center justify-center gap-2 rounded-lg py-2 text-sm font-semibold transition ${source === v ? 'bg-surface text-brand-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}>
                  <Icon className="h-4 w-4" /> {l}
                </button>
              ))}
            </div>
          </div>
        )}

        {source === 'LINK' && isVideo ? (
          <Field label="Video link" error={errors.url} hint="YouTube, Vimeo or a direct .mp4 link. YouTube and Vimeo play inside the app.">
            <input value={url} onChange={(e) => setUrl(e.target.value)} type="url" inputMode="url"
              className={`input ${errors.url ? 'input-error' : ''}`} placeholder="https://www.youtube.com/watch?v=…" />
          </Field>
        ) : (
          <Field label={editing && editing.source === 'FILE' ? 'Replace file (optional)' : 'File'} error={errors.file}>
            <label className={`flex cursor-pointer flex-col items-center gap-2 rounded-xl border-2 border-dashed px-4 py-6 text-center transition hover:border-brand-400 hover:bg-brand-50/40 ${errors.file ? 'border-red-300' : 'border-slate-300'}`}>
              {(() => { const KindIcon = KIND_ICON[kind]; return <KindIcon className="h-7 w-7 text-slate-400" /> })()}
              {file ? (
                <span className="text-sm font-medium text-slate-800">{file.name} <span className="text-slate-500">· {fmtSize(file.size)}</span></span>
              ) : editing?.source === 'FILE' && editing.original_name ? (
                <span className="text-sm text-slate-600">Current: <b>{editing.original_name}</b> · <span className="font-semibold text-brand-600">choose to replace</span></span>
              ) : (
                <span className="text-sm text-slate-600"><span className="font-semibold text-brand-600">Choose a file</span> · {HINT[kind]}</span>
              )}
              <input type="file" accept={ACCEPT[kind]} className="sr-only" onChange={(e) => { setFile(e.target.files?.[0] ?? null); setErrors({}) }} />
            </label>
          </Field>
        )}
        {busy && source === 'FILE' && file && (
          <div className="h-2 overflow-hidden rounded-full bg-slate-100">
            <div className="h-2 rounded-full bg-brand-600 transition-all" style={{ width: `${progress}%` }} />
          </div>
        )}
      </form>
    </Modal>
  )
}

/* ---------- One material row ---------- */
function MaterialRow({ m, index, total, onEdit, onRemove, onPreview, onMove }) {
  const isVideo = m.kind === 'VIDEO'
  const Icon = isVideo ? (m.source === 'LINK' ? Link2 : PlayCircle) : m.kind === 'IMAGE' ? ImageIcon : FileText
  const iconBtn = 'rounded-lg p-2 text-slate-500 hover:bg-slate-100 disabled:opacity-30'
  return (
    <li className="card flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <span className="hidden w-5 text-center text-sm font-bold text-slate-300 sm:block">{index + 1}</span>
        <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700`}>
          <Icon className="h-5 w-5" />
        </span>
        <div className="min-w-0">
          <div className="truncate font-semibold text-slate-900" title={m.title}>{m.title}</div>
          <div className="truncate text-xs text-slate-500">
            {sourceLabel(m)}
            {m.source === 'LINK' ? <> · <span title={m.url}>{m.url.replace(/^https?:\/\//, '').slice(0, 40)}</span></> : <> · {m.original_name} · {fmtSize(m.size)}</>}
            <span className="hidden md:inline"> · updated {fmtDate(m.updated_at)}</span>
          </div>
        </div>
      </div>
      <div className="flex items-center justify-between gap-1 border-t border-slate-100 pt-2 sm:border-0 sm:pt-0">
        <div className="flex">
          <button className={iconBtn} onClick={() => onMove('up')} disabled={index === 0} aria-label="Move up" title="Move up"><ArrowUp className="h-4 w-4" /></button>
          <button className={iconBtn} onClick={() => onMove('down')} disabled={index === total - 1} aria-label="Move down" title="Move down"><ArrowDown className="h-4 w-4" /></button>
        </div>
        <div className="flex gap-1.5">
          <button className="btn-secondary px-3 py-2" onClick={onPreview}><Eye className="h-4 w-4" /> View</button>
          <button className="btn-secondary px-3 py-2" onClick={onEdit}><Pencil className="h-4 w-4" /> Edit</button>
          <button className="btn border border-red-200 bg-surface px-2.5 py-2 text-red-600 hover:bg-red-50" onClick={onRemove} aria-label={`Remove ${m.title}`} title="Remove">
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>
    </li>
  )
}

/* ---------- Section ---------- */
export default function MaterialsManager({ moduleId, materials, onChanged, onReorder }) {
  const toast = useToast()
  const [target, setTarget] = useState(null)
  const [removing, setRemoving] = useState(null)
  const [preview, setPreview] = useState(null)
  const [busy, setBusy] = useState(false)

  const pdfs = materials.filter((m) => m.kind === 'PDF').length
  const images = materials.filter((m) => m.kind === 'IMAGE').length
  const videos = materials.length - pdfs - images

  const remove = async () => {
    setBusy(true)
    try {
      await api.delete(`/admin/materials/${removing.id}/`)
      toast.success(`"${removing.title}" removed.`)
      setRemoving(null)
      onChanged()
    } catch (e) {
      toast.error(parseApiError(e).message)
    } finally {
      setBusy(false)
    }
  }

  const move = async (m, direction) => {
    try {
      const { data } = await api.post(`/admin/materials/${m.id}/move/`, { direction })
      onReorder(data)
    } catch (e) {
      toast.error(parseApiError(e).message)
    }
  }

  const view = (m) => (m.kind === 'PDF' ? window.open(m.player.url, '_blank', 'noopener') : setPreview(m))

  return (
    <section>
      <div className="mb-3 flex items-center justify-between gap-3">
        <div>
          <h2 className="font-semibold text-slate-900">Study material <span className="font-normal text-slate-400">({pdfs} PDF{pdfs === 1 ? '' : 's'} · {videos} video{videos === 1 ? '' : 's'}{images ? ` · ${images} image${images === 1 ? '' : 's'}` : ''})</span></h2>
          <p className="text-xs text-slate-500">Employees open every item in this order. The test unlocks when all are done.</p>
        </div>
        {materials.length > 0 && (
          <button className="btn-primary shrink-0" onClick={() => setTarget({})}><Plus className="h-4 w-4" /> <span className="hidden sm:inline">Add material</span><span className="sm:hidden">Add</span></button>
        )}
      </div>
      {materials.length === 0 ? (
        <div className="card">
          <EmptyState icon={FileText} title="No study material yet" text="Add PDFs, videos and images for employees to study before the test."
            action={<button className="btn-primary" onClick={() => setTarget({})}><Plus className="h-4 w-4" /> Add material</button>} />
        </div>
      ) : (
        <ol className="space-y-3">
          {materials.map((m, i) => (
            <MaterialRow key={m.id} m={m} index={i} total={materials.length}
              onEdit={() => setTarget({ material: m })} onRemove={() => setRemoving(m)} onPreview={() => view(m)} onMove={(d) => move(m, d)} />
          ))}
        </ol>
      )}

      <MaterialModal target={target} moduleId={moduleId} onClose={() => setTarget(null)} onDone={onChanged} />
      <ConfirmDialog
        open={Boolean(removing)} onClose={() => setRemoving(null)} onConfirm={remove} busy={busy} danger
        title="Remove this material?" confirmLabel="Remove"
        message={`"${removing?.title}" will be removed${removing?.source === 'FILE' ? ' and its file deleted' : ''}. Employees' progress on it is cleared.`}
      />
      <Modal open={Boolean(preview)} onClose={() => setPreview(null)} title={preview?.title} subtitle={preview && sourceLabel(preview)} size="max-w-3xl">
        {preview && (preview.kind === 'IMAGE'
          ? <img src={preview.player.url} alt={preview.title} className="mx-auto max-h-[70vh] rounded-xl object-contain" />
          : <div className="overflow-hidden rounded-xl"><VideoEmbed player={preview.player} title={preview.title} /></div>)}
      </Modal>
    </section>
  )
}
