import { AlertCircle, CheckCircle2, X } from 'lucide-react'
import { createContext, useCallback, useContext, useMemo, useState } from 'react'

const ToastContext = createContext(null)
let nextId = 1

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])

  const dismiss = useCallback((id) => setToasts((t) => t.filter((x) => x.id !== id)), [])

  const push = useCallback((text, type = 'success') => {
    const id = nextId++
    setToasts((t) => [...t.slice(-3), { id, text, type }])
    setTimeout(() => dismiss(id), 4000)
  }, [dismiss])

  const api = useMemo(() => ({
    success: (text) => push(text, 'success'),
    error: (text) => push(text, 'error'),
  }), [push])

  return (
    <ToastContext.Provider value={api}>
      {children}
      {/* Top of screen so toasts never cover sticky bottom bars (test submit, viewer footer). */}
      <div className="pointer-events-none fixed inset-x-0 top-[4.5rem] z-[60] flex flex-col items-center gap-2 px-4 sm:inset-x-auto sm:top-20 sm:right-6 sm:items-end">
        {toasts.map((t) => (
          <div
            key={t.id}
            role="status"
            className="pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-xl border border-slate-200 bg-surface px-4 py-3 text-sm shadow-lg"
          >
            {t.type === 'error'
              ? <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
              : <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />}
            <span className="flex-1 text-slate-700">{t.text}</span>
            <button onClick={() => dismiss(t.id)} className="text-slate-400 hover:text-slate-600" aria-label="Dismiss">
              <X className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}

export function useToast() {
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error('useToast must be used inside ToastProvider')
  return ctx
}
