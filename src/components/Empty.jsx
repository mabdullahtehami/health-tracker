import { Wind } from 'lucide-react'

/** Empty / error state used across all pages. */
export default function Empty({ icon: Icon = Wind, title, hint }) {
  return (
    <div className="empty">
      <Icon size={34} />
      <h3>{title}</h3>
      {hint ? <p>{hint}</p> : null}
    </div>
  )
}
