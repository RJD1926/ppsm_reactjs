import React from 'react';
import { Link } from 'react-router-dom';
import './BrandLogo.scss';

const BrandLogo = ({
  size = 'md',
  variant = 'dark', // 'dark', 'light', 'white', 'sidebar'
  showText = true,
  stacked = false,
  to = '/',
  className = ''
}) => {
  const content = (
    <div
      className={`ppms-brand-logo size-${size} variant-${variant} ${
        stacked ? 'stacked' : ''
      } ${className}`}
    >
      <div className="logo-icon-wrapper">
        <svg
          viewBox="0 0 100 110"
          className="ppms-logo-svg"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          {/* Outer Shield Arch */}
          <path
            d="M 22 28 C 30 14, 70 14, 78 28"
            stroke="#94A3B8"
            strokeWidth="5"
            strokeLinecap="round"
          />
          {/* Main Shield Boundary */}
          <path
            d="M 50 10 C 24 16, 16 35, 16 55 C 16 78, 38 96, 50 102 C 62 96, 84 78, 84 55 C 84 35, 76 16, 50 10 Z"
            fill={variant === 'sidebar' ? '#081726' : 'none'}
            stroke={variant === 'sidebar' ? '#38BDF8' : '#0B3C5D'}
            strokeWidth="6"
            strokeLinejoin="round"
          />
          {/* Crane & Derrick */}
          <path
            d="M 28 35 L 50 20 L 72 35"
            stroke={variant === 'sidebar' ? '#38BDF8' : '#0B3C5D'}
            strokeWidth="4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M 50 20 L 50 48 M 68 28 L 68 45"
            stroke={variant === 'sidebar' ? '#38BDF8' : '#0B3C5D'}
            strokeWidth="3.5"
          />
          <line
            x1="28"
            y1="35"
            x2="28"
            y2="52"
            stroke={variant === 'sidebar' ? '#38BDF8' : '#0B3C5D'}
            strokeWidth="3.5"
          />

          {/* Central Container with Smart Security Chip */}
          <rect
            x="40"
            y="30"
            width="20"
            height="24"
            rx="3"
            fill="#CBD5E1"
            stroke={variant === 'sidebar' ? '#38BDF8' : '#0B3C5D'}
            strokeWidth="2.5"
          />
          <circle cx="50" cy="38" r="3.5" fill="#0B3C5D" />
          <path
            d="M 46 45 H 54 M 47 48 H 53"
            stroke="#0B3C5D"
            strokeWidth="2"
            strokeLinecap="round"
          />

          {/* Stamped Cargo Container Blocks */}
          <rect x="36" y="47" width="11" height="5" fill="#328CC1" />
          <rect x="49" y="47" width="11" height="5" fill="#328CC1" />
          <rect x="36" y="53" width="11" height="5" fill="#0B3C5D" />
          <rect x="49" y="53" width="11" height="5" fill="#0B3C5D" />

          {/* Vessel Hull */}
          <path
            d="M 18 54 C 20 66, 32 72, 50 72 C 68 72, 80 66, 82 54 C 74 61, 62 64, 50 64 C 38 64, 26 61, 18 54 Z"
            fill="#0284C7"
          />
          {/* Hull Porthole */}
          <circle cx="73" cy="58" r="2" fill="#FFFFFF" />

          {/* Ocean Keel Shield Base */}
          <path
            d="M 28 66 C 36 84, 50 92, 50 92 C 50 92, 64 84, 72 66 C 63 71, 56 73, 50 73 C 44 73, 37 71, 28 66 Z"
            fill="#38BDF8"
          />
        </svg>
      </div>

      {showText && (
        <div className="brand-text">
          <span className="brand-name">
            PORT<span className="accent">PASS</span>
          </span>
        </div>
      )}
    </div>
  );

  if (to) {
    return (
      <Link to={to} className="ppms-logo-link">
        {content}
      </Link>
    );
  }

  return content;
};

export default BrandLogo;
