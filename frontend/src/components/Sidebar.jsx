import { NavLink } from 'react-router-dom'
import {
  LayoutDashboard,
  CheckSquare,
  Brain,
  Settings,
  Sparkles,
  CircleHelp
} from 'lucide-react'

const navigation = [
  { name: 'Dashboard', path: '/', icon: LayoutDashboard },
  { name: 'Tasks', path: '/tasks', icon: CheckSquare },
  { name: 'Memory', path: '/memory', icon: Brain }
]

function Sidebar() {
  return (
    <aside className="sidebar">
      <div className="brand">
        <div className="brand-icon">
          <Sparkles size={23} />
        </div>

        <div>
          <h1>XION</h1>
          <span>PERSONAL AI</span>
        </div>
      </div>

      <div className="workspace-label">WORKSPACE</div>

      <nav className="navigation">
        {navigation.map(({ name, path, icon: Icon }) => (
          <NavLink
            key={path}
            to={path}
            end={path === '/'}
            className={({ isActive }) =>
              `nav-item ${isActive ? 'active' : ''}`
            }
          >
            <Icon size={19} strokeWidth={1.8} />
            <span>{name}</span>
          </NavLink>
        ))}
      </nav>

      <div className="sidebar-bottom">
        <NavLink to="/settings" className="nav-item">
          <Settings size={19} strokeWidth={1.8} />
          <span>Settings</span>
        </NavLink>

        <div className="sidebar-status">
          <div className="status-indicator" />
          <span>XION is ready</span>
        </div>

        <div className="sidebar-footer">
          <CircleHelp size={15} />
          <span>Personal AI Assistant</span>
        </div>
      </div>
    </aside>
  )
}

export default Sidebar
