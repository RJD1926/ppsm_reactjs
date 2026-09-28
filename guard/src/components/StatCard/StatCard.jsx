import React from 'react';
import './StatCard.scss';

const StatCard = ({
  title,
  value,
  icon: Icon,
  gradient = 'blue', // 'blue', 'cyan', 'emerald', 'indigo', 'amber', 'rose'
  trend,
  trendLabel = 'vs last week',
  onClick
}) => {
  return (
    <div
      className={`ppms-stat-card gradient-${gradient} ${onClick ? 'clickable' : ''}`}
      onClick={onClick}
    >
      <div className="stat-card-content">
        <span className="stat-title">{title}</span>
        <h3 className="stat-value">{value}</h3>
        {trend && (
          <div className="stat-trend">
            <span className={`trend-tag ${trend.startsWith('+') ? 'positive' : 'negative'}`}>
              {trend}
            </span>
            <span className="trend-label">{trendLabel}</span>
          </div>
        )}
      </div>
      {Icon && (
        <div className="stat-icon-badge">
          <Icon className="stat-icon" />
        </div>
      )}
    </div>
  );
};

export default StatCard;
