import React, { useState } from 'react';
import Navbar from '../components/Navbar';
import Logo from '../components/Logo';
import { API_BASE_URL } from '../config/api';
import {
  ID_PROOF_OPTIONS,
  getIdProofConfig,
  formatIdProofInput,
  validateIdProofNumber,
  ISD_CODES,
  formatPhoneInput,
  validatePhoneNumber
} from '../utils/idProof';

export default function Register() {
  const [formData, setFormData] = useState({
    visitorProfile: '',
    company: '',
    email: '',
    countryCode: '+91',
    mobileNumber: '',
    gender: '',
    dateOfBirth: '',
    idProofType: '',
    idProofNumber: '',
    address: '',
    password: '',
    confirmPassword: ''
  });

  const [alertMsg, setAlertMsg] = useState(null);
  const [alertType, setAlertType] = useState('danger');
  const [isLoading, setIsLoading] = useState(false);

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
      if (name === 'mobileNumber') {
        return {
          ...prev,
          mobileNumber: formatPhoneInput(value)
        };
      }
      return { ...prev, [name]: value };
    });
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setAlertMsg(null);

    // 1. Frontend validation checks
    if (!formData.visitorProfile.trim()) {
      setAlertType('danger');
      setAlertMsg('Visitor Profile name is required.');
      return;
    }

    if (!formData.email.trim()) {
      setAlertType('danger');
      setAlertMsg('Email address is required.');
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(formData.email.trim())) {
      setAlertType('danger');
      setAlertMsg('Please enter a valid email address.');
      return;
    }

    const phoneError = validatePhoneNumber(formData.mobileNumber, true);
    if (phoneError) {
      setAlertType('danger');
      setAlertMsg(phoneError);
      return;
    }

    if (!formData.gender) {
      setAlertType('danger');
      setAlertMsg('Please select your gender.');
      return;
    }

    if (!formData.dateOfBirth) {
      setAlertType('danger');
      setAlertMsg('Date of birth is required.');
      return;
    }

    const idError = validateIdProofNumber(formData.idProofType, formData.idProofNumber, true);
    if (idError) {
      setAlertType('danger');
      setAlertMsg(idError);
      return;
    }

    if (!formData.address.trim()) {
      setAlertType('danger');
      setAlertMsg('Address details are required.');
      return;
    }

    if (formData.password.length < 6) {
      setAlertType('danger');
      setAlertMsg('Password must be at least 6 characters.');
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setAlertType('danger');
      setAlertMsg('Passwords do not match.');
      return;
    }

    setIsLoading(true);

    try {
      const response = await fetch(`${API_BASE_URL}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: formData.visitorProfile.trim(),
          email: formData.email.trim(),
          password: formData.password,
          countryCode: formData.countryCode,
          phone: formData.mobileNumber.trim(),
          role: 'visitor',
          gender: formData.gender,
          dateOfBirth: formData.dateOfBirth,
          idProofType: formData.idProofType,
          idProofNumber: formData.idProofNumber.trim(),
          address: formData.address.trim(),
          company: formData.company.trim() || 'Port Visiting Contractor'
        })
      });

      const data = await response.json();

      if (response.ok && data.success) {
        const assignedVisitorId = data.data?.user?.clientId || data.data?.client?.clientId || '';
        setAlertType('success');
        setAlertMsg(
          assignedVisitorId
            ? `Registration successful! Your Visitor ID is ${assignedVisitorId}. Redirecting to login page...`
            : 'Registration successful! Redirecting to login page...'
        );

        localStorage.setItem('portpassUserFullName', formData.visitorProfile.trim());
        if (assignedVisitorId) {
          localStorage.setItem('portpassVisitorId', assignedVisitorId);
        }

        setFormData({
          visitorProfile: '',
          company: '',
          email: '',
          countryCode: '+91',
          mobileNumber: '',
          gender: '',
          dateOfBirth: '',
          idProofType: '',
          idProofNumber: '',
          address: '',
          password: '',
          confirmPassword: ''
        });

        setTimeout(() => {
          window.location.href = '/login';
        }, 1800);
      } else {
        setAlertType('danger');
        setAlertMsg(data.message || 'Unable to complete registration. Please try again.');
      }
    } catch (error) {
      console.error('Registration API connection failed:', error);

      setAlertType('danger');
      setAlertMsg('Unable to connect to the PPMS server. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="d-flex flex-column min-vh-100">
      <Navbar />
      
      <div className="container py-5 flex-grow-1 d-flex align-items-center">
        <div className="row justify-content-center align-items-stretch w-100 mx-0 mt-2">
          
          {/* Left Column: Red Cranes Image Panel with overlay */}
          <div className="col-lg-5 mb-4 mb-lg-0 px-0 rounded-start overflow-hidden shadow-lg d-none d-lg-block">
            <div className="image-panel-red" style={{ backgroundImage: "url('/images/port-red-cranes.jpg')" }}>
              <div className="panel-overlay text-start h-100 d-flex flex-column justify-content-between">
                <div>
                  <span className="badge bg-cyan text-navy-dark px-3 py-1 fw-bold text-uppercase mb-3">PORTPASS</span>
                  <h2 className="display-6 fw-bold text-white mb-3">Create Account</h2>
                  <p className="text-light opacity-90 mb-4" style={{ lineHeight: '1.6' }}>
                    Register in the PORTPASS portal to submit gate clearance requests and access your digital visitor portal.
                  </p>
                </div>

                {/* Big User-Plus Icon at Bottom */}
                <div className="mt-auto text-center py-4 bg-navy-mid bg-opacity-25 rounded-3 border border-secondary border-opacity-25" style={{ background: 'rgba(28, 37, 65, 0.4)' }}>
                  <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="var(--cyan-accent)" strokeWidth="1.5" className="mb-2">
                    <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                    <circle cx="8.5" cy="7" r="4" />
                    <line x1="20" y1="8" x2="20" y2="14" />
                    <line x1="23" y1="11" x2="17" y2="11" />
                  </svg>
                  <h6 className="fw-bold text-cyan mb-0">Unified Visitor Clearance</h6>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: White Registration Form Card */}
          <div className="col-lg-7 px-0 d-flex align-items-center shadow-lg">
            <div className="card card-custom w-100 p-4 p-md-5 rounded-end border-0" style={{ borderTopLeftRadius: 0, borderBottomLeftRadius: 0 }}>
              
              {/* Header Logo Card */}
              <div className="text-center">
                <div className="form-logo-header">
                  <Logo width={45} height={45} showText={true} textClass="text-white" />
                </div>
                <h3 className="fw-bold text-navy-dark mb-1">Visitor Registration</h3>
                <p className="text-muted small">Create a visitor profile to request harbor gate entry pass</p>
              </div>

              {alertMsg && (
                <div className={`alert alert-${alertType} fade show`} role="alert">
                  {alertMsg}
                </div>
              )}

              <form onSubmit={handleRegister} className="text-start mt-3">
                <div className="row">
                  
                  {/* Visitor Profile (Name) */}
                  <div className="col-md-6 mb-3">
                    <label className="form-label fw-semibold text-navy-dark small">Visitor Profile (Name) *</label>
                    <input
                      type="text"
                      className="form-control py-2 shadow-none"
                      name="visitorProfile"
                      placeholder="Enter your full name"
                      value={formData.visitorProfile}
                      onChange={handleChange}
                      required
                    />
                  </div>

                  {/* Auto-Generated Visitor ID Info */}
                  <div className="col-md-6 mb-3">
                    <label className="form-label fw-semibold text-navy-dark small">
                      Visitor ID <span className="badge bg-info text-dark ms-1">Auto-Generated</span>
                    </label>
                    <input
                      type="text"
                      className="form-control py-2 shadow-none bg-light text-muted fw-semibold"
                      value="Assigned automatically on submit (e.g. C-106)"
                      readOnly
                      disabled
                    />
                  </div>

                  {/* Company / Organization */}
                  <div className="col-12 mb-3">
                    <label className="form-label fw-semibold text-navy-dark small">Company / Organization (Optional)</label>
                    <input
                      type="text"
                      className="form-control py-2 shadow-none"
                      name="company"
                      placeholder="e.g. Oceanic Stevedoring & Freight"
                      value={formData.company}
                      onChange={handleChange}
                    />
                  </div>

                  {/* Email Address */}
                  <div className="col-md-6 mb-3">
                    <label className="form-label fw-semibold text-navy-dark small">Email Address *</label>
                    <input
                      type="email"
                      className="form-control py-2 shadow-none"
                      name="email"
                      placeholder="name@example.com"
                      value={formData.email}
                      onChange={handleChange}
                      required
                    />
                  </div>

                  {/* Phone Number with ISD Code */}
                  <div className="col-md-6 mb-3">
                    <label className="form-label fw-semibold text-navy-dark small">Phone Number (ISD + 10 Digits) *</label>
                    <div className="input-group">
                      <select
                        className="form-select py-2 shadow-none"
                        name="countryCode"
                        value={formData.countryCode}
                        onChange={handleChange}
                        style={{ maxWidth: '140px' }}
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
                        className="form-control py-2 shadow-none"
                        name="mobileNumber"
                        placeholder="10-digit number"
                        value={formData.mobileNumber}
                        onChange={handleChange}
                        required
                      />
                    </div>
                    <small className="text-muted d-block mt-1" style={{ fontSize: '0.76rem' }}>
                      Enter 10 digits only (duplicate mobile numbers are not allowed)
                    </small>
                  </div>

                  {/* Gender */}
                  <div className="col-md-6 mb-3">
                    <label className="form-label fw-semibold text-navy-dark small">Gender *</label>
                    <select
                      className="form-select py-2 shadow-none"
                      name="gender"
                      value={formData.gender}
                      onChange={handleChange}
                      required
                    >
                      <option value="">Select Gender</option>
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                      <option value="Other">Other</option>
                      <option value="Prefer not to say">Prefer not to say</option>
                    </select>
                  </div>

                  {/* Date of Birth */}
                  <div className="col-md-6 mb-3">
                    <label className="form-label fw-semibold text-navy-dark small">Date of Birth *</label>
                    <input
                      type="date"
                      className="form-control py-2 shadow-none"
                      name="dateOfBirth"
                      value={formData.dateOfBirth}
                      onChange={handleChange}
                      required
                    />
                  </div>

                  {/* ID Proof Type */}
                  <div className="col-md-6 mb-3">
                    <label className="form-label fw-semibold text-navy-dark small">ID Proof Type *</label>
                    <select
                      className="form-select py-2 shadow-none"
                      name="idProofType"
                      value={formData.idProofType}
                      onChange={handleChange}
                      required
                    >
                      <option value="">Select ID Type</option>
                      {ID_PROOF_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>{opt.label}</option>
                      ))}
                    </select>
                  </div>

                  {/* ID Proof Number */}
                  <div className="col-md-6 mb-3">
                    <label className="form-label fw-semibold text-navy-dark small">ID Proof Number *</label>
                    <input
                      type="text"
                      className="form-control py-2 shadow-none"
                      name="idProofNumber"
                      placeholder={idProofCfg.placeholder}
                      maxLength={idProofCfg.maxLength}
                      value={formData.idProofNumber}
                      onChange={handleChange}
                      required
                    />
                    <small className="text-muted d-block mt-1" style={{ fontSize: '0.76rem' }}>
                      {idProofCfg.hint}
                    </small>
                  </div>

                  {/* Address */}
                  <div className="col-12 mb-3">
                    <label className="form-label fw-semibold text-navy-dark small">Address *</label>
                    <textarea
                      className="form-control py-2 shadow-none"
                      name="address"
                      rows="3"
                      placeholder="Enter your full home or office address"
                      value={formData.address}
                      onChange={handleChange}
                      required
                    ></textarea>
                  </div>

                  {/* Password */}
                  <div className="col-md-6 mb-3">
                    <label className="form-label fw-semibold text-navy-dark small">Password *</label>
                    <input
                      type="password"
                      className="form-control py-2 shadow-none"
                      name="password"
                      placeholder="Min 6 characters"
                      value={formData.password}
                      onChange={handleChange}
                      required
                    />
                  </div>

                  {/* Confirm Password */}
                  <div className="col-md-6 mb-4">
                    <label className="form-label fw-semibold text-navy-dark small">Confirm Password *</label>
                    <input
                      type="password"
                      className="form-control py-2 shadow-none"
                      name="confirmPassword"
                      placeholder="Must match password"
                      value={formData.confirmPassword}
                      onChange={handleChange}
                      required
                    />
                  </div>

                </div>

                {/* Submit Button */}
                <button
                  type="submit"
                  className="btn btn-cyan w-100 py-2.5 fs-6 mb-3 fw-bold"
                  disabled={isLoading}
                >
                  {isLoading ? (
                    <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                  ) : 'Submit & Register'}
                </button>

                <div className="text-center">
                  <p className="mb-0 text-muted small">
                    Already registered?{' '}
                    <a href="/login" className="text-cyan fw-semibold text-decoration-none">
                      Login here
                    </a>
                  </p>
                </div>
              </form>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
