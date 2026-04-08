export const DECISION_MAP = {
  CONTINUE: { label: 'Continue', icon: '✅', color: '#15803d', bg: '#edfcf2', border: '#86efac' },
  IMPROVE:  { label: 'Improve',  icon: '⚠️', color: '#b45309', bg: '#fffbeb', border: '#fcd34d' },
  REFACTOR: { label: 'Refactor', icon: '🔧', color: '#1d4ed8', bg: '#eff6ff', border: '#93c5fd' },
  PIVOT:    { label: 'Pivot',    icon: '🔄', color: '#7c3aed', bg: '#f5f3ff', border: '#c4b5fd' },
  DROP:     { label: 'Drop',     icon: '❌', color: '#b91c1c', bg: '#fef2f2', border: '#fca5a5' },
}

export const SECTION_COLORS = {
  'PROJECT UNDERSTANDING':       '#3d6df4',
  'CODE QUALITY ANALYSIS':       '#7c3aed',
  'PERFORMANCE & COMPLEXITY':    '#0891b2',
  'SECURITY ANALYSIS':           '#dc2626',
  'ARCHITECTURE REVIEW':         '#059669',
  'PRODUCTION READINESS CHECK':  '#d97706',
  'BUSINESS & PRODUCT ANALYSIS': '#db2777',
  'REAL-WORLD IMPACT':           '#7c3aed',
  'FINAL DECISION ENGINE':       '#1d4ed8',
  'ACTIONABLE IMPROVEMENT ROADMAP': '#0284c7',
  'ENTREPRENEUR INSIGHT':        '#16a34a',
}

export const EXAMPLE_SNIPPETS = [
  {
    label: 'Python Auth',
    type: 'code',
    value: `import sqlite3\n\ndef login(username, password):\n    conn = sqlite3.connect("users.db")\n    cursor = conn.cursor()\n    query = f"SELECT * FROM users WHERE username='{username}' AND password='{password}'"\n    cursor.execute(query)\n    user = cursor.fetchone()\n    return bool(user)`,
  },
  {
    label: 'SaaS Idea',
    type: 'idea',
    value: `A SaaS platform that uses AI to automatically generate and schedule social media content for small businesses. Users input their brand voice, product details, and target audience. The platform generates a 30-day content calendar across Instagram, Twitter, and LinkedIn, including captions, hashtags, and optimal posting times. Monthly subscription at $29/month.`,
  },
  {
    label: 'Node.js API',
    type: 'code',
    value: `const express = require('express');\nconst app = express();\nconst users = {};\n\napp.post('/register', (req, res) => {\n  const { username, password } = req.body;\n  users[username] = password;\n  res.json({ success: true });\n});\n\napp.post('/login', (req, res) => {\n  const { username, password } = req.body;\n  if (users[username] === password) {\n    res.json({ token: 'hardcoded-secret-token-123' });\n  } else {\n    res.status(401).json({ error: 'Invalid credentials' });\n  }\n});\n\napp.listen(3000);`,
  },
]
