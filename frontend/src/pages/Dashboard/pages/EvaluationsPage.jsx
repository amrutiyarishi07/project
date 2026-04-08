import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'

// ── Decision styles ───────────────────────────────────────────────────────
const DECISION_STYLES = {
  CONTINUE: { bg: 'bg-emerald-500', text: 'text-white', badge: 'bg-emerald-50 text-emerald-700 border-emerald-200', icon: '✅' },
  IMPROVE:  { bg: 'bg-amber-500',   text: 'text-white', badge: 'bg-amber-50  text-amber-700  border-amber-200',  icon: '⚠️' },
  REFACTOR: { bg: 'bg-blue-500',    text: 'text-white', badge: 'bg-blue-50   text-blue-700   border-blue-200',   icon: '🔧' },
  PIVOT:    { bg: 'bg-purple-500',  text: 'text-white', badge: 'bg-purple-50 text-purple-700 border-purple-200', icon: '🔄' },
  DROP:     { bg: 'bg-red-500',     text: 'text-white', badge: 'bg-red-50    text-red-700    border-red-200',    icon: '❌' },
}

// ── Tiny SVG bar chart (pure inline) ─────────────────────────────────────
function SparkBar({ values = [], color = '#2d6a4f', maxVal = 10, height = 48 }) {
  if (!values.length) return null
  const bars = values.length
  const w = 200, bw = Math.floor(w / bars) - 2
  return (
    <svg width={w} height={height} viewBox={`0 0 ${w} ${height}`}>
      {values.map((v, i) => {
        const bh = Math.max(2, (v / maxVal) * height)
        return (
          <rect key={i} x={i * (bw + 2)} y={height - bh} width={bw} height={bh}
            rx="2" fill={color} opacity={i === values.length - 1 ? 1 : 0.4 + (i / values.length) * 0.5} />
        )
      })}
    </svg>
  )
}

// ── Radial gauge ─────────────────────────────────────────────────────────
function Gauge({ score, max = 10, size = 80, color = '#2d6a4f', label }) {
  const pct = score != null ? score / max : 0
  const r = 30, circ = 2 * Math.PI * r, dash = pct * circ
  return (
    <div className="flex flex-col items-center gap-1.5">
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} viewBox="0 0 72 72" className="-rotate-90">
          <circle cx="36" cy="36" r={r} fill="none" stroke="#f1f5f9" strokeWidth="7" />
          <circle cx="36" cy="36" r={r} fill="none" stroke={color}
            strokeWidth="7" strokeLinecap="round"
            strokeDasharray={`${(pct * 2 * Math.PI * r).toFixed(1)} ${(2 * Math.PI * r).toFixed(1)}`} />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-headline font-black text-slate-900 text-sm leading-none">
            {score != null ? score : '—'}
          </span>
          <span className="text-[9px] text-slate-400">/{max}</span>
        </div>
      </div>
      <span className="text-[10px] font-bold text-slate-600 text-center">{label}</span>
    </div>
  )
}

// ── Section score row ─────────────────────────────────────────────────────
function ScoreRow({ emoji, title, score, max, color }) {
  const pct = max ? (score / max) * 100 : score
  return (
    <div className="flex items-center gap-3">
      <span className="text-lg w-6 flex-shrink-0">{emoji}</span>
      <span className="text-xs text-slate-600 w-40 flex-shrink-0 truncate">{title}</span>
      <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
        <div className="h-full rounded-full transition-all duration-700" style={{ width: `${pct}%`, backgroundColor: color }} />
      </div>
      <span className="text-xs font-bold text-slate-700 w-8 text-right">{score}</span>
    </div>
  )
}

// ── Mock performance data when no real analysis ───────────────────────────
const MOCK_BAR_HEIGHTS = [40, 55, 42, 68, 61, 84, 75, 88, 82, 50, 38]

export default function EvaluationsPage() {
  const navigate = useNavigate()
  const [history, setHistory] = useState([])
  const [selected, setSelected] = useState(null)

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem('elite_ai_history')
      if (raw) {
        const parsed = JSON.parse(raw)
        setHistory(parsed)
        setSelected(parsed[0] || null)
      }
    } catch { /* ignore */ }
  }, [])

  const hasData = !!selected
  const dcfg = hasData ? (DECISION_STYLES[selected.final_decision] || DECISION_STYLES.IMPROVE) : null

  // Extract all sections with numeric scores
  const scoredSections = hasData
    ? (selected.sections || []).filter(s => s.score?.score != null)
    : []

  // Historical score trend for sparkline
  const scoreHistory = history.map(h => h.code_quality_score ?? 5).reverse()

  return (
    <div className="overflow-y-auto h-full">
    <div className="p-8 space-y-8 max-w-7xl mx-auto">
      {/* ── Header ── */}
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <div className="text-[11px] font-bold uppercase tracking-widest text-primary mb-2">Diagnostic Terminal / v4.2.0</div>
          <h1 className="font-headline text-4xl font-black text-slate-900 tracking-tighter">Evaluation Dashboard</h1>
          <p className="text-slate-500 mt-2">
            {hasData
              ? `Showing results for: ${selected.label || 'Latest Analysis'}`
              : 'Run an analysis on the Projects page to see your results here.'}
          </p>
        </div>
        <div className="flex items-center gap-3">
          {hasData && (
            <div className={`flex items-center gap-2 px-5 py-2.5 rounded-xl border font-bold text-sm ${dcfg.badge}`}>
              {dcfg.icon} {selected.final_decision}
            </div>
          )}
          <button onClick={() => navigate('/dashboard/projects')}
            className="flex items-center gap-2 px-5 py-3 bg-primary text-white font-bold text-sm rounded-xl hover:opacity-90 transition-opacity shadow-lg shadow-primary/20">
            <span className="material-symbols-outlined text-lg">add</span>
            New Analysis
          </button>
        </div>
      </div>

      {/* ── History picker ── */}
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

      {!hasData ? (
        /* ── Empty state ── */
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm">
          {/* Mock bento grid with "demo" data */}
          <div className="grid grid-cols-12 gap-6 p-8">
            <div className="col-span-8 bg-slate-50 rounded-2xl p-8 border border-slate-100">
              <div className="flex items-center gap-3 mb-6">
                <span className="material-symbols-outlined text-slate-300 text-2xl">query_stats</span>
                <h2 className="font-headline text-xl font-bold text-slate-300">Analysis Performance</h2>
              </div>
              <div className="aspect-[16/5] flex items-end justify-between gap-1 bg-white rounded-xl p-4 overflow-hidden">
                {MOCK_BAR_HEIGHTS.map((h, i) => (
                  <div key={i} className="flex-1 rounded-t-sm"
                    style={{ height: `${h}%`, backgroundColor: h >= 80 ? '#2d6a4f30' : '#2d6a4f15' }} />
                ))}
              </div>
              <p className="text-center text-sm text-slate-400 mt-6">Run your first analysis to see real performance data</p>
            </div>
            <div className="col-span-4 bg-slate-50 rounded-2xl p-8 border border-slate-100 flex flex-col items-center justify-center text-center gap-4">
              <span className="material-symbols-outlined text-5xl text-slate-200">analytics</span>
              <div>
                <div className="font-headline text-2xl font-black text-slate-300">—.—</div>
                <div className="text-xs text-slate-300 uppercase tracking-widest mt-1">Overall Score</div>
              </div>
            </div>
            <div className="col-span-12 text-center py-6">
              <button onClick={() => navigate('/dashboard/projects')}
                className="inline-flex items-center gap-2 px-8 py-4 bg-primary text-white font-bold rounded-xl hover:opacity-90 transition-opacity shadow-lg shadow-primary/20">
                <span className="material-symbols-outlined">manage_search</span>
                Start First Evaluation
              </button>
            </div>
          </div>
        </div>
      ) : (
        /* ── Real results ── */
        <div className="space-y-6">
          {/* Bento grid */}
          <div className="grid grid-cols-12 gap-6">
            {/* Performance chart */}
            <div className="col-span-8 bg-white rounded-2xl border border-slate-200/80 shadow-sm p-8">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h2 className="font-headline text-xl font-bold text-slate-900">Score History</h2>
                  <p className="text-xs text-slate-400 uppercase tracking-widest mt-1">Last {scoreHistory.length} analyses</p>
                </div>
                <SparkBar values={scoreHistory} color="#2d6a4f" maxVal={10} height={48} />
              </div>
              <div className="grid grid-cols-3 gap-8">
                {[
                  { label: 'Code Quality',     value: selected.code_quality_score != null ? `${selected.code_quality_score}/10` : '—', pct: selected.code_quality_score != null ? (selected.code_quality_score / 10) * 100 : 0 },
                  { label: 'Readiness Score',  value: selected.readiness_score    != null ? `${selected.readiness_score}/10`    : '—', pct: selected.readiness_score    != null ? (selected.readiness_score    / 10) * 100 : 0 },
                  { label: 'AI Confidence',    value: `${selected.confidence_score}%`,                                                    pct: selected.confidence_score },
                ].map((m) => (
                  <div key={m.label} className="space-y-3">
                    <div className="text-[10px] font-bold text-slate-400 uppercase">{m.label}</div>
                    <div className="font-headline text-4xl font-black text-slate-900">{m.value}</div>
                    <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                      <div className="h-full bg-primary rounded-full" style={{ width: `${m.pct}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Decision panel */}
            <div className="col-span-4 bg-slate-50 rounded-2xl border border-slate-200/80 p-8 flex flex-col items-center justify-center text-center gap-5">
              <div className="text-xs font-bold uppercase tracking-widest text-slate-400">Final Decision</div>
              <div className={`w-24 h-24 rounded-full ${dcfg.bg} flex items-center justify-center text-3xl shadow-2xl`}>
                {dcfg.icon}
              </div>
              <div className="font-headline text-2xl font-black text-slate-900">{selected.final_decision}</div>
              <div className="text-sm text-slate-500">{selected.confidence_score}% confidence</div>
              <button onClick={() => navigate('/dashboard/projects')}
                className="w-full py-2.5 text-sm font-bold text-primary border border-primary/30 rounded-xl hover:bg-primary hover:text-white transition-colors">
                Re-evaluate
              </button>
            </div>
          </div>

          {/* Score gauges row */}
          {scoredSections.length > 0 && (
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-8">
              <h2 className="font-headline text-lg font-bold text-slate-900 mb-6">Module Scores</h2>
              <div className="flex flex-wrap gap-8 items-center justify-around mb-8">
                {scoredSections.slice(0, 5).map((s, i) => {
                  const colors = ['#2d6a4f', '#dc2626', '#d97706', '#1d4ed8', '#7c3aed']
                  return (
                    <Gauge key={i} score={s.score.score} max={s.score.max_score}
                      color={colors[i] || '#2d6a4f'} label={s.title.split(' ')[0]} />
                  )
                })}
              </div>
              <div className="space-y-3">
                {scoredSections.map((s, i) => {
                  const colors = ['#2d6a4f', '#dc2626', '#d97706', '#1d4ed8', '#7c3aed']
                  return (
                    <ScoreRow key={i} emoji={s.emoji} title={s.title}
                      score={s.score.score} max={s.score.max_score}
                      color={colors[i] || '#2d6a4f'} />
                  )
                })}
              </div>
            </div>
          )}

          {/* Section cards grid */}
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
            <div className="px-8 py-5 border-b border-slate-100 flex items-center justify-between">
              <h2 className="font-headline text-lg font-bold text-slate-900">All Modules</h2>
              <span className="text-xs text-slate-400">{selected.sections?.length || 0} sections</span>
            </div>
            <div className="p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {(selected.sections || []).map((section, i) => (
                <div key={i} className="flex items-start gap-3 p-4 rounded-xl bg-slate-50 border border-slate-100 hover:border-primary/30 hover:bg-primary/3 transition-colors">
                  <span className="text-xl flex-shrink-0 mt-0.5">{section.emoji}</span>
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-bold text-slate-700 mb-1">{section.title}</div>
                    {section.score?.score != null && (
                      <div className="flex items-center gap-2 mb-2">
                        <div className="flex-1 h-1.5 bg-slate-200 rounded-full overflow-hidden">
                          <div className="h-full bg-primary rounded-full"
                            style={{ width: `${(section.score.score / section.score.max_score) * 100}%` }} />
                        </div>
                        <span className="text-[10px] font-black text-primary">
                          {section.score.score}/{section.score.max_score}
                        </span>
                      </div>
                    )}
                    <div className="text-[10px] text-slate-400 line-clamp-2 leading-relaxed">
                      {(section.content || '').replace(/[#*`>]/g, '').slice(0, 100)}…
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Before/After preview */}
          {selected.improved_code && (
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
              <div className="flex items-center justify-between px-8 py-5 border-b border-slate-100">
                <h2 className="font-headline text-lg font-bold text-slate-900">🧾 Improved Code Preview</h2>
                <button onClick={() => navigate('/dashboard/projects')}
                  className="text-xs text-primary font-bold hover:underline">
                  View Full Analysis →
                </button>
              </div>
              <div className="grid grid-cols-2 gap-px bg-slate-200">
                <div className="bg-[#fcfcfc] p-5">
                  <div className="flex items-center gap-2 mb-3">
                    <div className="w-2 h-2 rounded-full bg-slate-300" />
                    <span className="text-[10px] font-bold text-slate-400 uppercase">Before</span>
                  </div>
                  <pre className="text-xs font-mono text-slate-500 leading-relaxed overflow-x-auto max-h-48">
                    <code>// Run a new analysis to see before/after comparison</code>
                  </pre>
                </div>
                <div className="bg-white relative p-5">
                  <div className="flex items-center gap-2 mb-3">
                    <div className="w-2 h-2 rounded-full bg-emerald-400" />
                    <span className="text-[10px] font-bold text-primary uppercase">After — AI Improved</span>
                    <span className="ml-auto text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full">Optimized</span>
                  </div>
                  <pre className="text-xs font-mono text-slate-800 leading-relaxed overflow-x-auto max-h-48">
                    <code>{selected.improved_code.slice(0, 600)}{selected.improved_code.length > 600 ? '\n…' : ''}</code>
                  </pre>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
    </div>
  )
}
