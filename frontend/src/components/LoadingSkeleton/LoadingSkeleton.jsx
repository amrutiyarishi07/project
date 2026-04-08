import styles from './LoadingSkeleton.module.css'

const SKELETON_SECTIONS = [
  '🧠 Analyzing project understanding…',
  '👨‍💻 Evaluating code quality…',
  '⚡ Measuring performance…',
  '🔐 Running security scan…',
  '🏗️ Reviewing architecture…',
  '🧪 Checking production readiness…',
  '💼 Assessing business potential…',
  '📊 Computing final decision…',
]

export default function LoadingSkeleton() {
  return (
    <div className={styles.wrapper} role="status" aria-label="Analyzing…">
      <div className={styles.header}>
        <div className={styles.pulse}>
          <div className={styles.pulseRing} />
          <div className={styles.pulseDot} />
        </div>
        <div>
          <p className={styles.analyzing}>AI Analysis in progress</p>
          <p className={styles.sub}>Running 11 evaluation modules via Gemini…</p>
        </div>
      </div>

      <div className={styles.steps}>
        {SKELETON_SECTIONS.map((label, i) => (
          <div
            key={label}
            className={styles.step}
            style={{ animationDelay: `${i * 0.12}s` }}
          >
            <div className={styles.stepDot} style={{ animationDelay: `${i * 0.12}s` }} />
            <span className={styles.stepLabel}>{label}</span>
            <div className={styles.stepBar}>
              <div
                className={styles.stepBarFill}
                style={{ animationDelay: `${i * 0.15}s` }}
              />
            </div>
          </div>
        ))}
      </div>

      <p className={styles.hint}>
        ⏱ Deep analysis typically takes 15–30 seconds
      </p>
    </div>
  )
}
