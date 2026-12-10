import {
  ArrowLeft, BookOpenCheck, ClipboardCheck, ClipboardList, GraduationCap, History, LayoutDashboard, LogOut, Menu,
  ShieldCheck, UserCircle2, UserCog, UserPlus, Users, X,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { parseApiError } from '../api/client'
import { ThemeToggle } from '../context/ThemeContext'
import LevelBadge from './LevelBadge'
import { Avatar, Logo } from './ui'

const NAV = {
  ADMIN: [
    { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/admin/supervisors', label: 'Supervisors', icon: ShieldCheck },
    { to: '/admin/employees/new', label: 'Add Employee', icon: UserPlus },
    { to: '/admin/employees', label: 'Employees', icon: Users, exact: true },
    { to: '/admin/training', label: 'Training Content', icon: BookOpenCheck },
    // Old "Reports" page is hidden for now (route /admin/reports still works).
    { to: '/admin/report', label: 'Report', icon: ClipboardList },
    { heading: 'Open as' },
    { to: '/supervisor', label: 'Supervisor', icon: UserCog, end: true },
    // Signs in as the employee set in backend OPEN_AS_EMPLOYEE_EMAIL (their real dashboard).
    { action: 'openEmployee', label: 'Employee', icon: GraduationCap },
  ],
  SUPERVISOR: [
    { to: '/supervisor', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/supervisor/employees/new', label: 'Add Employee', icon: UserPlus },
    { to: '/supervisor/reviews', label: 'Pending Reviews', icon: ClipboardCheck },
    { to: '/supervisor/employees', label: 'Employees', icon: Users, exact: true },
    { to: '/supervisor/history', label: 'Review History', icon: History },
    { to: '/supervisor/report', label: 'Report', icon: ClipboardList },
  ],
  EMPLOYEE: [
    { to: '/dashboard', label: 'My Trainings', icon: LayoutDashboard, end: true },
  ],
}

const ROLE_LABEL = { ADMIN: 'Administrator', SUPERVISOR: 'Supervisor', EMPLOYEE: 'Employee' }

/** Admins can open the supervisor and employee pages; which "view" are they in right now? */
export function useViewMode() {
  const { user } = useAuth()
  const { pathname } = useLocation()
  if (user?.role !== 'ADMIN') return null
  if (pathname.startsWith('/supervisor')) return 'SUPERVISOR'
  if (pathname === '/dashboard' || pathname.startsWith('/training')) return 'EMPLOYEE'
  return null
}

const ITEM = 'flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition'
const BACK = 'bg-amber-500/15 text-amber-200 hover:bg-amber-500/25 hover:text-white'
const IDLE = 'hover:bg-navy-800 hover:text-white'

function Sidebar({ onNavigate }) {
  const { user, logout, viewingAsEmployee, openAsEmployee, backToAdmin } = useAuth()
  const navigate = useNavigate()
  const toast = useToast()
  const mode = useViewMode()
  const { pathname } = useLocation()
  const [busy, setBusy] = useState(false)
  const back = { label: 'Back to admin', icon: ArrowLeft, back: true }
  const items = viewingAsEmployee
    ? [{ ...back, action: 'backToAdmin' }, { heading: 'Employee view' }, ...NAV.EMPLOYEE, { to: '/profile', label: 'My Profile', icon: UserCircle2 }]
    : mode
      ? [{ ...back, to: '/admin', end: true }, { heading: `${ROLE_LABEL[mode]} view` }, ...NAV[mode]]
      : [...(NAV[user.role] ?? []), { to: '/profile', label: 'My Profile', icon: UserCircle2 }]

  const runAction = async (action) => {
    if (busy) return
    setBusy(true)
    try {
      if (action === 'openEmployee') {
        await openAsEmployee()
        navigate('/dashboard')
      } else {
        await backToAdmin()
        navigate('/admin')
      }
      onNavigate?.()
    } catch (err) {
      toast.error(parseApiError(err).message)
    } finally {
      setBusy(false)
    }
  }

  const handleLogout = () => {
    logout()
    navigate('/user-login', { replace: true })
  }

  return (
    <div className="flex h-full flex-col bg-navy-900 text-navy-200">
      <div className="px-5 pt-6 pb-5">
        <Logo light />
      </div>
      <div className="px-5 pb-2 text-[11px] font-semibold uppercase tracking-wider text-navy-300/70">
        {viewingAsEmployee ? 'Administrator' : ROLE_LABEL[user.role]} menu
      </div>
      <nav className="no-scrollbar flex-1 space-y-0.5 overflow-y-auto px-3">
        {items.map(({ to, label, icon: Icon, end, heading, back, exact, action }) => heading ? (
          <div key={heading} className="px-3 pt-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-navy-300/70">{heading}</div>
        ) : action ? (
          <button key={action} type="button" onClick={() => runAction(action)} disabled={busy}
            className={`${ITEM} text-left disabled:opacity-60 ${back ? BACK : IDLE}`}>
            <Icon className="h-[18px] w-[18px]" />
            {label}
          </button>
        ) : (
          <NavLink
            key={to}
            to={to}
            end={end}
            onClick={onNavigate}
            className={({ isActive }) => {
              // "Employees" should not light up while on its child page "Add Employee".
              if (exact && pathname === `${to}/new`) isActive = false
              return `${ITEM} ${back ? BACK : isActive ? 'bg-brand-600 text-white shadow-sm' : IDLE}`
            }}
          >
            <Icon className="h-[18px] w-[18px]" />
            {label}
          </NavLink>
        ))}
      </nav>
      <div className="border-t border-navy-800 p-4">
        <div className="flex items-center gap-3">
          <Avatar user={user} />
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-semibold text-white">{user.full_name}</div>
            <div className="truncate text-xs text-navy-300">{user.email}</div>
          </div>
        </div>
        <button onClick={handleLogout} className="btn mt-3 w-full bg-navy-800 text-navy-200 hover:bg-navy-700 hover:text-white">
          <LogOut className="h-4 w-4" /> Sign out
        </button>
      </div>
    </div>
  )
}

export default function AppLayout() {
  const { user, viewingAsEmployee } = useAuth()
  const [open, setOpen] = useState(false)
  const location = useLocation()
  const mode = useViewMode()

  useEffect(() => setOpen(false), [location.pathname])
  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : ''
    return () => { document.body.style.overflow = '' }
  }, [open])

  return (
    <div className="min-h-dvh lg:flex">
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 lg:block">
        <Sidebar />
      </aside>

      {/* Mobile / tablet drawer */}
      <div className={`fixed inset-0 z-40 lg:hidden ${open ? '' : 'pointer-events-none'}`} aria-hidden={!open}>
        <div
          className={`absolute inset-0 bg-navy-950/60 transition-opacity ${open ? 'opacity-100' : 'opacity-0'}`}
          onClick={() => setOpen(false)}
        />
        <div className={`absolute inset-y-0 left-0 w-72 max-w-[85vw] shadow-2xl transition-transform duration-200 ${open ? 'translate-x-0' : '-translate-x-full'}`}>
          <button
            onClick={() => setOpen(false)}
            className="absolute top-5 right-3 z-10 rounded-lg p-1.5 text-navy-300 hover:bg-navy-800 hover:text-white"
            aria-label="Close menu"
          >
            <X className="h-5 w-5" />
          </button>
          <Sidebar onNavigate={() => setOpen(false)} />
        </div>
      </div>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top bar */}
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-slate-200 bg-surface/90 px-4 backdrop-blur sm:px-6">
          <button
            onClick={() => setOpen(true)}
            className="-ml-1 rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
            aria-label="Open menu"
          >
            <Menu className="h-5 w-5" />
          </button>
          <div className="lg:hidden"><Logo tagline={false} /></div>
          <div className="hidden text-sm text-slate-500 lg:block">
            Welcome back, <span className="font-semibold text-slate-800">{user.first_name}</span>
          </div>
          <div className="ml-auto flex items-center gap-2 sm:gap-3">
            <ThemeToggle />
            {user.role === 'EMPLOYEE' && (<><span className="hidden sm:inline-flex"><LevelBadge level={user.level} /></span><span className="sm:hidden"><LevelBadge level={user.level} showName={false} /></span></>)}
            <span className="hidden rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600 sm:inline">
              {viewingAsEmployee ? 'Administrator · Employee view' : `${ROLE_LABEL[user.role]}${mode ? ` · ${ROLE_LABEL[mode]} view` : ''}`}
            </span>
            <NavLink to="/profile" aria-label="My profile">
              <Avatar user={user} size="h-9 w-9" />
            </NavLink>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
