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
import {
  ID_PROOF_OPTIONS,
  getIdProofConfig,
  formatIdProofInput,
  validateIdProofNumber,
  normalizeIdProofType,
  ISD_CODES,
  formatPhoneInput,
  validatePhoneNumber,
  splitPhoneWithIsd
} from '../../../utils/idProof';
import './GuardProfile.scss';

const DEFAULT_GATE_OPTIONS = [
  { gateCode: 'GATE-A', name: 'Gate A - North Terminal' },
  { gateCode: 'GATE-B', name: 'Gate B - South Container Hub' },
  { gateCode: 'GATE-C', name: 'Gate C - East Bulk Cargo Pier' },
  { gateCode: 'GATE-D', name: 'Gate D - West Customs & Agent Gate' }
];

const GuardProfile = () => {
  const {
    guardProfile,
    updateGuardProfile,
    switchGuardAccount,
    addToast,
    gates,
    currentUser,
    fetchGuardProfile,
    fetchGates,
    fetchGuardRoster
  } = usePasses();

  const initialParsedPhone = splitPhoneWithIsd(guardProfile?.phone || currentUser?.phone || '+91 98240 55667');

  const [formData, setFormData] = useState({
    name: guardProfile?.name || currentUser?.name || 'Officer Arjun Rathod',
    email: guardProfile?.email || currentUser?.email || 'guard.arjun@portpass.port',
    countryCode: initialParsedPhone.countryCode,
    phone: initialParsedPhone.localNumber,
    address: guardProfile?.address || currentUser?.address || 'Sector 4, Port Marine Staff Quarters, Gate A',
    assignedGate: guardProfile?.assignedGate || 'Gate A - North Terminal',
    gateCode: guardProfile?.gateCode || 'GATE-A',
    badgeNumber: guardProfile?.badgeNumber || 'PP-SEC-101',
    idProofType: normalizeIdProofType(guardProfile?.idProofType) || 'aadhaar',
    idProofNumber: guardProfile?.idProofNumber || '',
    joinedAt: guardProfile?.joinedAt || '2026-09-02 17:08:03',
    shift: guardProfile?.shift || 'Day Shift (06:00 - 18:00)',
    clearanceLevel: guardProfile?.clearanceLevel || 'Level 4 - High Security Maritime Access'
  });

  const [isSaving, setIsSaving] = useState(false);
  const idProofCfg = getIdProofConfig(formData.idProofType);

  useEffect(() => {
    fetchGuardProfile();
    fetchGates();
    fetchGuardRoster();
  }, [fetchGuardProfile, fetchGates, fetchGuardRoster]);

  useEffect(() => {
    if (guardProfile || currentUser) {
      const resolvedPhone =
        guardProfile?.phone !== undefined ? guardProfile.phone : (currentUser?.phone || '');
      const parsedPhone = splitPhoneWithIsd(resolvedPhone);
      setFormData((prev) => ({
        ...prev,
        name: guardProfile?.name || currentUser?.name || prev.name,
        email: guardProfile?.email || currentUser?.email || prev.email,
        countryCode: guardProfile?.phone !== undefined ? parsedPhone.countryCode : (parsedPhone.localNumber ? parsedPhone.countryCode : prev.countryCode),
        phone: guardProfile?.phone !== undefined ? parsedPhone.localNumber : (parsedPhone.localNumber || prev.phone),
        address: guardProfile?.address !== undefined ? guardProfile.address : (currentUser?.address || prev.address),
        assignedGate: guardProfile?.assignedGate || prev.assignedGate,
        gateCode: guardProfile?.gateCode || prev.gateCode,
        badgeNumber: guardProfile?.badgeNumber || prev.badgeNumber,
        idProofType: normalizeIdProofType(guardProfile?.idProofType) || prev.idProofType,
        idProofNumber: guardProfile?.idProofNumber !== undefined ? guardProfile.idProofNumber : prev.idProofNumber,
        joinedAt: guardProfile?.joinedAt || prev.joinedAt,
        shift: guardProfile?.shift || prev.shift,
        clearanceLevel: guardProfile?.clearanceLevel || prev.clearanceLevel
      }));
    }
  }, [guardProfile, currentUser]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => {
      if (name === 'idProofType') {
        return {
          ...prev,
          idProofType: value,
          idProofNumber: formatIdProofInput(value, prev.idProofNumber)
        };
      }
      if (name === 'idProofNumber') {
        return {
          ...prev,
          idProofNumber: formatIdProofInput(prev.idProofType, value)
        };
      }
      if (name === 'phone') {
        return {
          ...prev,
          phone: formatPhoneInput(value)
        };
      }
      if (name === 'assignedGate') {
        const matchedGate = (gates || []).find((g) => g.name === value);
        return {
          ...prev,
          assignedGate: value,
          gateCode: matchedGate?.gateCode || prev.gateCode
        };
      }
      return { ...prev, [name]: value };
    });
  };

  const handleSave = async (e) => {
    e.preventDefault();

    const trimmedName = (formData.name || '').trim();
    const trimmedEmail = (formData.email || '').trim().toLowerCase();
    if (!trimmedName) {
      addToast('error', 'Full name is required.', 'Invalid Name');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      addToast('error', 'Please enter a valid email address.', 'Invalid Email');
      return;
    }

    const phoneError = validatePhoneNumber(formData.phone, true);
    if (phoneError) {
      addToast('error', phoneError, 'Invalid Phone Number');
      return;
    }

    const hasIdNum = Boolean(formData.idProofNumber && formData.idProofNumber.trim());
    const idError = validateIdProofNumber(formData.idProofType, formData.idProofNumber, hasIdNum);
    if (idError) {
      addToast('error', idError, 'Invalid ID Proof');
      return;
    }

    setIsSaving(true);
    await updateGuardProfile({
      name: trimmedName,
      email: trimmedEmail,
      countryCode: formData.countryCode,
      phone: formatPhoneInput(formData.phone),
      address: (formData.address || '').trim(),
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
                <label>Phone Number (ISD + 10 Digits)</label>
                <div className="phone-isd-row">
                  <select
                    name="countryCode"
                    className="isd-select"
                    value={formData.countryCode}
                    onChange={handleChange}
                    aria-label="Country Calling Code"
                  >
                    {ISD_CODES.map((isd) => (
                      <option key={isd.code} value={isd.code}>{isd.label}</option>
                    ))}
                  </select>
                  <input
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    name="phone"
                    className="phone-input"
                    value={formData.phone}
                    onChange={handleChange}
                    placeholder="10-digit number"
                    required
                  />
                </div>
              </div>

              <div className="input-group">
                <label>Address</label>
                <input
                  type="text"
                  name="address"
                  value={formData.address}
                  onChange={handleChange}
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
                  {(Array.isArray(gates) && gates.length > 0 ? gates : DEFAULT_GATE_OPTIONS).map((g) => (
                    <option key={g.gateCode || g.id || g.name} value={g.name}>
                      {g.name}
                    </option>
                  ))}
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
                  {ID_PROOF_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
              </div>

              <div className="input-group">
                <label>ID Proof Number</label>
                <input
                  type="text"
                  name="idProofNumber"
                  value={formData.idProofNumber}
                  onChange={handleChange}
                  placeholder={idProofCfg.placeholder}
                  maxLength={idProofCfg.maxLength}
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
              const isCurrentGate =
                (formData.gateCode && g.gateCode === formData.gateCode) ||
                g.name === formData.assignedGate;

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

                  {isCurrentGate ? (
                    <div className="current-post-banner">
                      <FiCheckCircle /> Your Current Station Post
                    </div>
                  ) : (
                    g.guardEmail && (
                      <button
                        type="button"
                        className="btn-switch-gate"
                        onClick={() => switchGuardAccount(g.guardEmail)}
                      >
                        Switch to Gate {g.gateLetter} Guard ({g.guardName})
                      </button>
                    )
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
