import { useState, useCallback, useRef } from 'react'
import { useAuth } from '../../../context/AuthContext'
import { analyzeCode, analyzeRepo } from '../../../services/api'
import { EXAMPLE_SNIPPETS } from '../../../utils/constants'
import RepoSelector from '../../../components/RepoSelector/RepoSelector'
import ReactMarkdown from 'react-markdown'

// ── Decision config ───────────────────────────────────────────────────────
const DECISION_CONFIG = {
  CONTINUE: { color: 'text-emerald-700 bg-emerald-50 border-emerald-200', icon: '✅', ringColor: '#10b981' },
  IMPROVE:  { color: 'text-amber-700  bg-amber-50  border-amber-200',     icon: '⚠️', ringColor: '#f59e0b' },
  REFACTOR: { color: 'text-blue-700   bg-blue-50   border-blue-200',      icon: '🔧', ringColor: '#3b82f6' },
  PIVOT:    { color: 'text-purple-700 bg-purple-50 border-purple-200',    icon: '🔄', ringColor: '#8b5cf6' },
  DROP:     { color: 'text-red-700    bg-red-50    border-red-200',       icon: '❌', ringColor: '#ef4444' },
}

// ── Section → result tab grouping ─────────────────────────────────────────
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
  { key: 'code',         icon: '🧾', label: 'Code (Before/After)' },
]

// ── Analysis progress steps ───────────────────────────────────────────────
const ANALYSIS_STEPS = [
  { icon: 'code',        label: 'Parsing input structure…' },
  { icon: 'psychology',  label: 'Evaluating code quality…' },
  { icon: 'security',    label: 'Scanning security vulnerabilities…' },
  { icon: 'speed',       label: 'Profiling performance & complexity…' },
  { icon: 'storefront',  label: 'Assessing business potential…' },
  { icon: 'gavel',       label: 'Running Decision Engine…' },
]

// ── Score ring ────────────────────────────────────────────────────────────
function ScoreRing({ score, max = 10, color = '#2d6a4f' }) {
  if (score == null) return null
  const r = 28, circ = 2 * Math.PI * r
  const dash = (score / max) * circ
  return (
    <div className="relative w-16 h-16 flex-shrink-0">
      <svg width="64" height="64" viewBox="0 0 64 64" className="-rotate-90">
        <circle cx="32" cy="32" r={r} fill="none" stroke="#f1f5f9" strokeWidth="7" />
        <circle cx="32" cy="32" r={r} fill="none" stroke={color}
          strokeWidth="7" strokeLinecap="round"
          strokeDasharray={`${dash} ${circ}`} />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-headline font-black text-slate-900 text-xs leading-none">{score}</span>
        <span className="text-[8px] text-slate-400">/{max}</span>
      </div>
    </div>
  )
}

// ── Save to history ───────────────────────────────────────────────────────
function saveToHistory(result, label) {
  try {
    const prev = JSON.parse(sessionStorage.getItem('elite_ai_history') || '[]')
    const updated = [{ ...result, label, timestamp: Date.now() }, ...prev].slice(0, 5)
    sessionStorage.setItem('elite_ai_history', JSON.stringify(updated))
  } catch { /* ignore */ }
}

// ── PDF export ────────────────────────────────────────────────────────────
function downloadPDF(result, inputText) {
  const decision = result.final_decision || ''
  const sections = result.sections || []

  const html = `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8"/>
<title>AI Tech Mentor — Analysis Report</title>
<style>
  * { margin:0; padding:0; box-sizing:border-box; }
  body { font-family: system-ui, sans-serif; color: #0f172a; padding: 40px; max-width: 800px; margin: auto; }
  h1 { font-size: 28px; font-weight: 900; margin-bottom: 4px; }
  .sub { color: #64748b; font-size: 14px; margin-bottom: 32px; }
  .badge { display: inline-block; padding: 6px 16px; border-radius: 20px; font-weight: 700; font-size: 14px;
    background: #f0fdf4; color: #166534; border: 1px solid #bbf7d0; margin-bottom: 24px; }
  .scores { display: grid; grid-template-columns: repeat(3,1fr); gap: 16px; margin-bottom: 32px; }
  .score-box { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 16px; text-align: center; }
  .score-val { font-size: 32px; font-weight: 900; color: #2d6a4f; }
  .score-lbl { font-size: 11px; color: #64748b; font-weight: 600; text-transform: uppercase; margin-top: 4px; }
  h2 { font-size: 18px; font-weight: 800; margin: 28px 0 8px; padding-top: 20px; border-top: 1px solid #f1f5f9; }
  p, li { font-size: 13px; line-height: 1.7; color: #334155; }
  ul { padding-left: 20px; }
  pre { background: #0f172a; color: #e2e8f0; padding: 20px; border-radius: 10px; font-size: 12px; overflow-x: auto; margin-top: 8px; }
  .footer { margin-top: 40px; padding-top: 16px; border-top: 1px solid #e2e8f0; font-size: 12px; color: #94a3b8; text-align: center; }
  @media print { body { padding: 20px; } }
</style>
</head>
<body>
<h1>AI Tech Mentor — Analysis Report</h1>
<div class="sub">Generated ${new Date().toLocaleString()} · Gemini 2.0 Flash · 11 Modules</div>
<div class="badge">Final Decision: ${decision}</div>
<div class="scores">
  ${result.code_quality_score != null ? `<div class="score-box"><div class="score-val">${result.code_quality_score}/10</div><div class="score-lbl">Code Quality</div></div>` : ''}
  ${result.readiness_score    != null ? `<div class="score-box"><div class="score-val">${result.readiness_score}/10</div><div class="score-lbl">Readiness</div></div>` : ''}
  <div class="score-box"><div class="score-val">${result.confidence_score}%</div><div class="score-lbl">Confidence</div></div>
</div>
${sections.map(s => `<h2>${s.emoji || ''} ${s.title}</h2><p>${(s.content || '').replace(/[#*`]/g, '').replace(/\n/g, '<br/>')}</p>`).join('\n')}
${result.improved_code ? `<h2>🧾 Improved Code</h2><pre>${result.improved_code.replace(/</g,'&lt;').replace(/>/g,'&gt;')}</pre>` : ''}
<div class="footer">AI Tech Mentor & Decision Engine · Powered by Gemini 2.0 Flash</div>
</body></html>`

  const blob = new Blob([html], { type: 'text/html' })
  const url  = URL.createObjectURL(blob)
  const win  = window.open(url, '_blank')
  if (win) {
    win.onload = () => {
      win.print()
      URL.revokeObjectURL(url)
    }
  }
}

// ─── File reader ──────────────────────────────────────────────────────────
const ALLOWED_EXTS = ['.py', '.js', '.ts', '.jsx', '.tsx', '.go', '.rs', '.java', '.cpp', '.c', '.rb', '.php', '.swift', '.kt', '.txt', '.md']

export default function ProjectsPage() {
  const { githubToken } = useAuth()
  const fileRef = useRef(null)

  const [mode, setMode]           = useState('code')
  const [inputText, setInputText] = useState('')
  const [inputType, setInputType] = useState('auto')
  const [fileName, setFileName]   = useState('')
  const [selectedRepo, setSelectedRepo] = useState(null)
  const [repoProgress, setRepoProgress] = useState(0)

  const [result, setResult]     = useState(null)
  const [originalCode, setOriginalCode] = useState('')  // stored for before/after
  const [loading, setLoading]   = useState(false)
  const [progress, setProgress] = useState(0)
  const [error, setError]       = useState('')
  const [activeTab, setActiveTab]     = useState('overview')
  const [codeView, setCodeView]       = useState('before-after') // 'before-after' | 'improved'

  // ── File upload ──────────────────────────────────────────────────────
  const handleFile = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    const ext = '.' + file.name.split('.').pop().toLowerCase()
    if (!ALLOWED_EXTS.includes(ext)) {
      setError(`Unsupported file type: ${ext}. Allowed: ${ALLOWED_EXTS.join(', ')}`)
      return
    }
    if (file.size > 500_000) {
      setError('File too large (max 500 KB).')
      return
    }
    const reader = new FileReader()
    reader.onload = (ev) => {
      setInputText(ev.target.result)
      setFileName(file.name)
      setInputType('code')
      setError('')
    }
    reader.readAsText(file)
  }

  // ── Code/Idea analysis ────────────────────────────────────────────────
  const handleCodeSubmit = useCallback(async () => {
    if (!inputText.trim() || loading) return
    setLoading(true); setError(''); setResult(null); setProgress(0); setActiveTab('overview')
    setOriginalCode(inputText)
    const iv = setInterval(() => setProgress((p) => Math.min(p + 1, ANALYSIS_STEPS.length - 1)), 2500)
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

  // ── Repo analysis ────────────────────────────────────────────────────
  const handleRepoSelect = useCallback(async (repo) => {
    setSelectedRepo(repo); setLoading(true); setError(''); setResult(null)
    setRepoProgress(0); setOriginalCode(''); setActiveTab('overview')
    const iv = setInterval(() => setRepoProgress((p) => Math.min(p + 1, 3)), 4000)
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

  // ── Map sections to tabs ──────────────────────────────────────────────
  const sectionsByTab = result
    ? result.sections.reduce((acc, s) => {
        const key = SECTION_TAB_MAP[s.title] || 'overview'
        if (!acc[key]) acc[key] = []
        acc[key].push(s)
        return acc
      }, {})
    : {}

  const dcfg = result ? (DECISION_CONFIG[result.final_decision] || DECISION_CONFIG.IMPROVE) : null

  return (
    <div className="overflow-y-auto h-full">
    <div className="p-8 space-y-8 max-w-7xl mx-auto">
      {/* ── Header ── */}
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <div className="text-[11px] font-bold uppercase tracking-widest text-primary mb-2">
            AI Tech Mentor & Decision Engine
          </div>
          <h1 className="font-headline text-4xl font-bold text-slate-900 tracking-tighter">Projects</h1>
          <p className="text-slate-500 mt-2">Paste code, describe an idea, upload a file, or link a GitHub repo.</p>
        </div>
        {result && (
          <div className="flex items-center gap-3">
            <div className={`flex items-center gap-2 px-4 py-2 rounded-xl border font-bold text-sm ${dcfg.color}`}>
              {dcfg.icon} {result.final_decision}
            </div>
            <button
              onClick={() => downloadPDF(result, originalCode)}
              className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 text-slate-700 rounded-xl text-sm font-semibold hover:border-primary hover:text-primary transition-colors shadow-sm"
            >
              <span className="material-symbols-outlined text-lg">picture_as_pdf</span>
              Download PDF
            </button>
          </div>
        )}
      </div>

      {/* ── Input mode tabs ── */}
      {!result && !loading && (
        <>
          <div className="flex gap-1 p-1 bg-slate-100 rounded-xl w-fit">
            <TabBtn active={mode === 'code'} onClick={() => { setMode('code'); setError('') }} icon="code" label="Code / Idea" />
            <TabBtn active={mode === 'repo'} onClick={() => { setMode('repo'); setError('') }} icon="folder_open" label="GitHub Repo" />
          </div>

          {mode === 'code' && (
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 space-y-4">
              <div className="flex items-center justify-between flex-wrap gap-3">
                <div>
                  <h2 className="font-headline text-lg font-bold text-slate-900">New Evaluation</h2>
                  <p className="text-sm text-slate-500">Paste code, describe your idea, or upload a file</p>
                </div>
                <div className="flex items-center gap-2 text-sm text-slate-500 flex-wrap">
                  <span>Try:</span>
                  {EXAMPLE_SNIPPETS.map((ex, i) => (
                    <button key={ex.label}
                      onClick={() => { setInputText(ex.value); setInputType(ex.type); setFileName('') }}
                      className="px-3 py-1 rounded-full border border-slate-200 hover:border-primary hover:text-primary text-xs font-medium transition-colors">
                      {ex.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Mode + File upload row */}
              <div className="flex items-center gap-3 flex-wrap">
                {[['auto', '✨ Auto'], ['code', '💻 Code'], ['idea', '💡 Idea']].map(([val, label]) => (
                  <button key={val} onClick={() => setInputType(val)}
                    className={`px-3 py-1 rounded-full text-xs font-bold border transition-all ${
                      inputType === val ? 'bg-primary text-white border-primary' : 'border-slate-200 text-slate-600 hover:border-primary/50'
                    }`}>
                    {label}
                  </button>
                ))}
                <div className="ml-auto">
                  <input ref={fileRef} type="file"
                    accept=".py,.js,.ts,.jsx,.tsx,.go,.rs,.java,.cpp,.c,.rb,.php,.swift,.kt,.txt,.md"
                    onChange={handleFile}
                    className="hidden"
                    id="file-upload"
                  />
                  <label htmlFor="file-upload"
                    className="flex items-center gap-2 px-4 py-2 border-2 border-dashed border-slate-300 hover:border-primary hover:text-primary text-slate-600 rounded-xl text-xs font-bold cursor-pointer transition-colors">
                    <span className="material-symbols-outlined text-base">upload_file</span>
                    {fileName ? fileName : 'Upload File (.py, .js…)'}
                  </label>
                </div>
              </div>

              <textarea
                value={inputText}
                onChange={(e) => { setInputText(e.target.value); setFileName('') }}
                onKeyDown={(e) => { if (e.ctrlKey && e.key === 'Enter') handleCodeSubmit() }}
                placeholder="Paste your code, or describe your product idea in detail…&#10;&#10;Tip: Ctrl+Enter to submit · Or upload a file above"
                rows={14}
                className="w-full px-4 py-3 border border-slate-200 rounded-xl text-sm font-mono text-slate-800 bg-surface-container-low resize-y focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary transition"
              />

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <span className="text-xs text-slate-400">{inputText.length.toLocaleString()} / 50,000 chars</span>
                  {fileName && (
                    <span className="text-xs text-primary font-medium flex items-center gap-1">
                      <span className="material-symbols-outlined text-sm">description</span> {fileName}
                      <button onClick={() => { setFileName(''); setInputText(''); if (fileRef.current) fileRef.current.value = '' }}
                        className="ml-1 text-slate-400 hover:text-red-500 transition-colors">×</button>
                    </span>
                  )}
                </div>
                <button onClick={handleCodeSubmit} disabled={!inputText.trim()}
                  className="flex items-center gap-2 bg-primary text-white px-6 py-3 rounded-xl font-bold text-sm hover:opacity-90 transition-opacity disabled:opacity-40">
                  <span className="material-symbols-outlined text-lg">manage_search</span> Run Analysis
                </button>
              </div>
            </div>
          )}

          {mode === 'repo' && (
            <RepoSelector token={githubToken} onSelect={handleRepoSelect} analyzing={false} />
          )}
        </>
      )}

      {/* ── Analysis in progress ── */}
      {loading && (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-12 text-center space-y-8">
          <div className="w-20 h-20 mx-auto relative">
            <div className="w-20 h-20 border-4 border-primary/20 border-t-primary rounded-full animate-spin" />
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="material-symbols-outlined text-primary text-2xl">psychology</span>
            </div>
          </div>
          <div>
            <h3 className="font-headline text-2xl font-bold text-slate-900 mb-2">
              {selectedRepo ? `Analysing ${selectedRepo.name}` : 'Running AI Analysis'}
            </h3>
            <p className="text-slate-500 text-sm">11 specialist modules running…</p>
          </div>
          <div className="max-w-sm mx-auto space-y-3 text-left">
            {ANALYSIS_STEPS.map((step, i) => {
              const cur = selectedRepo ? repoProgress : progress
              return (
                <div key={i} className={`flex items-center gap-3 text-sm transition-all ${i <= cur ? 'text-slate-800' : 'text-slate-300'}`}>
                  <span className={`material-symbols-outlined text-base ${i < cur ? 'text-primary' : i === cur ? 'text-amber-500' : 'text-slate-200'}`}>{step.icon}</span>
                  {step.label}
                  {i < cur  && <span className="material-symbols-outlined text-primary text-sm ml-auto">check_circle</span>}
                  {i === cur && <span className="w-3 h-3 border-2 border-amber-400 border-t-amber-600 rounded-full animate-spin ml-auto" />}
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* ── Error ── */}
      {error && !loading && (
        <div className="bg-red-50 border border-red-200 rounded-2xl p-6 flex items-start gap-4">
          <span className="material-symbols-outlined text-red-500 text-2xl mt-0.5">error</span>
          <div className="flex-1">
            <p className="font-semibold text-red-800">Analysis Failed</p>
            <p className="text-sm text-red-600 mt-1">{error}</p>
          </div>
          <button onClick={() => setError('')} className="text-xs text-red-500 hover:text-red-700 font-medium">Dismiss</button>
        </div>
      )}

      {/* ── Tab-based results ── */}
      {result && !loading && (
        <div className="space-y-6">
          {/* Summary bar */}
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5 flex items-center flex-wrap gap-6">
            <div className={`flex items-center gap-2 px-4 py-2 rounded-xl border font-bold text-sm ${dcfg.color}`}>
              {dcfg.icon} {result.final_decision}
            </div>
            <div className="flex items-center gap-3">
              <ScoreRing score={result.code_quality_score} max={10} color="#2d6a4f" />
              <div className="text-xs text-slate-500">Code<br />Quality</div>
            </div>
            {result.readiness_score != null && (
              <div className="flex items-center gap-3">
                <ScoreRing score={result.readiness_score} max={10} color="#1d4ed8" />
                <div className="text-xs text-slate-500">Production<br />Readiness</div>
              </div>
            )}
            <div className="text-sm text-slate-500">
              <span className="font-bold text-slate-900">{result.confidence_score}%</span> confidence
            </div>
            <div className="ml-auto flex gap-2 flex-wrap">
              <button onClick={() => downloadPDF(result, originalCode)}
                className="flex items-center gap-1.5 px-3 py-2 bg-slate-900 text-white rounded-lg text-xs font-bold hover:bg-black transition-colors">
                <span className="material-symbols-outlined text-sm">picture_as_pdf</span> PDF
              </button>
              <button onClick={() => { setResult(null); setError(''); setInputText(''); setFileName(''); setOriginalCode('') }}
                className="flex items-center gap-1.5 px-3 py-2 border border-slate-200 text-slate-600 rounded-lg text-xs font-bold hover:bg-slate-50 transition-colors">
                <span className="material-symbols-outlined text-sm">refresh</span> New
              </button>
            </div>
          </div>

          {/* Result tabs navigation */}
          <div className="flex gap-1 overflow-x-auto pb-1 bg-slate-100 rounded-xl p-1">
            {RESULT_TABS
              .filter(t => {
                if (t.key === 'code') return !!(result.improved_code || originalCode)
                return (sectionsByTab[t.key]?.length > 0)
              })
              .map((tab) => (
                <button
                  key={tab.key}
                  onClick={() => setActiveTab(tab.key)}
                  className={`flex-shrink-0 flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold transition-all whitespace-nowrap ${
                    activeTab === tab.key
                      ? tab.highlight
                        ? 'bg-primary text-white shadow-lg shadow-primary/30'
                        : 'bg-white text-primary shadow-sm border border-slate-200/80'
                      : 'text-slate-500 hover:text-slate-700'
                  }`}
                >
                  <span>{tab.icon}</span>
                  {tab.label}
                </button>
              ))}
          </div>

          {/* Tab content */}
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
            {activeTab === 'code' ? (
              /* ── Before / After code comparison ── */
              <div>
                <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
                  <h2 className="font-headline text-lg font-bold text-slate-900">🧾 Code: Before / After</h2>
                  <div className="flex gap-1 p-1 bg-slate-100 rounded-lg">
                    <button onClick={() => setCodeView('before-after')}
                      className={`px-3 py-1.5 text-xs font-bold rounded-md transition-all ${codeView === 'before-after' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'}`}>
                      Side by Side
                    </button>
                    <button onClick={() => setCodeView('improved')}
                      className={`px-3 py-1.5 text-xs font-bold rounded-md transition-all ${codeView === 'improved' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'}`}>
                      Improved Only
                    </button>
                  </div>
                </div>

                {codeView === 'before-after' ? (
                  <div className="grid grid-cols-2 gap-px bg-slate-200">
                    {/* Before */}
                    <div className="bg-[#fcfcfc]">
                      <div className="flex items-center gap-2 px-5 py-3 border-b border-slate-200">
                        <div className="w-2.5 h-2.5 rounded-full bg-red-400" />
                        <span className="text-xs font-bold text-slate-500 uppercase tracking-wide">Before — Original Code</span>
                      </div>
                      <pre className="p-5 text-xs font-mono text-slate-600 leading-relaxed overflow-x-auto max-h-[520px] overflow-y-auto">
                        <code>{originalCode || '// Original code not captured\n// (Repo analysis — see below for improved version)'}</code>
                      </pre>
                    </div>
                    {/* After */}
                    <div className="bg-white relative">
                      <div className="flex items-center gap-2 px-5 py-3 border-b border-slate-200">
                        <div className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
                        <span className="text-xs font-bold text-primary uppercase tracking-wide">After — AI Improved</span>
                        <button onClick={() => navigator.clipboard.writeText(result.improved_code || '')}
                          className="ml-auto text-xs text-slate-400 hover:text-slate-700 transition-colors flex items-center gap-1">
                          <span className="material-symbols-outlined text-sm">content_copy</span> Copy
                        </button>
                      </div>
                      {result.improved_code ? (
                        <pre className="p-5 text-xs font-mono text-slate-800 leading-relaxed overflow-x-auto max-h-[520px] overflow-y-auto">
                          <code>{result.improved_code}</code>
                        </pre>
                      ) : (
                        <div className="p-8 text-center text-slate-400 text-sm">
                          <span className="material-symbols-outlined text-3xl block mb-2">code_off</span>
                          No improved code was returned for this analysis type.
                        </div>
                      )}
                    </div>
                  </div>
                ) : (
                  /* Improved Only view */
                  <div className="bg-slate-950">
                    <div className="flex items-center justify-between px-6 py-4 border-b border-white/10">
                      <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">Production-Ready Rewrite</span>
                      <button onClick={() => navigator.clipboard.writeText(result.improved_code || '')}
                        className="text-xs text-slate-500 hover:text-slate-200 transition-colors flex items-center gap-1">
                        <span className="material-symbols-outlined text-sm">content_copy</span> Copy
                      </button>
                    </div>
                    <pre className="p-6 text-sm text-slate-200 overflow-x-auto font-mono leading-relaxed max-h-[600px] overflow-y-auto">
                      <code>{result.improved_code || '// No improved code returned'}</code>
                    </pre>
                  </div>
                )}
              </div>
            ) : (
              /* ── Section content for current tab ── */
              <div className="p-8">
                {(sectionsByTab[activeTab] || []).length === 0 ? (
                  <p className="text-slate-400 text-sm text-center py-8">No data for this section.</p>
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

function TabBtn({ active, onClick, icon, label }) {
  return (
    <button onClick={onClick}
      className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold transition-all ${
        active ? 'bg-white text-primary shadow-sm border border-slate-200/80' : 'text-slate-500 hover:text-slate-700'
      }`}>
      <span className="material-symbols-outlined text-base">{icon}</span>
      {label}
    </button>
  )
}
