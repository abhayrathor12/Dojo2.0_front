import { Award, BookOpen, PlayCircle, ShieldCheck } from 'lucide-react'
import { ThemeToggle } from '../context/ThemeContext'
import { Logo } from './ui'

const POINTS = [
  { icon: BookOpen, text: 'Structured L1 – L4 + Advance Dojo learning paths' },
  { icon: PlayCircle, text: 'Study material, videos and assessments' },
  { icon: ShieldCheck, text: 'Supervisor-reviewed promotions' },
  { icon: Award, text: 'Earn level badges as you grow' },
]

/** Split-screen frame for login and sign-up pages. */
export default function AuthShell({ children, wide = false }) {
  return (
    <div className="flex min-h-dvh">
      <aside className="sticky top-0 hidden h-dvh self-start w-[42%] max-w-xl shrink-0 overflow-hidden bg-navy-900 p-10 text-white lg:flex lg:flex-col">
        <div className="pointer-events-none absolute inset-0 opacity-[0.07] [background-image:linear-gradient(#fff_1px,transparent_1px),linear-gradient(90deg,#fff_1px,transparent_1px)] [background-size:40px_40px]" />
        <Logo light size="lg" />
        <div className="relative my-auto">
          <h2 className="text-3xl font-bold leading-tight xl:text-4xl">
            Learn, get assessed,<br />and grow your level.
          </h2>
          <p className="mt-4 max-w-md text-navy-200">
            One place for every employee training — from onboarding to expert level.
          </p>
          <ul className="mt-8 space-y-4">
            {POINTS.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-center gap-3">
                <span className="grid h-9 w-9 place-items-center rounded-lg bg-brand-600 text-white">
                  <Icon className="h-[18px] w-[18px]" />
                </span>
                <span className="text-sm font-medium text-navy-200">{text}</span>
              </li>
            ))}
          </ul>
        </div>
        <p className="relative text-xs text-navy-300">© {new Date().getFullYear()} TechnoViz Automation · Dojo 2.0</p>
      </aside>

      <main className="relative flex flex-1 items-start justify-center px-4 py-8 sm:items-center sm:px-8">
        <ThemeToggle className="absolute top-4 right-4" />
        <div className={`w-full ${wide ? 'max-w-3xl' : 'max-w-md'}`}>
          <div className="mb-8 lg:hidden"><Logo /></div>
          {children}
        </div>
      </main>
    </div>
  )
}
