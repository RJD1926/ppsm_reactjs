import React from 'react';
import { usePasses } from '../../context/PassContext';
import { FiCheckCircle, FiAlertTriangle, FiAlertCircle, FiInfo, FiX } from 'react-icons/fi';
import './Toast.scss';

const Toast = () => {
  const { toasts, removeToast } = usePasses();

  if (!toasts.length) return null;

  const renderIcon = (type) => {
    switch (type) {
      case 'success':
        return <FiCheckCircle className="toast-icon success" />;
      case 'error':
        return <FiAlertCircle className="toast-icon error" />;
      case 'warning':
        return <FiAlertTriangle className="toast-icon warning" />;
      case 'info':
      default:
        return <FiInfo className="toast-icon info" />;
    }
  };

  return (
    <div className="ppms-toast-container">
      {toasts.map((toast) => (
        <div key={toast.id} className={`ppms-toast toast-${toast.type}`}>
          <div className="toast-icon-wrap">{renderIcon(toast.type)}</div>
          <div className="toast-content">
            {toast.title && <div className="toast-title">{toast.title}</div>}
            <div className="toast-message">{toast.message}</div>
          </div>
          <button
            type="button"
            className="toast-close"
            onClick={() => removeToast(toast.id)}
            aria-label="Dismiss toast"
          >
            <FiX />
          </button>
        </div>
      ))}
    </div>
  );
};

export default Toast;
