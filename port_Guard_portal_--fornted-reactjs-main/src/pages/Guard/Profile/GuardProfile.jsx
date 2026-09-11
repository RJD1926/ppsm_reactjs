import React, { useState, useEffect } from 'react';
import {
  FiUser,
  FiMail,
  FiPhone,
  FiMapPin,
  FiCreditCard,
  FiSave,
  FiCalendar,
  FiShield,
  FiClock,
  FiCheckCircle,
  FiAward
} from 'react-icons/fi';
import { usePasses } from '../../../context/PassContext';
import './GuardProfile.scss';

const GuardProfile = () => {
  const {
    guardProfile,
    updateGuardProfile,
    gates,
    currentUser,
    fetchGuardProfile,
    fetchGates
  } = usePasses();

  const [formData, setFormData] = useState({
    name: guardProfile?.name || currentUser?.name || 'Officer Arjun Rathod',
    email: guardProfile?.email || currentUser?.email || 'guard.arjun@portpass.port',
    phone: guardProfile?.phone || currentUser?.phone || '+91 98240 55667',
    address: guardProfile?.address || currentUser?.address || 'Sector 4, Port Marine Staff Quarters, Gate A',
    assignedGate: guardProfile?.assignedGate || 'Gate A - North Terminal',
    badgeNumber: guardProfile?.badgeNumber || 'PP-SEC-101',
    idProofType: guardProfile?.idProofType || 'Aadhaar Card',
    idProofNumber: guardProfile?.idProofNumber || '987654321098',
    joinedAt: guardProfile?.joinedAt || '2026-09-02 17:08:03',
    shift: guardProfile?.shift || 'Day Shift (06:00 - 18:00)',
    clearanceLevel: guardProfile?.clearanceLevel || 'Level 4 - High Security Maritime Access'
  });

  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    fetchGuardProfile();
    fetchGates();
  }, [fetchGuardProfile, fetchGates]);

  useEffect(() => {
    if (guardProfile || currentUser) {
      setFormData((prev) => ({
        ...prev,
        name: guardProfile?.name || currentUser?.name || prev.name,
        email: guardProfile?.email || currentUser?.email || prev.email,
        phone: guardProfile?.phone || currentUser?.phone || prev.phone,
        address: guardProfile?.address || currentUser?.address || prev.address,
        assignedGate: guardProfile?.assignedGate || prev.assignedGate,
        badgeNumber: guardProfile?.badgeNumber || prev.badgeNumber,
        idProofType: guardProfile?.idProofType || prev.idProofType,
        idProofNumber: guardProfile?.idProofNumber || prev.idProofNumber,
        joinedAt: guardProfile?.joinedAt || prev.joinedAt,
        shift: guardProfile?.shift || prev.shift,
        clearanceLevel: guardProfile?.clearanceLevel || prev.clearanceLevel
      }));
    }
  }, [guardProfile, currentUser]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setIsSaving(true);
    await updateGuardProfile({
      name: formData.name,
      email: formData.email,
      phone: formData.phone,
      address: formData.address,
      assignedGate: formData.assignedGate,
      idProofType: formData.idProofType,
      idProofNumber: formData.idProofNumber,
      shift: formData.shift
    });
    setIsSaving(false);
  };

  const currentDateFormatted = new Date().toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: '2-digit',
    year: 'numeric'
  });

  return (
    <div className="ppms-guard-profile-page">
      {/* Top Header */}
      <div className="profile-top-header">
        <div className="title-block">
          <h2>Guard Profile</h2>
          <span className="profile-sub">
            Assigned Gate Station: <strong>{formData.assignedGate}</strong>
          </span>
        </div>
        <div className="date-badge">
          <FiCalendar className="icon" />
          <span>{currentDateFormatted}</span>
        </div>
      </div>

      {/* Main Profile Grid */}
      <div className="profile-layout-grid">
        {/* Left Side: Avatar Card */}
        <div className="avatar-card">
          <div className="avatar-circle">
            <span>
              {formData.name
                ? formData.name
                    .split(' ')
                    .filter((w) => !w.toLowerCase().includes('officer') && !w.toLowerCase().includes('chief'))
                    .map((p) => p[0])
                    .join('')
                    .slice(0, 2)
                    .toUpperCase() || 'AR'
                : 'AR'}
            </span>
          </div>

          <div className="guard-name-display">{formData.name}</div>
          <div className="email-display">{formData.email}</div>

          <div className="guard-meta">
            <div className="meta-item">
              <span className="lbl">Role</span>
              <div className="role-pill">
                <FiUser className="icon" />
                <span>Security Guard</span>
              </div>
            </div>

            <div className="meta-item">
              <span className="lbl">Badge Number</span>
              <span className="val badge-val">{formData.badgeNumber}</span>
            </div>

            <div className="meta-item">
              <span className="lbl">Assigned Gate</span>
              <span className="val gate-station-val">{formData.assignedGate}</span>
            </div>

            <div className="meta-item">
              <span className="lbl">Shift Duty</span>
              <span className="val">{formData.shift}</span>
            </div>

            <div className="meta-item">
              <span className="lbl">Clearance Level</span>
              <span className="val clearance-val">{formData.clearanceLevel}</span>
            </div>

            <div className="meta-item">
              <span className="lbl">Joined At</span>
              <span className="val">{formData.joinedAt}</span>
            </div>
          </div>
        </div>

        {/* Right Side: Account Settings Card */}
        <div className="settings-card">
          <div className="settings-header">
            <div className="head-left">
              <div className="settings-icon">⚙️</div>
              <div>
                <h3>Account Settings</h3>
                <p>Update your guard profile details and gate station</p>
              </div>
            </div>
          </div>

          <form onSubmit={handleSave} className="settings-form">
            <div className="form-row-2">
              <div className="input-group">
                <label>Full Name</label>
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="input-group">
                <label>Email Address</label>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>

            <div className="form-row-2">
              <div className="input-group">
                <label>Phone Number</label>
                <input
                  type="tel"
                  name="phone"
                  value={formData.phone}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="input-group">
                <label>Address</label>
                <input
                  type="text"
                  name="address"
                  value={formData.address}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>

            <div className="form-row-2">
              <div className="input-group">
                <label>Assigned Port Gate</label>
                <select
                  name="assignedGate"
                  value={formData.assignedGate}
                  onChange={handleChange}
                >
                  <option value="Gate A - North Terminal">Gate A - North Terminal</option>
                  <option value="Gate B - South Container Hub">Gate B - South Container Hub</option>
                  <option value="Gate C - East Bulk Cargo Pier">Gate C - East Bulk Cargo Pier</option>
                  <option value="Gate D - West Customs & Agent Gate">
                    Gate D - West Customs & Agent Gate
                  </option>
                </select>
              </div>

              <div className="input-group">
                <label>Duty Shift</label>
                <select
                  name="shift"
                  value={formData.shift}
                  onChange={handleChange}
                >
                  <option value="Day Shift (06:00 - 18:00)">Day Shift (06:00 - 18:00)</option>
                  <option value="Night Shift (18:00 - 06:00)">Night Shift (18:00 - 06:00)</option>
                  <option value="24/7 Security Rotation">24/7 Security Rotation</option>
                </select>
              </div>
            </div>

            <div className="form-row-2">
              <div className="input-group">
                <label>ID Proof Type</label>
                <select
                  name="idProofType"
                  value={formData.idProofType}
                  onChange={handleChange}
                >
                  <option value="Aadhaar Card">Aadhaar Card</option>
                  <option value="Passport">Passport</option>
                  <option value="Voter ID">Voter ID</option>
                  <option value="Driving License">Driving License</option>
                </select>
              </div>

              <div className="input-group">
                <label>ID Proof Number</label>
                <input
                  type="text"
                  name="idProofNumber"
                  value={formData.idProofNumber}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>

            <div className="submit-action-row">
              <button type="submit" className="btn-save-profile" disabled={isSaving}>
                <FiSave className="btn-icon" /> {isSaving ? 'Saving Changes...' : 'Save Profile'}
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* Port Gate System Directory: All Gates (A, B, C, D) and Guards Information */}
      <div className="gates-system-directory-section">
        <div className="directory-header">
          <div className="header-text">
            <FiShield className="icon" />
            <div>
              <h3>Port Gate System • Guard Duty Directory</h3>
              <p>
                Deployment information showing all port gates (A, B, C, D), stationed guards,
                and contact numbers
              </p>
            </div>
          </div>
        </div>

        <div className="gates-grid">
          {Array.isArray(gates) &&
            gates.map((g) => {
              const isCurrentGate = String(formData.assignedGate || '').includes(g.gateLetter);

              return (
                <div
                  key={g.id || g.gateCode}
                  className={`gate-info-card ${isCurrentGate ? 'current-duty-gate' : ''}`}
                >
                  <div className="card-top">
                    <div className="letter-badge">Gate {g.gateLetter}</div>
                    <span className="live-status-chip">
                      <span className="pulse-dot"></span> On Duty
                    </span>
                  </div>

                  <h4 className="gate-title">{g.name}</h4>
                  <span className="gate-sector-lbl">{g.sector}</span>

                  <div className="guard-detail-box">
                    <div className="guard-row">
                      <FiUser className="row-icon" />
                      <div>
                        <span className="guard-sub-lbl">Stationed Guard</span>
                        <strong className="guard-name-val">{g.guardName}</strong>
                      </div>
                    </div>

                    <div className="guard-row">
                      <FiAward className="row-icon" />
                      <div>
                        <span className="guard-sub-lbl">Badge Number</span>
                        <span>{g.badgeNumber}</span>
                      </div>
                    </div>

                    <div className="guard-row">
                      <FiPhone className="row-icon" />
                      <div>
                        <span className="guard-sub-lbl">Guard Contact</span>
                        <span>{g.guardPhone}</span>
                      </div>
                    </div>

                    <div className="guard-row">
                      <FiClock className="row-icon" />
                      <div>
                        <span className="guard-sub-lbl">Shift Hours</span>
                        <span>{g.shift}</span>
                      </div>
                    </div>

                    <div className="guard-row">
                      <FiShield className="row-icon" />
                      <div>
                        <span className="guard-sub-lbl">Clearance Level</span>
                        <span>{g.clearanceLevel}</span>
                      </div>
                    </div>
                  </div>

                  {isCurrentGate && (
                    <div className="current-post-banner">
                      <FiCheckCircle /> Your Current Station Post
                    </div>
                  )}
                </div>
              );
            })}
        </div>
      </div>
    </div>
  );
};

export default GuardProfile;
