import React, { useState } from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import {
  FiHome,
  FiUser,
  FiFileText,
  FiHelpCircle,
  FiLogOut,
  FiMenu,
  FiX,
  FiLock,
  FiUnlock
} from 'react-icons/fi';
import BrandLogo from '../../components/BrandLogo/BrandLogo';
import { usePasses } from '../../context/PassContext';
import './GuardLayout.scss';

const GuardLayout = () => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false); // Mobile drawer
  const [isHovered, setIsHovered] = useState(false);
  const [isPinned, setIsPinned] = useState(() => {
    try {
      return localStorage.getItem('portpass_sidebar_pinned') === 'true';
    } catch {
      return false; // Default: smooth auto-hover mode (not stuck!)
    }
  });

  const {
    logout,
    guardProfile,
    guardRoster,
    switchGuardAccount,
    currentUser,
    loading
  } = usePasses();
  const navigate = useNavigate();

  const handleQuickSwitchGuard = async (e) => {
    const targetEmail = e.target.value;
    if (!targetEmail || targetEmail === (currentUser?.email || guardProfile?.email)) return;
    await switchGuardAccount(targetEmail);
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const togglePin = () => {
    setIsPinned((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('portpass_sidebar_pinned', String(next));
      } catch (e) {
        console.warn(e);
      }
      return next;
    });
  };

  // Expanded if pinned OR if currently hovering over it
  const isExpanded = isPinned || isHovered;

  return (
    <div
      className={`ppms-guard-layout ${
        isPinned ? 'sidebar-pinned' : 'sidebar-hover-mode'
      }`}
    >
      {/* Mobile Backdrop */}
      {isSidebarOpen && (
        <div className="guard-backdrop" onClick={() => setIsSidebarOpen(false)}></div>
      )}

      {/* Smooth Hover-Activated Slidebar (Never Stuck!) */}
      <aside
        className={`guard-sidebar ${isSidebarOpen ? 'open' : ''} ${
          isExpanded ? 'expanded' : 'compact'
        } ${isPinned ? 'is-pinned' : ''}`}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
      >
        <div className="sidebar-top-block">
          {/* Header with Logo and Optional Pin Toggle */}
          <div className="sidebar-header">
            <BrandLogo
              size={isExpanded ? 'md' : 'sm'}
              variant="sidebar"
              stacked={isExpanded}
              showText={isExpanded}
              to="/dashboard"
            />

            {/* Pin/Unpin Toggle Button (Visible when hovered/expanded on desktop) */}
            <button
              type="button"
              className={`sidebar-pin-toggle ${isPinned ? 'pinned' : ''}`}
              onClick={togglePin}
              title={
                isPinned
                  ? 'Unpin Sidebar (Enable Auto-Hover Slide)'
                  : 'Pin Sidebar (Keep Always Open)'
              }
              aria-label="Toggle pin sidebar"
            >
              {isPinned ? <FiLock /> : <FiUnlock />}
            </button>

            {/* Mobile Close Button */}
            <button
              type="button"
              className="sidebar-close-btn"
              onClick={() => setIsSidebarOpen(false)}
              aria-label="Close menu"
            >
              <FiX />
            </button>
          </div>

          {/* Navigation Menu matching media_1788429187234.jpg */}
          <nav className="guard-nav-menu">
            <NavLink
              to="/dashboard"
              className={({ isActive }) => `nav-link-item ${isActive ? 'active' : ''}`}
              onClick={() => setIsSidebarOpen(false)}
              title="Dashboard"
            >
              <FiHome className="nav-icon" />
              <span className="nav-text">Dashboard</span>
            </NavLink>

            <NavLink
              to="/profile"
              className={({ isActive }) => `nav-link-item ${isActive ? 'active' : ''}`}
              onClick={() => setIsSidebarOpen(false)}
              title="Profile"
            >
              <FiUser className="nav-icon" />
              <span className="nav-text">Profile</span>
            </NavLink>

            <NavLink
              to="/help"
              className={({ isActive }) => `nav-link-item ${isActive ? 'active' : ''}`}
              onClick={() => setIsSidebarOpen(false)}
              title="Help"
            >
              <FiHelpCircle className="nav-icon" />
              <span className="nav-text">Help</span>
            </NavLink>
          </nav>
        </div>

        {/* Bottom Red Logout Button matching media_1788429187234.jpg */}
        <div className="sidebar-bottom-block">
          <button
            type="button"
            className="red-logout-btn"
            onClick={handleLogout}
            title="Logout Guard Station"
          >
            <FiLogOut className="logout-icon" />
            <span className="logout-text">Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area - Stable, smoothly aligned, never shifts or gets stuck */}
      <div className={`guard-main-wrapper ${isPinned ? 'offset-pinned' : 'offset-compact'}`}>
        <header className="mobile-header-bar">
          <button
            type="button"
            className="menu-toggle-btn"
            onClick={() => setIsSidebarOpen(true)}
            aria-label="Open sidebar"
          >
            <FiMenu />
          </button>
          <span className="mobile-title">PORTPASS</span>
        </header>

        <main className="guard-content-body">
          {/* Active Station & Multi-Gate Guard Switcher Bar */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '12px',
              background: '#ffffff',
              border: '1px solid #e2e8f0',
              borderRadius: '10px',
              padding: '10px 16px',
              marginBottom: '18px',
              boxShadow: '0 1px 2px rgba(0, 0, 0, 0.04)'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
              <span
                style={{
                  background: '#0284c7',
                  color: '#ffffff',
                  fontWeight: 700,
                  fontSize: '0.76rem',
                  padding: '4px 10px',
                  borderRadius: '9999px'
                }}
              >
                GATE {guardProfile?.gateLetter || 'A'}
              </span>
              <span style={{ fontWeight: 700, color: '#0f172a', fontSize: '0.92rem' }}>
                {guardProfile?.name || 'Security Guard'}
              </span>
              <span style={{ color: '#64748b', fontSize: '0.82rem' }}>
                ({guardProfile?.badgeNumber || 'PP-SEC-101'}) • {guardProfile?.assignedGate || 'Gate A - North Terminal'}
              </span>
            </div>

            {Array.isArray(guardRoster) && guardRoster.length > 0 && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <label
                  htmlFor="guard-station-switcher"
                  style={{ fontSize: '0.8rem', fontWeight: 600, color: '#475569' }}
                >
                  Switch Guard:
                </label>
                <select
                  id="guard-station-switcher"
                  value={currentUser?.email || guardProfile?.email || ''}
                  onChange={handleQuickSwitchGuard}
                  disabled={loading}
                  style={{
                    padding: '6px 10px',
                    borderRadius: '6px',
                    border: '1px solid #cbd5e1',
                    background: '#f8fafc',
                    fontSize: '0.84rem',
                    color: '#0f172a',
                    fontWeight: 500,
                    cursor: 'pointer'
                  }}
                >
                  {guardRoster.map((g) => {
                    const gGate =
                      g.assignedGateName ||
                      (g.assignedGate && g.assignedGate.name) ||
                      'Unassigned';
                    return (
                      <option key={g._id || g.email} value={g.email}>
                        {g.name} — {gGate} ({g.badgeNumber})
                      </option>
                    );
                  })}
                </select>
              </div>
            )}
          </div>
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default GuardLayout;
