import { useState } from 'react'
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter'
import { oneLight } from 'react-syntax-highlighter/dist/esm/styles/prism'
import styles from './CodeBlock.module.css'

export default function CodeBlock({ code, language }) {
  const [copied, setCopied] = useState(false)

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // fallback
    }
  }

  // Simple language detection
  const detectedLang = language || detectLanguage(code)

  return (
    <div className={styles.wrapper}>
      <div className={styles.toolbar}>
        <div className={styles.dots}>
          <span className={styles.dot} style={{ background: '#ff5f57' }} />
          <span className={styles.dot} style={{ background: '#febc2e' }} />
          <span className={styles.dot} style={{ background: '#28c840' }} />
        </div>
        <span className={styles.lang}>{detectedLang}</span>
        <button
          className={`${styles.copyBtn} ${copied ? styles.copied : ''}`}
          onClick={handleCopy}
          aria-label="Copy code"
        >
          {copied ? (
            <>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <polyline points="20 6 9 17 4 12"/>
              </svg>
              Copied!
            </>
          ) : (
            <>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="9" y="9" width="13" height="13" rx="2" ry="2"/>
                <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
              </svg>
              Copy
            </>
          )}
        </button>
      </div>
      <SyntaxHighlighter
        language={detectedLang}
        style={oneLight}
        customStyle={{
          margin: 0,
          padding: '20px 24px',
          background: '#f8f9fc',
          fontSize: '13px',
          lineHeight: '1.7',
          borderRadius: '0 0 12px 12px',
          fontFamily: "'JetBrains Mono', 'Fira Code', monospace",
        }}
        showLineNumbers
        lineNumberStyle={{
          color: '#c5cbd8',
          paddingRight: '20px',
          userSelect: 'none',
          fontSize: '11px',
        }}
      >
        {String(code).trim()}
      </SyntaxHighlighter>
    </div>
  )
}

function detectLanguage(code) {
  if (!code) return 'text'
  if (/def |import |print\(|class .*:/.test(code)) return 'python'
  if (/const |let |var |=>|require\(/.test(code)) return 'javascript'
  if (/SELECT |FROM |WHERE |INSERT /i.test(code)) return 'sql'
  if (/<\/?[a-z][\s\S]*>/i.test(code)) return 'html'
  if (/#include|int main|std::/.test(code)) return 'cpp'
  return 'text'
}
