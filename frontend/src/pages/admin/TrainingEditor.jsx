import { ArrowDown, ArrowLeft, ArrowUp, CheckCircle2, Circle, HelpCircle, Pencil, Plus, Trash2, X } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import api, { parseApiError } from '../../api/client'
import { EmptyState } from '../../components/DataBits'
import Modal, { ConfirmDialog } from '../../components/Modal'
import { Alert, Field, Spinner } from '../../components/ui'
import { useToast } from '../../context/ToastContext'
import MaterialsManager from './MaterialsManager'

/* ---------------- Module details ---------------- */
function ModuleInfo({ module, onSaved }) {
  const toast = useToast()
  const [form, setForm] = useState({ title: module.title, description: module.description })
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState(false)
  const dirty = form.title !== module.title || form.description !== module.description

  useEffect(() => setForm({ title: module.title, description: module.description }), [module.title, module.description])

  const save = async (e) => {
    e.preventDefault()
    setBusy(true)
    try {
      const { data } = await api.patch(`/admin/modules/${module.id}/`, form)
      toast.success('Training details saved.')
      setErrors({})
      onSaved(data)
    } catch (err) {
      setErrors(parseApiError(err).fields)
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={save} className="card space-y-4 p-5 sm:p-6">
      <h2 className="font-semibold text-slate-900">Training details</h2>
      <Field label="Title" error={errors.title}>
        <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className={`input ${errors.title ? 'input-error' : ''}`} />
      </Field>
      <Field label="Short description" hint="Shown on the employee's training card.">
        <textarea rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="input resize-none" />
      </Field>
      <button className="btn-primary w-full sm:w-auto" disabled={!dirty || busy}>
        {busy && <Spinner className="h-4 w-4" />} Save details
      </button>
    </form>
  )
}

/* ---------------- Questions ---------------- */
const blankOptions = () => Array.from({ length: 4 }, () => ({ text: '', is_correct: false }))

function QuestionModal({ target, moduleId, onClose, onDone }) {
  const toast = useToast()
  const [text, setText] = useState('')
  const [options, setOptions] = useState(blankOptions())
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!target) return
    setText(target.question?.text ?? '')
    setOptions(target.question ? target.question.options.map(({ text: t, is_correct }) => ({ text: t, is_correct })) : blankOptions())
    setError('')
  }, [target])

  if (!target) return null
  const editing = target.question

  const setOpt = (i, patch) => setOptions((opts) => opts.map((o, j) => (j === i ? { ...o, ...patch } : patch.is_correct ? { ...o, is_correct: false } : o)))

  const submit = async (e) => {
    e.preventDefault()
    const filled = options.map((o) => ({ ...o, text: o.text.trim() })).filter((o) => o.text)
    if (!text.trim()) return setError('Please write the question.')
    if (filled.length < 2) return setError('Add at least 2 options.')
    if (filled.filter((o) => o.is_correct).length !== 1) return setError('Select the correct answer.')
    setBusy(true)
    try {
      const payload = { text: text.trim(), options: filled }
      if (editing) await api.put(`/admin/questions/${editing.id}/`, payload)
      else await api.post(`/admin/modules/${moduleId}/questions/`, payload)
      toast.success(editing ? 'Question updated.' : 'Question added.')
      onDone()
      onClose()
    } catch (err) {
      const { message, fields } = parseApiError(err)
      setError(fields.options || fields.text || message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal
      open onClose={onClose} busy={busy} size="max-w-2xl"
      title={editing ? 'Edit question' : 'Add question'}
      subtitle="Multiple choice with one correct answer. Empty options are ignored."
      footer={
        <>
          <button className="btn-secondary" onClick={onClose} disabled={busy}>Cancel</button>
          <button type="submit" form="question-form" className="btn-primary" disabled={busy}>
            {busy && <Spinner className="h-4 w-4" />} {editing ? 'Save question' : 'Add question'}
          </button>
        </>
      }
    >
      <form id="question-form" onSubmit={submit} className="space-y-5" noValidate>
        <Alert>{error}</Alert>
        <Field label="Question">
          <textarea rows={2} value={text} onChange={(e) => setText(e.target.value)} className="input resize-none" placeholder="e.g. What should you wear before operating the machine?" autoFocus />
        </Field>
        <div>
          <div className="label">Options <span className="font-normal text-slate-500">— tap the circle to mark the correct answer</span></div>
          <div className="space-y-2">
            {options.map((o, i) => (
              <div key={i} className={`flex items-center gap-2 rounded-xl border p-1.5 pl-2 transition ${o.is_correct ? 'border-emerald-300 bg-emerald-50' : 'border-slate-200'}`}>
                <button type="button" onClick={() => setOpt(i, { is_correct: true })} className="p-1" aria-label={`Mark option ${i + 1} as correct`}>
                  {o.is_correct ? <CheckCircle2 className="h-5 w-5 text-emerald-600" /> : <Circle className="h-5 w-5 text-slate-300 hover:text-slate-400" />}
                </button>
                <span className="w-5 text-sm font-semibold text-slate-400">{String.fromCharCode(65 + i)}</span>
                <input value={o.text} onChange={(e) => setOpt(i, { text: e.target.value })} placeholder={`Option ${String.fromCharCode(65 + i)}`}
                  className="min-w-0 flex-1 rounded-lg border-0 bg-transparent px-2 py-1.5 text-sm focus:ring-2 focus:ring-brand-100 focus:outline-none" />
                <button type="button" onClick={() => setOptions((opts) => opts.filter((_, j) => j !== i))} disabled={options.length <= 2}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-red-600 disabled:opacity-30" aria-label="Remove option">
                  <X className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
          {options.length < 6 && (
            <button type="button" onClick={() => setOptions((opts) => [...opts, { text: '', is_correct: false }])} className="btn-ghost mt-2 px-2 text-brand-600">
              <Plus className="h-4 w-4" /> Add option
            </button>
          )}
        </div>
      </form>
    </Modal>
  )
}

function QuestionCard({ q, index, total, onEdit, onDelete, onMove }) {
  return (
    <li className="card p-4 sm:p-5">
      <div className="flex items-start gap-3">
        <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-brand-50 text-xs font-bold text-brand-700">{index + 1}</span>
        <p className="flex-1 pt-0.5 font-medium text-slate-900">{q.text}</p>
        <div className="flex shrink-0 items-center">
          <button onClick={() => onMove('up')} disabled={index === 0} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 disabled:opacity-30" aria-label="Move up"><ArrowUp className="h-4 w-4" /></button>
          <button onClick={() => onMove('down')} disabled={index === total - 1} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 disabled:opacity-30" aria-label="Move down"><ArrowDown className="h-4 w-4" /></button>
          <button onClick={onEdit} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100" aria-label="Edit question"><Pencil className="h-4 w-4" /></button>
          <button onClick={onDelete} className="rounded-lg p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600" aria-label="Delete question"><Trash2 className="h-4 w-4" /></button>
        </div>
      </div>
      <ul className="mt-3 grid gap-2 sm:grid-cols-2 sm:pl-10">
        {q.options.map((o, i) => (
          <li key={o.id} className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm ${o.is_correct ? 'bg-emerald-50 font-medium text-emerald-800 ring-1 ring-emerald-200' : 'bg-slate-50 text-slate-600'}`}>
            <span className="font-semibold opacity-60">{String.fromCharCode(65 + i)}.</span>
            <span className="flex-1">{o.text}</span>
            {o.is_correct && <CheckCircle2 className="h-4 w-4 text-emerald-600" aria-label="Correct answer" />}
          </li>
        ))}
      </ul>
    </li>
  )
}

/* ---------------- Page ---------------- */
export default function TrainingEditor() {
  const { id } = useParams()
  const toast = useToast()
  const [module, setModule] = useState(null)
  const [error, setError] = useState('')
  const [questionTarget, setQuestionTarget] = useState(null)
  const [deleteQ, setDeleteQ] = useState(null)
  const [busy, setBusy] = useState(false)

  const load = useCallback(() => {
    api.get(`/admin/modules/${id}/`).then((r) => setModule(r.data)).catch((e) => setError(parseApiError(e, 'Training not found.').message))
  }, [id])
  useEffect(() => { load() }, [load])

  const deleteQuestion = async () => {
    setBusy(true)
    try {
      await api.delete(`/admin/questions/${deleteQ.id}/`)
      toast.success('Question deleted.')
      setDeleteQ(null)
      load()
    } catch (e) {
      toast.error(parseApiError(e).message)
    } finally {
      setBusy(false)
    }
  }

  const move = async (q, direction) => {
    try {
      const { data } = await api.post(`/admin/questions/${q.id}/move/`, { direction })
      setModule((m) => ({ ...m, questions: data }))
    } catch (e) {
      toast.error(parseApiError(e).message)
    }
  }

  const back = (
    <Link to="/admin/training" className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-800">
      <ArrowLeft className="h-4 w-4" /> All trainings
    </Link>
  )
  if (error) return <>{back}<Alert>{error}</Alert></>
  if (!module) return <div className="grid place-items-center py-20 text-brand-600"><Spinner className="h-7 w-7" /></div>

  const questions = module.questions

  return (
    <>
      {back}
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">{module.title}</h1>
          <p className="mt-1 text-sm text-slate-500">
            {module.category === 'LEVEL' ? `Opens at ${module.required_level}${module.awards_level ? ` · promotion gives ${module.awards_level}` : ' · approval, no new level'}` : module.is_optional ? 'Optional · open to everyone' : 'Open to everyone'}
          </p>
        </div>
        <span className={`inline-flex w-fit items-center gap-1.5 rounded-full px-3 py-1 text-sm font-semibold ${module.is_ready ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>
          {module.is_ready ? <CheckCircle2 className="h-4 w-4" /> : <HelpCircle className="h-4 w-4" />}
          {module.is_ready ? 'Ready for employees' : 'Needs material and questions'}
        </span>
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <div className="space-y-6 xl:col-span-2">
          <MaterialsManager
            moduleId={id} materials={module.materials} onChanged={load}
            onReorder={(materials) => setModule((m) => ({ ...m, materials }))}
          />

          <section>
            <div className="mb-3 flex items-center justify-between gap-3">
              <div>
                <h2 className="font-semibold text-slate-900">Test questions <span className="font-normal text-slate-400">({questions.length})</span></h2>
                <p className="text-xs text-slate-500">Employees must answer all questions correctly to pass. 3 questions recommended.</p>
              </div>
              {questions.length > 0 && (
                <button className="btn-primary shrink-0" onClick={() => setQuestionTarget({})}><Plus className="h-4 w-4" /> <span className="hidden sm:inline">Add question</span><span className="sm:hidden">Add</span></button>
              )}
            </div>
            {questions.length === 0 ? (
              <div className="card">
                <EmptyState icon={HelpCircle} title="No questions yet" text="Add multiple-choice questions for this training's test."
                  action={<button className="btn-primary" onClick={() => setQuestionTarget({})}><Plus className="h-4 w-4" /> Add first question</button>} />
              </div>
            ) : (
              <ol className="space-y-3">
                {questions.map((q, i) => (
                  <QuestionCard key={q.id} q={q} index={i} total={questions.length}
                    onEdit={() => setQuestionTarget({ question: q })} onDelete={() => setDeleteQ(q)} onMove={(d) => move(q, d)} />
                ))}
              </ol>
            )}
          </section>
        </div>

        <div className="xl:sticky xl:top-24 xl:self-start">
          <ModuleInfo module={module} onSaved={(data) => setModule((m) => ({ ...m, ...data }))} />
        </div>
      </div>

      <QuestionModal target={questionTarget} moduleId={id} onClose={() => setQuestionTarget(null)} onDone={load} />
      <ConfirmDialog
        open={Boolean(deleteQ)} onClose={() => setDeleteQ(null)} onConfirm={deleteQuestion} busy={busy} danger
        title="Delete question?" confirmLabel="Delete" message={`"${deleteQ?.text}" will be removed from the test.`}
      />
    </>
  )
}
