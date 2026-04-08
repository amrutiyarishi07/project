import { useState, useEffect, useCallback } from 'react'

/**
 * Fetches the authenticated user's GitHub repositories using their OAuth token.
 * @param {string|null} token  GitHub OAuth access token from Firebase sign-in
 */
export function useGitHubRepos(token) {
  const [repos, setRepos]   = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError]   = useState(null)

  const fetchRepos = useCallback(async () => {
    if (!token) return
    setLoading(true)
    setError(null)
    try {
      const res = await fetch(
        'https://api.github.com/user/repos?sort=updated&per_page=100&type=all',
        { headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json' } }
      )
      if (res.status === 401) throw new Error('GitHub token expired. Please sign out and sign in again.')
      if (!res.ok) throw new Error(`GitHub API error: ${res.status}`)
      const data = await res.json()
      setRepos(Array.isArray(data) ? data : [])
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }, [token])

  useEffect(() => { fetchRepos() }, [fetchRepos])

  return { repos, loading, error, refetch: fetchRepos }
}
