export const PERIODS = [
  ['7', 'Last 7 days'], ['30', 'Last 30 days'], ['90', 'Last 90 days'], ['year', 'This year'], ['all', 'All time'], ['custom', 'Custom range'],
]

const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

/** -> { from, to } (YYYY-MM-DD, local dates) for a preset; {} for all time / custom. */
export function presetRange(preset) {
  const today = new Date()
  if (preset === 'all' || preset === 'custom') return {}
  if (preset === 'year') return { from: `${today.getFullYear()}-01-01`, to: iso(today) }
  const from = new Date(today)
  from.setDate(today.getDate() - Number(preset) + 1)
  return { from: iso(from), to: iso(today) }
}
