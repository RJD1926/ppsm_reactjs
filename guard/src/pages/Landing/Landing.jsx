import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  FiShield,
  FiCheckCircle,
  FiUsers,
  FiClock,
  FiArrowRight,
  FiKey,
  FiBarChart2,
  FiFileText,
  FiAnchor,
  FiCompass,
  FiMapPin,
  FiPhone,
  FiMail
} from 'react-icons/fi';
import BrandLogo from '../../components/BrandLogo/BrandLogo';
import Button from '../../components/Button/Button';
import './Landing.scss';

const Landing = () => {
  const navigate = useNavigate();

  const features = [
    {
      icon: FiShield,
      title: 'Secure Pass Management',
      desc: 'Encrypted digital gate permits with strict validity windows and anti-counterfeit codes.'
    },
    {
      icon: FiClock,
      title: 'Quick Approval Workflow',
      desc: 'Instant admin review triage with one-click approvals and reason-based rejections.'
    },
    {
      icon: FiUsers,
      title: 'Client Management',
      desc: 'Centralized directory for contractors, vessel crews, port agents, and safety inspectors.'
    },
    {
      icon: FiKey,
      title: 'Guard Verification',
      desc: 'High-speed gate checkpoint scanning with real-time biometric and manifest validation.'
    },
    {
      icon: FiCheckCircle,
      title: 'Check-In / Check-Out',
      desc: 'Timestamped tracking of active personnel currently inside high-security port berths.'
    },
    {
      icon: FiFileText,
      title: 'Pass History & Audit',
      desc: 'Complete immutable gate logs for maritime customs and harbor master compliance.'
    },
    {
      icon: FiBarChart2,
      title: 'Smart Analytics',
      desc: 'Live terminal traffic heatmaps, gate congestion monitoring, and pass issuance trends.'
    },
    {
      icon: FiAnchor,
      title: 'Maritime ISPS Ready',
      desc: 'Engineered specifically for International Ship and Port Facility Security compliance.'
    }
  ];

  const steps = [
    {
      step: '01',
      title: 'Client Registers & Requests',
      desc: 'Personnel submit visit clearance with company credentials and purpose of berth entry.'
    },
    {
      step: '02',
      title: 'Admin Reviews Manifest',
      desc: 'Port security administrators screen requests and grant time-stamped digital passes.'
    },
    {
      step: '03',
      title: 'Guard Verifies at Checkpoint',
      desc: 'Gate security validates the Pass ID or scans QR code for rapid safety authorization.'
    },
    {
      step: '04',
      title: 'Safe Check-In & Departure',
      desc: 'Real-time entry logged, active inside status maintained, and departure recorded.'
    }
  ];

  return (
    <div className="ppms-landing-page">
      {/* Modern Top Navbar */}
      <header className="landing-navbar">
        <div className="navbar-container">
          <BrandLogo size="md" variant="dark" to="/" />

          <nav className="nav-menu">
            <a href="#home" className="nav-link">Home</a>
            <a href="#about" className="nav-link">About</a>
            <a href="#features" className="nav-link">Features</a>
            <a href="#workflow" className="nav-link">Workflow</a>
            <a href="#contact" className="nav-link">Contact</a>
          </nav>

          <div className="navbar-actions">
            <Link to="/login" className="login-link">
              Login
            </Link>
            <Button
              variant="primary"
              size="sm"
              onClick={() => navigate('/register')}
            >
              Request Pass
            </Button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="landing-hero" id="home">
        <div className="hero-container">
          <div className="hero-content">
            <div className="hero-badge">
              <FiAnchor className="badge-icon" />
              <span>Smart Port Security & Logistics</span>
            </div>
            <h1 className="hero-title">
              Modern the Port Pass <br />
              <span className="gradient-text">Management System</span>
            </h1>
            <p className="hero-description">
              A futuristic custom maritime cargo pass and digital security platform providing agile gate access control, rapid approvals, and terminal clearance for global shipping logistics.
            </p>

            <div className="hero-cta-group">
              <Button
                variant="primary"
                size="lg"
                icon={FiArrowRight}
                iconPosition="right"
                onClick={() => navigate('/register')}
              >
                Request Client Pass
              </Button>
              <Button
                variant="outline"
                size="lg"
                icon={FiShield}
                onClick={() => navigate('/guard/check-pass')}
              >
                Guard Gate Terminal
              </Button>
            </div>

            <div className="hero-stats-strip">
              <div className="stat-item">
                <span className="stat-number">100%</span>
                <span className="stat-desc">Digital Ingress</span>
              </div>
              <div className="stat-divider"></div>
              <div className="stat-item">
                <span className="stat-number">&lt; 3s</span>
                <span className="stat-desc">Verification Speed</span>
              </div>
              <div className="stat-divider"></div>
              <div className="stat-item">
                <span className="stat-number">ISPS</span>
                <span className="stat-desc">Compliant Protocol</span>
              </div>
            </div>
          </div>

          {/* Hero Illustration Graphic matching user image */}
          <div className="hero-graphic">
            <div className="graphic-backdrop">
              <div className="ship-card-floating glass-panel">
                <div className="ship-card-header">
                  <div className="status-live">
                    <span className="dot"></span> Active Vessel Berth
                  </div>
                  <span className="vessel-tag">BERTH 04 - NORTH</span>
                </div>

                <div className="ship-svg-wrapper">
                  <svg viewBox="0 0 400 240" className="vessel-illustration" fill="none">
                    {/* Sky & Quayside Background */}
                    <rect width="400" height="240" fill="#E2E8F0" rx="12" opacity="0.2" />
                    {/* Ocean Water */}
                    <path d="M 0 160 Q 100 150 200 160 T 400 160 L 400 240 L 0 240 Z" fill="#0B3C5D" />
                    <path d="M 0 180 Q 120 170 240 180 T 400 180 L 400 240 L 0 240 Z" fill="#328CC1" opacity="0.6" />

                    {/* Harbor Quay Cranes (Isometric look) */}
                    <path d="M 270 50 L 320 150 M 340 50 L 320 150 M 270 50 L 380 50" stroke="#0B3C5D" strokeWidth="6" strokeLinecap="round" />
                    <line x1="285" y1="50" x2="310" y2="150" stroke="#328CC1" strokeWidth="3" />
                    <rect x="300" y="70" width="22" height="18" fill="#5BC0BE" rx="2" />

                    {/* Giant Container Ship Hull */}
                    <path d="M 30 140 L 250 140 L 220 190 L 60 190 Z" fill="#0B3C5D" />
                    <path d="M 250 140 L 280 145 L 245 185 L 220 190 Z" fill="#1B263B" />
                    <circle cx="265" cy="155" r="4" fill="#5BC0BE" />

                    {/* Stacks of Shipping Containers */}
                    <rect x="60" y="115" width="36" height="22" fill="#5BC0BE" stroke="#0B3C5D" strokeWidth="2" rx="2" />
                    <rect x="100" y="115" width="36" height="22" fill="#328CC1" stroke="#0B3C5D" strokeWidth="2" rx="2" />
                    <rect x="140" y="115" width="36" height="22" fill="#F59E0B" stroke="#0B3C5D" strokeWidth="2" rx="2" />
                    <rect x="80" y="90" width="36" height="22" fill="#328CC1" stroke="#0B3C5D" strokeWidth="2" rx="2" />
                    <rect x="120" y="90" width="36" height="22" fill="#5BC0BE" stroke="#0B3C5D" strokeWidth="2" rx="2" />

                    {/* Ship Bridge Tower */}
                    <rect x="40" y="85" width="24" height="52" fill="#CBD5E1" stroke="#0B3C5D" strokeWidth="2" rx="3" />
                    <rect x="44" y="92" width="16" height="8" fill="#0B3C5D" rx="1" />
                  </svg>
                </div>

                <div className="ship-card-footer">
                  <div className="client-stat">
                    <span className="num">3,822</span>
                    <span className="lbl">Verified Clients</span>
                  </div>
                  <div className="client-stat">
                    <span className="num">4,339</span>
                    <span className="lbl">Cleared Passes</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* System Introduction */}
      <section className="landing-intro" id="about">
        <div className="section-container">
          <div className="section-header text-center">
            <span className="section-subtitle">SMART PORT LOGISTICS</span>
            <h2 className="section-title">System Introduction</h2>
            <p className="section-desc">
              PPMS orchestrates high-throughput terminal gates with military-grade precision. By unifying client applications, administrative oversight, and guard verification into one synchronized platform, cargo turnaround accelerates while port security remains airtight.
            </p>
          </div>

          <div className="intro-grid">
            <div className="intro-card">
              <div className="icon-wrapper">
                <FiCompass />
              </div>
              <h3>Automated Clearance</h3>
              <p>Eliminate paper gate slips. Contractors and crew apply online, receiving instantly scannable digital passes.</p>
            </div>
            <div className="intro-card">
              <div className="icon-wrapper">
                <FiShield />
              </div>
              <h3>Real-Time Guard Interlock</h3>
              <p>Checkpoint officers verify identity, company safety clearance, and valid timeframes in milliseconds.</p>
            </div>
            <div className="intro-card">
              <div className="icon-wrapper">
                <FiBarChart2 />
              </div>
              <h3>Audit & Analytics</h3>
              <p>Full digital logs and exportable manifests give harbor masters continuous visibility across all terminal sectors.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="landing-features" id="features">
        <div className="section-container">
          <div className="section-header text-center">
            <span className="section-subtitle">ENTERPRISE CAPABILITIES</span>
            <h2 className="section-title">Engineered for Modern Ports</h2>
            <p className="section-desc">
              Comprehensive tools designed specifically for terminal administrators, gate security officers, and visiting maritime clients.
            </p>
          </div>

          <div className="features-grid">
            {features.map((feat, idx) => {
              const Icon = feat.icon;
              return (
                <div key={idx} className="feature-box">
                  <div className="feature-icon">
                    <Icon />
                  </div>
                  <h4 className="feature-title">{feat.title}</h4>
                  <p className="feature-desc">{feat.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Workflow Section */}
      <section className="landing-workflow" id="workflow">
        <div className="section-container">
          <div className="section-header text-center">
            <span className="section-subtitle">STREAMLINED ACCESS</span>
            <h2 className="section-title">How PPMS Works</h2>
            <p className="section-desc">
              A 4-step security pipeline from initial pass application to authorized gate exit.
            </p>
          </div>

          <div className="workflow-steps">
            {steps.map((s, idx) => (
              <div key={idx} className="step-card">
                <div className="step-num">{s.step}</div>
                <h4 className="step-title">{s.title}</h4>
                <p className="step-desc">{s.desc}</p>
                {idx < steps.length - 1 && <div className="step-arrow">→</div>}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Role Overview */}
      <section className="landing-roles">
        <div className="section-container">
          <div className="section-header text-center">
            <span className="section-subtitle">ROLE-BASED WORKSPACES</span>
            <h2 className="section-title">Tailored Port Experiences</h2>
          </div>

          <div className="roles-grid">
            <div className="role-card">
              <div className="role-badge">ADMINISTRATION</div>
              <h3>Admin Portal</h3>
              <p>Full control room for reviewing pending requests, issuing credentials, tracking traffic, and managing registered clients.</p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => navigate('/admin/dashboard')}
              >
                Explore Admin
              </Button>
            </div>

            <div className="role-card featured">
              <div className="role-badge highlight">CHECKPOINT</div>
              <h3>Guard Terminal</h3>
              <p>Streamlined, high-speed gate interface with Pass ID validation, QR simulation, and instant check-in / check-out recording.</p>
              <Button
                variant="teal"
                size="sm"
                onClick={() => navigate('/guard/check-pass')}
              >
                Launch Guard Station
              </Button>
            </div>

            <div className="role-card">
              <div className="role-badge">PORT VISITORS</div>
              <h3>Client Registration</h3>
              <p>Self-service pass application for logistics drivers, contractors, vessel crews, and maritime inspectors.</p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => navigate('/register')}
              >
                Apply for Pass
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="landing-cta">
        <div className="section-container">
          <div className="cta-box">
            <h2>Ready to modernise your port gate access?</h2>
            <p>Deploy PortPass Management System (PPMS) for real-time security, faster vessel turnaround, and zero paperwork.</p>
            <div className="cta-buttons">
              <Button
                variant="teal"
                size="lg"
                onClick={() => navigate('/register')}
              >
                Request Client Pass
              </Button>
              <Button
                variant="glass"
                size="lg"
                onClick={() => navigate('/login')}
              >
                Staff Login
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="landing-footer" id="contact">
        <div className="footer-container">
          <div className="footer-col brand-col">
            <BrandLogo size="md" variant="white" to="/" />
            <p className="footer-text">
              PortPass Management System (PPMS) is an enterprise maritime platform providing digital gate control, automated approvals, and real-time checkpoint security.
            </p>
          </div>

          <div className="footer-col">
            <h5 className="footer-heading">Port Modules</h5>
            <ul className="footer-links">
              <li><Link to="/admin/dashboard">Admin Dashboard</Link></li>
              <li><Link to="/admin/pending-requests">Pending Requests</Link></li>
              <li><Link to="/guard/check-pass">Guard Checkpoint</Link></li>
              <li><Link to="/guard/check-history">Gate History</Link></li>
              <li><Link to="/register">Client Pass Registration</Link></li>
            </ul>
          </div>

          <div className="footer-col">
            <h5 className="footer-heading">Quick Links</h5>
            <ul className="footer-links">
              <li><a href="#about">About PPMS</a></li>
              <li><a href="#features">Features</a></li>
              <li><a href="#workflow">Security Workflow</a></li>
              <li><Link to="/login">Terminal Sign-In</Link></li>
            </ul>
          </div>

          <div className="footer-col">
            <h5 className="footer-heading">Port Authority</h5>
            <div className="contact-info">
              <p><FiMapPin /> Berth 4, Central Harbor Gate, Port Maritime Terminal</p>
              <p><FiPhone /> +1 (800) 555-PORT (7678)</p>
              <p><FiMail /> security@portpass.port</p>
            </div>
          </div>
        </div>

        <div className="footer-bottom">
          <p>© {new Date().getFullYear()} PortPass Management System (PPMS). All rights reserved. Maritime Gate Clearance Protocol.</p>
        </div>
      </footer>
    </div>
  );
};

export default Landing;
