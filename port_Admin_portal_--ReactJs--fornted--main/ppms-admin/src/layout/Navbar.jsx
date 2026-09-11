import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  MdMenu,
  MdNotifications,
  MdSearch,
  MdDarkMode,
  MdLightMode,
  MdCalendarToday,
  MdLogout
} from 'react-icons/md';
import { useAuth } from '../context/AuthContext';
import './Navbar.scss';

const Navbar = ({ toggleSidebar }) => {
  const { currentUser, logout } = useAuth();
  const navigate = useNavigate();

  const [isDark, setIsDark] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [selectedDate, setSelectedDate] = useState(new Date());
  
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);

  const [notifications, setNotifications] = useState([
    { id: 1, title: 'System Manifest Live', desc: 'Connected to MongoDB Backend', time: 'Just now', unread: true },
    { id: 2, title: 'Security Network', desc: 'Port Gates Operational', time: '5 mins ago', unread: false }
  ]);

  const removeNotification = (id) => {
    setNotifications(notifications.filter(n => n.id !== id));
  };

  useEffect(() => {
    if (isDark) {
      document.body.classList.add('dark-mode');
    } else {
      document.body.classList.remove('dark-mode');
    }
  }, [isDark]);

  // Format the selected date
  const formattedDate = selectedDate.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const getInitials = (name) => {
    return (name || 'Admin')
      .split(' ')
      .map(n => n[0])
      .join('')
      .toUpperCase()
      .substring(0, 2);
  };

  const adminName = currentUser?.name || 'Administrator';

  return (
    <header className="navbar glass-panel">
      <div className="navbar-left">
        <button className="menu-toggle" onClick={toggleSidebar}>
          <MdMenu />
        </button>
        <div className="search-bar" style={{ position: 'relative' }}>
          <MdSearch className="search-icon" />
          <input 
            type="text" 
            placeholder="Search passes, clients, guards..." 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onFocus={() => setIsSearching(true)}
            onBlur={() => setTimeout(() => setIsSearching(false), 200)}
          />
        </div>
      </div>
      
      <div className="navbar-right">
        {/* Calendar/Date Display */}
        <div className="calendar-display" style={{ position: 'relative', cursor: 'pointer' }}>
          <MdCalendarToday className="calendar-icon" />
          <span>{formattedDate}</span>
          <input 
            type="date" 
            value={selectedDate.toISOString().split('T')[0]}
            onChange={(e) => {
              if (e.target.value) {
                const [y, m, d] = e.target.value.split('-');
                setSelectedDate(new Date(y, m - 1, d));
              }
            }}
            style={{
              position: 'absolute',
              top: 0, left: 0, width: '100%', height: '100%',
              opacity: 0, cursor: 'pointer'
            }}
          />
        </div>

        <button className="notification-btn" onClick={() => setIsDark(!isDark)} style={{ fontSize: '1.4rem' }}>
          {isDark ? <MdLightMode /> : <MdDarkMode />}
        </button>
        
        {/* Notifications */}
        <div className="notification-wrapper">
          <button className="notification-btn" onClick={() => setShowNotifications(!showNotifications)}>
            <MdNotifications />
            {notifications.length > 0 && <span className="badge">{notifications.length}</span>}
          </button>
          
          <AnimatePresence>
            {showNotifications && (
              <motion.div 
                className="notification-dropdown glass-panel"
                initial={{ opacity: 0, y: 10, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 10, scale: 0.95 }}
                transition={{ duration: 0.2 }}
              >
                <h4>Notifications</h4>
                <div className="notification-list">
                  <AnimatePresence>
                    {notifications.length === 0 ? (
                      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} style={{ padding: '2rem', textAlign: 'center', color: '#888', fontSize: '0.9rem' }}>
                        No new notifications
                      </motion.div>
                    ) : (
                      notifications.map(notif => (
                        <motion.div 
                          key={notif.id}
                          layout
                          initial={{ opacity: 0, x: -20 }}
                          animate={{ opacity: 1, x: 0 }}
                          exit={{ opacity: 0, x: 20 }}
                          className={`notification-item ${notif.unread ? 'unread' : ''}`}
                          onClick={() => removeNotification(notif.id)}
                        >
                          <p><strong>{notif.title}:</strong> {notif.desc}</p>
                          <span>{notif.time}</span>
                        </motion.div>
                      ))
                    )}
                  </AnimatePresence>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="user-profile" style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <div className="avatar">{getInitials(adminName)}</div>
          <div className="user-info">
            <span className="name">{adminName}</span>
            <span className="role">Port Administrator</span>
          </div>
          <button
            onClick={handleLogout}
            style={{
              background: 'transparent',
              border: 'none',
              color: '#ef4444',
              cursor: 'pointer',
              padding: '0.4rem',
              display: 'flex',
              alignItems: 'center',
              borderRadius: '4px',
              marginLeft: '0.25rem'
            }}
            title="Logout Admin Session"
          >
            <MdLogout size={18} />
          </button>
        </div>
      </div>
    </header>
  );
};

export default Navbar;
