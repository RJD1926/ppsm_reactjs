import React from 'react';
import './StatusBadge.scss';

const StatusBadge = ({ status, size = 'md' }) => {
  const normalized = (status || 'pending').toLowerCase();

  const getLabel = () => {
    switch (normalized) {
      case 'active':
        return 'Active Inside';
      case 'approved':
        return 'Approved';
      case 'pending':
        return 'Pending Review';
      case 'rejected':
        return 'Rejected';
      case 'used':
        return 'Completed / Used';
      case 'expired':
        return 'Expired';
      default:
        return status;
    }
  };

  return (
    <span className={`ppms-status-badge badge-${normalized} size-${size}`}>
      <span className="badge-dot"></span>
      <span className="badge-text">{getLabel()}</span>
    </span>
  );
};

export default StatusBadge;
