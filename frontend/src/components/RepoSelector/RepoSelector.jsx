import { useState, useMemo } from 'react'
import { useGitHubRepos } from '../../hooks/useGitHubRepos'

// GitHub language → colour mapping (subset of official colours)
const LANG_COLORS = {
  JavaScript: '#f1e05a', TypeScript: '#3178c6', Python: '#3572A5', Rust: '#dea584',
  Java: '#b07219', Go: '#00ADD8', Ruby: '#701516', PHP: '#4F5D95', CSS: '#563d7c',
  HTML: '#e34c26', 'C++': '#f34b7d', C: '#555555', Swift: '#F05138', Kotlin: '#A97BFF',
  Shell: '#89e051', Dart: '#00B4AB', 'C#': '#178600', Vue: '#41b883', Scala: '#c22d40',
}

function timeAgo(dateStr) {
  const diff = Date.now() - new Date(dateStr)
  const d = Math.floor(diff / 86400000)
  if (d === 0) return 'today'
  if (d === 1) return 'yesterday'
  if (d < 30) return `${d}d ago`
  if (d < 365) return `${Math.floor(d / 30)}mo ago`
  return `${Math.floor(d / 365)}y ago`
}

export default function RepoSelector({ token, onSelect, analyzing }) {
  const { repos, loading, error, refetch } = useGitHubRepos(token)
  const [search, setSearch] = useState('')
  const [lang, setLang]     = useState('All')
  const [repoUrl, setRepoUrl] = useState('')

  // Unique languages from fetched repos
  const languages = useMemo(() => {
    const set = new Set(repos.map((r) => r.language).filter(Boolean))
    return ['All', ...Array.from(set).sort()]
  }, [repos])

  // Filtered repos
  const filtered = useMemo(() => {
    let list = repos
    if (search) list = list.filter((r) =>
      r.name.toLowerCase().includes(search.toLowerCase()) ||
      (r.description || '').toLowerCase().includes(search.toLowerCase())
    )
    if (lang !== 'All') list = list.filter((r) => r.language === lang)
    return list
  }, [repos, search, lang])

  return (
    <div className="space-y-6">
      {/* Manual URL input — works for any public repo */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6">
        <h3 className="font-headline text-base font-bold text-slate-900 mb-1">
          Analyze Any GitHub Repo
        </h3>
        <p className="text-sm text-slate-500 mb-4">Paste any public GitHub repository URL below</p>
        <div className="flex gap-3">
          <div className="relative flex-1">
            <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-lg">link</span>
            <input
              type="url"
              value={repoUrl}
              onChange={(e) => setRepoUrl(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter' && repoUrl.trim()) onSelect({ html_url: repoUrl.trim(), name: repoUrl.trim().split('/').pop() }) }}
              placeholder="https://github.com/owner/repository"
              disabled={analyzing}
              className="w-full pl-10 pr-4 py-3 bg-surface-container-low border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary transition disabled:opacity-50"
              aria-label="GitHub repository URL"
            />
          </div>
          <button
            onClick={() => repoUrl.trim() && onSelect({ html_url: repoUrl.trim(), name: repoUrl.trim().split('/').pop() })}
            disabled={!repoUrl.trim() || analyzing}
            className="flex items-center gap-2 px-5 py-3 bg-primary text-white font-semibold text-sm rounded-xl hover:opacity-90 transition-opacity disabled:opacity-40"
          >
            {analyzing
              ? <><span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Analyzing…</>
              : <><span className="material-symbols-outlined text-lg">manage_search</span> Analyze</>
            }
          </button>
        </div>
      </div>

      {/* Connected GitHub Repos */}
      {!token ? (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-6 flex items-start gap-3">
          <span className="material-symbols-outlined text-amber-600 mt-0.5">info</span>
          <div>
            <p className="text-sm font-semibold text-amber-800">Sign in with GitHub to see your repositories</p>
            <p className="text-xs text-amber-600 mt-1">GitHub OAuth token not found. Sign out and sign in again to connect your repos.</p>
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
          {/* Header */}
          <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between gap-4 flex-wrap">
            <div className="flex items-center gap-2">
              <svg className="w-4 h-4 text-slate-700" fill="currentColor" viewBox="0 0 24 24">
                <path fillRule="evenodd" clipRule="evenodd"
                  d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.531 1.032 1.531 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z"
                />
              </svg>
              <h3 className="font-headline font-bold text-slate-900">
                Your Repositories
                {!loading && repos.length > 0 && (
                  <span className="ml-2 text-xs font-normal text-slate-400">({repos.length} total)</span>
                )}
              </h3>
            </div>
            <button onClick={refetch} disabled={loading} className="text-xs text-primary hover:underline font-medium disabled:opacity-40">
              ↻ Refresh
            </button>
          </div>

          {/* Filters */}
          {repos.length > 0 && (
            <div className="px-6 py-4 border-b border-slate-50 flex items-center gap-3 flex-wrap">
              <div className="relative flex-1 min-w-48">
                <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-base">search</span>
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search repositories…"
                  className="w-full pl-9 pr-3 py-2 bg-surface-container-low border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-primary transition"
                />
              </div>
              <select
                value={lang}
                onChange={(e) => setLang(e.target.value)}
                className="text-sm border border-slate-200 rounded-lg px-3 py-2 bg-white focus:outline-none focus:ring-1 focus:ring-primary text-slate-700"
              >
                {languages.map((l) => <option key={l}>{l}</option>)}
              </select>
            </div>
          )}

          {/* States */}
          {loading && (
            <div className="p-8 grid grid-cols-3 gap-4">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="h-32 bg-slate-50 rounded-xl animate-pulse border border-slate-100" />
              ))}
            </div>
          )}

          {error && (
            <div className="p-6 flex items-start gap-3 text-red-600">
              <span className="material-symbols-outlined mt-0.5">error</span>
              <p className="text-sm">{error}</p>
            </div>
          )}

          {!loading && !error && filtered.length === 0 && repos.length > 0 && (
            <div className="p-10 text-center text-slate-400 text-sm">No repositories match your search.</div>
          )}

          {!loading && !error && repos.length === 0 && (
            <div className="p-10 text-center text-slate-400 text-sm">No repositories found in your account.</div>
          )}

          {/* Repo Grid */}
          {!loading && filtered.length > 0 && (
            <div className="p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 max-h-[480px] overflow-y-auto">
              {filtered.map((repo) => (
                <RepoCard
                  key={repo.id}
                  repo={repo}
                  onAnalyze={() => onSelect(repo)}
                  analyzing={analyzing}
                />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

function RepoCard({ repo, onAnalyze, analyzing }) {
  const langColor = LANG_COLORS[repo.language] || '#94a3b8'

  return (
    <div className="group flex flex-col gap-3 p-4 border border-slate-200/80 rounded-xl hover:border-primary/30 hover:bg-primary/[0.02] transition-all bg-white">
      {/* Top row */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="material-symbols-outlined text-slate-400 text-base flex-shrink-0">
            {repo.private ? 'lock' : 'folder_open'}
          </span>
          <a
            href={repo.html_url}
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-sm text-slate-900 hover:text-primary truncate transition-colors"
            title={repo.name}
          >
            {repo.name}
          </a>
        </div>
        <span className={`text-[10px] font-bold uppercase tracking-wide px-1.5 py-0.5 rounded flex-shrink-0 ${
          repo.private ? 'bg-slate-100 text-slate-500' : 'bg-primary/8 text-primary'
        }`}>
          {repo.private ? 'Private' : 'Public'}
        </span>
      </div>

      {/* Description */}
      <p className="text-xs text-slate-500 leading-relaxed line-clamp-2 flex-1">
        {repo.description || <span className="italic text-slate-300">No description</span>}
      </p>

      {/* Meta row */}
      <div className="flex items-center gap-3 text-xs text-slate-400">
        {repo.language && (
          <span className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full inline-block" style={{ backgroundColor: langColor }} />
            {repo.language}
          </span>
        )}
        {repo.stargazers_count > 0 && (
          <span className="flex items-center gap-0.5">
            <span className="material-symbols-outlined text-sm text-yellow-400" style={{ fontSize: '14px' }}>star</span>
            {repo.stargazers_count}
          </span>
        )}
        <span className="ml-auto">{timeAgo(repo.updated_at)}</span>
      </div>

      {/* Analyze button */}
      <button
        onClick={onAnalyze}
        disabled={analyzing}
        className="w-full py-2 text-xs font-bold text-primary bg-primary/8 hover:bg-primary hover:text-white border border-primary/20 hover:border-primary rounded-lg transition-all disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-1.5"
      >
        <span className="material-symbols-outlined text-sm">manage_search</span>
        Analyze with AI
      </button>
    </div>
  )
}
