import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useRealtime } from '../../../hooks/useRealtime'

// ── Score ring ────────────────────────────────────────────────────────────
function ScoreRing({ score, maxScore = 10, label, color = '#2d6a4f', size = 88 }) {
  const pct    = score != null ? (score / maxScore) * 100 : 0
  const r      = 34
  const circum = 2 * Math.PI * r
  const dash   = (pct / 100) * circum
  const grade  = pct >= 80 ? 'A' : pct >= 65 ? 'B' : pct >= 50 ? 'C' : 'D'

  return (
    <div className="flex flex-col items-center gap-2">
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} viewBox="0 0 80 80" className="-rotate-90">
          <circle cx="40" cy="40" r={r} fill="none" stroke="#f1f5f9" strokeWidth="8" />
          <circle cx="40" cy="40" r={r} fill="none" stroke={color} strokeWidth="8"
            strokeLinecap="round" strokeDasharray={`${dash} ${circum}`}
            style={{ transition: 'stroke-dasharray 1s ease' }} />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-headline font-black text-slate-900 leading-none" style={{ fontSize: 20 }}>
            {score != null ? score.toFixed(1) : '—'}
          </span>
          <span className="text-[9px] font-bold text-slate-400">/{maxScore}</span>
        </div>
      </div>
      <div className="text-center">
        <div className="text-xs font-bold text-slate-700">{label}</div>
        {score != null && <div className="text-[10px] font-bold mt-0.5" style={{ color }}>Grade {grade}</div>}
      </div>
    </div>
  )
}

// ── Mini bar chart ────────────────────────────────────────────────────────
function MiniBar({ label, value, max = 10, color }) {
  const pct = max ? (value / max) * 100 : value
  return (
    <div className="flex items-center gap-3">
      <span className="text-xs text-slate-500 w-36 flex-shrink-0">{label}</span>
      <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
        <div className="h-full rounded-full transition-all duration-700" style={{ width: `${pct}%`, backgroundColor: color }} />
      </div>
      <span className="text-xs font-bold text-slate-700 w-8 text-right">{value}</span>
    </div>
  )
}

// ── Decision badge ────────────────────────────────────────────────────────
const DECISION_STYLES = {
  CONTINUE: { bg: 'bg-emerald-500', glow: 'shadow-emerald-200', icon: '✅' },
  IMPROVE:  { bg: 'bg-amber-500',   glow: 'shadow-amber-200',   icon: '⚠️' },
  REFACTOR: { bg: 'bg-blue-500',    glow: 'shadow-blue-200',    icon: '🔧' },
  PIVOT:    { bg: 'bg-purple-500',  glow: 'shadow-purple-200',  icon: '🔄' },
  DROP:     { bg: 'bg-red-500',     glow: 'shadow-red-200',     icon: '❌' },
}

// ── Live metric stat ──────────────────────────────────────────────────────
function LiveStat({ label, value, icon, color, loading }) {
  return (
    <div className="flex items-center gap-4 p-5 bg-white rounded-2xl border border-slate-200/80 shadow-sm">
      <div className="p-3 rounded-xl bg-slate-50">
        <span className="material-symbols-outlined text-xl" style={{ color }}>{icon}</span>
      </div>
      <div>
        <div className="text-[10px] font-bold uppercase tracking-widest text-slate-400">{label}</div>
        <div className="font-headline text-2xl font-black text-slate-900 leading-tight">
          {loading
            ? <span className="block w-16 h-6 bg-slate-200 animate-pulse rounded" />
            : value ?? '—'}
        </div>
      </div>
    </div>
  )
}

export default function AnalysisSummaryPage() {
  const navigate  = useNavigate()
  const [history, setHistory]   = useState([])
  const [selected, setSelected] = useState(null)

  // Load analysis history from sessionStorage (updated after each run)
  useEffect(() => {
    const load = () => {
      try {
        const raw = sessionStorage.getItem('elite_ai_history')
        if (raw) {
          const parsed = JSON.parse(raw)
          setHistory(parsed)
          setSelected((prev) => prev ?? parsed[0] ?? null)
        }
      } catch { /* ignore */ }
    }
    load()
    // Re-check every 3 seconds (in case user runs analysis on Projects tab)
    const id = setInterval(load, 3_000)
    return () => clearInterval(id)
  }, [])

  // Live server metrics
  const { data: metrics, loading: mLoading } = useRealtime('/api/metrics', { intervalMs: 10_000 })

  const hasData = !!selected
  const d       = selected ? (DECISION_STYLES[selected.final_decision] || DECISION_STYLES.IMPROVE) : null

  const avgMs  = metrics?.avg_analysis_ms
  const avgStr = avgMs ? (avgMs < 60000 ? `${(avgMs / 1000).toFixed(1)}s` : '>60s') : '—'

  return (
    <div className="overflow-y-auto h-full">
    <div className="p-8 space-y-8 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <div className="text-[11px] font-bold uppercase tracking-widest text-primary mb-2">Analysis Hub</div>
          <h1 className="font-headline text-4xl font-bold text-slate-900 tracking-tighter">Analysis Summary</h1>
          <p className="text-slate-500 mt-2">
            {hasData
              ? `Showing: ${selected.label || 'Latest Analysis'} · auto-updates every 3s`
              : 'Automatically populated after each analysis.'}
          </p>
        </div>
        <button
          onClick={() => navigate('/dashboard/projects')}
          className="flex items-center gap-2 px-5 py-3 bg-primary text-white font-semibold text-sm rounded-xl hover:opacity-90 transition-opacity shadow-lg shadow-primary/20"
        >
          <span className="material-symbols-outlined text-lg">add</span>
          New Analysis
        </button>
      </div>

      {/* ── Live Server Metrics strip ── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <LiveStat icon="analytics"     label="Analyses Run"       value={metrics?.analyses_run ?? 0}  color="#2d6a4f" loading={mLoading} />
        <LiveStat icon="bolt"          label="Avg Analysis Time"  value={avgStr}                       color="#d97706" loading={mLoading} />
        <LiveStat icon="timer"         label="Server Uptime"      value={metrics?.uptime_str ?? '—'}  color="#1d4ed8" loading={mLoading} />
        <LiveStat icon="model_training" label="AI Model"          value={metrics?.model ?? 'Gemini'} color="#7c3aed" loading={mLoading} />
      </div>

      {!hasData ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-16 text-center">
          <div className="w-20 h-20 mx-auto bg-primary/8 rounded-full flex items-center justify-center mb-6">
            <span className="material-symbols-outlined text-4xl text-primary">analytics</span>
          </div>
          <h2 className="font-headline text-2xl font-bold text-slate-900 mb-3">No Analyses Yet</h2>
          <p className="text-slate-500 max-w-sm mx-auto mb-8">
            Run your first code or repository analysis. This page will auto-populate with visual scores.
          </p>
          <button
            onClick={() => navigate('/dashboard/projects')}
            className="inline-flex items-center gap-2 px-6 py-3 bg-primary text-white font-bold rounded-xl hover:opacity-90 transition-opacity"
          >
            <span className="material-symbols-outlined">manage_search</span>
            Start First Analysis
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          {/* History picker */}
          {history.length > 1 && (
            <div className="flex items-center gap-3 overflow-x-auto pb-1">
              {history.map((item, i) => (
                <button key={i} onClick={() => setSelected(item)}
                  className={`flex-shrink-0 px-4 py-2 rounded-xl text-sm font-semibold border transition-all ${
                    selected === item
                      ? 'bg-primary text-white border-primary shadow-lg shadow-primary/20'
                      : 'bg-white text-slate-600 border-slate-200 hover:border-primary/40'
                  }`}>
                  {item.label || `Analysis ${history.length - i}`}
                </button>
              ))}
            </div>
          )}

          {/* Score rings + decision */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200/80 shadow-sm p-8">
              <div className="flex items-center justify-between mb-8">
                <h2 className="font-headline text-lg font-bold text-slate-900">Score Breakdown</h2>
                <span className="text-xs text-slate-400">
                  {selected.timestamp ? new Date(selected.timestamp).toLocaleTimeString() : ''}
                </span>
              </div>
              <div className="flex flex-wrap items-center justify-around gap-8">
                <ScoreRing score={selected.code_quality_score} label="Code Quality"       color="#2d6a4f" />
                <ScoreRing score={selected.readiness_score}    label="Readiness"          color="#1d4ed8" />
                <ScoreRing score={selected.confidence_score}   maxScore={100} label="Confidence" color="#7c3aed" size={80} />
                {selected.security_score != null && (
                  <ScoreRing score={selected.security_score}   label="Security"           color="#dc2626" />
                )}
              </div>
              <div className="mt-8 border-t border-slate-50 pt-6 space-y-3">
                {selected.code_quality_score != null && <MiniBar label="Code Quality"         value={selected.code_quality_score} max={10}  color="#2d6a4f" />}
                {selected.readiness_score    != null && <MiniBar label="Production Readiness" value={selected.readiness_score}    max={10}  color="#1d4ed8" />}
                <MiniBar label="AI Confidence" value={selected.confidence_score} max={100} color="#7c3aed" />
              </div>
            </div>

            {/* Decision */}
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-8 flex flex-col items-center justify-center text-center gap-6">
              <div className="text-xs font-bold uppercase tracking-widest text-slate-400">Final Decision</div>
              <div className={`w-28 h-28 rounded-full ${d.bg} ${d.glow} shadow-2xl flex flex-col items-center justify-center gap-1`}>
                <div className="text-3xl">{d.icon}</div>
                <div className="text-white font-headline font-black text-xs uppercase tracking-wide">
                  {selected.final_decision}
                </div>
              </div>
              <p className="text-sm text-slate-500 leading-relaxed">
                {selected.sections?.length || 11} modules · {selected.confidence_score}% confidence
              </p>
              <button onClick={() => navigate('/dashboard/projects')}
                className="w-full py-2.5 text-sm font-bold text-primary border border-primary/30 rounded-xl hover:bg-primary hover:text-white transition-colors">
                Re-analyse
              </button>
            </div>
          </div>

          {/* Module grid */}
          {selected.sections && (
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
              <div className="px-8 py-5 border-b border-slate-100 flex items-center justify-between">
                <h2 className="font-headline text-lg font-bold text-slate-900">Module Results</h2>
                <span className="text-xs text-slate-400">{selected.sections.length} sections</span>
              </div>
              <div className="p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {selected.sections.map((section, i) => (
                  <div key={i} className="flex items-start gap-3 p-4 rounded-xl bg-slate-50 border border-slate-100 hover:border-primary/30 transition-colors">
                    <span className="text-xl flex-shrink-0">{section.emoji}</span>
                    <div className="flex-1 min-w-0">
                      <div className="text-xs font-bold text-slate-700 truncate">{section.title}</div>
                      {section.score?.score != null && (
                        <div className="mt-2">
                          <div className="flex items-center justify-between mb-1">
                            <span className="text-[10px] text-slate-400">Score</span>
                            <span className="text-sm font-black text-primary">
                              {section.score.score}/{section.score.max_score}
                            </span>
                          </div>
                          <div className="h-1.5 bg-slate-200 rounded-full overflow-hidden">
                            <div className="h-full bg-primary rounded-full"
                              style={{ width: `${(section.score.score / section.score.max_score) * 100}%` }} />
                          </div>
                        </div>
                      )}
                      {!section.score && (
                        <div className="text-[10px] text-slate-400 mt-1 line-clamp-2">
                          {section.content?.replace(/[#*`>]/g, '').slice(0, 80)}…
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
    </div>
  )
}
