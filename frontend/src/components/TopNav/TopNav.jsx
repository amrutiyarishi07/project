import { useState } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'

const PAGE_TITLES = {
  '/dashboard/projects':    'Projects',
  '/dashboard/evaluations': 'Evaluation Dashboard',
  '/dashboard/models':      'Analysis Summary',
  '/dashboard/health':      'AI Mentor Guide',
}

export default function TopNav() {
  const { user } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [search, setSearch] = useState('')

  const pageTitle = PAGE_TITLES[location.pathname] || 'Dashboard'

  return (
    <header className="w-full sticky top-0 z-40 bg-slate-50 border-b border-slate-200/50 flex justify-between items-center px-6 py-3">
      <div className="flex items-center gap-8">
        <div className="font-headline text-xl font-bold tracking-tighter text-slate-900">{pageTitle}</div>
        <div className="relative w-80">
          <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-lg">search</span>
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-surface-container-low border-none rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-primary transition"
            placeholder="Search audit registry…"
            type="text"
            aria-label="Search"
          />
        </div>
      </div>

      <div className="flex items-center gap-2">
        <button
          className="p-2 text-slate-500 hover:bg-slate-200/50 transition-colors rounded-lg"
          aria-label="Notifications"
        >
          <span className="material-symbols-outlined">notifications</span>
        </button>
        <button
          className="p-2 text-slate-500 hover:bg-slate-200/50 transition-colors rounded-lg"
          aria-label="Settings"
        >
          <span className="material-symbols-outlined">settings</span>
        </button>
        <button
          className="p-2 text-slate-500 hover:bg-slate-200/50 transition-colors rounded-lg"
          aria-label="Help"
        >
          <span className="material-symbols-outlined">help_outline</span>
        </button>

        {/* User Avatar — shows GitHub photo if available */}
        <button className="ml-1 flex items-center gap-2 px-2 py-1 rounded-lg hover:bg-slate-200/50 transition-colors">
          {user?.photo ? (
            <img
              src={user.photo}
              alt={user.name}
              className="w-8 h-8 rounded-full object-cover ring-2 ring-primary/20"
              referrerPolicy="no-referrer"
            />
          ) : (
            <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-white font-bold text-sm">
              {user?.name?.[0] ?? 'U'}
            </div>
          )}
          <div className="text-left hidden md:block">
            <div className="text-xs font-bold text-slate-900">{user?.name}</div>
            <div className="text-[10px] text-slate-400">{user?.role}</div>
          </div>
        </button>
      </div>
    </header>
  )
}
