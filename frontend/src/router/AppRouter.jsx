import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import LandingPage from '../pages/Landing/LandingPage'
import LoginPage from '../pages/Login/LoginPage'
import DashboardLayout from '../pages/Dashboard/DashboardLayout'
import ProjectsPage from '../pages/Dashboard/pages/ProjectsPage'
import EvaluationsPage from '../pages/Dashboard/pages/EvaluationsPage'
import ModelRegistryPage from '../pages/Dashboard/pages/ModelRegistryPage'
import SystemHealthPage from '../pages/Dashboard/pages/SystemHealthPage'

function ProtectedRoute({ children }) {
  const { isAuthenticated, loading } = useAuth()
  if (loading) return null   // AuthProvider shows SplashLoader while loading
  return isAuthenticated ? children : <Navigate to="/login" replace />
}

function PublicOnlyRoute({ children }) {
  const { isAuthenticated, loading } = useAuth()
  if (loading) return null
  return !isAuthenticated ? children : <Navigate to="/dashboard/projects" replace />
}

export default function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public */}
        <Route path="/" element={<LandingPage />} />
        <Route
          path="/login"
          element={
            <PublicOnlyRoute>
              <LoginPage />
            </PublicOnlyRoute>
          }
        />

        {/* Protected Dashboard */}
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <DashboardLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Navigate to="projects" replace />} />
          <Route path="projects" element={<ProjectsPage />} />
          <Route path="evaluations" element={<EvaluationsPage />} />
          <Route path="models" element={<ModelRegistryPage />} />
          <Route path="health" element={<SystemHealthPage />} />
        </Route>

        {/* Catch-all */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
