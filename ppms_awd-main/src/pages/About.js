import React from 'react';
import Navbar from '../components/Navbar';

export default function About() {
  return (
    <div className="d-flex flex-column min-vh-100">
      <Navbar />

      <main className="container my-5 flex-grow-1 text-start">
        
        {/* About Us Header Banner with sunset port image background */}
        <section className="mb-5">
          <div className="about-photo-banner" style={{ backgroundImage: "url('/images/port-sunset.jpg')" }}>
            <div className="about-banner-overlay">
              <div className="d-flex align-items-center">
                {/* Info circle icon */}
                <div className="bg-info bg-opacity-10 text-cyan p-3 rounded-circle me-3 d-inline-flex border border-cyan border-opacity-25">
                  <svg width="32" height="32" viewBox="0 0 16 16" fill="currentColor" className="bi bi-info-circle">
                    <path d="M8 15A7 7 0 1 1 8 1a7 7 0 0 1 0 14zm0 1A8 8 0 1 0 8 0a8 8 0 0 0 0 16z"/>
                    <path d="m8.93 6.588-2.29.287-.082.38.45.083c.294.07.352.176.288.469l-.738 3.468c-.194.897.105 1.319.808 1.319.545 0 1.178-.252 1.465-.598l.088-.416c-.2.176-.492.246-.686.246-.275 0-.375-.193-.304-.533L8.93 6.588zM8 5.5a1 1 0 1 1 0-2 1 1 0 0 1 0 2z"/>
                  </svg>
                </div>
                <div>
                  <h1 className="display-6 fw-bold text-white mb-1">About Us</h1>
                  <p className="lead fs-6 text-light opacity-90 mb-0">Learn more about the Port Pass Management System and our core values</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Port Pass Management System (PPMS) Section */}
        <section className="row g-4 mb-5">
          <div className="col-lg-7 d-flex flex-column justify-content-center">
            <h2 className="fw-bold text-navy-dark mb-3">Port Pass Management System (PPMS)</h2>
            <p className="lead fs-6 text-secondary mb-3" style={{ lineHeight: '1.7' }}>
              The Port Pass Management System (PPMS) is an advanced, digital gate-clearance solution designed to automate, monitor, and secure the movement of visitors, vehicles, and contractors into restricted harbor zones.
            </p>
            <p className="text-secondary small mb-0" style={{ lineHeight: '1.8' }}>
              Traditional paper-based visitor registers are slow, prone to errors, and lack immediate verification capabilities. The PPMS eliminates manual overhead by providing visitors with an online dashboard to register, submit pass requests, upload credentials, and check their application status remotely. By streamlining operations and enforcing strict access rules, PPMS plays a crucial role in maintaining port security and maritime compliance.
            </p>
          </div>
          
          <div className="col-lg-5">
            {/* Custom card using aerial port image background */}
            <div className="about-card-aerial" style={{ backgroundImage: "url('/images/port-aerial.jpg')" }}>
              <div className="about-card-overlay text-start">
                <h5 className="fw-bold text-cyan mb-2 d-flex align-items-center">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="me-2 text-cyan">
                    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                  </svg>
                  Secure Port Access
                </h5>
                <p className="text-light opacity-90 small mb-0" style={{ fontSize: '0.82rem', lineHeight: '1.5' }}>
                  Enforcing Maritime Security Standards through automated visitor screening and pass issuance.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Project Objectives Section */}
        <section className="mb-5">
          {/* Header Bar */}
          <div className="bg-navy-dark text-white p-3 rounded-top d-flex align-items-center border-bottom border-cyan border-3">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#00a8cc" strokeWidth="2.5" className="me-2">
              <circle cx="12" cy="12" r="10" />
              <path d="M12 8v8" />
              <path d="M8 12h8" />
            </svg>
            <h5 className="fw-bold mb-0 text-uppercase tracking-wider" style={{ fontSize: '1rem', letterSpacing: '0.5px' }}>Project Objectives</h5>
          </div>

          {/* Cards Grid */}
          <div className="row g-0 border border-top-0 border-light rounded-bottom bg-white shadow-sm p-4">
            {/* Reduce Processing Time */}
            <div className="col-md-4 px-3 mb-4 mb-md-0 border-end border-light">
              <div className="d-flex align-items-start">
                <div className="p-2.5 bg-light text-navy-dark rounded-3 me-3">
                  {/* Clock SVG */}
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#005086" strokeWidth="2">
                    <circle cx="12" cy="12" r="10" />
                    <polyline points="12 6 12 12 16 14" />
                  </svg>
                </div>
                <div>
                  <h6 className="fw-bold text-navy-dark mb-2">Reduce Processing Time</h6>
                  <p className="text-secondary small mb-0" style={{ lineHeight: '1.6' }}>
                    Minimize wait times at harbor checkpoints by preparing gate passes in advance through online applications.
                  </p>
                </div>
              </div>
            </div>

            {/* Enhance Security */}
            <div className="col-md-4 px-3 mb-4 mb-md-0 border-end border-light">
              <div className="d-flex align-items-start">
                <div className="p-2.5 bg-light text-navy-dark rounded-3 me-3">
                  {/* Lock SVG */}
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#005086" strokeWidth="2">
                    <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                    <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                  </svg>
                </div>
                <div>
                  <h6 className="fw-bold text-navy-dark mb-2">Enhance Security</h6>
                  <p className="text-secondary small mb-0" style={{ lineHeight: '1.6' }}>
                    Verify visitor credentials, keep persistent logs of entries, and ensure only authorized personnel access sensitive port zones.
                  </p>
                </div>
              </div>
            </div>

            {/* Paperless Auditing */}
            <div className="col-md-4 px-3">
              <div className="d-flex align-items-start">
                <div className="p-2.5 bg-light text-navy-dark rounded-3 me-3">
                  {/* Checklist SVG */}
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#005086" strokeWidth="2">
                    <rect x="3" y="3" width="18" height="18" rx="2" />
                    <path d="M9 11l3 3L18 8" />
                  </svg>
                </div>
                <div>
                  <h6 className="fw-bold text-navy-dark mb-2">Paperless Auditing</h6>
                  <p className="text-secondary small mb-0" style={{ lineHeight: '1.6' }}>
                    Transition from registers to database logging for rapid reporting, easy auditing, and ecological conservation.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Our Mission & Our Vision */}
        <section className="row g-4 mb-4">
          {/* Our Mission */}
          <div className="col-md-6">
            <div className="card h-100 p-4 border-0 shadow-sm bg-white text-center">
              <div className="p-3 bg-light text-navy-dark rounded-circle d-inline-block mx-auto mb-3" style={{ width: 'fit-content' }}>
                {/* Aim/Compass Icon */}
                <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#005086" strokeWidth="2">
                  <circle cx="12" cy="12" r="10" />
                  <polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76" />
                </svg>
              </div>
              <h5 className="fw-bold text-navy-dark mb-3">Our Mission</h5>
              <p className="text-secondary small mb-0 px-md-3" style={{ lineHeight: '1.6' }}>
                To deliver an intuitive, secure, and highly efficient digital framework that simplifies port transit, assists security officers in identity verification, and prevents unauthorized perimeter intrusion.
              </p>
            </div>
          </div>

          {/* Our Vision */}
          <div className="col-md-6">
            <div className="card h-100 p-4 border-0 shadow-sm bg-white text-center">
              <div className="p-3 bg-light text-navy-dark rounded-circle d-inline-block mx-auto mb-3" style={{ width: 'fit-content' }}>
                {/* Eye Icon */}
                <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#005086" strokeWidth="2">
                  <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                  <circle cx="12" cy="12" r="3" />
                </svg>
              </div>
              <h5 className="fw-bold text-navy-dark mb-3">Our Vision</h5>
              <p className="text-secondary small mb-0 px-md-3" style={{ lineHeight: '1.6' }}>
                To be the blueprint for port logistics software, making harbors safer and smarter worldwide through frictionless automated identity checks, facial verification, and AI-driven vehicle logging.
              </p>
            </div>
          </div>
        </section>

      </main>

      {/* Footer bar exactly matching photo 1 */}
      <footer className="bg-navy-dark text-white text-center py-3.5 border-top border-secondary mt-auto">
        <div className="container">
          <p className="mb-0 fw-semibold text-uppercase tracking-wider" style={{ fontSize: '0.88rem' }}>
            PORTPASS - Visitor Portal
          </p>
        </div>
      </footer>
    </div>
  );
}
