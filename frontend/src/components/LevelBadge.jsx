import { Award, Crown, Gem, Medal, Sprout } from 'lucide-react'

/*
 * Premium metallic level badges. Each level is a metal: sage (L0), bronze, silver, gold, platinum.
 * Colours are fixed (not themed) so a medal looks the same in light and dark mode.
 */
export const LEVELS = {
  L0: {
    name: 'Trainee', metal: 'Sage', icon: Sprout, ink: '#2f5a3c', edge: '#9dbba5',
    face: 'linear-gradient(135deg, #f3f8f4 0%, #dbe9de 45%, #c3d8c8 100%)',
    rim: 'conic-gradient(from 210deg, #6f977b, #d7e8db, #7fa58a, #c6dccb, #6f977b)',
  },
  L1: {
    name: 'Operator', metal: 'Bronze', icon: Medal, ink: '#6b3612', edge: '#c3814d',
    face: 'linear-gradient(135deg, #fdecdc 0%, #f1c49c 40%, #d99764 75%, #f0c39b 100%)',
    rim: 'conic-gradient(from 210deg, #8a4a1f, #f6d1ad, #b06a36, #e9b183, #8a4a1f)',
  },
  L2: {
    name: 'Skilled', metal: 'Silver', icon: Award, ink: '#323c48', edge: '#9ba7b5',
    face: 'linear-gradient(135deg, #ffffff 0%, #e4e9ef 40%, #c3ccd6 75%, #eef2f6 100%)',
    rim: 'conic-gradient(from 210deg, #7d8997, #f4f7fa, #a3aebb, #e1e7ee, #7d8997)',
  },
  L3: {
    name: 'Advanced', metal: 'Gold', icon: Gem, ink: '#5e4200', edge: '#c99a1e',
    face: 'linear-gradient(135deg, #fff8dc 0%, #f8dc7d 40%, #e2b23a 75%, #fbe39a 100%)',
    rim: 'conic-gradient(from 210deg, #a87b0c, #fff0b8, #c99a1e, #f6d873, #a87b0c)',
  },
  L4: {
    name: 'Expert', metal: 'Platinum', icon: Crown, ink: '#28305e', edge: '#9097c2',
    face: 'linear-gradient(135deg, #fbfaff 0%, #e4e3f6 35%, #cfd5ec 65%, #efeaff 100%)',
    rim: 'conic-gradient(from 210deg, #7077a8, #ffffff, #a6acd6, #e9e4ff, #7077a8)',
  },
}

/** Metallic pill used in tables, headers and lists. */
export default function LevelBadge({ level = 'L0', showName = true, size = 'sm' }) {
  const m = LEVELS[level] ?? LEVELS.L0
  const Icon = m.icon
  const lg = size === 'lg'
  return (
    <span
      className={`relative inline-flex items-center overflow-hidden whitespace-nowrap rounded-full font-semibold ${lg ? 'gap-1.5 px-3 py-1 text-sm' : 'gap-1 px-2 py-0.5 text-xs'}`}
      style={{ background: m.face, color: m.ink, boxShadow: `inset 0 0 0 1px ${m.edge}, inset 0 1px 0 rgba(255,255,255,.85), 0 1px 2px rgba(15,23,42,.12)` }}
      title={`${level} · ${m.name} (${m.metal})`}
    >
      <Icon className={lg ? 'h-4 w-4' : 'h-3.5 w-3.5'} strokeWidth={2.25} />
      {level}
      {showName && <span className="font-medium opacity-80">· {m.name}</span>}
    </span>
  )
}

/** Round metallic medal with rim, face, icon, shine and a level ribbon. */
export function LevelMedal({ level = 'L0', className = 'h-16 w-16' }) {
  const m = LEVELS[level] ?? LEVELS.L0
  const Icon = m.icon
  return (
    <span className={`relative shrink-0 ${/\bhidden\b/.test(className) ? '' : 'inline-block'} ${className}`} title={`${level} · ${m.name} (${m.metal})`}>
      <span className="absolute inset-0 rounded-full shadow-[0_6px_16px_rgba(15,23,42,.28)]" style={{ background: m.rim }} />
      <span className="absolute inset-[9%] grid place-items-center rounded-full"
        style={{ background: m.face, color: m.ink, boxShadow: `inset 0 2px 3px rgba(255,255,255,.9), inset 0 -3px 6px rgba(0,0,0,.12), 0 0 0 1px ${m.edge}` }}>
        <Icon className="h-[46%] w-[46%]" strokeWidth={2} />
      </span>
      {/* shine */}
      <span className="pointer-events-none absolute inset-[9%] rounded-full"
        style={{ background: 'linear-gradient(150deg, rgba(255,255,255,.65) 0%, rgba(255,255,255,0) 42%)' }} />
      <span className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 rounded-full bg-navy-900 px-2 py-0.5 text-[10px] font-bold tracking-wide text-white shadow ring-2 ring-surface">
        {level}
      </span>
    </span>
  )
}
