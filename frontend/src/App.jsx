import { Link, Route, Routes } from 'react-router-dom'
import AppLayout from './components/AppLayout'
import ProtectedRoute, { HomeRedirect, PublicOnlyRoute } from './components/ProtectedRoute'
import Login from './pages/auth/Login'
import EmployeeDashboard from './pages/employee/Dashboard'
import MaterialView from './pages/employee/MaterialView'
import AddEmployee from './pages/admin/AddEmployee'
import AdminDashboard from './pages/admin/Dashboard'
import EmployeeDetail from './pages/admin/EmployeeDetail'
import Employees from './pages/admin/Employees'
import Supervisors from './pages/admin/Supervisors'
import TrainingEditor from './pages/admin/TrainingEditor'
import Reports from './pages/admin/Reports'
import TrainingActivity from './pages/admin/TrainingActivity'
import TrainingList from './pages/admin/TrainingList'
import TakeTest from './pages/employee/TakeTest'
import TrainingModule from './pages/employee/TrainingModule'
import Profile from './pages/Profile'
import SupervisorDashboard from './pages/supervisor/Dashboard'
import EmployeeProgress from './pages/supervisor/EmployeeProgress'
import ReviewDetail from './pages/supervisor/ReviewDetail'
import Reviews from './pages/supervisor/Reviews'


function NotFound() {
  return (
    <div className="grid min-h-dvh place-items-center px-4 text-center">
      <div>
        <p className="text-6xl font-bold text-brand-600">404</p>
        <h1 className="mt-3 text-xl font-semibold text-slate-900">Page not found</h1>
        <Link to="/" className="btn-primary mt-6">Go to dashboard</Link>
      </div>
    </div>
  )
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<HomeRedirect />} />

      <Route element={<PublicOnlyRoute />}>
        <Route path="/user-login" element={<Login />} />
        <Route path="/login" element={<Login />} />
      </Route>

      <Route element={<ProtectedRoute />}>
        <Route element={<AppLayout />}>
          <Route path="/profile" element={<Profile />} />

          <Route element={<ProtectedRoute roles={['ADMIN']} />}>
            <Route path="/admin" element={<AdminDashboard />} />
            <Route path="/admin/supervisors" element={<Supervisors />} />
            <Route path="/admin/employees/new" element={<AddEmployee />} />
            <Route path="/admin/employees" element={<Employees canExport />} />
            <Route path="/admin/employees/:id" element={<EmployeeDetail />} />
            <Route path="/admin/training" element={<TrainingList />} />
            <Route path="/admin/training/:id" element={<TrainingEditor />} />
            <Route path="/admin/reviews/:id" element={<ReviewDetail />} />
            <Route path="/admin/reports" element={<Reports />} />
            <Route path="/admin/activity" element={<TrainingActivity />} />
            <Route path="/admin/report" element={<TrainingActivity />} />
          </Route>

          <Route element={<ProtectedRoute roles={['SUPERVISOR', 'ADMIN']} />}>
            <Route path="/supervisor" element={<SupervisorDashboard />} />
            <Route path="/supervisor/reviews" element={<Reviews mode="pending" />} />
            <Route path="/supervisor/reviews/:id" element={<ReviewDetail />} />
            <Route path="/supervisor/history" element={<Reviews key="history" mode="history" />} />
            <Route path="/supervisor/employees" element={<Employees canExport apiBase="/supervisor/employees" linkBase="/supervisor/employees" subtitle="All employees, their levels and training progress." />} />
            <Route path="/supervisor/employees/new" element={<AddEmployee />} />
            <Route path="/supervisor/employees/:id" element={<EmployeeProgress />} />
            <Route path="/supervisor/report" element={<TrainingActivity apiBase="/supervisor/activity" employeeBase="/supervisor/employees" />} />
          </Route>

          <Route element={<ProtectedRoute roles={['EMPLOYEE', 'ADMIN']} />}>
            <Route path="/dashboard" element={<EmployeeDashboard />} />
            <Route path="/training/:code" element={<TrainingModule />} />
            <Route path="/training/:code/material/:materialId" element={<MaterialView />} />
            <Route path="/training/:code/test" element={<TakeTest />} />
          </Route>
        </Route>
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  )
}
