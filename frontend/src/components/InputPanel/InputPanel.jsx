import { useState, useRef } from 'react'
import { detectInputType } from '../../utils/helpers'
import { EXAMPLE_SNIPPETS } from '../../utils/constants'
import styles from './InputPanel.module.css'

export default function InputPanel({ onSubmit, isLoading }) {
  const [text, setText] = useState('')
  const [inputType, setInputType] = useState('auto')
  const [charCount, setCharCount] = useState(0)
  const textareaRef = useRef(null)

  const MAX_CHARS = 50000

  const handleTextChange = (e) => {
    const val = e.target.value
    if (val.length > MAX_CHARS) return
    setText(val)
    setCharCount(val.length)
  }

  const handleExampleLoad = (snippet) => {
    setText(snippet.value)
    setCharCount(snippet.value.length)
    setInputType(snippet.type)
    textareaRef.current?.focus()
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!text.trim() || text.trim().length < 10 || isLoading) return
    const type = inputType === 'auto' ? detectInputType(text) : inputType
    onSubmit({ input_text: text.trim(), input_type: type })
  }

  const handleClear = () => {
    setText('')
    setCharCount(0)
    textareaRef.current?.focus()
  }

  const isValid = text.trim().length >= 10
  const charPercent = (charCount / MAX_CHARS) * 100

  return (
    <section className={styles.panel} id="analyzer">
      <div className={styles.header}>
        <div className={styles.headerLeft}>
          <h2 className={styles.title}>Analyze Code or Idea</h2>
          <p className={styles.subtitle}>
            Paste your code snippet or describe your product idea below
          </p>
        </div>
        <div className={styles.examples}>
          <span className={styles.examplesLabel}>Try an example:</span>
          {EXAMPLE_SNIPPETS.map((s) => (
            <button
              key={s.label}
              className={styles.exampleChip}
              onClick={() => handleExampleLoad(s)}
              type="button"
              disabled={isLoading}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      <form onSubmit={handleSubmit} className={styles.form}>
        {/* Type Selector */}
        <div className={styles.typeRow}>
          <span className={styles.typeLabel}>Input type:</span>
          <div className={styles.typeGroup} role="group" aria-label="Input type">
            {['auto', 'code', 'idea'].map((t) => (
              <button
                key={t}
                type="button"
                className={`${styles.typeBtn} ${inputType === t ? styles.typeBtnActive : ''}`}
                onClick={() => setInputType(t)}
                disabled={isLoading}
              >
                {t === 'auto' ? '✨ Auto-detect' : t === 'code' ? '💻 Code' : '💡 Idea'}
              </button>
            ))}
          </div>
        </div>

        {/* Textarea */}
        <div className={styles.textareaWrapper}>
          <textarea
            ref={textareaRef}
            id="code-input"
            className={styles.textarea}
            value={text}
            onChange={handleTextChange}
            placeholder="Paste your code, describe a product idea, or drop in a system design concept...&#10;&#10;Example: 'A SaaS platform that...' or paste Python/JS/SQL code"
            rows={14}
            spellCheck={false}
            disabled={isLoading}
            aria-label="Code or idea input"
          />
          {text && (
            <button
              type="button"
              className={styles.clearBtn}
              onClick={handleClear}
              aria-label="Clear input"
              disabled={isLoading}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
              </svg>
            </button>
          )}
        </div>

        {/* Footer row */}
        <div className={styles.formFooter}>
          <div className={styles.charMeta}>
            <div className={styles.charBar}>
              <div
                className={styles.charBarFill}
                style={{
                  width: `${Math.min(charPercent, 100)}%`,
                  background: charPercent > 90 ? '#ef4444' : charPercent > 70 ? '#f59e0b' : 'var(--brand-400)',
                }}
              />
            </div>
            <span className={`${styles.charCount} ${charPercent > 90 ? styles.charCountWarn : ''}`}>
              {charCount.toLocaleString()} / {MAX_CHARS.toLocaleString()}
            </span>
          </div>

          <button
            type="submit"
            id="analyze-btn"
            className={styles.submitBtn}
            disabled={!isValid || isLoading}
            aria-busy={isLoading}
          >
            {isLoading ? (
              <>
                <span className={styles.spinner} aria-hidden="true" />
                Analyzing…
              </>
            ) : (
              <>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>
                </svg>
                Run Analysis
              </>
            )}
          </button>
        </div>
      </form>
    </section>
  )
}
