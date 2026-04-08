export function detectInputType(text) {
  const keywords = ['def ', 'function ', 'const ', 'let ', 'var ', 'class ', 'import ', '#include', '=>', '===']
  const hits = keywords.filter((k) => text.includes(k)).length
  return hits >= 2 ? 'code' : 'idea'
}

export function formatScore(score, max = 10) {
  if (score == null) return null
  return `${Number(score).toFixed(1)} / ${max}`
}

export function scoreColor(score) {
  if (score >= 8) return '#22c55e'
  if (score >= 6) return '#f59e0b'
  if (score >= 4) return '#f97316'
  return '#ef4444'
}
