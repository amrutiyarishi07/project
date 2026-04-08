import { useNavigate } from 'react-router-dom'

const FEATURES = [
  {
    icon: 'code',
    emoji: '👨‍💻',
    title: 'Code Analysis',
    desc: 'CTO-grade audit of readability, modularity, naming, and duplication with precise scores.',
    color: '#2d6a4f',
  },
  {
    icon: 'security',
    emoji: '🔐',
    title: 'Security Check',
    desc: 'Injection risks, hardcoded secrets, unsafe commands — risk level: Low / Medium / High.',
    color: '#dc2626',
  },
  {
    icon: 'storefront',
    emoji: '💼',
    title: 'Business Insight',
    desc: 'Market demand, competition, monetisation paths and go-to-market positioning.',
    color: '#7c3aed',
  },
  {
    icon: 'gavel',
    emoji: '📊',
    title: 'Decision Engine',
    desc: 'Final verdict: ✅ Continue · ⚠️ Improve · 🔧 Refactor · 🔄 Pivot · ❌ Drop.',
    color: '#1d4ed8',
  },
]

const STATS = [
  { value: '11', label: 'Analysis Modules' },
  { value: '<30s', label: 'Analysis Time' },
  { value: '98.4%', label: 'AI Accuracy' },
  { value: '12k+', label: 'Evaluations Run' },
]

const TABS = ['Input', 'Engineering', 'Security', 'Architecture', 'Business', 'Decision', 'Roadmap', 'Code']

export default function LandingPage() {
  const navigate = useNavigate()

  return (
    <div className="min-h-screen bg-surface font-body overflow-x-hidden">
      {/* ── Nav ─────────────────────────────────────────────────────── */}
      <nav className="sticky top-0 z-50 bg-white/90 backdrop-blur border-b border-slate-200/50">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
              <span className="material-symbols-outlined text-white text-sm">psychology</span>
            </div>
            <div>
              <div className="font-headline text-[9px] uppercase tracking-[0.2em] text-slate-400">AI Tech Mentor</div>
              <div className="font-headline text-sm font-black text-slate-900 leading-none">Decision Engine</div>
            </div>
          </div>
          <div className="hidden md:flex items-center gap-8">
            <a href="#features" className="text-sm font-medium text-slate-600 hover:text-slate-900 transition-colors">Features</a>
            <a href="#how-it-works" className="text-sm font-medium text-slate-600 hover:text-slate-900 transition-colors">How It Works</a>
            <a href="#pages" className="text-sm font-medium text-slate-600 hover:text-slate-900 transition-colors">Modules</a>
            <a href="/api/docs" target="_blank" rel="noopener noreferrer" className="text-sm font-medium text-slate-600 hover:text-slate-900 transition-colors">API</a>
          </div>
          <div className="flex items-center gap-3">
            <button onClick={() => navigate('/login')} className="text-sm font-medium text-slate-600 hover:text-slate-900 transition-colors px-4 py-2">
              Sign in
            </button>
            <button onClick={() => navigate('/login')} className="text-sm font-bold text-white bg-primary hover:opacity-90 transition-opacity px-5 py-2.5 rounded-full shadow-lg shadow-primary/20">
              Start Analysis →
            </button>
          </div>
        </div>
      </nav>

      {/* ── Hero ─────────────────────────────────────────────────────── */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 pointer-events-none" aria-hidden="true"
          style={{ backgroundImage: 'radial-gradient(circle, rgba(45,106,79,0.06) 1px, transparent 1px)', backgroundSize: '28px 28px' }} />
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[900px] h-[600px] bg-gradient-to-b from-primary/8 to-transparent rounded-full blur-3xl pointer-events-none" />

        <div className="relative max-w-5xl mx-auto px-6 pt-20 pb-16 text-center">
          <div className="inline-flex items-center gap-2 bg-primary/8 border border-primary/20 rounded-full px-4 py-1.5 mb-8">
            <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
            <span className="text-xs font-bold text-primary uppercase tracking-widest">v4.2.0 · Gemini 2.0 Flash</span>
          </div>

          <h1 className="font-headline text-6xl font-black tracking-tighter text-slate-900 leading-[1.05] mb-6">
            AI Tech Mentor &<br />
            <span className="text-primary">Decision Engine</span>
          </h1>

          <p className="text-xl text-slate-500 font-medium leading-relaxed max-w-2xl mx-auto mb-4">
            Paste code, describe your idea, or drop a GitHub URL. Get a brutally honest CTO-grade evaluation
            across 11 modules in under 30 seconds — with a final verdict.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3 mb-10 text-sm text-slate-500">
            {'Code Analysis · Security Scan · Business Insight · Decision Engine'.split(' · ').map((t) => (
              <span key={t} className="flex items-center gap-1.5">
                <span className="w-1 h-1 rounded-full bg-primary" />{t}
              </span>
            ))}
          </div>

          <div className="flex items-center justify-center gap-4 flex-wrap">
            <button
              onClick={() => navigate('/login')}
              className="inline-flex items-center gap-2 text-base font-bold text-white bg-primary hover:opacity-90 transition-opacity px-8 py-4 rounded-full shadow-xl shadow-primary/25"
            >
              <span className="material-symbols-outlined text-xl">manage_search</span>
              Start Free Analysis
            </button>
            <button
              onClick={() => navigate('/login')}
              className="inline-flex items-center gap-2 text-base font-semibold text-slate-700 bg-white border border-slate-200 hover:border-slate-300 transition px-8 py-4 rounded-full"
            >
              <span className="material-symbols-outlined text-xl">play_circle</span>
              Try Demo Instantly
            </button>
          </div>
        </div>

        {/* Stats bar */}
        <div className="max-w-4xl mx-auto px-6 pb-16">
          <div className="bg-white border border-slate-200/80 rounded-2xl px-8 py-6 grid grid-cols-4 gap-8 shadow-sm">
            {STATS.map((s, i) => (
              <div key={s.label} className={`text-center ${i < STATS.length - 1 ? 'border-r border-slate-100' : ''}`}>
                <div className="font-headline text-3xl font-black text-slate-900">{s.value}</div>
                <div className="text-xs font-medium text-slate-400 uppercase tracking-wide mt-1">{s.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── 4 Core Features ──────────────────────────────────────────── */}
      <section id="features" className="py-24 bg-white">
        <div className="max-w-6xl mx-auto px-6">
          <div className="text-center mb-16">
            <div className="text-xs font-bold uppercase tracking-widest text-primary mb-3">Core Features</div>
            <h2 className="font-headline text-4xl font-black text-slate-900 tracking-tighter">Four Pillars of Elite Analysis</h2>
            <p className="text-slate-500 mt-4 text-lg">Every evaluation includes all four — no shortcuts.</p>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
            {FEATURES.map((f) => (
              <div key={f.title}
                className="group p-8 rounded-2xl bg-slate-50 hover:shadow-xl border border-transparent hover:border-slate-200 transition-all duration-300 hover:-translate-y-1 text-center">
                <div className="text-4xl mb-4">{f.emoji}</div>
                <div className="w-12 h-12 mx-auto rounded-xl flex items-center justify-center mb-5 transition-colors"
                  style={{ backgroundColor: f.color + '15' }}>
                  <span className="material-symbols-outlined text-xl" style={{ color: f.color }}>{f.icon}</span>
                </div>
                <h3 className="font-headline font-bold text-slate-900 mb-2">{f.title}</h3>
                <p className="text-sm text-slate-500 leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Input Options ─────────────────────────────────────────────── */}
      <section id="how-it-works" className="py-24 bg-surface-container-low">
        <div className="max-w-5xl mx-auto px-6">
          <div className="text-center mb-16">
            <div className="text-xs font-bold uppercase tracking-widest text-primary mb-3">Input</div>
            <h2 className="font-headline text-4xl font-black text-slate-900 tracking-tighter">Three Ways to Analyse</h2>
          </div>
          <div className="grid grid-cols-3 gap-6">
            {[
              { icon: 'content_paste', title: 'Paste Code', desc: 'Copy-paste any code snippet. Python, JS, Go, Rust — auto-detected instantly.', badge: 'Most Used' },
              { icon: 'lightbulb', title: 'Describe Idea', desc: 'Type your product concept in plain English. Get business + technical feasibility.', badge: 'For Founders' },
              { icon: 'upload_file', title: 'Upload File', desc: 'Upload .py, .js, .ts, .go, etc. The file is read and analysed in full context.', badge: 'Full Context' },
            ].map((opt) => (
              <div key={opt.title} className="relative bg-white rounded-2xl p-8 border border-slate-200/80 shadow-sm hover:shadow-lg transition-all">
                <span className="absolute top-4 right-4 text-[10px] font-bold text-primary bg-primary/8 px-2 py-0.5 rounded-full">
                  {opt.badge}
                </span>
                <div className="w-12 h-12 bg-primary rounded-xl flex items-center justify-center mb-5">
                  <span className="material-symbols-outlined text-white">{opt.icon}</span>
                </div>
                <h3 className="font-headline text-lg font-bold text-slate-900 mb-2">{opt.title}</h3>
                <p className="text-sm text-slate-500 leading-relaxed">{opt.desc}</p>
              </div>
            ))}
          </div>
          <div className="mt-8 text-center">
            <p className="text-sm text-slate-500 mb-4">Then choose your analysis mode:</p>
            <div className="flex items-center justify-center gap-3">
              {['✨ Auto', '💻 Code', '💡 Idea', '🔍 Full Analysis'].map((m) => (
                <span key={m} className="px-4 py-2 bg-white border border-slate-200 rounded-full text-sm font-semibold text-slate-700">
                  {m}
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── Tabs / Modules preview ────────────────────────────────────── */}
      <section id="pages" className="py-24 bg-white">
        <div className="max-w-6xl mx-auto px-6">
          <div className="text-center mb-12">
            <div className="text-xs font-bold uppercase tracking-widest text-primary mb-3">Output Structure</div>
            <h2 className="font-headline text-4xl font-black text-slate-900 tracking-tighter">
              Results as Interactive Tabs
            </h2>
            <p className="text-slate-500 mt-4 text-lg">Instead of a wall of text — browse each module independently.</p>
          </div>
          <div className="bg-slate-100 rounded-2xl p-2">
            <div className="flex gap-1 overflow-x-auto pb-1">
              {TABS.map((tab, i) => (
                <div key={tab}
                  className={`flex-shrink-0 px-4 py-2.5 rounded-xl text-sm font-semibold ${
                    i === 0 ? 'bg-white text-primary shadow-sm'
                    : i === 5 ? 'bg-primary text-white shadow-lg shadow-primary/30'
                    : 'text-slate-400'
                  }`}>
                  {['📥', '👨‍💻', '🔐', '🏗️', '💼', '📊', '🚀', '🧾'][i]} {tab}
                  {i === 5 && <span className="ml-1.5 text-[10px] opacity-70">KEY</span>}
                </div>
              ))}
            </div>
          </div>
          <div className="mt-6 grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { tab: '📊 Decision Engine', desc: 'Final verdict with confidence score', highlight: true },
              { tab: '🧾 Code Rewrite',   desc: 'Before/After comparison of improved code' },
              { tab: '📄 PDF Export',     desc: 'Download full analysis as a PDF report' },
              { tab: '📈 Summary Charts', desc: 'All scores visualised in one dashboard' },
            ].map((f) => (
              <div key={f.tab} className={`p-5 rounded-xl border ${f.highlight ? 'bg-primary/5 border-primary/30' : 'bg-slate-50 border-slate-200/80'}`}>
                <div className="font-bold text-sm text-slate-900 mb-1">{f.tab}</div>
                <div className="text-xs text-slate-500">{f.desc}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA ──────────────────────────────────────────────────────── */}
      <section className="py-24 bg-primary relative overflow-hidden">
        <div className="absolute inset-0 pointer-events-none opacity-10"
          style={{ backgroundImage: 'linear-gradient(rgba(255,255,255,0.5) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.5) 1px, transparent 1px)', backgroundSize: '32px 32px' }} />
        <div className="relative max-w-3xl mx-auto px-6 text-center">
          <h2 className="font-headline text-5xl font-black text-white tracking-tighter mb-4">
            Ready for Brutal Honesty?
          </h2>
          <p className="text-white/70 text-lg mb-10">
            Start your first evaluation free. No credit card. No wait. Just results.
          </p>
          <div className="flex items-center justify-center gap-4 flex-wrap">
            <button onClick={() => navigate('/login')}
              className="inline-flex items-center gap-2 text-base font-bold text-primary bg-white hover:bg-slate-50 transition px-10 py-4 rounded-full shadow-xl">
              Start Analysis Now
              <span className="material-symbols-outlined">arrow_forward</span>
            </button>
            <button onClick={() => navigate('/login')}
              className="inline-flex items-center gap-2 text-base font-semibold text-white/80 border border-white/30 hover:border-white/60 transition px-8 py-4 rounded-full">
              <span className="material-symbols-outlined">play_circle</span>
              Try Demo
            </button>
          </div>
        </div>
      </section>

      {/* ── Footer ───────────────────────────────────────────────────── */}
      <footer className="bg-white border-t border-slate-200/50 py-10">
        <div className="max-w-6xl mx-auto px-6">
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 bg-primary rounded-lg flex items-center justify-center">
                <span className="material-symbols-outlined text-white text-sm">psychology</span>
              </div>
              <div>
                <div className="font-headline text-xs font-black text-slate-900">AI Tech Mentor</div>
                <div className="text-[10px] text-slate-400">Decision Engine · v4.2.0</div>
              </div>
            </div>
            <p className="text-xs text-slate-400">Powered by Gemini 2.0 Flash · 11 Analysis Modules · CTO Intelligence</p>
            <a href="/api/docs" target="_blank" rel="noopener noreferrer" className="text-xs text-primary hover:underline">API Docs</a>
          </div>
        </div>
      </footer>
    </div>
  )
}
