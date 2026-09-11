import React, { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  FiGrid,
  FiClock,
  FiFileText,
  FiUsers,
  FiUser,
  FiLogOut,
  FiMoon,
  FiSun,
  FiMenu,
  FiX,
  FiBell,
  FiSearch,
  FiShield,
  FiCalendar
} from 'react-icons/fi';
import BrandLogo from '../../components/BrandLogo/BrandLogo';
import { usePasses } from '../../context/PassContext';
import './AdminLayout.scss';

const AdminLayout = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const { stats, adminProfile, darkMode, toggleDarkMode } = usePasses();
  const navigate = useNavigate();

  const formattedDate = new Date().toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });

  const handleLogout = () => {
    navigate('/login');
  };

  return (
    <div className="ppms-admin-layout">
      {/* Mobile Backdrop */}
      {sidebarOpen && (
        <div className="sidebar-backdrop" onClick={() => setSidebarOpen(false)}></div>
      )}

      {/* Admin Sidebar */}
      <aside className={`admin-sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="sidebar-header">
          <BrandLogo size="md" variant="white" to="/admin/dashboard" />
          <button
            className="sidebar-close-btn"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
          >
            <FiX />
          </button>
        </div>

        <div className="sidebar-section-title">PORT ADMINISTRATION</div>

        <nav className="sidebar-nav">
          <NavLink
            to="/admin/dashboard"
            className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
            onClick={() => setSidebarOpen(false)}
          >
            <FiGrid className="nav-icon" />
            <span className="nav-label">Dashboard</span>
          </NavLink>

          <NavLink
            to="/admin/pending-requests"
            className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
            onClick={() => setSidebarOpen(false)}
          >
            <FiClock className="nav-icon" />
            <span className="nav-label">Pending Requests</span>
            {stats.pendingRequests > 0 && (
              <span className="nav-badge pending">{stats.pendingRequests}</span>
            )}
          </NavLink>

          <NavLink
            to="/admin/passes"
            className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
            onClick={() => setSidebarOpen(false)}
          >
            <FiFileText className="nav-icon" />
            <span className="nav-label">Passes</span>
            <span className="nav-badge">{stats.totalPasses}</span>
          </NavLink>

          <NavLink
            to="/admin/clients"
            className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
            onClick={() => setSidebarOpen(false)}
          >
            <FiUsers className="nav-icon" />
            <span className="nav-label">Clients</span>
          </NavLink>

          <NavLink
            to="/admin/profile"
            className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
            onClick={() => setSidebarOpen(false)}
          >
            <FiUser className="nav-icon" />
            <span className="nav-label">Profile</span>
          </NavLink>
        </nav>

        {/* Guard Terminal Switch Quick Link */}
        <div className="guard-switch-box">
          <div className="switch-tag">
            <FiShield className="icon" /> Switch Terminal
          </div>
          <p>Test Guard check-in/out verification terminal:</p>
          <button
            type="button"
            className="switch-btn"
            onClick={() => navigate('/guard/check-pass')}
          >
            Go to Guard Gate
          </button>
        </div>

        <div className="sidebar-footer">
          <button type="button" className="logout-btn" onClick={handleLogout}>
            <FiLogOut className="nav-icon" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="admin-main">
        {/* Top Navigation Bar */}
        <header className="admin-topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="menu-toggle-btn"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open sidebar"
            >
              <FiMenu />
            </button>
            <div className="system-tag">
              <span className="brand-title">PPMS</span>
              <span className="tag-pill">Port Pass Management System</span>
            </div>
          </div>

          <div className="topbar-right">
            {/* Current Date Display */}
            <div className="date-indicator">
              <FiCalendar className="cal-icon" />
              <span>{formattedDate}</span>
            </div>

            {/* Dark Mode Toggle */}
            <button
              type="button"
              className="icon-action-btn"
              onClick={toggleDarkMode}
              title={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              aria-label="Toggle Theme"
            >
              {darkMode ? <FiSun /> : <FiMoon />}
            </button>

            {/* Notifications */}
            <div className="notification-wrapper">
              <button
                type="button"
                className="icon-action-btn notification-btn"
                onClick={() => setShowNotifications(!showNotifications)}
                aria-label="Notifications"
              >
                <FiBell />
                {stats.pendingRequests > 0 && <span className="unread-dot"></span>}
              </button>

              {showNotifications && (
                <div className="notifications-dropdown">
                  <div className="dropdown-header">
                    <h4>Notifications</h4>
                    <span className="badge">{stats.pendingRequests} new</span>
                  </div>
                  <div className="dropdown-body">
                    {stats.pendingRequests > 0 ? (
                      <div
                        className="notif-item highlight"
                        onClick={() => {
                          setShowNotifications(false);
                          navigate('/admin/pending-requests');
                        }}
                      >
                        <FiClock className="notif-icon" />
                        <div>
                          <strong>{stats.pendingRequests} Pending Pass Requests</strong>
                          <p>Awaiting security screening and approval</p>
                        </div>
                      </div>
                    ) : (
                      <div className="empty-notif">No new pending notifications</div>
                    )}
                    <div
                      className="notif-item"
                      onClick={() => {
                        setShowNotifications(false);
                        navigate('/admin/passes');
                      }}
                    >
                      <FiShield className="notif-icon" />
                      <div>
                        <strong>{stats.activeInside} Active Passes on Port</strong>
                        <p>Gate A North checkpoint operating nominally</p>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Admin Avatar */}
            <div
              className="user-profile-summary"
              onClick={() => navigate('/admin/profile')}
              title="View Admin Profile"
            >
              <div className="avatar-wrap">
                <span className="avatar-initials">AS</span>
                <span className="status-indicator online"></span>
              </div>
              <div className="user-details">
                <span className="user-name">{adminProfile.name}</span>
                <span className="user-role">Administrator</span>
              </div>
            </div>
          </div>
        </header>

        {/* Page Outlet */}
        <main className="admin-page-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default AdminLayout;
