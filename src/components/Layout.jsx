import { useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import {
  LayoutDashboard,
  UtensilsCrossed,
  Dumbbell,
  Footprints,
  TrendingUp,
  Menu,
  X,
  HeartPulse,
} from 'lucide-react'

const links = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/diet', label: 'Diet Planner', icon: UtensilsCrossed },
  { to: '/workouts', label: 'Workouts', icon: Dumbbell },
  { to: '/steps', label: 'Steps & Walk', icon: Footprints },
  { to: '/progress', label: 'Progress', icon: TrendingUp },
]

function SidebarContent({ onNavigate }) {
  return (
    <div className="sidebar-content">
      <div className="brand">
        <span className="brand-icon">
          <HeartPulse size={22} />
        </span>
        <span className="brand-name">FitPulse</span>
      </div>

      <nav className="nav">
        {links.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              'nav-link' + (isActive ? ' active' : '')
            }
            onClick={onNavigate}
          >
            <Icon size={19} />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="sidebar-footer">
        <p>Simple. Free. Effective.</p>
        <small>Health Tracker & Diet Planner</small>
      </div>
    </div>
  )
}

export default function Layout() {
  const [open, setOpen] = useState(false)
  const location = useLocation()

  return (
    <div className="app">
      <aside className="sidebar">
        <SidebarContent />
      </aside>

      {open && (
        <div className="mobile-overlay" onClick={() => setOpen(false)}>
          <aside className="sidebar mobile" onClick={(e) => e.stopPropagation()}>
            <button className="close-btn" onClick={() => setOpen(false)}>
              <X size={20} />
            </button>
            <SidebarContent onNavigate={() => setOpen(false)} />
          </aside>
        </div>
      )}

      <div className="main">
        <header className="topbar">
          <button className="hamburger" onClick={() => setOpen(true)}>
            <Menu size={22} />
          </button>
          <div className="topbar-title">
            <h1>
              {links.find((l) => l.to === location.pathname)?.label ||
                'FitPulse'}
            </h1>
            <p>
              {new Date().toLocaleDateString('en-US', {
                weekday: 'long',
                month: 'long',
                day: 'numeric',
              })}
            </p>
          </div>
        </header>

        <main className="content">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
