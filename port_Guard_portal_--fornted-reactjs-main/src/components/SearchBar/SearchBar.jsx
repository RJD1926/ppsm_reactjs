import React from 'react';
import { FiSearch, FiX } from 'react-icons/fi';
import './SearchBar.scss';

const SearchBar = ({
  value,
  onChange,
  placeholder = 'Search by Name, Pass ID, Company...',
  className = '',
  onClear
}) => {
  return (
    <div className={`ppms-search-bar ${className}`}>
      <FiSearch className="search-icon" />
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="search-input"
      />
      {value && (
        <button
          type="button"
          className="search-clear-btn"
          onClick={() => {
            if (onClear) onClear();
            else onChange('');
          }}
          aria-label="Clear search"
        >
          <FiX />
        </button>
      )}
    </div>
  );
};

export default SearchBar;
