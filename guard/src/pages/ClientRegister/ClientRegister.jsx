import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  FiUser,
  FiMail,
  FiPhone,
  FiLock,
  FiCalendar,
  FiCreditCard,
  FiMapPin,
  FiUserPlus,
  FiCheckCircle,
  FiXCircle,
  FiInfo,
  FiCheck,
  FiX,
  FiArrowRight,
  FiShield
} from 'react-icons/fi';
import BrandLogo from '../../components/BrandLogo/BrandLogo';
import StatusBadge from '../../components/StatusBadge/StatusBadge';
import { usePasses } from '../../context/PassContext';
import { API_BASE_URL } from '../../config/api';
import {
  ID_PROOF_OPTIONS,
  getIdProofConfig,
  formatIdProofInput,
  validateIdProofNumber,
  formatIdProofLabel,
  ISD_CODES,
  formatPhoneInput,
  validatePhoneNumber
} from '../../utils/idProof';
import './ClientRegister.scss';

const ClientRegister = () => {
  const { addToast, requestPass, addLocalPass, passes, acceptPass, rejectPass, registerUser } = usePasses();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    registerAs: 'Visitor / Contractor',
    fullName: '',
    email: '',
    countryCode: '+91',
    phone: '',
    gender: 'Male',
    dob: '2000-01-01',
    idProofType: 'aadhaar',
    idProofNumber: '',
    entryGate: 'Gate A - North Terminal',
    address: '',
    password: '',
    confirmPassword: ''
  });

  const [createdPassNo, setCreatedPassNo] = useState(null);
  const [assignedVisitorId, setAssignedVisitorId] = useState('');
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

    if (formData.password && formData.confirmPassword && formData.password !== formData.confirmPassword) {
      addToast('error', 'Passwords do not match.', 'Validation Error');
      return;
    }

    const finalPassword = formData.password || 'password123';
    const cleanFormData = { ...formData, password: finalPassword };

    setSubmitting(true);

    try {
      // Save credentials via auth API
      const regResult = await registerUser(cleanFormData);
      if (!regResult || !regResult.success) {
        setSubmitting(false);
        return;
      }

      const generatedClientId =
        regResult.data?.user?.clientId ||
        regResult.data?.data?.user?.clientId ||
        regResult.data?.client?.clientId ||
        '';
      setAssignedVisitorId(generatedClientId);

      // Persist real Pass in MongoDB using the newly registered visitor's JWT token
      const visitorToken = regResult.data?.token || regResult.data?.data?.token;
      let issuedPassNo = null;

      if (visitorToken) {
        const passRes = await fetch(`${API_BASE_URL}/api/passes`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${visitorToken}`
          },
          body: JSON.stringify({
            visitorName: formData.fullName,
            purpose: 'Port Access, Inspection & Operations',
            destination: 'Berth 1 - Main Container Terminal',
            duration: '8 Hours',
            vehicleNumber: 'GJ-06-CD-4521',
            passType: 'visitor',
            gate: formData.entryGate || 'Gate A - North Terminal'
          })
        });
        const passJson = await passRes.json();
        if (passRes.ok && passJson.success && passJson.data) {
          const added = addLocalPass(passJson.data);
          issuedPassNo = added?.passNo || passJson.data.passNumber;
        }
      }

      if (!issuedPassNo) {
        const pass = requestPass({
          visitorId: generatedClientId,
          visitorName: formData.fullName,
          email: formData.email,
          phone: `${formData.countryCode} ${formData.phone}`,
          gender: formData.gender,
          company: 'Port Visiting Contractor',
          purpose: 'Port Access, Inspection & Operations',
          destination: 'Berth 1 - Main Container Terminal',
          duration: '8 Hours',
          vehicleNo: 'GJ-06-CD-4521',
          idProofType: formData.idProofType,
          idProofNumber: formData.idProofNumber,
          gate: formData.entryGate || 'Gate A - North Terminal'
        });
        issuedPassNo = pass.passNo;
      }

      setSubmitting(false);
      setCreatedPassNo(issuedPassNo);
      addToast(
        'success',
        `Account registered${generatedClientId ? ` (Visitor ID: ${generatedClientId})` : ''} & Pass ${issuedPassNo} saved for ${formData.entryGate}!`,
        'Pass Generated'
      );
    } catch (err) {
      setSubmitting(false);
      addToast('error', err.message || 'Registration failed.', 'Registration Error');
    }
  };

  // Find the live pass object in context so acceptance/rejection updates reactively
  const currentPass = (passes || []).find((p) => (p.passNo || p.passNumber) === createdPassNo);

  const handleSimulateAccept = async () => {
    if (createdPassNo) {
      await acceptPass(createdPassNo);
    }
  };

  const handleSimulateReject = async () => {
    if (createdPassNo) {
      await rejectPass(createdPassNo, 'Security check requirement not fulfilled');
    }
  };

  return (
    <div className="ppms-registration-page">
      <div className="reg-split-container">
        {/* Left Side - Navy Panel */}
        <div className="reg-left-panel">
          <div className="logo-card">
            <BrandLogo size="lg" variant="dark" showText to="/" />
          </div>

          <div className="create-account-badge">
            <div className="user-icon-circle">
              <FiUserPlus />
            </div>
            <h2>Create Account</h2>
            <p>Register in the PORTPASS portal</p>
          </div>

          <div className="requirements-card">
            <div className="req-title">
              <FiInfo className="info-icon" />
              <span>Requirements</span>
            </div>
            <ul>
              <li>• Valid email and mobile number</li>
              <li>• Official Government identification (Aadhaar, Passport, Voter ID, etc.)</li>
              <li>• Permanent residential address details</li>
            </ul>
          </div>
        </div>

        {/* Right Side - Form or Digital Pass Screen */}
        <div className="reg-right-panel">
          {!createdPassNo ? (
            <div className="form-inner">
              <div className="form-header">
                <h2>Registration</h2>
                <p>Create your portal account (Visitor ID is auto-generated on submit)</p>
              </div>

              <form onSubmit={handleSubmit} className="actual-registration-form">
                {/* Row 1: Register AS & Full Name */}
                <div className="form-row-2">
                  <div className="input-field">
                    <label>
                      Register AS <span className="req">*</span>
                    </label>
                    <div className="input-wrap select-wrap">
                      <select
                        name="registerAs"
                        value={formData.registerAs}
                        onChange={handleChange}
                        required
                      >
                        <option value="Visitor / Contractor">Visitor / Contractor</option>
                        <option value="Port Agent">Port Agent</option>
                        <option value="Cargo Operator">Cargo Operator</option>
                      </select>
                    </div>
                  </div>

                  <div className="input-field">
                    <label>
                      Full Name <span className="req">*</span>
                    </label>
                    <div className="input-wrap">
                      <FiUser className="input-icon" />
                      <input
                        type="text"
                        name="fullName"
                        value={formData.fullName}
                        onChange={handleChange}
                        placeholder="Ghoghari Smit"
                        required
                      />
                    </div>
                  </div>
                </div>

                {/* Row 2: Email Address */}
                <div className="input-field">
                  <label>
                    Email Address <span className="req">*</span>
                  </label>
                  <div className="input-wrap">
                    <FiMail className="input-icon" />
                    <input
                      type="email"
                      name="email"
                      value={formData.email}
                      onChange={handleChange}
                      placeholder="smit@gmail.com"
                      required
                    />
                  </div>
                </div>

                {/* Row 3: Mobile Number, Gender, Date of Birth */}
                <div className="form-row-3">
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
                    <small style={{ color: '#64748b', fontSize: '0.73rem', marginTop: '0.25rem', display: 'block' }}>
                      10 digits only (no duplicate numbers)
                    </small>
                  </div>

                  <div className="input-field">
                    <label>
                      Gender <span className="req">*</span>
                    </label>
                    <div className="input-wrap select-wrap">
                      <select
                        name="gender"
                        value={formData.gender}
                        onChange={handleChange}
                        required
                      >
                        <option value="Male">Male</option>
                        <option value="Female">Female</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>
                  </div>

                  <div className="input-field">
                    <label>
                      Date of Birth <span className="req">*</span>
                    </label>
                    <div className="input-wrap">
                      <input
                        type="date"
                        name="dob"
                        value={formData.dob}
                        onChange={handleChange}
                        required
                      />
                    </div>
                  </div>
                </div>

                {/* Row 4: ID Proof Type & ID Proof Number */}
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

                {/* Port Gate Checkpoint Selection */}
                <div className="input-field">
                  <label>
                    Authorized Entry Port Gate <span className="req">*</span>
                  </label>
                  <div className="input-wrap select-wrap">
                    <select
                      name="entryGate"
                      value={formData.entryGate}
                      onChange={handleChange}
                      required
                    >
                      <option value="Gate A - North Terminal">Gate A - North Terminal (Berth 1-2 Container Area)</option>
                      <option value="Gate B - South Container Hub">Gate B - South Container Hub (Berth 3-4 Pier)</option>
                      <option value="Gate C - East Bulk Cargo Pier">Gate C - East Bulk Cargo Pier (Berth 5-6 Liquid Bulk)</option>
                      <option value="Gate D - West Customs & Agent Gate">Gate D - West Customs & Agent Gate (Clearance Terminal)</option>
                    </select>
                  </div>
                </div>

                {/* Row 5: Address */}
                <div className="input-field">
                  <label>
                    Address <span className="req">*</span>
                  </label>
                  <div className="input-wrap">
                    <textarea
                      name="address"
                      rows="2"
                      value={formData.address}
                      onChange={handleChange}
                      placeholder="Sector 2, Harbor Logistics Park"
                      required
                    ></textarea>
                  </div>
                </div>

                {/* Row 6: Password & Confirm Password */}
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

                {/* Submit button */}
                <div className="form-actions">
                  <button
                    type="submit"
                    className="submit-register-btn"
                    disabled={submitting}
                  >
                    <FiCheckCircle className="check-icon" />
                    <span>{submitting ? 'Submitting & Generating Pass...' : 'Submit & Register'}</span>
                  </button>
                </div>

                <div className="login-redirect-link">
                  Already have a portal account?
                  <Link to="/login">Login here</Link>
                </div>
              </form>
            </div>
          ) : (
            /* Digital Pass Take & Accept/Reject Screen */
            <div className="digital-pass-card-screen">
              <div className="pass-issued-banner">
                <div className="shield-icon">
                  <FiShield />
                </div>
                <div>
                  <h3>PortPass Digital Pass Issued</h3>
                  <p>Your entry clearance request has been forwarded to the Gate Guard.</p>
                </div>
              </div>

              {/* Real Pass Card Display */}
              {currentPass && (
                <div className={`official-gate-pass-ticket ${(currentPass.status || '').toLowerCase()}`}>
                  <div className="ticket-header">
                    <div className="ticket-brand">
                      <strong>PORTPASS GATE ACCESS PASS</strong>
                      <span>Official Maritime Terminal Clearance</span>
                    </div>
                    <StatusBadge status={currentPass.status} size="sm" />
                  </div>

                  <div className="ticket-body">
                    <div className="ticket-col">
                      <div className="meta-line">
                        <span className="lbl">Pass Number:</span>
                        <span className="val pass-no-val">{currentPass.passNo || currentPass.passNumber}</span>
                      </div>
                      {(assignedVisitorId || currentPass.visitorId) && (
                        <div className="meta-line">
                          <span className="lbl">Visitor ID:</span>
                          <span className="val pass-no-val">{assignedVisitorId || currentPass.visitorId}</span>
                        </div>
                      )}
                      <div className="meta-line">
                        <span className="lbl">Visitor Name:</span>
                        <span className="val">{currentPass.visitorName}</span>
                      </div>
                      <div className="meta-line">
                        <span className="lbl">Mobile:</span>
                        <span className="val">{currentPass.phone}</span>
                      </div>
                      <div className="meta-line">
                        <span className="lbl">ID Proof:</span>
                        <span className="val">
                          {formatIdProofLabel(currentPass.idProofType)} ({currentPass.idProofNumber})
                        </span>
                      </div>
                    </div>

                    <div className="ticket-col">
                      <div className="meta-line">
                        <span className="lbl">Destination:</span>
                        <span className="val">{currentPass.destination}</span>
                      </div>
                      <div className="meta-line">
                        <span className="lbl">Duration:</span>
                        <span className="val">{currentPass.duration}</span>
                      </div>
                      <div className="meta-line">
                        <span className="lbl">Vehicle:</span>
                        <span className="val">{currentPass.vehicleNo}</span>
                      </div>
                      <div className="meta-line">
                        <span className="lbl">Status:</span>
                        <span className="val status-bold">{currentPass.status}</span>
                      </div>
                    </div>
                  </div>

                  {currentPass.rejectReason && (
                    <div className="ticket-rejection-alert">
                      <strong>Rejection Note:</strong> {currentPass.rejectReason}
                    </div>
                  )}

                  {/* Pass Acceptance or Rejection by Guard Gate Officer */}
                  <div className="ticket-guard-test-bar">
                    <span className="test-lbl">Guard Gate Authorization:</span>
                    <div className="test-btns">
                      {currentPass.status === 'Pending' && (
                        <>
                          <button
                            type="button"
                            className="btn-pass-accept"
                            onClick={handleSimulateAccept}
                            title="Accept Pass at Gate"
                          >
                            <FiCheck /> Guard Accept Pass
                          </button>
                          <button
                            type="button"
                            className="btn-pass-reject"
                            onClick={handleSimulateReject}
                            title="Reject Pass at Gate"
                          >
                            <FiX /> Guard Reject Pass
                          </button>
                        </>
                      )}
                      {currentPass.status === 'Approved' && (
                        <span className="status-confirmed approved">
                          ✔ Pass Accepted & Approved by Security Guard at {currentPass.gate || 'Assigned Gate'}!
                        </span>
                      )}
                      {currentPass.status === 'Rejected' && (
                        <span className="status-confirmed rejected">
                          ✖ Pass Rejected by Security Guard at {currentPass.gate || 'Assigned Gate'}!
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Navigation Actions */}
              <div className="pass-actions-row">
                <button
                  type="button"
                  className="btn-goto-guard"
                  onClick={() => navigate('/dashboard')}
                >
                  Open Guard Terminal to Manage Passes <FiArrowRight />
                </button>
                <button
                  type="button"
                  className="btn-register-another"
                  onClick={() => {
                    setCreatedPassNo(null);
                    setAssignedVisitorId('');
                    setFormData({
                      registerAs: 'Visitor / Contractor',
                      fullName: '',
                      email: '',
                      countryCode: '+91',
                      phone: '',
                      gender: 'Male',
                      dob: '2000-01-01',
                      idProofType: 'aadhaar',
                      idProofNumber: '',
                      entryGate: 'Gate A - North Terminal',
                      address: '',
                      password: '',
                      confirmPassword: ''
                    });
                  }}
                >
                  Register Another Visitor
                </button>
                <button
                  type="button"
                  className="btn-goto-login"
                  onClick={() => navigate('/login')}
                >
                  Go to Login
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ClientRegister;
