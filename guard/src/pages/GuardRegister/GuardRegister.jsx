import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  FiUser,
  FiMail,
  FiPhone,
  FiLock,
  FiCreditCard,
  FiShield,
  FiInfo,
  FiCheckCircle
} from 'react-icons/fi';
import BrandLogo from '../../components/BrandLogo/BrandLogo';
import { usePasses } from '../../context/PassContext';
import {
  ID_PROOF_OPTIONS,
  getIdProofConfig,
  formatIdProofInput,
  validateIdProofNumber,
  ISD_CODES,
  formatPhoneInput,
  validatePhoneNumber
} from '../../utils/idProof';
import '../ClientRegister/ClientRegister.scss';

const GATE_OPTIONS = [
  { code: 'GATE-A', label: 'Gate A - North Terminal (Berth 1-2 Container Area)' },
  { code: 'GATE-B', label: 'Gate B - South Container Hub (Berth 3-4 Pier)' },
  { code: 'GATE-C', label: 'Gate C - East Bulk Cargo Pier (Berth 5-6 Liquid Bulk)' },
  { code: 'GATE-D', label: 'Gate D - West Customs & Agent Gate (Clearance Terminal)' }
];

const GuardRegister = () => {
  const { addToast, registerGuard } = usePasses();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    countryCode: '+91',
    phone: '',
    assignedGate: 'GATE-B',
    shift: 'day',
    badgeNumber: '',
    idProofType: 'aadhaar',
    idProofNumber: '',
    address: '',
    password: '',
    confirmPassword: ''
  });

  const [submitting, setSubmitting] = useState(false);
  const idProofCfg = getIdProofConfig(formData.idProofType);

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
      if (name === 'badgeNumber') {
        return {
          ...prev,
          badgeNumber: value.toUpperCase()
        };
      }
      return { ...prev, [name]: value };
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const phoneError = validatePhoneNumber(formData.phone, true);
    if (phoneError) {
      addToast('error', phoneError, 'Invalid Mobile Number');
      return;
    }

    const idError = validateIdProofNumber(formData.idProofType, formData.idProofNumber, true);
    if (idError) {
      addToast('error', idError, 'Invalid ID Proof');
      return;
    }

    if (formData.password.length < 6) {
      addToast('error', 'Password must be at least 6 characters.', 'Validation Error');
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      addToast('error', 'Passwords do not match.', 'Validation Error');
      return;
    }

    setSubmitting(true);
    const res = await registerGuard(formData);
    setSubmitting(false);

    if (res && res.success) {
      navigate('/dashboard');
    }
  };

  return (
    <div className="ppms-registration-page">
      <div className="reg-split-container">
        <div className="reg-left-panel">
          <div className="logo-card">
            <BrandLogo size="lg" variant="dark" showText to="/" />
          </div>

          <div className="create-account-badge">
            <div className="user-icon-circle">
              <FiShield />
            </div>
            <h2>Guard Enrollment</h2>
            <p>Register a Gate Security Officer for Gate A, B, C, or D</p>
          </div>

          <div className="requirements-card">
            <div className="req-title">
              <FiInfo className="info-icon" />
              <span>Security Requirements</span>
            </div>
            <ul>
              <li>• Select assigned Port Gate Post (Gate A – Gate D)</li>
              <li>• Unique ISD + 10-digit mobile number and email</li>
              <li>• Validated Govt ID proof (Aadhaar, PAN, Passport, etc.)</li>
            </ul>
          </div>
        </div>

        <div className="reg-right-panel">
          <div className="form-inner">
            <div className="form-header">
              <h2>Guard Officer Registration</h2>
              <p>Create a Guard Terminal account linked to any port gate</p>
            </div>

            <form onSubmit={handleSubmit} className="actual-registration-form">
              <div className="form-row-2">
                <div className="input-field">
                  <label>
                    Officer Full Name <span className="req">*</span>
                  </label>
                  <div className="input-wrap">
                    <FiUser className="input-icon" />
                    <input
                      type="text"
                      name="fullName"
                      value={formData.fullName}
                      onChange={handleChange}
                      placeholder="e.g. Officer Karan Joshi"
                      required
                    />
                  </div>
                </div>

                <div className="input-field">
                  <label>
                    Official Email <span className="req">*</span>
                  </label>
                  <div className="input-wrap">
                    <FiMail className="input-icon" />
                    <input
                      type="email"
                      name="email"
                      value={formData.email}
                      onChange={handleChange}
                      placeholder="e.g. karan.gateb@portpass.port"
                      required
                    />
                  </div>
                </div>
              </div>

              <div className="form-row-2">
                <div className="input-field">
                  <label>
                    Assigned Port Gate <span className="req">*</span>
                  </label>
                  <div className="input-wrap select-wrap">
                    <select
                      name="assignedGate"
                      value={formData.assignedGate}
                      onChange={handleChange}
                      required
                    >
                      {GATE_OPTIONS.map((g) => (
                        <option key={g.code} value={g.code}>{g.label}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="input-field">
                  <label>
                    Duty Shift <span className="req">*</span>
                  </label>
                  <div className="input-wrap select-wrap">
                    <select
                      name="shift"
                      value={formData.shift}
                      onChange={handleChange}
                    >
                      <option value="day">Day Shift (06:00 - 18:00)</option>
                      <option value="night">Night Shift (18:00 - 06:00)</option>
                      <option value="evening">Evening Shift (14:00 - 22:00)</option>
                      <option value="rotating_24_7">24/7 Security Rotation</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="form-row-2">
                <div className="input-field">
                  <label>
                    Mobile Number (ISD + 10 Digits) <span className="req">*</span>
                  </label>
                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <select
                      name="countryCode"
                      value={formData.countryCode}
                      onChange={handleChange}
                      aria-label="Country Calling Code"
                      style={{
                        width: '125px',
                        padding: '0.65rem 0.5rem',
                        borderRadius: '8px',
                        border: '1px solid #cbd5e1',
                        background: '#fff',
                        fontSize: '0.85rem'
                      }}
                    >
                      {ISD_CODES.map((isd) => (
                        <option key={isd.code} value={isd.code}>{isd.label}</option>
                      ))}
                    </select>
                    <div className="input-wrap" style={{ flex: 1 }}>
                      <FiPhone className="input-icon" />
                      <input
                        type="tel"
                        inputMode="numeric"
                        maxLength={10}
                        name="phone"
                        value={formData.phone}
                        onChange={handleChange}
                        placeholder="10-digit mobile"
                        required
                      />
                    </div>
                  </div>
                </div>

                <div className="input-field">
                  <label>Badge Number (Optional)</label>
                  <div className="input-wrap">
                    <FiShield className="input-icon" />
                    <input
                      type="text"
                      name="badgeNumber"
                      value={formData.badgeNumber}
                      onChange={handleChange}
                      placeholder="Auto-generated if left blank"
                    />
                  </div>
                </div>
              </div>

              <div className="form-row-2">
                <div className="input-field">
                  <label>
                    ID Proof Type <span className="req">*</span>
                  </label>
                  <div className="input-wrap select-wrap">
                    <select
                      name="idProofType"
                      value={formData.idProofType}
                      onChange={handleChange}
                      required
                    >
                      {ID_PROOF_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>{opt.label}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="input-field">
                  <label>
                    ID Proof Number <span className="req">*</span>
                  </label>
                  <div className="input-wrap">
                    <FiCreditCard className="input-icon" />
                    <input
                      type="text"
                      name="idProofNumber"
                      value={formData.idProofNumber}
                      onChange={handleChange}
                      placeholder={idProofCfg.placeholder}
                      maxLength={idProofCfg.maxLength}
                      required
                    />
                  </div>
                  <small style={{ color: '#64748b', fontSize: '0.75rem', marginTop: '0.25rem', display: 'block' }}>
                    {idProofCfg.hint}
                  </small>
                </div>
              </div>

              <div className="input-field">
                <label>Station / Residential Address</label>
                <div className="input-wrap">
                  <textarea
                    name="address"
                    rows="2"
                    value={formData.address}
                    onChange={handleChange}
                    placeholder="e.g. Marine Security Quarters, Port Sector 2"
                  ></textarea>
                </div>
              </div>

              <div className="form-row-2">
                <div className="input-field">
                  <label>
                    Password <span className="req">*</span> (min 6 chars)
                  </label>
                  <div className="input-wrap">
                    <FiLock className="input-icon" />
                    <input
                      type="password"
                      name="password"
                      value={formData.password}
                      onChange={handleChange}
                      placeholder="Choose password"
                      required
                    />
                  </div>
                </div>

                <div className="input-field">
                  <label>
                    Confirm Password <span className="req">*</span>
                  </label>
                  <div className="input-wrap">
                    <FiLock className="input-icon" />
                    <input
                      type="password"
                      name="confirmPassword"
                      value={formData.confirmPassword}
                      onChange={handleChange}
                      placeholder="Re-type password"
                      required
                    />
                  </div>
                </div>
              </div>

              <div className="form-actions">
                <button
                  type="submit"
                  className="submit-register-btn"
                  disabled={submitting}
                >
                  <FiCheckCircle className="check-icon" />
                  <span>{submitting ? 'Creating Guard Account...' : 'Register Guard & Open Terminal'}</span>
                </button>
              </div>

              <div className="login-redirect-link">
                Already have a guard account?
                <Link to="/login">Login here</Link>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default GuardRegister;
