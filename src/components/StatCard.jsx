export default function StatCard({ icon: Icon, label, value, sub, accent = 'green' }) {
  return (
    <div className="stat-card">
      <span className={`stat-icon ${accent}`}>
        {Icon ? <Icon size={20} /> : null}
      </span>
      <div className="stat-body">
        <span className="stat-label">{label}</span>
        <strong className="stat-value">{value}</strong>
        {sub ? <span className="stat-sub">{sub}</span> : null}
      </div>
    </div>
  )
}
