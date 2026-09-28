import React, { useState } from 'react';
import {
  FiUser,
  FiMail,
  FiPhone,
  FiShield,
  FiLock,
  FiCheck,
  FiMoon,
  FiSun,
  FiBell,
  FiActivity
} from 'react-icons/fi';
import Card from '../../../components/Card/Card';
import Button from '../../../components/Button/Button';
import { usePasses } from '../../../context/PassContext';
import './AdminProfile.scss';

const AdminProfile = () => {
  const { adminProfile, updateAdminProfile, darkMode, toggleDarkMode, addToast } = usePasses();

  const [formData, setFormData] = useState({
    name: adminProfile.name,
    email: adminProfile.email,
    phone: adminProfile.phone,
    department: adminProfile.department,
    office: adminProfile.office
  });

  const [passwords, setPasswords] = useState({
    current: '',
    newPass: '',
    confirm: ''
  });

  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [soundAlerts, setSoundAlerts] = useState(true);

  const handleProfileSubmit = (e) => {
    e.preventDefault();
    updateAdminProfile(formData);
  };

  const handlePasswordSubmit = (e) => {
    e.preventDefault();
    if (passwords.newPass !== passwords.confirm) {
      addToast('error', 'New passwords do not match.', 'Validation Error');
      return;
    }
    addToast('success', 'Admin security passkey updated successfully.', 'Password Changed');
    setPasswords({ current: '', newPass: '', confirm: '' });
  };

  const timelineEvents = [
    { time: 'Today 10:15 AM', action: 'Approved contractor pass PP-8022 for Berth 4 access' },
    { time: 'Today 08:30 AM', action: 'Logged into Central Port Security Command Console' },
    { time: 'Yesterday 04:45 PM', action: 'Rejected permit request PP-8027 (Safety certificate missing)' },
    { time: 'Yesterday 01:20 PM', action: 'Added new logistics client COSCO Operations' },
    { time: 'Aug 31, 2026', action: 'Updated gate security clearance levels to ISPS Stage 2' }
  ];

  return (
    <div className="ppms-admin-profile-page">
      <div className="profile-hero-card glass-panel">
        <div className="hero-avatar">
          <span>AS</span>
        </div>
        <div className="hero-info">
          <h2>{adminProfile.name}</h2>
          <p className="role-tag">{adminProfile.role}</p>
          <span className="dept-tag">{adminProfile.department}</span>
        </div>
      </div>

      <div className="profile-grid-layout">
        {/* Personal Details & Edit */}
        <Card title="Personal Details" subtitle="Manage your administrative credentials">
          <form onSubmit={handleProfileSubmit} className="profile-form">
            <div className="form-group">
              <label>
                <FiUser /> Full Name
              </label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                required
              />
            </div>

            <div className="form-group">
              <label>
                <FiMail /> Official Email
              </label>
              <input
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                required
              />
            </div>

            <div className="form-group">
              <label>
                <FiPhone /> Contact Telephone
              </label>
              <input
                type="tel"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                required
              />
            </div>

            <div className="form-group">
              <label>
                <FiShield /> Authority Department
              </label>
              <input
                type="text"
                value={formData.department}
                onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                required
              />
            </div>

            <div className="form-group">
              <label>Office Station</label>
              <input
                type="text"
                value={formData.office}
                onChange={(e) => setFormData({ ...formData, office: e.target.value })}
                required
              />
            </div>

            <div className="submit-wrap">
              <Button type="submit" variant="primary" size="sm">
                Save Profile Changes
              </Button>
            </div>
          </form>
        </Card>

        {/* Change Password UI */}
        <Card title="Security Credentials" subtitle="Update terminal master password">
          <form onSubmit={handlePasswordSubmit} className="profile-form">
            <div className="form-group">
              <label>
                <FiLock /> Current Password
              </label>
              <input
                type="password"
                required
                value={passwords.current}
                onChange={(e) => setPasswords({ ...passwords, current: e.target.value })}
                placeholder="••••••••••••"
              />
            </div>

            <div className="form-group">
              <label>
                <FiLock /> New Password
              </label>
              <input
                type="password"
                required
                value={passwords.newPass}
                onChange={(e) => setPasswords({ ...passwords, newPass: e.target.value })}
                placeholder="Min. 8 characters"
              />
            </div>

            <div className="form-group">
              <label>
                <FiLock /> Confirm New Password
              </label>
              <input
                type="password"
                required
                value={passwords.confirm}
                onChange={(e) => setPasswords({ ...passwords, confirm: e.target.value })}
                placeholder="Repeat new password"
              />
            </div>

            <div className="submit-wrap">
              <Button type="submit" variant="outline" size="sm">
                Update Password
              </Button>
            </div>
          </form>
        </Card>

        {/* System Settings & Theme */}
        <Card title="Preferences & Theme" subtitle="Configure system UI experience">
          <div className="settings-list">
            <div className="setting-row">
              <div className="setting-label">
                <strong>Appearance Theme</strong>
                <span>Toggle between maritime light and high-contrast dark theme</span>
              </div>
              <button
                type="button"
                className="theme-switch-btn"
                onClick={toggleDarkMode}
              >
                {darkMode ? <FiSun className="sun" /> : <FiMoon className="moon" />}
                <span>{darkMode ? 'Dark Mode' : 'Light Mode'}</span>
              </button>
            </div>

            <div className="setting-row">
              <div className="setting-label">
                <strong>Real-Time Gate Notifications</strong>
                <span>Receive toasts whenever a client requests a pass or checks in</span>
              </div>
              <input
                type="checkbox"
                checked={notificationsEnabled}
                onChange={(e) => setNotificationsEnabled(e.target.checked)}
                className="toggle-checkbox"
              />
            </div>

            <div className="setting-row">
              <div className="setting-label">
                <strong>Audio Alerts on Denial</strong>
                <span>Sound buzzer when unauthorized pass is presented at checkpoint</span>
              </div>
              <input
                type="checkbox"
                checked={soundAlerts}
                onChange={(e) => setSoundAlerts(e.target.checked)}
                className="toggle-checkbox"
              />
            </div>
          </div>
        </Card>

        {/* Activity Timeline */}
        <Card title="Activity Timeline" subtitle="Recent administrative operations">
          <div className="timeline-wrapper">
            {timelineEvents.map((evt, idx) => (
              <div key={idx} className="timeline-entry">
                <div className="entry-dot"></div>
                <div className="entry-content">
                  <span className="time">{evt.time}</span>
                  <p className="action">{evt.action}</p>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
};

export default AdminProfile;
