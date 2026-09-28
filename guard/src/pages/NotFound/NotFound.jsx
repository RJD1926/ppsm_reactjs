import React from 'react';
import { useNavigate } from 'react-router-dom';
import { FiAlertTriangle, FiHome } from 'react-icons/fi';
import Button from '../../components/Button/Button';
import BrandLogo from '../../components/BrandLogo/BrandLogo';
import './NotFound.scss';

const NotFound = () => {
  const navigate = useNavigate();

  return (
    <div className="ppms-not-found-page">
      <div className="not-found-card glass-panel">
        <BrandLogo size="md" variant="dark" to="/" />
        <div className="error-badge">
          <FiAlertTriangle className="icon" /> 404
        </div>
        <h2>Gate Clearance Route Not Found</h2>
        <p>The requested terminal sector or page URL does not exist or has been relocated.</p>
        <div className="action-row">
          <Button variant="primary" size="md" icon={FiHome} onClick={() => navigate('/')}>
            Back to Home
          </Button>
          <Button variant="outline" size="md" onClick={() => navigate('/guard/dashboard')}>
            Guard Station
          </Button>
        </div>
      </div>
    </div>
  );
};

export default NotFound;
