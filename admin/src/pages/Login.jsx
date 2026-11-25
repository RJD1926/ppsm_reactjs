import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Button from '../components/Button/Button';
import './Login.scss';

const Login = () => {
  const navigate = useNavigate();
  const { login } = useAuth();

  const [formData, setFormData] = useState({ username: '', password: '' });
  const [activeRole, setActiveRole] = useState('Admin'); // 'Admin', 'Client', 'Guard'
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const roles = [
    { id: 'Admin', label: 'Admin', defaultEmail: 'admin@portpass.port', defaultPassword: 'Admin123!' },
    { id: 'Client', label: 'Client', defaultEmail: 'smit@gmail.com', defaultPassword: 'password123' },
    { id: 'Guard', label: 'Guard', defaultEmail: 'guard.arjun@portpass.port', defaultPassword: 'Guard123!' }
  ];

  const handleRoleSelect = (role) => {
    setActiveRole(role.id);
    setErrorMessage('');
    if (role.defaultEmail) {
      setFormData({ username: role.defaultEmail, password: role.defaultPassword || 'password123' });
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setErrorMessage('');

    const email = (formData.username || '').trim();
    const password = (formData.password || '').trim();

    if (!email || !password) {
      setErrorMessage('Please enter both username/email and password.');
      return;
    }

    setIsLoading(true);

    try {
      const result = await login(email, password);
      setIsLoading(false);

      if (result.success) {
        navigate('/dashboard');
      } else {
        setErrorMessage(result.message || 'Login failed. Please verify your credentials.');
      }
    } catch (err) {
      setIsLoading(false);
      setErrorMessage(err.message || 'An unexpected error occurred during login.');
    }
  };

  return (
    <div className="login-page">
      <div className="login-split image-section">
        <motion.div 
          className="brand-intro"
          initial={{ opacity: 0, x: -50 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.8 }}
        >
          <h1>PortPass</h1>
          <p>Enterprise Access Management</p>
        </motion.div>
      </div>

      <div className="login-split form-section">
        <motion.div 
          className="login-glass-card"
          initial={{ opacity: 0, y: 50 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
        >
          <h2>Login</h2>
          <p className="subtitle">Enter credentials to access portal</p>
          
          <div className="role-toggle">
            {roles.map((role) => (
              <button 
                key={role.id}
                type="button"
                className={`role-btn ${activeRole === role.id ? 'active' : ''}`}
                onClick={() => handleRoleSelect(role)}
              >
                {role.label}
              </button>
            ))}
          </div>

          {activeRole === 'Guard' && (
            <div style={{
              background: '#eff6ff',
              border: '1px solid #bfdbfe',
              color: '#1e40af',
              borderRadius: '8px',
              padding: '0.75rem 1rem',
              marginBottom: '1rem',
              fontSize: '0.85rem'
            }}>
              <strong>Security Guard Portal:</strong> Guards should log in at{' '}
              <a href="http://localhost:5173/login" style={{ color: '#0284c7', fontWeight: 600, textDecoration: 'underline' }}>
                http://localhost:5173
              </a>.
            </div>
          )}

          {activeRole === 'Client' && (
            <div style={{
              background: '#f0fdf4',
              border: '1px solid #bbf7d0',
              color: '#166534',
              borderRadius: '8px',
              padding: '0.75rem 1rem',
              marginBottom: '1rem',
              fontSize: '0.85rem'
            }}>
              <strong>Visitor Portal:</strong> Visitors and contractors log in at{' '}
              <a href="http://localhost:3000/login" style={{ color: '#16a34a', fontWeight: 600, textDecoration: 'underline' }}>
                http://localhost:3000
              </a>.
            </div>
          )}

          {activeRole === 'Admin' && (
            <div style={{
              background: '#f8fafc',
              border: '1px solid #e2e8f0',
              color: '#475569',
              borderRadius: '8px',
              padding: '0.5rem 0.75rem',
              marginBottom: '1rem',
              fontSize: '0.82rem',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center'
            }}>
              <span>Default Admin: <strong>admin@portpass.port</strong></span>
              <button
                type="button"
                onClick={() => setFormData({ username: 'admin@portpass.port', password: 'Admin123!' })}
                style={{
                  background: '#0B3C5D',
                  color: 'white',
                  border: 'none',
                  borderRadius: '4px',
                  padding: '2px 8px',
                  fontSize: '0.75rem',
                  cursor: 'pointer'
                }}
              >
                Auto-fill
              </button>
            </div>
          )}

          {errorMessage && (
            <div style={{
              background: '#fee2e2',
              color: '#b91c1c',
              border: '1px solid #f87171',
              padding: '0.75rem 1rem',
              borderRadius: '8px',
              marginBottom: '1.25rem',
              fontSize: '0.9rem',
              fontWeight: 500
            }}>
              {errorMessage}
            </div>
          )}

          <form onSubmit={handleLogin}>
            <div className="input-group">
              <label>Username / Email</label>
              <input 
                type="text" 
                placeholder="admin@portpass.port" 
                value={formData.username}
                onChange={(e) => setFormData({...formData, username: e.target.value})}
                required
                autoComplete="email"
              />
            </div>
            
            <div className="input-group">
              <label>Password</label>
              <input 
                type="password" 
                placeholder="••••••••" 
                value={formData.password}
                onChange={(e) => setFormData({...formData, password: e.target.value})}
                required
                autoComplete="current-password"
              />
            </div>

            <Button type="submit" variant="primary" className="login-btn" disabled={isLoading}>
              {isLoading ? 'Verifying Clearance...' : 'Login'}
            </Button>
            
            <div className="form-footer">
              <a href="#forgot" onClick={(e) => e.preventDefault()} className="forgot-password">Forgot password?</a>
            </div>
          </form>
        </motion.div>
      </div>
    </div>
  );
};

export default Login;
