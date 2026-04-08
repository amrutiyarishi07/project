/**
 * useRealtime — simple poll-based hook for live backend data.
 * Fetches `url` every `intervalMs` milliseconds.
 * Returns { data, loading, error, refresh }.
 */
import { useState, useEffect, useCallback, useRef } from 'react'

export function useRealtime(url, { intervalMs = 10_000, immediate = true } = {}) {
  const [data, setData]       = useState(null)
  const [loading, setLoading] = useState(immediate)
  const [error, setError]     = useState(null)
  const timerRef              = useRef(null)

  const fetch_ = useCallback(async () => {
    setError(null)
    try {
      const res = await fetch(url)
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const json = await res.json()
      setData(json)
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }, [url])

  useEffect(() => {
    if (immediate) fetch_()
    timerRef.current = setInterval(fetch_, intervalMs)
    return () => clearInterval(timerRef.current)
  }, [fetch_, intervalMs, immediate])

  return { data, loading, error, refresh: fetch_ }
}
