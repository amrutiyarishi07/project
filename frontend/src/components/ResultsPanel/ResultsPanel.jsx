import { useState } from 'react'
import ReactMarkdown from 'react-markdown'
import { DECISION_MAP, SECTION_COLORS } from '../../utils/constants'
import { formatScore, scoreColor } from '../../utils/helpers'
import CodeBlock from '../CodeBlock/CodeBlock'
import styles from './ResultsPanel.module.css'

export default function ResultsPanel({ data }) {
  const [activeSection, setActiveSection] = useState(null)
  const [codeExpanded, setCodeExpanded] = useState(false)

  if (!data) return null

  const decision = DECISION_MAP[data.final_decision] || DECISION_MAP.IMPROVE

  return (
    <section className={styles.results} aria-label="Analysis results">
      {/* Summary Bar */}
      <div className={styles.summaryBar}>
        <div className={styles.summaryLeft}>
          <div
            className={styles.decisionBadge}
            style={{
              color: decision.color,
              background: decision.bg,
              borderColor: decision.border,
            }}
          >
            <span>{decision.icon}</span>
            <span>{decision.label}</span>
          </div>
          <div className={styles.inputTypeBadge}>
            {data.input_type === 'code' ? '💻 Code' : '💡 Idea'} Analyzed
          </div>
        </div>

        <div className={styles.scores}>
          {data.code_quality_score != null && (
            <ScoreIndicator
              label="Code Quality"
              score={data.code_quality_score}
              max={10}
            />
          )}
          {data.readiness_score != null && (
            <ScoreIndicator
              label="Prod. Readiness"
              score={data.readiness_score}
              max={10}
            />
          )}
          {data.confidence_score > 0 && (
            <ScoreIndicator
              label="Confidence"
              score={data.confidence_score}
              max={100}
              isPercent
            />
          )}
        </div>
      </div>

      {/* Sections Grid */}
      <div className={styles.grid}>
        {data.sections.map((section, i) => (
          <SectionCard
            key={section.title}
            section={section}
            index={i}
            isActive={activeSection === section.title}
            onToggle={() =>
              setActiveSection(
                activeSection === section.title ? null : section.title
              )
            }
          />
        ))}
      </div>

      {/* Improved Code */}
      {data.improved_code && (
        <div className={styles.codeSection}>
          <div className={styles.codeSectionHeader}>
            <div className={styles.codeSectionTitle}>
              <span className={styles.codeEmoji}>🧾</span>
              <div>
                <h3 className={styles.codeTitle}>Improved Code</h3>
                <p className={styles.codeSubtitle}>
                  Production-ready, optimized, security-hardened rewrite
                </p>
              </div>
            </div>
            <button
              className={styles.expandBtn}
              onClick={() => setCodeExpanded(!codeExpanded)}
              aria-expanded={codeExpanded}
            >
              {codeExpanded ? 'Collapse' : 'Expand'}
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                style={{
                  transform: codeExpanded ? 'rotate(180deg)' : 'none',
                  transition: 'transform 0.2s ease',
                }}
              >
                <polyline points="6 9 12 15 18 9" />
              </svg>
            </button>
          </div>
          {codeExpanded && (
            <CodeBlock code={data.improved_code} />
          )}
          {!codeExpanded && (
            <button
              className={styles.codePreviewBtn}
              onClick={() => setCodeExpanded(true)}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/>
              </svg>
              Click to view improved code
            </button>
          )}
        </div>
      )}
    </section>
  )
}

function ScoreIndicator({ label, score, max = 10, isPercent = false }) {
  const pct = isPercent ? Math.min(score, 100) : (score / max) * 100
  const color = scoreColor(isPercent ? score / 10 : score)
  const display = isPercent ? `${Math.round(score)}%` : formatScore(score, max)

  return (
    <div className={styles.scoreItem}>
      <div className={styles.scoreLabel}>{label}</div>
      <div className={styles.scoreBarWrapper}>
        <div className={styles.scoreBar}>
          <div
            className={styles.scoreBarFill}
            style={{ width: `${pct}%`, background: color }}
          />
        </div>
        <span className={styles.scoreValue} style={{ color }}>
          {display}
        </span>
      </div>
    </div>
  )
}

function SectionCard({ section, index, isActive, onToggle }) {
  const accent = SECTION_COLORS[section.title] || '#3d6df4'
  const hasScore = section.score?.score != null

  return (
    <article
      className={`${styles.card} ${isActive ? styles.cardActive : ''}`}
      style={{ '--accent': accent }}
    >
      <button className={styles.cardHeader} onClick={onToggle} aria-expanded={isActive}>
        <div className={styles.cardHeaderLeft}>
          <span className={styles.cardEmoji}>{section.emoji}</span>
          <div>
            <h3 className={styles.cardTitle}>{section.title}</h3>
            {hasScore && (
              <div className={styles.cardScore}>
                <div
                  className={styles.miniBar}
                  style={{
                    background: `linear-gradient(90deg, ${scoreColor(section.score.score)} ${(section.score.score / (section.score.max_score || 10)) * 100}%, var(--neutral-100) 0%)`,
                  }}
                />
                <span style={{ color: scoreColor(section.score.score) }}>
                  {formatScore(section.score.score, section.score.max_score)}
                </span>
              </div>
            )}
          </div>
        </div>
        <svg
          className={styles.chevron}
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          style={{ transform: isActive ? 'rotate(180deg)' : 'none' }}
        >
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </button>

      {isActive && (
        <div className={styles.cardBody}>
          <ReactMarkdown
            components={{
              p: ({ children }) => <p className={styles.mdParagraph}>{children}</p>,
              strong: ({ children }) => <strong className={styles.mdStrong}>{children}</strong>,
              ul: ({ children }) => <ul className={styles.mdUl}>{children}</ul>,
              ol: ({ children }) => <ol className={styles.mdOl}>{children}</ol>,
              li: ({ children }) => <li className={styles.mdLi}>{children}</li>,
              h3: ({ children }) => <h3 className={styles.mdH3}>{children}</h3>,
              h4: ({ children }) => <h4 className={styles.mdH4}>{children}</h4>,
              code: ({ inline, children }) =>
                inline ? (
                  <code className={styles.mdCode}>{children}</code>
                ) : (
                  <CodeBlock code={String(children)} />
                ),
            }}
          >
            {section.content}
          </ReactMarkdown>
        </div>
      )}
    </article>
  )
}
