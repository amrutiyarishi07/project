import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'

export default function LoginPage() {
  const { login, loginDemo } = useAuth()
  const navigate = useNavigate()
  const [loading, setLoading] = useState(false)
  const [error, setError]     = useState('')

  const handleGitHubLogin = async () => {
    setLoading(true)
    setError('')
    try {
      await login()
      navigate('/dashboard/projects')
    } catch (err) {
      if (err.code === 'auth/popup-closed-by-user' || err.code === 'auth/cancelled-popup-request') {
        // User cancelled — no message needed
      } else if (err.code === 'auth/unauthorized-domain') {
        setError('This domain is not authorized. Add "localhost" in Firebase Console → Authentication → Settings → Authorized domains.')
      } else {
        setError(err.message || 'GitHub login failed. Please try again.')
      }
    } finally {
      setLoading(false)
    }
  }

  const handleDemoLogin = () => {
    loginDemo()
    navigate('/dashboard/projects')
  }

  return (
    <div className="min-h-screen bg-surface-container-low flex">

      {/* ── Left Branding Panel ─────────────────────────────────────── */}
      <div className="hidden lg:flex lg:w-1/2 bg-primary flex-col justify-between p-12 relative overflow-hidden">
        <div className="absolute inset-0 pointer-events-none opacity-10"
          style={{ backgroundImage: 'linear-gradient(rgba(255,255,255,0.3) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.3) 1px, transparent 1px)', backgroundSize: '40px 40px' }} />

        <div className="relative flex items-center gap-3">
          <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center">
            <span className="material-symbols-outlined text-white">science</span>
          </div>
          <div>
            <div className="font-headline text-[10px] uppercase tracking-widest text-white/60">AI Lab</div>
            <div className="font-headline text-lg font-bold text-white leading-none">Elite AI</div>
          </div>
        </div>

        <div className="relative">
          <div className="font-headline text-xs font-bold uppercase tracking-widest text-white/50 mb-4">
            Diagnostic Terminal / v4.2.0
          </div>
          <h1 className="font-headline text-5xl font-bold text-white tracking-tighter leading-tight mb-6">
            Clinical Precision<br />Code Intelligence
          </h1>
          <p className="text-white/70 text-lg leading-relaxed max-w-sm">
            The only AI evaluation platform built for engineers and founders who demand brutal honesty.
          </p>
        </div>

        <div className="relative grid grid-cols-2 gap-4">
          {[
            { label: 'Accuracy',  value: '98.4%' },
            { label: 'Modules',   value: '11' },
            { label: 'Avg Time',  value: '<30s' },
            { label: 'Engineers', value: '12k+' },
          ].map((s) => (
            <div key={s.label} className="bg-white/10 rounded-xl p-4 border border-white/20">
              <div className="font-headline text-2xl font-bold text-white">{s.value}</div>
              <div className="text-white/60 text-xs uppercase tracking-wide mt-1">{s.label}</div>
            </div>
          ))}
        </div>
      </div>

      {/* ── Right Auth Panel ────────────────────────────────────────── */}
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="w-full max-w-md">
          {/* Mobile logo */}
          <div className="flex items-center gap-2 mb-10 lg:hidden">
            <div className="w-7 h-7 bg-primary rounded-lg flex items-center justify-center">
              <span className="material-symbols-outlined text-white text-sm">science</span>
            </div>
            <span className="font-headline font-bold text-slate-900">Elite AI</span>
          </div>

          <div className="mb-8">
            <h2 className="font-headline text-3xl font-bold text-slate-900 tracking-tighter">Welcome back</h2>
            <p className="text-slate-500 mt-2">Sign in to access the evaluation dashboard</p>
          </div>

          {/* GitHub OAuth Button */}
          <button
            id="github-login-btn"
            onClick={handleGitHubLogin}
            disabled={loading}
            className="w-full flex items-center justify-center gap-3 py-4 bg-slate-900 hover:bg-slate-800 active:bg-black text-white font-semibold rounded-xl transition-colors disabled:opacity-60 disabled:cursor-not-allowed shadow-lg shadow-slate-900/20"
          >
            {loading ? (
              <>
                <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                Connecting to GitHub…
              </>
            ) : (
              <>
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path fillRule="evenodd" clipRule="evenodd"
                    d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483
                       0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466
                       -.908-.62.069-.608.069-.608 1.003.07 1.531 1.032 1.531 1.032.892 1.53 2.341 1.088 2.91.832
                       .092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951
                       0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65
                       0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337
                       1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651
                       .64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943
                       .359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747
                       0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z"
                  />
                </svg>
                Continue with GitHub
              </>
            )}
          </button>

          {/* Divider */}
          <div className="flex items-center gap-3 my-5">
            <div className="flex-1 h-px bg-slate-200" />
            <span className="text-xs text-slate-400 font-medium">or</span>
            <div className="flex-1 h-px bg-slate-200" />
          </div>

          {/* Demo Login Button */}
          <button
            id="demo-login-btn"
            onClick={handleDemoLogin}
            className="w-full flex items-center justify-center gap-2 py-3.5 border-2 border-dashed border-slate-300 hover:border-primary hover:text-primary text-slate-600 font-semibold rounded-xl transition-all text-sm"
          >
            <span className="material-symbols-outlined text-lg">play_circle</span>
            Try Demo (No login required)
          </button>

          {/* Error */}
          {error && (
            <div className="mt-5 flex items-start gap-3 bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-sm text-red-700">
              <span className="material-symbols-outlined text-base mt-0.5 flex-shrink-0">error</span>
              <span>{error}</span>
            </div>
          )}

          {/* Info Cards */}
          <div className="mt-6 space-y-3">
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200/80">
              <div className="flex items-start gap-3">
                <span className="material-symbols-outlined text-slate-400 text-base mt-0.5">lock</span>
                <div>
                  <p className="text-xs font-semibold text-slate-600">Secure GitHub OAuth</p>
                  <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">
                    Sign in with GitHub to see your repos and analyze them with one click.
                    We never store your credentials.
                  </p>
                </div>
              </div>
            </div>
            <div className="p-4 bg-amber-50 rounded-xl border border-amber-200/80">
              <div className="flex items-start gap-3">
                <span className="material-symbols-outlined text-amber-500 text-base mt-0.5">info</span>
                <div>
                  <p className="text-xs font-semibold text-amber-700">Demo Mode</p>
                  <p className="text-xs text-amber-600 mt-0.5 leading-relaxed">
                    Use the demo button to explore all dashboard features instantly.
                    Paste any public GitHub repo URL to run live AI analysis.
                  </p>
                </div>
              </div>
            </div>
          </div>

          <p className="text-center text-xs text-slate-400 mt-8">
            <button onClick={() => navigate('/')} className="hover:text-slate-600 transition-colors">
              ← Back to homepage
            </button>
          </p>
        </div>
      </div>
    </div>
  )
}
