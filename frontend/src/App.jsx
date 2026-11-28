import { useState } from 'react'
import { NavLink, Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { Menu, X, Sparkles, LayoutDashboard, CheckSquare, Brain } from 'lucide-react'

import Dashboard from './pages/Dashboard'
import Chat from './pages/Chat'
import Tasks from './pages/Tasks'
import Memory from './pages/Memory'
import Settings from './pages/Settings'

const sections = [
  { name: 'Dashboard', path: '/', icon: LayoutDashboard },
  { name: 'Tasks', path: '/tasks', icon: CheckSquare },
  { name: 'Memory', path: '/memory', icon: Brain }
]

function App() {
  const [menuOpen, setMenuOpen] = useState(false)
  const location = useLocation()

  function closeMenu() {
    setMenuOpen(false)
  }

  return (
    <div className="xion-app">
      <header className="xion-topbar">
        <NavLink to="/" className="xion-brand" onClick={closeMenu}>
          <span className="xion-brand-icon"><Sparkles size={22} /></span>
          <span className="xion-brand-name">XION</span>
          <span className="xion-brand-caption">PERSONAL AI</span>
        </NavLink>

        <div className="xion-topbar-right">
          <span className="xion-online"><i /> SYSTEM ONLINE</span>
          <button
            className="xion-menu-button"
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={menuOpen}
          >
            {menuOpen ? <X size={23} /> : <Menu size={25} />}
          </button>
        </div>
      </header>

      {menuOpen && (
        <>
          <button className="xion-menu-backdrop" onClick={closeMenu} aria-label="Close menu" />
          <nav className="xion-menu-panel">
            <div className="xion-menu-heading">
              <span>WORKSPACE</span>
              <span className="xion-menu-count">03 SECTIONS</span>
            </div>

            {sections.map(({ name, path, icon: Icon }) => (
              <NavLink
                key={path}
                to={path}
                end={path === '/'}
                onClick={closeMenu}
                className={({ isActive }) =>
                  'xion-menu-link' + (isActive ? ' selected' : '')
                }
              >
                <Icon size={19} />
                <span>{name}</span>
                <span className="xion-menu-arrow">↗</span>
              </NavLink>
            ))}

            <div className="xion-menu-footer">
              <span className="xion-menu-footer-dot" />
              XION PERSONAL AI
            </div>
          </nav>
        </>
      )}

      <main className="xion-main" onClick={menuOpen ? closeMenu : undefined}>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/chat" element={<Chat />} />
          <Route path="/tasks" element={<Tasks />} />
          <Route path="/memory" element={<Memory />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  )
}

export default App
