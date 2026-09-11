import React, { useState, useEffect } from 'react';
import Logo from './Logo';

export default function Navbar() {
  const [isCollapsed, setIsCollapsed] = useState(true);
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  useEffect(() => {
    const status = localStorage.getItem("portpassLoggedIn");
    setIsLoggedIn(status === "true");
  }, []);

  const handleLogout = (e) => {
    e.preventDefault();
    localStorage.removeItem("portpassLoggedIn");
    window.location.href = "/login";
  };

  const toggleCollapse = () => {
    setIsCollapsed(!isCollapsed);
  };

  const currentPath = window.location.pathname;

  return (
    <nav className="navbar navbar-expand-lg navbar-dark navbar-custom">
      <div className="container">
        <a className="navbar-brand text-decoration-none" href="/about">
          <Logo width={40} height={40} showText={true} textClass="text-white" />
        </a>
        
        <button
          className="navbar-toggler"
          type="button"
          onClick={toggleCollapse}
          aria-controls="navbarNav"
          aria-expanded={!isCollapsed}
          aria-label="Toggle navigation"
        >
          <span className="navbar-toggler-icon"></span>
        </button>

        <div className={`collapse navbar-collapse ${!isCollapsed ? 'show' : ''}`} id="navbarNav">
          <ul className="navbar-nav ms-auto align-items-lg-center mt-3 mt-lg-0">
            <li className="nav-item">
              <a 
                className={`nav-link ${currentPath === '/about' || currentPath === '/' ? 'active text-cyan' : ''}`} 
                href="/about"
              >
                {/* Info Icon SVG */}
                <svg width="18" height="18" fill="currentColor" className="bi bi-info-circle me-1.5" viewBox="0 0 16 16" style={{ verticalAlign: '-3px' }}>
                  <path d="M8 15A7 7 0 1 1 8 1a7 7 0 0 1 0 14zm0 1A8 8 0 1 0 8 0a8 8 0 0 0 0 16z"/>
                  <path d="m8.93 6.588-2.29.287-.082.38.45.083c.294.07.352.176.288.469l-.738 3.468c-.194.897.105 1.319.808 1.319.545 0 1.178-.252 1.465-.598l.088-.416c-.2.176-.492.246-.686.246-.275 0-.375-.193-.304-.533L8.93 6.588zM8 5.5a1 1 0 1 1 0-2 1 1 0 0 1 0 2z"/>
                </svg>
                About Us
              </a>
            </li>

            {!isLoggedIn ? (
              <>
                <li className="nav-item ms-lg-2">
                  <a 
                    className={`nav-link ${currentPath === '/login' ? 'active text-cyan' : ''}`} 
                    href="/login"
                  >
                    {/* Log In Icon SVG */}
                    <svg width="18" height="18" fill="currentColor" className="bi bi-box-arrow-in-right me-1.5" viewBox="0 0 16 16" style={{ verticalAlign: '-3px' }}>
                      <path fillRule="evenodd" d="M6 3.5a.5.5 0 0 1 .5-.5h8a.5.5 0 0 1 .5.5v9a.5.5 0 0 1-.5.5h-8a.5.5 0 0 1-.5-.5v-2a.5.5 0 0 0-1 0v2A1.5 1.5 0 0 0 6.5 14h8a1.5 1.5 0 0 0 1.5-1.5v-9A1.5 1.5 0 0 0 14.5 2h-8A1.5 1.5 0 0 0 5 3.5v2a.5.5 0 0 0 1 0v-2z"/>
                      <path fillRule="evenodd" d="M11.854 8.354a.5.5 0 0 0 0-.708l-3-3a.5.5 0 1 0-.708.708L10.293 7.5H1.5a.5.5 0 0 0 0 1h8.793l-2.147 2.146a.5.5 0 0 0 .708.708l3-3z"/>
                    </svg>
                    Login
                  </a>
                </li>
                <li className="nav-item ms-lg-2">
                  <a 
                    className="btn btn-cyan px-4 py-2 mt-2 mt-lg-0 text-white d-inline-flex align-items-center" 
                    href="/register"
                  >
                    {/* Register Icon SVG */}
                    <svg width="18" height="18" fill="currentColor" className="bi bi-person-plus me-1.5" viewBox="0 0 16 16" style={{ verticalAlign: '-1px' }}>
                      <path d="M6 8a3 3 0 1 0 0-6 3 3 0 0 0 0 6zm2-3a2 2 0 1 1-4 0 2 2 0 0 1 4 0zm4 8c0 1-1 1-1 1H1s-1 0-1-1 1-4 6-4 6 3 6 4zm-1-.004c-.001-.246-.154-.986-.832-1.664C9.516 10.68 8.289 10 6 10c-2.29 0-3.516.68-4.168 1.332-.678.678-.83 1.418-.832 1.664h10z"/>
                      <path fillRule="evenodd" d="M13.5 5a.5.5 0 0 1 .5.5V7h1.5a.5.5 0 0 1 0 1H14v1.5a.5.5 0 0 1-1 0V8h-1.5a.5.5 0 0 1 0-1H13V5.5a.5.5 0 0 1 .5-.5z"/>
                    </svg>
                    Register
                  </a>
                </li>
              </>
            ) : (
              <>
                <li className="nav-item">
                  <a 
                    className={`nav-link ${currentPath === '/dashboard' ? 'active text-cyan' : ''}`} 
                    href="/dashboard"
                  >
                    {/* Dashboard icon */}
                    <svg width="18" height="18" fill="currentColor" className="bi bi-speedometer2 me-1.5" viewBox="0 0 16 16" style={{ verticalAlign: '-3px' }}>
                      <path d="M8 4a.5.5 0 0 1 .5.5V6a.5.5 0 0 1-1 0V4.5A.5.5 0 0 1 8 4zM3.732 5.732a.5.5 0 0 1 .707 0l.915.914a.5.5 0 1 1-.708.708l-.914-.915a.5.5 0 0 1 0-.707zM2 10a.5.5 0 0 1 .5-.5h1.586a.5.5 0 0 1 0 1H2.5A.5.5 0 0 1 2 10zm9.5 0a.5.5 0 0 1 .5-.5h1.5a.5.5 0 0 1 0 1H12a.5.5 0 0 1-.5-.5zm-7-2.5a.5.5 0 0 1 .5-.5h7a.5.5 0 0 1 0 1h-7a.5.5 0 0 1-.5-.5z"/>
                      <path d="M5.002 11a7 7 0 1 1 5.996 0A.5.5 0 0 1 10.5 11H5.5a.5.5 0 0 1-.498-.5z"/>
                    </svg>
                    Dashboard
                  </a>
                </li>
                <li className="nav-item ms-lg-2">
                  <button
                    onClick={handleLogout}
                    className="btn btn-outline-cyan px-4 py-2 mt-2 mt-lg-0 d-inline-flex align-items-center w-100"
                  >
                    {/* Logout icon */}
                    <svg width="18" height="18" fill="currentColor" className="bi bi-box-arrow-right me-1.5" viewBox="0 0 16 16" style={{ verticalAlign: '-3px' }}>
                      <path fillRule="evenodd" d="M10 12.5a.5.5 0 0 1-.5.5h-8a.5.5 0 0 1-.5-.5v-9a.5.5 0 0 1 .5-.5h8a.5.5 0 0 1 .5.5v2a.5.5 0 0 0 1 0v-2A1.5 1.5 0 0 0 9.5 2h-8A1.5 1.5 0 0 0 0 3.5v9A1.5 1.5 0 0 0 1.5 14h8a1.5 1.5 0 0 0 1.5-1.5v-2a.5.5 0 0 0-1 0v2z"/>
                      <path fillRule="evenodd" d="M15.854 8.354a.5.5 0 0 0 0-.708l-3-3a.5.5 0 0 0-.708.708L14.293 7.5H5.5a.5.5 0 0 0 0 1h8.793l-2.147 2.146a.5.5 0 0 0 .708.708l3-3z"/>
                    </svg>
                    Logout
                  </button>
                </li>
              </>
            )}
          </ul>
        </div>
      </div>
    </nav>
  );
}
