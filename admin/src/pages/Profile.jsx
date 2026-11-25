import React, { useState, useEffect } from 'react';
import Card from '../components/Card/Card';
import Button from '../components/Button/Button';
import Toast from '../components/Toast/Toast';
import { useAuth } from '../context/AuthContext';
import {
  ISD_CODES,
  formatPhoneInput,
  validatePhoneNumber,
  splitPhoneWithIsd
} from '../utils/idProof';
import './Profile.scss';

const Profile = () => {
  const { currentUser, updateUserProfile } = useAuth();
  const [toast, setToast] = useState({ message: '', type: '' });
  const [isSaving, setIsSaving] = useState(false);

  const initialParsedPhone = splitPhoneWithIsd(currentUser?.phone || '');
  const [adminName, setAdminName] = useState(currentUser?.name || 'Administrator');
  const [adminEmail, setAdminEmail] = useState(currentUser?.email || 'admin@portpass.port');
  const [countryCode, setCountryCode] = useState(initialParsedPhone.countryCode || '+91');
  const [adminPhone, setAdminPhone] = useState(initialParsedPhone.localNumber || '');

  useEffect(() => {
    if (currentUser) {
      const parsed = splitPhoneWithIsd(currentUser.phone || '');
      setAdminName(currentUser.name || 'Administrator');
      setAdminEmail(currentUser.email || 'admin@portpass.port');
      setCountryCode(parsed.countryCode || '+91');
      setAdminPhone(parsed.localNumber || '');
    }
  }, [currentUser]);

  const handleSave = async (e) => {
    e.preventDefault();
    const trimmedName = adminName.trim();
    if (!trimmedName) {
      setToast({ message: 'Full name is required.', type: 'error' });
      return;
    }

    const cleanPhone = formatPhoneInput(adminPhone);
    const hasPhone = Boolean(cleanPhone);
    if (hasPhone) {
      const phoneError = validatePhoneNumber(cleanPhone, true);
      if (phoneError) {
        setToast({ message: phoneError, type: 'error' });
        return;
      }
    }

    setIsSaving(true);
    const res = await updateUserProfile({
      name: trimmedName,
      countryCode,
      phone: hasPhone ? cleanPhone : ''
    });
    setIsSaving(false);

    if (res.success) {
      setToast({ message: 'Admin profile saved and synced to database.', type: 'success' });
    } else {
      setToast({ message: res.message || 'Unable to save admin profile.', type: 'error' });
    }
  };

  const getInitials = (name) => {
    return (name || 'Admin')
      .split(' ')
      .filter(Boolean)
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .substring(0, 2) || 'PA';
  };

  return (
    <div className="page-container admin-profile-page">
      <Toast
        message={toast.message}
        type={toast.type}
        onClose={() => setToast({ message: '', type: '' })}
      />
      <h2 className="profile-heading">Administrator Profile & Security Settings</h2>

      <Card>
        <div className="profile-identity-header">
          <div className="profile-avatar-circle">{getInitials(adminName)}</div>
          <div className="profile-identity-meta">
            <h3>{adminName}</h3>
            <p className="identity-email">Super Administrator • {adminEmail}</p>
            <span className="clearance-badge">
              Role: System Administrator (Level 5 Security)
            </span>
          </div>
        </div>

        <form onSubmit={handleSave} className="profile-form">
          <div className="form-field">
            <label htmlFor="admin-full-name">Full Name</label>
            <input
              id="admin-full-name"
              type="text"
              value={adminName}
              onChange={(e) => setAdminName(e.target.value)}
              placeholder="Enter administrator full name"
              required
            />
          </div>

          <div className="form-field">
            <label htmlFor="admin-email-address">Email Address</label>
            <input
              id="admin-email-address"
              type="email"
              value={adminEmail}
              disabled
            />
          </div>

          <div className="form-field">
            <label htmlFor="admin-security-phone">Security Contact Number (ISD + 10 Digits)</label>
            <div className="phone-isd-group">
              <select
                aria-label="Country Calling Code"
                className="isd-select"
                value={countryCode}
                onChange={(e) => setCountryCode(e.target.value)}
              >
                {ISD_CODES.map((isd) => (
                  <option key={isd.code} value={isd.code}>
                    {isd.label}
                  </option>
                ))}
              </select>
              <input
                id="admin-security-phone"
                type="tel"
                inputMode="numeric"
                maxLength={10}
                className="phone-input"
                value={adminPhone}
                onChange={(e) => setAdminPhone(formatPhoneInput(e.target.value))}
                placeholder="10-digit mobile number"
              />
            </div>
            <span className="field-hint">
              Enter a unique 10-digit mobile number with your country ISD code (digits only).
            </span>
          </div>

          <div className="form-actions">
            <Button type="submit" variant="primary" disabled={isSaving}>
              {isSaving ? 'Saving Changes...' : 'Save Changes'}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
};

export default Profile;
