import styles from './HeroSection.module.css'

const BADGES = [
  { label: '11 Analysis Modules', color: '#3d6df4' },
  { label: 'Security Scanning', color: '#dc2626' },
  { label: 'Architecture Review', color: '#059669' },
  { label: 'Entrepreneur Insight', color: '#d97706' },
]

export default function HeroSection() {
  return (
    <section className={styles.hero}>
      <div className={styles.inner}>
        <div className={styles.eyebrow}>
          <span className={styles.eyebrowDot} />
          Powered by Gemini AI · CTO-Grade Intelligence
        </div>

        <h1 className={styles.heading}>
          Get a Senior Engineer's<br />
          <span className={styles.gradient}>Brutally Honest Review</span><br />
          of Your Code or Idea
        </h1>

        <p className={styles.description}>
          Paste any code snippet or product idea and receive a comprehensive evaluation
          covering security, performance, architecture, business viability, and a
          production-ready rewrite — all in under 30 seconds.
        </p>

        <div className={styles.badges}>
          {BADGES.map((b) => (
            <div
              key={b.label}
              className={styles.badge}
              style={{ '--badge-color': b.color }}
            >
              <span className={styles.badgeDot} />
              {b.label}
            </div>
          ))}
        </div>

        <div className={styles.stats}>
          <div className={styles.stat}>
            <span className={styles.statValue}>11</span>
            <span className={styles.statLabel}>Analysis Sections</span>
          </div>
          <div className={styles.divider} />
          <div className={styles.stat}>
            <span className={styles.statValue}>&lt;30s</span>
            <span className={styles.statLabel}>Analysis Time</span>
          </div>
          <div className={styles.divider} />
          <div className={styles.stat}>
            <span className={styles.statValue}>100%</span>
            <span className={styles.statLabel}>AI Powered</span>
          </div>
        </div>
      </div>

      {/* Background decoration */}
      <div className={styles.bg} aria-hidden="true">
        <div className={styles.bgBlob1} />
        <div className={styles.bgBlob2} />
        <div className={styles.bgGrid} />
      </div>
    </section>
  )
}
