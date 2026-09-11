import React from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import Button from '../components/Button/Button';
import './Landing.scss';

const Landing = () => {
  const navigate = useNavigate();

  return (
    <div className="landing-page">
      <nav className="landing-nav glass-panel">
        <div className="nav-logo">
          <span className="logo-text">PortPass</span>
        </div>
        <div className="nav-links">
          <a href="#features">Features</a>
          <a href="#about">About</a>
        </div>
        <Button onClick={() => navigate('/login')} variant="primary">
          Login to Portal
        </Button>
      </nav>

      <main className="landing-hero">
        <motion.div 
          className="hero-content"
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
        >
          <h1>Next-Gen Port Management System</h1>
          <p>
            Secure, efficient, and intelligent maritime operations. 
            Manage your port passes and clients seamlessly with PPMS.
          </p>
          <div className="hero-actions">
            <Button onClick={() => navigate('/login')} variant="primary" className="btn-large">
              Access Portal
            </Button>
            <Button variant="outline" className="btn-large">
              Learn More
            </Button>
          </div>
        </motion.div>
      </main>

      <section id="features" className="landing-features">
        <h2>Why Choose PPMS?</h2>
        <div className="features-grid">
          {[
            { title: "Real-time Tracking", desc: "Monitor passes instantly" },
            { title: "Secure Access", desc: "Enterprise-grade security" },
            { title: "Client Management", desc: "Complete oversight" }
          ].map((feat, idx) => (
            <motion.div 
              key={idx}
              className="feature-card glass-panel"
              whileHover={{ y: -10 }}
            >
              <h3>{feat.title}</h3>
              <p>{feat.desc}</p>
            </motion.div>
          ))}
        </div>
      </section>
    </div>
  );
};

export default Landing;
