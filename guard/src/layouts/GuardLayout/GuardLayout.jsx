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

  const { logout } = usePasses();
  const navigate = useNavigate();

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
              to="/reports"
              className={({ isActive }) => `nav-link-item ${isActive ? 'active' : ''}`}
              onClick={() => setIsSidebarOpen(false)}
              title="Reports"
            >
              <FiFileText className="nav-icon" />
              <span className="nav-text">Reports</span>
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
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default GuardLayout;
