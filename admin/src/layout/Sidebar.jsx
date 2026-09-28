import React from 'react';
import { NavLink } from 'react-router-dom';
import { 
  MdDashboard, 
  MdPendingActions, 
  MdConfirmationNumber, 
  MdPeople, 
  MdSecurity, 
  MdSettings 
} from 'react-icons/md';
import { useAuth } from '../context/AuthContext';
import './Sidebar.scss';

const Sidebar = ({ isCollapsed }) => {
  const { currentUser } = useAuth();

  const navItems = [
    { name: 'Dashboard', path: '/dashboard', icon: <MdDashboard /> },
    { name: 'Requests', path: '/dashboard/requests', icon: <MdPendingActions /> },
    { name: 'Passes', path: '/dashboard/passes', icon: <MdConfirmationNumber /> },
    { name: 'Clients', path: '/dashboard/clients', icon: <MdPeople /> },
    { name: 'Security Guards', path: '/dashboard/guards', icon: <MdSecurity /> },
    { name: 'Profile', path: '/dashboard/profile', icon: <MdSettings /> },
  ];

  const adminName = currentUser?.name || 'Administrator';
  const getInitials = (name) => {
    return (name || 'Admin')
      .split(' ')
      .map(n => n[0])
      .join('')
      .toUpperCase()
      .substring(0, 2);
  };

  return (
    <aside className={`sidebar glass-panel ${isCollapsed ? 'collapsed' : ''}`}>
      <div className="sidebar-brand">
        <img src="/src/assets/portpass_logo.jpg" alt="PortPass Logo" className="logo-icon" style={{ width: '40px', height: '40px', objectFit: 'contain', borderRadius: '4px' }} onError={(e) => { e.target.style.display = 'none'; }} />
        {!isCollapsed && <span className="logo-text">PortPass</span>}
      </div>

      <nav className="sidebar-nav">
        {navItems.map((item) => (
          <NavLink
            key={item.name}
            to={item.path}
            end={item.path === '/dashboard'}
            className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
          >
            <span className="icon">{item.icon}</span>
            {!isCollapsed && <span className="label">{item.name}</span>}
          </NavLink>
        ))}
      </nav>
      
      <div className="sidebar-footer" style={{ padding: '1.5rem', borderTop: '1px solid rgba(255,255,255,0.05)', display: 'flex', alignItems: 'center', gap: '1rem', background: 'rgba(0,0,0,0.2)', marginTop: 'auto' }}>
        <div style={{ background: '#0284c7', color: 'white', width: '40px', height: '40px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold' }}>
          {getInitials(adminName)}
        </div>
        {!isCollapsed && (
          <div style={{ overflow: 'hidden' }}>
            <p style={{ margin: 0, fontWeight: 'bold', fontSize: '0.9rem', color: '#e2e8f0', whiteSpace: 'nowrap', textOverflow: 'ellipsis', overflow: 'hidden' }}>{adminName}</p>
            <p style={{ margin: 0, fontSize: '0.75rem', color: '#94a3b8' }}>Super Administrator</p>
          </div>
        )}
      </div>
    </aside>
  );
};

export default Sidebar;
