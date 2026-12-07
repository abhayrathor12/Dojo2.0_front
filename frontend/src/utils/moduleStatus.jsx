/** Employee-facing module states (mirrors backend training/services.py). */
export const MODULE_STATUS = {
  locked: { label: 'Locked', chip: 'bg-slate-100 text-slate-500 ring-slate-200' },
  unavailable: { label: 'Coming soon', chip: 'bg-slate-100 text-slate-500 ring-slate-200' },
  not_started: { label: 'Not started', chip: 'bg-brand-50 text-brand-700 ring-brand-200' },
  in_progress: { label: 'In progress', chip: 'bg-brand-50 text-brand-700 ring-brand-200' },
  pending_review: { label: 'Pending review', chip: 'bg-amber-50 text-amber-800 ring-amber-200' },
  rejected: { label: 'Retake test', chip: 'bg-red-50 text-red-700 ring-red-200' },
  completed: { label: 'Completed', chip: 'bg-emerald-50 text-emerald-700 ring-emerald-200' },
}

export const REVIEW_STATUS = {
  PENDING: { label: 'Pending review', chip: 'bg-amber-50 text-amber-800 ring-amber-200' },
  PROMOTED: { label: 'Promoted', chip: 'bg-emerald-50 text-emerald-700 ring-emerald-200' },
  APPROVED: { label: 'Approved', chip: 'bg-emerald-50 text-emerald-700 ring-emerald-200' },
  REJECTED: { label: 'Retake requested', chip: 'bg-red-50 text-red-700 ring-red-200' },
}

export function StatusChip({ map = MODULE_STATUS, value }) {
  const s = map[value]
  if (!s) return null
  return <span className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap ring-1 ring-inset ${s.chip}`}>{s.label}</span>
}
