import { createContext, useContext, useEffect, useState } from 'react'
import { onAuthStateChanged } from 'firebase/auth'
import { auth } from '../firebase/config'
import { signInWithGitHub, signOutUser, getStoredGitHubToken } from '../firebase/auth'

const AuthContext = createContext(null)

// ── Demo user for testing without GitHub OAuth ──────────────────────────────
const DEMO_USER = {
  uid:    'demo-001',
  name:   'Demo User',
  email:  'demo@eliteai.dev',
  photo:  null,
  role:   'Technical Lead',
  github: null,
  isDemo: true,
}
const DEMO_SESSION_KEY = 'elite_ai_demo'

export function AuthProvider({ children }) {
  const [user, setUser]               = useState(null)
  const [githubToken, setGithubToken] = useState(() => getStoredGitHubToken())
  // Start loading=true only if not already in demo mode
  const [loading, setLoading]         = useState(
    () => !sessionStorage.getItem(DEMO_SESSION_KEY)
  )

  // ── Demo session: bypass Firebase entirely ────────────────────────────────
  useEffect(() => {
    if (sessionStorage.getItem(DEMO_SESSION_KEY) === '1') {
      setUser(DEMO_USER)
      setLoading(false)
    }
  }, [])

  // ── Firebase session: restore on page reload ──────────────────────────────
  useEffect(() => {
    // If already in demo mode, don't listen to Firebase
    if (sessionStorage.getItem(DEMO_SESSION_KEY) === '1') return

    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      if (firebaseUser) {
        setUser({
          uid:    firebaseUser.uid,
          name:   firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'User',
          email:  firebaseUser.email,
          photo:  firebaseUser.photoURL,
          role:   'Technical Lead',
          github: firebaseUser.providerData?.[0]?.uid ?? null,
          isDemo: false,
        })
        setGithubToken(getStoredGitHubToken())
      } else {
        setUser(null)
        setGithubToken(null)
      }
      setLoading(false)
    })

    return unsubscribe
  }, [])

  // ── GitHub OAuth login ────────────────────────────────────────────────────
  const login = async () => {
    const firebaseUser = await signInWithGitHub()
    setGithubToken(getStoredGitHubToken())
    return firebaseUser
  }

  // ── Demo login (no Firebase, instant) ────────────────────────────────────
  const loginDemo = () => {
    sessionStorage.setItem(DEMO_SESSION_KEY, '1')
    setUser(DEMO_USER)
  }

  // ── Logout (both Firebase and demo) ──────────────────────────────────────
  const logout = async () => {
    sessionStorage.removeItem(DEMO_SESSION_KEY)
    if (!user?.isDemo) {
      await signOutUser()
    }
    setGithubToken(null)
    setUser(null)
  }

  return (
    <AuthContext.Provider value={{
      user, login, loginDemo, logout,
      loading, isAuthenticated: !!user,
      githubToken,
    }}>
      {loading ? <SplashLoader /> : children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>')
  return ctx
}

function SplashLoader() {
  return (
    <div className="min-h-screen bg-surface flex items-center justify-center">
      <div className="text-center">
        <div className="w-12 h-12 border-4 border-slate-200 border-t-primary rounded-full animate-spin mx-auto mb-4" />
        <p className="text-sm font-medium text-slate-400">Restoring session…</p>
      </div>
    </div>
  )
}
