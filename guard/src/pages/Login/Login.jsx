import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { FiEye, FiEyeOff, FiAlertTriangle, FiShield } from 'react-icons/fi';
import BrandLogo from '../../components/BrandLogo/BrandLogo';
import { usePasses } from '../../context/PassContext';
import './Login.scss';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const { login } = usePasses();
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setErrorMessage('');

    const targetEmail = (email || '').trim();
    const targetPassword = (password || '').trim();

    if (!targetEmail || !targetPassword) {
      setErrorMessage('Please enter both email and password.');
      return;
    }

    setIsLoading(true);

    try {
      const result = await login(targetEmail, targetPassword);
      setIsLoading(false);

      if (result.success) {
        navigate('/dashboard');
      } else {
        setErrorMessage(result.message || 'Login verification failed.');
      }
    } catch (err) {
      setIsLoading(false);
      setErrorMessage(err.message || 'An unexpected error occurred during login.');
    }
  };

  const handleFillDemo = (demoEmail, demoPass) => {
    setEmail(demoEmail);
    setPassword(demoPass);
    setErrorMessage('');
  };

  return (
    <div className="ppms-official-login-page">
      {/* Left Side: Vibrant Teal-Blue Maritime Panel */}
      <div className="login-left-banner">
        <div className="top-mini-logo">
          <BrandLogo size="sm" variant="white" showText to="/" />
        </div>

        <div className="center-branding-wrap">
          <div className="giant-shield-glow">
            <div className="shield-card-inner">
              <svg
                viewBox="0 0 100 110"
                className="giant-shield-svg"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M 22 28 C 30 14, 70 14, 78 28"
                  stroke="#93C5FD"
                  strokeWidth="5"
                  strokeLinecap="round"
                />
                <path
                  d="M 50 10 C 24 16, 16 35, 16 55 C 16 78, 38 96, 50 102 C 62 96, 84 78, 84 55 C 84 35, 76 16, 50 10 Z"
                  fill="#0B2545"
                  stroke="#38BDF8"
                  strokeWidth="6"
                  strokeLinejoin="round"
                />
                <path
                  d="M 28 35 L 50 20 L 72 35"
                  stroke="#38BDF8"
                  strokeWidth="4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path d="M 50 20 L 50 48 M 68 28 L 68 45" stroke="#38BDF8" strokeWidth="3.5" />
                <line x1="28" y1="35" x2="28" y2="52" stroke="#38BDF8" strokeWidth="3.5" />
                <rect
                  x="40"
                  y="30"
                  width="20"
                  height="24"
                  rx="3"
                  fill="#CBD5E1"
                  stroke="#38BDF8"
                  strokeWidth="2.5"
                />
                <circle cx="50" cy="38" r="3.5" fill="#0B2545" />
                <path d="M 46 45 H 54 M 47 48 H 53" stroke="#0B2545" strokeWidth="2" strokeLinecap="round" />
                <rect x="36" y="47" width="11" height="5" fill="#0284C7" />
                <rect x="49" y="47" width="11" height="5" fill="#0284C7" />
                <rect x="36" y="53" width="11" height="5" fill="#0369A1" />
                <rect x="49" y="53" width="11" height="5" fill="#0369A1" />
                <path
                  d="M 18 54 C 20 66, 32 72, 50 72 C 68 72, 80 66, 82 54 C 74 61, 62 64, 50 64 C 38 64, 26 61, 18 54 Z"
                  fill="#0284C7"
                />
                <circle cx="73" cy="58" r="2.2" fill="#FFFFFF" />
                <path
                  d="M 28 66 C 36 84, 50 92, 50 92 C 50 92, 64 84, 72 66 C 63 71, 56 73, 50 73 C 44 73, 37 71, 28 66 Z"
                  fill="#38BDF8"
                />
              </svg>
            </div>
          </div>

          <h1 className="brand-logo-text">PortPass</h1>

          <div className="security-title-block">
            <h2>Port Pass Security System</h2>
            <p>
              Automated gate pass verification, digital visitor check-ins, and security authorization portal.
            </p>
          </div>
        </div>

        <div className="bottom-copyright">
          <p>© 2026 PortPass Authority. All rights reserved.</p>
        </div>
      </div>

      {/* Right Side: Soft Blue Canvas with White Login Card */}
      <div className="login-right-canvas">
        <div className="login-white-card">
          <div className="card-top-title">
            <h2>Login</h2>
            <p>Enter credentials to access portal</p>
          </div>

          {/* Security Alert if invalid credentials */}
          {errorMessage && (
            <div className="security-error-banner">
              <FiAlertTriangle className="warn-icon" />
              <span>{errorMessage}</span>
            </div>
          )}

          <form onSubmit={handleLogin} className="login-input-form">
            <div className="field-block">
              <label>Username / Email</label>
              <input
                type="text"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Username or Email (e.g. guard, guard.arjun@portpass.port)"
                autoComplete="username"
              />
            </div>

            <div className="field-block">
              <label>Password</label>
              <div className="password-wrap">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  className="eye-btn"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label="Toggle password"
                >
                  {showPassword ? <FiEyeOff /> : <FiEye />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="solid-login-btn"
              disabled={isLoading}
            >
              {isLoading ? 'Verifying Security Clearance...' : 'Login'}
            </button>
          </form>

          {/* Quick Demo Guard Helper across All 4 Port Gates */}
          <div className="authorized-guard-chips">
            <span className="chips-label">
              <FiShield /> Quick Access — All Gate Guards:
            </span>
            <div className="chips-list">
              <button
                type="button"
                className="guard-chip"
                onClick={() => handleFillDemo('guard.arjun@portpass.port', 'Guard123!')}
                title="Login as Gate A Officer Arjun"
              >
                Gate A • Officer Arjun
              </button>
              <button
                type="button"
                className="guard-chip"
                onClick={() => handleFillDemo('davis.security@portpass.port', 'Guard123!')}
                title="Login as Gate B Officer Davis"
              >
                Gate B • Officer Davis
              </button>
              <button
                type="button"
                className="guard-chip"
                onClick={() => handleFillDemo('rajesh.patel@portpass.port', 'Guard123!')}
                title="Login as Gate C Officer Rajesh Patel"
              >
                Gate C • Officer Rajesh
              </button>
              <button
                type="button"
                className="guard-chip"
                onClick={() => handleFillDemo('vikram.singh@portpass.port', 'Guard123!')}
                title="Login as Gate D Officer Vikram Singh"
              >
                Gate D • Officer Vikram
              </button>
              <button
                type="button"
                className="guard-chip"
                onClick={() => handleFillDemo('guard@portpass.port', 'Guard123!')}
                title="Login as Security Guard Alias"
              >
                Alias • guard@portpass.port
              </button>
            </div>
          </div>

          <div className="card-bottom-link" style={{ display: 'flex', justifyContent: 'center', gap: '16px', flexWrap: 'wrap' }}>
            <Link to="/guard-register" className="register-redirect">
              Register New Guard
            </Link>
            <span style={{ color: '#cbd5e1' }}>|</span>
            <Link to="/register" className="register-redirect">
              Register as Visitor
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
