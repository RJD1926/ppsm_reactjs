import React from 'react';
import { motion } from 'framer-motion';
import './Button.scss';

const Button = ({ children, onClick, variant = 'primary', type = 'button', className = '', ...props }) => {
  return (
    <motion.button
      type={type}
      className={`btn btn-${variant} ${className}`}
      onClick={onClick}
      whileHover={{ scale: 1.05 }}
      whileTap={{ scale: 0.95 }}
      {...props}
    >
      {children}
    </motion.button>
  );
};

export default Button;
