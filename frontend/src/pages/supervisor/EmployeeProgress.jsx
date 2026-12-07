import { ArrowLeft, CalendarDays, Mail, Phone } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import api, { parseApiError } from '../../api/client'
import { StatusPill } from '../../components/DataBits'
import LevelBadge, { LevelMedal } from '../../components/LevelBadge'
import ProgressPanel from '../../components/ProgressPanel'
import { Alert, Avatar, EmpId, Spinner } from '../../components/ui'
import { fmtDate } from '../../utils/format'

export default function EmployeeProgress() {
  const { id } = useParams()
  const [data, setData] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    api.get(`/supervisor/employees/${id}/`).then((r) => setData(r.data)).catch((e) => setError(parseApiError(e, 'Employee not found.').message))
  }, [id])

  const back = (
    <Link to="/supervisor/employees" className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-800">
      <ArrowLeft className="h-4 w-4" /> Back to employees
    </Link>
  )
  if (error) return <>{back}<Alert>{error}</Alert></>
  if (!data) return <div className="grid place-items-center py-20 text-brand-600"><Spinner className="h-7 w-7" /></div>

  const emp = data.employee
  return (
    <>
      {back}
      <section className="card mb-6 flex flex-col items-center gap-4 p-5 text-center sm:flex-row sm:p-6 sm:text-left">
        <Avatar user={emp} size="h-20 w-20" text="text-xl" />
        <div className="min-w-0 flex-1">
          <h1 className="text-xl font-bold text-slate-900">{emp.full_name}</h1>
          <div className="mt-1 flex flex-wrap items-center justify-center gap-2 sm:justify-start">
            <EmpId id={emp.employee_id} className="text-xs" />
            <LevelBadge level={emp.level} />
            <StatusPill active={emp.is_active} />
          </div>
          <div className="mt-2 flex flex-wrap justify-center gap-x-4 gap-y-1 text-sm text-slate-500 sm:justify-start">
            <span className="flex items-center gap-1.5"><Mail className="h-3.5 w-3.5" /> {emp.email}</span>
            {emp.mobile && <span className="flex items-center gap-1.5"><Phone className="h-3.5 w-3.5" /> {emp.mobile}</span>}
            <span className="flex items-center gap-1.5"><CalendarDays className="h-3.5 w-3.5" /> Joined {fmtDate(emp.date_joined)}</span>
          </div>
        </div>
        <LevelMedal level={emp.level} className="hidden h-16 w-16 sm:inline-block" />
      </section>
      <ProgressPanel modules={data.modules} reviewLinkBase="/supervisor/reviews" />
    </>
  )
}
