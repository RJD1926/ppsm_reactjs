import React from 'react';
import { Navigate } from 'react-router-dom';
import { usePasses } from '../../context/PassContext';

const ProtectedRoute = ({ children, requireGuard = false }) => {
  const { currentUser, authChecking } = usePasses();

  // If still checking session, show a clean loading indicator
  if (authChecking) {
    return (
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: '100vh',
        background: '#f8fafc',
        color: '#0f172a',
        fontFamily: 'sans-serif'
      }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{
            width: '40px',
            height: '40px',
            border: '3px solid #cbd5e1',
            borderTopColor: '#0284c7',
            borderRadius: '50%',
            animation: 'spin 1s linear infinite',
            margin: '0 auto 16px'
          }} />
          <p style={{ margin: 0, fontWeight: 500, color: '#64748b' }}>Verifying Port Clearance Session...</p>
          <style>{`@keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }`}</style>
        </div>
      </div>
    );
  }

  // Not authenticated
  if (!currentUser) {
    return <Navigate to="/login" replace />;
  }

  // Role check: if requireGuard is true, role must be 'guard' or 'admin'
  if (requireGuard && currentUser.role !== 'guard' && currentUser.role !== 'admin') {
    return <Navigate to="/login" replace />;
  }

  return children;
};

export default ProtectedRoute;
