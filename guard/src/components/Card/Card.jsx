import React from 'react';
import './Card.scss';

const Card = ({
  children,
  title,
  subtitle,
  action,
  className = '',
  glass = false,
  noPadding = false
}) => {
  return (
    <div className={`ppms-card ${glass ? 'glass-card' : ''} ${className}`}>
      {(title || subtitle || action) && (
        <div className="card-header">
          <div className="header-titles">
            {title && <h3 className="card-title">{title}</h3>}
            {subtitle && <p className="card-subtitle">{subtitle}</p>}
          </div>
          {action && <div className="card-action">{action}</div>}
        </div>
      )}
      <div className={`card-body ${noPadding ? 'no-padding' : ''}`}>
        {children}
      </div>
    </div>
  );
};

export default Card;
