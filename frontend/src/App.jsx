import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Welcome       from './pages/Welcome'
import Login         from './pages/Login'
import ExamStatic    from './pages/ExamStatic'
import ExamAI        from './pages/ExamAI'
import ThankYou      from './pages/ThankYou'
import AdminLogin    from './pages/admin/AdminLogin'
import Dashboard     from './pages/admin/Dashboard'
import Results       from './pages/admin/Results'
import ResultDetail  from './pages/admin/ResultDetail'

function AdminGuard({ children }) {
  const isAdmin = sessionStorage.getItem('admin_logged_in')
  return isAdmin ? children : <Navigate to="/admin/login" />
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Candidate */}
        <Route path="/"              element={<Welcome />} />
        <Route path="/login"         element={<Login />} />
        <Route path="/exam/static"   element={<ExamStatic />} />
        <Route path="/exam/ai"       element={<ExamAI />} />
        <Route path="/thankyou"      element={<ThankYou />} />

        {/* Admin — protected */}
        <Route path="/admin/login"       element={<AdminLogin />} />
        <Route path="/admin"             element={<AdminGuard><Dashboard /></AdminGuard>} />
        <Route path="/admin/results"     element={<AdminGuard><Results /></AdminGuard>} />
        <Route path="/admin/results/:id" element={<AdminGuard><ResultDetail /></AdminGuard>} />

        {/* Default */}
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </BrowserRouter>
  )
}
