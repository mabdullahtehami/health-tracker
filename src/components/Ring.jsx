/** Animated SVG progress ring (Google-Health style). */
export default function Ring({
  value,
  max,
  size = 130,
  stroke = 12,
  color = 'var(--accent)',
  track = 'rgba(255,255,255,0.25)',
  children,
}) {
  const pct = max > 0 ? Math.min(1, value / max) : 0
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r

  return (
    <div className="ring-wrap-svg" style={{ width: size, height: size }}>
      <svg width={size} height={size}>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={track}
          strokeWidth={stroke}
        />
        <circle
          className="ring-fill"
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
          style={{
            strokeDasharray: c,
            strokeDashoffset: c * (1 - pct),
            '--full': c,
          }}
        />
      </svg>
      <div className="ring-center">{children}</div>
    </div>
  )
}
