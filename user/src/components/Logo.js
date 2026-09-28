import React from 'react';

export default function Logo({ width = 50, height = 50, showText = true, textClass = "text-white" }) {
  return (
    <div className="d-flex align-items-center">
      {/* Port Security & Vessel Shield SVG Icon matching user logo image */}
      <svg
        width={width}
        height={height}
        viewBox="0 0 100 100"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="me-2"
      >
        {/* Shield container with navy to teal gradient */}
        <defs>
          <linearGradient id="shieldGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#0B132B" />
            <stop offset="50%" stopColor="#005086" />
            <stop offset="100%" stopColor="#00A8CC" />
          </linearGradient>
        </defs>

        {/* Shield Body */}
        <path
          d="M50 8C20 15 15 45 15 60C15 78 40 92 50 95C60 92 85 78 85 60C85 45 80 15 50 8Z"
          fill="none"
          stroke="url(#shieldGrad)"
          strokeWidth="4"
          strokeLinejoin="round"
        />

        {/* ID Card / Badge Shape at Top */}
        <rect x="35" y="22" width="30" height="20" rx="3" fill="none" stroke="#005086" strokeWidth="2.5" />
        
        {/* Green Checkmark inside ID Card */}
        <path d="M40 32L45 37L52 28" stroke="#28A745" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        
        {/* Lock keyhole pin inside ID Card */}
        <circle cx="58" cy="30" r="1.5" fill="#1C2541" />
        <path d="M58 31.5V36" stroke="#1C2541" strokeWidth="1.5" strokeLinecap="round" />

        {/* Cargo Container Ship Body below ID Card */}
        <path
          d="M25 65L32 54H68L75 65H25Z"
          fill="#005086"
          stroke="#00A8CC"
          strokeWidth="2"
        />
        
        {/* Container stack block on ship */}
        <rect x="38" y="47" width="10" height="7" fill="#00A8CC" />
        <rect x="49" y="47" width="10" height="7" fill="#007BFF" stroke="#0B132B" strokeWidth="0.5" />
        <rect x="44" y="41" width="10" height="6" fill="#1C2541" stroke="#00A8CC" strokeWidth="0.5" />

        {/* Sea Waves below ship */}
        <path
          d="M20 73C28 70 32 76 40 73C48 70 52 76 60 73C68 70 72 76 80 73"
          stroke="#00A8CC"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <path
          d="M22 81C30 78 34 84 42 81C50 78 54 84 62 81C70 78 74 84 82 81"
          stroke="#005086"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </svg>
      {showText && (
        <div className="d-flex flex-column lh-1 text-start">
          <span className={`fs-4 fw-bold ${textClass}`} style={{ letterSpacing: '0.5px' }}>
            PORT PASS
          </span>
          <span className="text-muted text-uppercase" style={{ fontSize: '0.58rem', letterSpacing: '0.2px' }}>
            MANAGEMENT SYSTEM
          </span>
          <span className="text-cyan text-uppercase" style={{ fontSize: '0.45rem', letterSpacing: '1px' }}>
            SECURE ACCESS SOLUTIONS
          </span>
        </div>
      )}
    </div>
  );
}
