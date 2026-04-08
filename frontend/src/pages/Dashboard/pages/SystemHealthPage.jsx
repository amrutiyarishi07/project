import { useState, useCallback, useRef } from 'react'
import { useAuth } from '../../../context/AuthContext'
import { analyzeCode, analyzeRepo } from '../../../services/api'
import { EXAMPLE_SNIPPETS } from '../../../utils/constants'
import RepoSelector from '../../../components/RepoSelector/RepoSelector'
import ReactMarkdown from 'react-markdown'

// ─── Config ───────────────────────────────────────────────────────────────
const DECISION_CFG = {
  CONTINUE: { color: '#15803d', bg: '#edfcf2', border: '#86efac', icon: '✅', label: 'Continue Building' },
  IMPROVE:  { color: '#b45309', bg: '#fffbeb', border: '#fcd34d', icon: '⚠️', label: 'Needs Improvement' },
  REFACTOR: { color: '#1d4ed8', bg: '#eff6ff', border: '#93c5fd', icon: '🔧', label: 'Refactor Required' },
  PIVOT:    { color: '#7c3aed', bg: '#f5f3ff', border: '#c4b5fd', icon: '🔄', label: 'Consider Pivoting' },
  DROP:     { color: '#b91c1c', bg: '#fef2f2', border: '#fca5a5', icon: '❌', label: 'Drop This' },
}

const SECTION_TAB_MAP = {
  'PROJECT UNDERSTANDING':          'overview',
  'CODE QUALITY ANALYSIS':          'engineering',
  'PERFORMANCE & COMPLEXITY':       'performance',
  'SECURITY ANALYSIS':              'security',
  'ARCHITECTURE REVIEW':            'architecture',
  'PRODUCTION READINESS CHECK':     'production',
  'BUSINESS & PRODUCT ANALYSIS':    'business',
  'REAL-WORLD IMPACT':              'impact',
  'FINAL DECISION ENGINE':          'decision',
  'ACTIONABLE IMPROVEMENT ROADMAP': 'roadmap',
  'ENTREPRENEUR INSIGHT':           'insight',
}

const RESULT_TABS = [
  { key: 'overview',     icon: '🧠', label: 'Overview' },
  { key: 'engineering',  icon: '👨‍💻', label: 'Engineering' },
  { key: 'security',     icon: '🔐', label: 'Security' },
  { key: 'performance',  icon: '⚡', label: 'Performance' },
  { key: 'architecture', icon: '🏗️', label: 'Architecture' },
  { key: 'production',   icon: '🧪', label: 'Readiness' },
  { key: 'business',     icon: '💼', label: 'Business' },
  { key: 'impact',       icon: '🔮', label: 'Impact' },
  { key: 'decision',     icon: '📊', label: 'Decision', highlight: true },
  { key: 'roadmap',      icon: '🚀', label: 'Roadmap' },
  { key: 'insight',      icon: '💡', label: 'Insight' },
  { key: 'code',         icon: '🧾', label: 'Code' },
]

const ANALYSIS_STEPS = [
  { icon: 'code',       label: 'Parsing input…' },
  { icon: 'psychology', label: 'Code quality audit…' },
  { icon: 'security',   label: 'Security scan…' },
  { icon: 'speed',      label: 'Performance profiling…' },
  { icon: 'storefront', label: 'Business analysis…' },
  { icon: 'gavel',      label: 'Decision Engine…' },
]

const ALLOWED_EXTS = ['.py','.js','.ts','.jsx','.tsx','.go','.rs','.java','.cpp','.c','.rb','.php','.swift','.kt','.txt','.md']

// ── Helper: save to history ───────────────────────────────────────────────
function saveToHistory(result, label) {
  try {
    const prev    = JSON.parse(sessionStorage.getItem('elite_ai_history') || '[]')
    const updated = [{ ...result, label, timestamp: Date.now() }, ...prev].slice(0, 5)
    sessionStorage.setItem('elite_ai_history', JSON.stringify(updated))
  } catch { /* ignore */ }
}

// ── PDF export ────────────────────────────────────────────────────────────
function downloadPDF(result) {
  const sections = result.sections || []
  const html = `<!DOCTYPE html><html><head><meta charset="utf-8"/>
<title>AI Mentor — Analysis Report</title>
<style>
  body{font-family:system-ui,sans-serif;color:#0f172a;padding:40px;max-width:800px;margin:auto}
  h1{font-size:26px;font-weight:900;margin-bottom:4px}
  .sub{color:#64748b;font-size:13px;margin-bottom:24px}
  .badge{display:inline-block;padding:6px 16px;border-radius:20px;font-weight:700;font-size:14px;background:#f0fdf4;color:#166534;border:1px solid #bbf7d0;margin-bottom:20px}
  .scores{display:grid;grid-template-columns:repeat(3,1fr);gap:16px;margin-bottom:28px}
  .score-box{background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:14px;text-align:center}
  .score-val{font-size:28px;font-weight:900;color:#2d6a4f}
  .score-lbl{font-size:10px;color:#64748b;font-weight:600;text-transform:uppercase;margin-top:3px}
  h2{font-size:16px;font-weight:800;margin:24px 0 6px;padding-top:16px;border-top:1px solid #f1f5f9}
  p,li{font-size:13px;line-height:1.7;color:#334155}
  ul{padding-left:18px}
  pre{background:#0f172a;color:#e2e8f0;padding:16px;border-radius:8px;font-size:11px;overflow-x:auto;margin-top:8px}
  .footer{margin-top:36px;padding-top:12px;border-top:1px solid #e2e8f0;font-size:11px;color:#94a3b8;text-align:center}
</style></head><body>
<h1>AI Tech Mentor — Analysis Report</h1>
<div class="sub">Generated ${new Date().toLocaleString()} · Gemini 2.0 Flash · 11 Modules</div>
<div class="badge">Decision: ${result.final_decision}</div>
<div class="scores">
  ${result.code_quality_score != null ? `<div class="score-box"><div class="score-val">${result.code_quality_score}/10</div><div class="score-lbl">Code Quality</div></div>` : ''}
  ${result.readiness_score    != null ? `<div class="score-box"><div class="score-val">${result.readiness_score}/10</div><div class="score-lbl">Readiness</div></div>` : ''}
  <div class="score-box"><div class="score-val">${result.confidence_score}%</div><div class="score-lbl">Confidence</div></div>
</div>
${sections.map(s => `<h2>${s.emoji || ''} ${s.title}</h2><p>${(s.content||'').replace(/[#*`]/g,'').replace(/\n/g,'<br/>')}</p>`).join('\n')}
${result.improved_code ? `<h2>🧾 Improved Code</h2><pre>${result.improved_code.replace(/</g,'&lt;').replace(/>/g,'&gt;')}</pre>` : ''}
<div class="footer">AI Tech Mentor & Decision Engine · Powered by Gemini 2.0 Flash</div>
</body></html>`

  const win = window.open('', '_blank')
  if (win) { win.document.write(html); win.document.close(); setTimeout(() => win.print(), 400) }
}

// ── Score mini ring ───────────────────────────────────────────────────────
function MiniRing({ score, max = 10, color = '#2d6a4f' }) {
  if (score == null) return null
  const r = 18, c = 2 * Math.PI * r
  return (
    <div className="relative w-11 h-11 flex-shrink-0">
      <svg width="44" height="44" viewBox="0 0 44 44" className="-rotate-90">
        <circle cx="22" cy="22" r={r} fill="none" stroke="#f1f5f9" strokeWidth="5" />
        <circle cx="22" cy="22" r={r} fill="none" stroke={color} strokeWidth="5"
          strokeLinecap="round" strokeDasharray={`${(score / max) * c} ${c}`} />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">
        <span className="font-headline font-black text-[9px] text-slate-900">{score}</span>
      </div>
    </div>
  )
}

export default function AImentorPage() {
  const { githubToken } = useAuth()
  const fileRef = useRef(null)

  // Input state
  const [inputMode, setInputMode]   = useState('code')   // 'code' | 'repo'
  const [inputText, setInputText]   = useState('')
  const [inputType, setInputType]   = useState('auto')
  const [fileName, setFileName]     = useState('')

  // Analysis state
  const [loading, setLoading]       = useState(false)
  const [progress, setProgress]     = useState(0)
  const [result, setResult]         = useState(null)
  const [originalCode, setOriginalCode] = useState('')
  const [error, setError]           = useState('')

  // Result view
  const [activeTab, setActiveTab]   = useState('overview')
  const [codeView, setCodeView]     = useState('before-after')
  const [selectedRepo, setSelectedRepo] = useState(null)
  const [repoProgress, setRepoProgress] = useState(0)

  // ── File upload ────────────────────────────────────────────────────────
  const handleFile = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    const ext = '.' + file.name.split('.').pop().toLowerCase()
    if (!ALLOWED_EXTS.includes(ext)) { setError(`Unsupported: ${ext}`); return }
    if (file.size > 500_000) { setError('File too large (max 500 KB).'); return }
    const reader = new FileReader()
    reader.onload = (ev) => { setInputText(ev.target.result); setFileName(file.name); setInputType('code'); setError('') }
    reader.readAsText(file)
  }

  // ── Code/Idea submit ───────────────────────────────────────────────────
  const handleSubmit = useCallback(async () => {
    if (!inputText.trim() || loading) return
    setLoading(true); setError(''); setResult(null); setProgress(0); setActiveTab('overview')
    setOriginalCode(inputText)
    const iv = setInterval(() => setProgress(p => Math.min(p + 1, ANALYSIS_STEPS.length - 1)), 2600)
    try {
      const data = await analyzeCode({ input_text: inputText, input_type: inputType })
      setResult(data)
      saveToHistory(data, fileName || inputText.slice(0, 40) + (inputText.length > 40 ? '…' : ''))
    } catch (e) {
      setError(e.message || 'Analysis failed.')
    } finally {
      clearInterval(iv); setLoading(false)
    }
  }, [inputText, inputType, fileName, loading])

  // ── Repo submit ────────────────────────────────────────────────────────
  const handleRepoSelect = useCallback(async (repo) => {
    setSelectedRepo(repo); setLoading(true); setError(''); setResult(null)
    setOriginalCode(''); setActiveTab('overview'); setRepoProgress(0)
    const iv = setInterval(() => setRepoProgress(p => Math.min(p + 1, 3)), 4000)
    try {
      const data = await analyzeRepo({ repo_url: repo.html_url || repo.name, github_token: githubToken || undefined })
      setResult(data)
      saveToHistory(data, repo.name || repo.html_url)
    } catch (e) {
      setError(e.message || 'Repo analysis failed.')
    } finally {
      clearInterval(iv); setLoading(false); setSelectedRepo(null)
    }
  }, [githubToken])

  const reset = () => {
    setResult(null); setError(''); setInputText('')
    setFileName(''); setOriginalCode(''); setProgress(0)
    if (fileRef.current) fileRef.current.value = ''
  }

  // ── Map sections → tabs ────────────────────────────────────────────────
  const sectionsByTab = result
    ? result.sections.reduce((acc, s) => {
        const key = SECTION_TAB_MAP[s.title] || 'overview'
        acc[key] = [...(acc[key] || []), s]
        return acc
      }, {})
    : {}

  const dcfg = result ? (DECISION_CFG[result.final_decision] || DECISION_CFG.IMPROVE) : null

  return (
    <div className="flex h-full overflow-hidden" style={{ height: 'calc(100vh - 57px)' }}>

      {/* ═══ LEFT PANEL — INPUT ═══════════════════════════════════════════ */}
      <div className={`flex-shrink-0 flex flex-col border-r border-slate-200/80 bg-slate-50 transition-all duration-300 ${result ? 'w-80' : 'w-1/2'}`}>

        {/* Header */}
        <div className="px-6 py-5 border-b border-slate-200/50 bg-white">
          <div className="flex items-center gap-3 mb-1">
            <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center flex-shrink-0">
              <span className="material-symbols-outlined text-white text-base">psychology</span>
            </div>
            <div>
              <div className="font-headline font-black text-slate-900 text-sm leading-tight">AI Tech Mentor</div>
              <div className="text-[10px] text-slate-400 leading-tight">Decision Engine · Gemini 2.0 Flash</div>
            </div>
            {result && (
              <button onClick={reset} className="ml-auto text-xs text-slate-400 hover:text-slate-700 flex items-center gap-1 transition-colors">
                <span className="material-symbols-outlined text-sm">refresh</span> New
              </button>
            )}
          </div>
        </div>

        {/* Input mode tabs */}
        <div className="px-4 pt-4 pb-2 flex gap-1 bg-white border-b border-slate-100">
          {[
            { id: 'code', icon: 'code',        label: 'Code / Idea' },
            { id: 'repo', icon: 'folder_open',  label: 'GitHub Repo' },
          ].map(tab => (
            <button key={tab.id} onClick={() => { setInputMode(tab.id); setError('') }}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold transition-all flex-1 justify-center ${
                inputMode === tab.id
                  ? 'bg-primary text-white'
                  : 'text-slate-500 hover:bg-slate-100'
              }`}>
              <span className="material-symbols-outlined text-sm">{tab.icon}</span>
              {tab.label}
            </button>
          ))}
        </div>

        {/* Input body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {inputMode === 'code' ? (
            <>
              {/* Mode selector */}
              <div className="flex gap-1.5 flex-wrap">
                {[['auto', '✨ Auto'], ['code', '💻 Code'], ['idea', '💡 Idea']].map(([val, lbl]) => (
                  <button key={val} onClick={() => setInputType(val)}
                    className={`px-3 py-1.5 rounded-full text-xs font-bold border transition-all ${
                      inputType === val ? 'bg-primary text-white border-primary' : 'border-slate-200 text-slate-600 hover:border-primary/40'
                    }`}>{lbl}</button>
                ))}
                <div className="ml-auto">
                  <input ref={fileRef} id="mentor-file-upload" type="file"
                    accept=".py,.js,.ts,.jsx,.tsx,.go,.rs,.java,.cpp,.c,.rb,.php,.swift,.kt,.txt,.md"
                    onChange={handleFile} className="hidden" />
                  <label htmlFor="mentor-file-upload"
                    className="flex items-center gap-1.5 px-3 py-1.5 border-2 border-dashed border-slate-300 hover:border-primary text-slate-500 hover:text-primary rounded-lg text-[11px] font-bold cursor-pointer transition-colors">
                    <span className="material-symbols-outlined text-sm">upload_file</span>
                    {fileName || 'Upload'}
                  </label>
                </div>
              </div>

              {/* Quick examples */}
              <div className="flex gap-1.5 flex-wrap">
                {EXAMPLE_SNIPPETS.map(ex => (
                  <button key={ex.label}
                    onClick={() => { setInputText(ex.value); setInputType(ex.type); setFileName('') }}
                    className="px-2.5 py-1 text-[11px] font-medium border border-slate-200 rounded-full text-slate-600 hover:border-primary hover:text-primary transition-colors">
                    {ex.label}
                  </button>
                ))}
              </div>

              {/* Textarea */}
              <textarea
                value={inputText}
                onChange={e => { setInputText(e.target.value); if (fileName) setFileName('') }}
                onKeyDown={e => { if (e.ctrlKey && e.key === 'Enter') handleSubmit() }}
                placeholder={`Paste your code here…\n\nOr describe your product idea.\n\nTip: Ctrl+Enter to analyse`}
                rows={result ? 8 : 16}
                className="w-full px-3 py-3 text-xs font-mono text-slate-800 border border-slate-200 rounded-xl bg-white resize-none focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary transition leading-relaxed"
              />
              {fileName && (
                <div className="flex items-center gap-2 text-xs text-primary bg-primary/5 px-3 py-2 rounded-lg border border-primary/20">
                  <span className="material-symbols-outlined text-sm">description</span>
                  {fileName}
                  <button onClick={() => { setFileName(''); setInputText(''); if (fileRef.current) fileRef.current.value = '' }}
                    className="ml-auto text-slate-400 hover:text-red-500">×</button>
                </div>
              )}
            </>
          ) : (
            <RepoSelector token={githubToken} onSelect={handleRepoSelect} analyzing={loading} />
          )}
        </div>

        {/* Submit footer */}
        {inputMode === 'code' && (
          <div className="p-4 border-t border-slate-200/50 bg-white space-y-2">
            {error && (
              <div className="flex items-start gap-2 text-xs text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                <span className="material-symbols-outlined text-sm mt-0.5">error</span>
                <span>{error}</span>
                <button onClick={() => setError('')} className="ml-auto flex-shrink-0">×</button>
              </div>
            )}
            <button
              onClick={handleSubmit}
              disabled={!inputText.trim() || loading}
              className="w-full flex items-center justify-center gap-2 bg-primary text-white py-3 rounded-xl font-bold text-sm hover:opacity-90 transition-opacity disabled:opacity-40"
            >
              {loading
                ? <><span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Analysing…</>
                : <><span className="material-symbols-outlined text-lg">psychology</span> Ask AI Mentor</>
              }
            </button>
            <div className="text-center text-[10px] text-slate-400">
              Ctrl+Enter · {inputText.length.toLocaleString()} chars
            </div>
          </div>
        )}
      </div>

      {/* ═══ RIGHT PANEL — RESULTS ════════════════════════════════════════ */}
      <div className="flex-1 flex flex-col overflow-hidden bg-white">

        {/* ── Idle state ── */}
        {!loading && !result && !error && (
          <div className="flex-1 flex flex-col items-center justify-center p-12 text-center">
            <div className="w-24 h-24 bg-primary/8 rounded-full flex items-center justify-center mb-6">
              <span className="material-symbols-outlined text-5xl text-primary">psychology</span>
            </div>
            <h2 className="font-headline text-3xl font-black text-slate-900 mb-3">
              Your AI Tech Mentor
            </h2>
            <p className="text-slate-500 max-w-md leading-relaxed mb-8">
              Paste your code or describe your idea on the left — I'll analyse it across <strong>11 specialist modules</strong> and give you a CTO-grade verdict in under 30 seconds.
            </p>
            <div className="grid grid-cols-2 gap-3 max-w-sm w-full text-left">
              {[
                { icon: '👨‍💻', t: 'Code Quality', d: 'Readability, modularity, naming' },
                { icon: '🔐', t: 'Security Scan', d: 'Risks, secrets, vulnerabilities' },
                { icon: '💼', t: 'Business Insight', d: 'Market, competition, revenue' },
                { icon: '📊', t: 'Decision Engine', d: 'Continue / Improve / Drop' },
              ].map(({ icon, t, d }) => (
                <div key={t} className="flex items-start gap-3 p-3 bg-slate-50 rounded-xl border border-slate-100">
                  <span className="text-xl">{icon}</span>
                  <div>
                    <div className="text-xs font-bold text-slate-900">{t}</div>
                    <div className="text-[10px] text-slate-500 mt-0.5">{d}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── Loading state ── */}
        {loading && (
          <div className="flex-1 flex flex-col items-center justify-center p-12 text-center space-y-8">
            <div className="relative w-20 h-20">
              <div className="w-20 h-20 border-4 border-primary/15 border-t-primary rounded-full animate-spin" />
              <div className="absolute inset-0 flex items-center justify-center">
                <span className="material-symbols-outlined text-primary text-2xl">psychology</span>
              </div>
            </div>
            <div>
              <h3 className="font-headline text-2xl font-black text-slate-900 mb-2">
                {selectedRepo ? `Analysing ${selectedRepo.name}` : 'AI Mentor is thinking…'}
              </h3>
              <p className="text-slate-500 text-sm">Running 11 specialist modules…</p>
            </div>
            <div className="w-64 space-y-3 text-left">
              {ANALYSIS_STEPS.map((step, i) => {
                const cur = selectedRepo ? repoProgress : progress
                return (
                  <div key={i} className={`flex items-center gap-3 text-xs transition-all ${i <= cur ? 'text-slate-700' : 'text-slate-300'}`}>
                    <span className={`material-symbols-outlined text-sm ${i < cur ? 'text-primary' : i === cur ? 'text-amber-500' : 'text-slate-200'}`}>{step.icon}</span>
                    <span className="flex-1">{step.label}</span>
                    {i < cur  && <span className="material-symbols-outlined text-primary text-sm">check_circle</span>}
                    {i === cur && <span className="w-3 h-3 border-2 border-amber-400 border-t-amber-600 rounded-full animate-spin" />}
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {/* ── Error state ── */}
        {error && !loading && (
          <div className="flex-1 flex flex-col items-center justify-center p-12 text-center">
            <span className="material-symbols-outlined text-5xl text-red-400 mb-4">error</span>
            <h3 className="font-headline text-xl font-bold text-slate-900 mb-2">Analysis Failed</h3>
            <p className="text-red-600 text-sm max-w-sm mb-6">{error}</p>
            <button onClick={() => setError('')}
              className="px-6 py-2.5 bg-primary text-white font-bold rounded-xl text-sm hover:opacity-90 transition-opacity">
              Try Again
            </button>
          </div>
        )}

        {/* ── Results ── */}
        {result && !loading && (
          <div className="flex-1 flex flex-col overflow-hidden">
            {/* Result summary bar */}
            <div className="flex items-center gap-4 px-6 py-4 border-b border-slate-100 bg-slate-50 flex-shrink-0 flex-wrap gap-y-2">
              {/* Decision badge */}
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl border font-bold text-sm flex-shrink-0"
                style={{ backgroundColor: dcfg.bg, borderColor: dcfg.border, color: dcfg.color }}>
                {dcfg.icon} {dcfg.label}
              </div>

              {/* Score rings */}
              {result.code_quality_score != null && (
                <div className="flex items-center gap-1.5 flex-shrink-0">
                  <MiniRing score={result.code_quality_score} max={10} color="#2d6a4f" />
                  <span className="text-[10px] text-slate-500 leading-tight">Code<br/>Quality</span>
                </div>
              )}
              {result.readiness_score != null && (
                <div className="flex items-center gap-1.5 flex-shrink-0">
                  <MiniRing score={result.readiness_score} max={10} color="#1d4ed8" />
                  <span className="text-[10px] text-slate-500 leading-tight">Production<br/>Ready</span>
                </div>
              )}
              <div className="text-xs text-slate-500 flex-shrink-0">
                <span className="font-bold text-slate-900">{result.confidence_score}%</span> confidence
              </div>

              <div className="ml-auto flex gap-2 flex-shrink-0">
                <button onClick={() => downloadPDF(result)}
                  className="flex items-center gap-1 px-3 py-1.5 bg-slate-900 text-white text-xs font-bold rounded-lg hover:bg-black transition-colors">
                  <span className="material-symbols-outlined text-sm">picture_as_pdf</span> PDF
                </button>
                <button onClick={reset}
                  className="flex items-center gap-1 px-3 py-1.5 border border-slate-200 text-slate-600 text-xs font-bold rounded-lg hover:bg-slate-50 transition-colors">
                  <span className="material-symbols-outlined text-sm">refresh</span> New
                </button>
              </div>
            </div>

            {/* Tab navigation */}
            <div className="flex items-center gap-1 px-4 py-2 border-b border-slate-100 overflow-x-auto flex-shrink-0 bg-white">
              {RESULT_TABS
                .filter(t => t.key === 'code' ? !!(result.improved_code || originalCode) : sectionsByTab[t.key]?.length > 0)
                .map(tab => (
                  <button key={tab.key} onClick={() => setActiveTab(tab.key)}
                    className={`flex-shrink-0 flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap ${
                      activeTab === tab.key
                        ? tab.highlight
                          ? 'bg-primary text-white shadow-lg shadow-primary/30'
                          : 'bg-primary/8 text-primary'
                        : 'text-slate-500 hover:text-slate-700 hover:bg-slate-50'
                    }`}>
                    {tab.icon} {tab.label}
                  </button>
                ))}
            </div>

            {/* Tab content */}
            <div className="flex-1 overflow-y-auto">
              {activeTab === 'code' ? (
                /* Before / After code */
                <div className="h-full flex flex-col">
                  <div className="flex items-center justify-between px-6 py-3 border-b border-slate-100 flex-shrink-0">
                    <h2 className="font-headline text-base font-bold text-slate-900">🧾 Before / After Comparison</h2>
                    <div className="flex gap-1 p-0.5 bg-slate-100 rounded-lg">
                      {[['before-after','Side by Side'],['improved','Improved Only']].map(([v,l]) => (
                        <button key={v} onClick={() => setCodeView(v)}
                          className={`px-2.5 py-1 text-[11px] font-bold rounded-md transition-all ${codeView===v?'bg-white text-slate-900 shadow-sm':'text-slate-500'}`}>{l}</button>
                      ))}
                    </div>
                  </div>
                  {codeView === 'before-after' ? (
                    <div className="flex-1 grid grid-cols-2 gap-px bg-slate-200 overflow-hidden">
                      <div className="bg-[#f8fafc] flex flex-col overflow-hidden">
                        <div className="flex items-center gap-2 px-4 py-2.5 border-b border-slate-200 flex-shrink-0">
                          <div className="w-2 h-2 rounded-full bg-red-400" />
                          <span className="text-[10px] font-bold text-slate-400 uppercase">Before — Original</span>
                        </div>
                        <pre className="flex-1 p-4 text-[11px] font-mono text-slate-600 leading-relaxed overflow-auto">
                          <code>{originalCode || '// Original code not captured for repo analysis'}</code>
                        </pre>
                      </div>
                      <div className="bg-white flex flex-col overflow-hidden">
                        <div className="flex items-center gap-2 px-4 py-2.5 border-b border-slate-200 flex-shrink-0">
                          <div className="w-2 h-2 rounded-full bg-emerald-400" />
                          <span className="text-[10px] font-bold text-primary uppercase">After — AI Improved</span>
                          <button onClick={() => navigator.clipboard.writeText(result.improved_code || '')}
                            className="ml-auto text-[10px] text-slate-400 hover:text-slate-700 flex items-center gap-0.5">
                            <span className="material-symbols-outlined text-xs">content_copy</span> Copy
                          </button>
                        </div>
                        <pre className="flex-1 p-4 text-[11px] font-mono text-slate-800 leading-relaxed overflow-auto">
                          <code>{result.improved_code || '// No rewrite returned for this input'}</code>
                        </pre>
                      </div>
                    </div>
                  ) : (
                    <div className="bg-slate-950 flex flex-col flex-1 overflow-hidden">
                      <div className="flex items-center justify-between px-5 py-3 border-b border-white/10 flex-shrink-0">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Improved Code</span>
                        <button onClick={() => navigator.clipboard.writeText(result.improved_code || '')}
                          className="text-[10px] text-slate-500 hover:text-slate-200 flex items-center gap-1 transition-colors">
                          <span className="material-symbols-outlined text-xs">content_copy</span> Copy
                        </button>
                      </div>
                      <pre className="flex-1 p-5 text-[11px] font-mono text-slate-200 leading-relaxed overflow-auto">
                        <code>{result.improved_code || '// No improved code returned'}</code>
                      </pre>
                    </div>
                  )}
                </div>
              ) : (
                /* Section content */
                <div className="p-8 max-w-4xl">
                  {(sectionsByTab[activeTab] || []).length === 0 ? (
                    <p className="text-slate-400 text-sm text-center py-16">No data for this module.</p>
                  ) : (
                    <div className="space-y-8">
                      {(sectionsByTab[activeTab] || []).map((section, i) => (
                        <div key={i}>
                          <div className="flex items-center gap-3 mb-4">
                            <span className="text-2xl">{section.emoji}</span>
                            <h2 className="font-headline text-xl font-bold text-slate-900">{section.title}</h2>
                            {section.score?.score != null && (
                              <span className="ml-auto text-sm font-bold text-primary bg-primary/8 px-3 py-1 rounded-full">
                                {section.score.score}/{section.score.max_score}
                              </span>
                            )}
                          </div>
                          <div className="prose prose-sm prose-slate max-w-none">
                            <ReactMarkdown>{section.content}</ReactMarkdown>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
