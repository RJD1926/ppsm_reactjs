import React from 'react';
import './Button.scss';

const Button = ({
  children,
  variant = 'primary', // 'primary', 'secondary', 'teal', 'outline', 'danger', 'success', 'glass'
  size = 'md', // 'sm', 'md', 'lg'
  icon: Icon,
  iconPosition = 'left',
  loading = false,
  disabled = false,
  onClick,
  type = 'button',
  className = '',
  fullWidth = false,
  ...rest
}) => {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`ppms-btn btn-${variant} btn-${size} ${fullWidth ? 'btn-block' : ''} ${className}`}
      onClick={onClick}
      {...rest}
    >
      {loading ? (
        <span className="btn-spinner"></span>
      ) : (
        <>
          {Icon && iconPosition === 'left' && <Icon className="btn-icon left" />}
          <span className="btn-label">{children}</span>
          {Icon && iconPosition === 'right' && <Icon className="btn-icon right" />}
        </>
      )}
    </button>
  );
};

export default Button;
