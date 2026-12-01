import { useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import {
  LayoutDashboard,
  UtensilsCrossed,
  Dumbbell,
  Footprints,
  Moon,
  ListChecks,
  HeartPulse,
  TrendingUp,
  Settings,
  Menu,
  X,
  LogOut,
  LogIn,
  UserRound,
  HeartPulse as Logo,
} from 'lucide-react'
import { getEmail, getAccount, logout } from '../api.js'

const links = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/diet', label: 'Diet Planner', icon: UtensilsCrossed },
  { to: '/workouts', label: 'Workouts', icon: Dumbbell },
  { to: '/steps', label: 'Steps & Walk', icon: Footprints },
  { to: '/sleep', label: 'Sleep', icon: Moon },
  { to: '/routine', label: 'Daily Routine', icon: ListChecks },
  { to: '/vitals', label: 'Vitals', icon: HeartPulse },
  { to: '/progress', label: 'Progress', icon: TrendingUp },
  { to: '/profile', label: 'Settings', icon: Settings },
]

function SidebarContent({ onNavigate }) {
  const isUser = getAccount() === 'user'

  return (
    <div className="sidebar-content">
      <div className="brand">
        <span className="brand-icon">
          <Logo size={22} />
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
        {isUser ? (
          <button className="logout-btn" onClick={logout} type="button">
            <LogOut size={15} />
            <span>Log out</span>
          </button>
        ) : (
          <Link className="logout-btn" to="/login">
            <LogIn size={15} />
            <span>Log in / Sign up</span>
          </Link>
        )}
      </div>
    </div>
  )
}

export default function Layout() {
  const [open, setOpen] = useState(false)
  const location = useLocation()
  const isUser = getAccount() === 'user'
  const current =
    links.find((l) => l.to === location.pathname) || links[0]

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
            <h1>{current.label}</h1>
            <p>
              {new Date().toLocaleDateString('en-US', {
                weekday: 'long',
                month: 'long',
                day: 'numeric',
              })}
            </p>
          </div>

          {/* corner: sign in whenever you like — the app works without it */}
          <div className="topbar-actions">
            {isUser ? (
              <span className="account-chip" title={getEmail()}>
                <UserRound size={14} />
                <span>{getEmail()}</span>
              </span>
            ) : (
              <Link to="/login" className="btn ghost small">
                <LogIn size={15} />
                <span>Log in</span>
              </Link>
            )}
            {isUser && (
              <button className="btn ghost small" onClick={logout} type="button">
                <LogOut size={15} />
                <span>Log out</span>
              </button>
            )}
          </div>
        </header>

        {/* key = remount on route change → replay enter animation */}
        <main className="content page" key={location.pathname}>
          <Outlet />
        </main>
      </div>
    </div>
  )
}
