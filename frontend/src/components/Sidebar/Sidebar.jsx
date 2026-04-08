import { NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'

const NAV_ITEMS = [
  { to: '/dashboard/projects',    icon: 'manage_search',  label: 'Projects' },
  { to: '/dashboard/evaluations', icon: 'analytics',      label: 'Evaluations' },
  { to: '/dashboard/models',      icon: 'bar_chart_4_bars', label: 'Analysis Summary' },
  { to: '/dashboard/health',      icon: 'auto_awesome',   label: 'AI Mentor Guide' },
]

export default function Sidebar() {
  const { logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    navigate('/')
  }

  return (
    <aside className="h-screen w-64 fixed left-0 top-0 bg-slate-50 border-r border-slate-200/50 flex flex-col py-8 z-50">
      {/* Logo */}
      <div className="px-6 mb-10">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-primary rounded flex items-center justify-center">
            <span className="material-symbols-outlined text-white text-sm">science</span>
          </div>
          <div>
            <div className="font-headline text-[10px] uppercase tracking-[0.2em] text-slate-400">AI Lab</div>
            <div className="font-headline text-xs font-bold text-slate-900">Clinical Precision</div>
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-4 space-y-1">
        {NAV_ITEMS.map(({ to, icon, label }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `flex items-center gap-3 px-4 py-3 text-sm font-medium tracking-wide transition-all rounded-lg ${
                isActive
                  ? 'text-primary font-bold border-r-2 border-primary bg-primary/5'
                  : 'text-slate-500 hover:text-slate-900 hover:bg-slate-200/30'
              }`
            }
          >
            <span className="material-symbols-outlined text-xl">{icon}</span>
            {label}
          </NavLink>
        ))}
      </nav>

      {/* Bottom */}
      <div className="px-4 mt-auto">
        <button
          onClick={() => navigate('/dashboard/projects')}
          className="w-full bg-gradient-to-r from-primary to-primary-container text-white py-3 rounded-lg font-semibold text-sm transition-opacity hover:opacity-90 active:opacity-70 flex items-center justify-center gap-2"
        >
          <span className="material-symbols-outlined text-lg">add</span>
          New Evaluation
        </button>

        <div className="mt-6 border-t border-slate-200/50 pt-4">
          <button
            onClick={handleLogout}
            className="flex items-center gap-3 px-4 py-3 text-slate-500 hover:text-red-600 hover:bg-red-50 transition-all w-full text-left rounded-lg text-sm font-medium tracking-wide"
          >
            <span className="material-symbols-outlined text-xl">logout</span>
            Logout
          </button>
        </div>
      </div>
    </aside>
  )
}
