import React, { useState, useEffect } from 'react';
import Navbar from '../components/Navbar';
import Logo from '../components/Logo';
import { API_BASE_URL } from '../config/api';

export default function Dashboard() {
  const [userEmail, setUserEmail] = useState('');
  const [userName, setUserName] = useState('Visitor');
  const [visitorId, setVisitorId] = useState('PPV-00000');
  const [activeSection, setActiveSection] = useState('dashboard');
  const [passes, setPasses] = useState([]);
  const [selectedPass, setSelectedPass] = useState(null); // For modal view
  
  // Pass Form inputs
  const [passForm, setPassForm] = useState({
    visitorName: '',
    purpose: '',
    vehicleNumber: '',
    visitDate: '',
    visitTime: '',
    duration: '1 Day'
  });

  const [formAlert, setFormAlert] = useState(null);

  const fetchPasses = async () => {
    try {
      const token = localStorage.getItem("portpassToken");
      if (token) {
        const res = await fetch(`${API_BASE_URL}/api/passes/my`, {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });
        const data = await res.json();
        if (res.ok && data.success && Array.isArray(data.data)) {
          const formatted = data.data.map((p) => ({
            id: p.passNumber || p.id || p._id,
            _id: p._id || p.id,
            passNumber: p.passNumber,
            visitorName: p.visitorName,
            purpose: p.purpose,
            vehicleNumber: p.vehicleNumber || 'N/A',
            visitDate: p.visitDate ? String(p.visitDate).split('T')[0] : '',
            visitTime: p.visitDate ? new Date(p.visitDate).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '10:00 AM',
            duration: p.duration,
            destination: p.destination,
            gateName: p.gateName,
            status: p.status ? p.status.charAt(0).toUpperCase() + p.status.slice(1).toLowerCase() : 'Pending',
            checkInTime: p.checkInTime,
            checkOutTime: p.checkOutTime,
            authorizedBy: p.approvedBy ? (p.approvedBy.name || 'Admin') : null,
            rejectReason: p.rejectReason,
            createdAt: p.createdAt
          }));
          setPasses(formatted);
          localStorage.setItem("portpassPasses", JSON.stringify(formatted));
          return;
        }
      }
    } catch (err) {
      console.warn('Could not fetch passes from backend API, using cached state:', err);
    }

    const storedPasses = localStorage.getItem("portpassPasses");
    if (storedPasses) {
      try {
        setPasses(JSON.parse(storedPasses));
      } catch (e) {
        setPasses([]);
      }
    }
  };

  useEffect(() => {
    // 1. Session check
    if (localStorage.getItem("portpassLoggedIn") !== "true") {
      window.location.href = "/login";
      return;
    }

    const email = localStorage.getItem("portpassUserEmail") || "";
    setUserEmail(email);

    // Get visitor name from registration or fall back to capitalized email prefix
    const storedName = localStorage.getItem("portpassUserFullName");
    if (storedName) {
      setUserName(storedName);
    } else if (email) {
      const prefix = email.split('@')[0];
      setUserName(prefix.charAt(0).toUpperCase() + prefix.slice(1));
    }

    const storedId = localStorage.getItem("portpassVisitorId");
    if (storedId) {
      setVisitorId(storedId);
    }

    // 2. Fetch passes from backend API
    fetchPasses();
  }, []);

  const handleLogout = () => {
    localStorage.removeItem("portpassLoggedIn");
    localStorage.removeItem("portpassToken");
    localStorage.removeItem("portpassUserEmail");
    localStorage.removeItem("portpassUserFullName");
    localStorage.removeItem("portpassVisitorId");
    window.location.href = "/login";
  };

  // Form handle change
  const handleFormChange = (e) => {
    setPassForm({
      ...passForm,
      [e.target.name]: e.target.value
    });
  };

  // Form submit for new pass
  const handleApplyPass = async (e) => {
    e.preventDefault();
    setFormAlert(null);

    if (!passForm.visitorName.trim() || !passForm.purpose.trim() || !passForm.visitDate || !passForm.visitTime) {
      setFormAlert({ type: 'danger', msg: 'Please fill all required pass information fields.' });
      return;
    }

    const token = localStorage.getItem("portpassToken");
    try {
      if (token) {
        const res = await fetch(`${API_BASE_URL}/api/passes`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({
            visitorName: passForm.visitorName.trim(),
            purpose: passForm.purpose.trim(),
            vehicleNumber: passForm.vehicleNumber.trim(),
            visitDate: passForm.visitDate,
            visitTime: passForm.visitTime,
            duration: passForm.duration,
            destination: 'Berth 1 - Main Container Terminal'
          })
        });

        const data = await res.json();
        if (res.ok && data.success) {
          setFormAlert({ type: 'success', msg: `Gate Pass application submitted successfully! ID: ${data.data?.passNumber || data.data?.id}` });
          fetchPasses();
          
          setPassForm({
            visitorName: userName,
            purpose: '',
            vehicleNumber: '',
            visitDate: '',
            visitTime: '',
            duration: '1 Day'
          });

          setTimeout(() => {
            setActiveSection('my_passes');
            setFormAlert(null);
          }, 1500);
          return;
        } else {
          setFormAlert({ type: 'danger', msg: data.message || 'Error submitting pass application.' });
          return;
        }
      }
    } catch (err) {
      console.warn('Backend pass application failed, executing fallback:', err);
    }

    // Fallback for offline demo
    const randomIdNum = Math.floor(1000 + Math.random() * 9000);
    const newPass = {
      id: `PP-2026-${randomIdNum}`,
      visitorName: passForm.visitorName.trim(),
      purpose: passForm.purpose.trim(),
      vehicleNumber: passForm.vehicleNumber.trim() || 'N/A',
      visitDate: passForm.visitDate,
      visitTime: passForm.visitTime,
      duration: passForm.duration,
      status: 'Pending',
      createdAt: new Date().toISOString()
    };

    const updatedPasses = [newPass, ...passes];
    setPasses(updatedPasses);
    localStorage.setItem("portpassPasses", JSON.stringify(updatedPasses));

    setPassForm({
      visitorName: userName,
      purpose: '',
      vehicleNumber: '',
      visitDate: '',
      visitTime: '',
      duration: '1 Day'
    });

    setFormAlert({ type: 'success', msg: `Gate Pass application submitted successfully! ID: ${newPass.id}` });
    
    setTimeout(() => {
      setActiveSection('my_passes');
      setFormAlert(null);
    }, 1500);
  };

  // Calculate Metrics
  const totalCount = passes.length;
  const approvedCount = passes.filter(p => p.status === 'Approved' || p.status === 'Active').length;
  const pendingCount = passes.filter(p => p.status === 'Pending').length;
  const rejectedCount = passes.filter(p => p.status === 'Rejected').length;

  return (
    <div className="min-height-vh d-flex flex-column">
      <Navbar />

      <div className="dashboard-container">
        
        {/* Left Sidebar */}
        <aside className="sidebar text-white d-flex flex-column justify-content-between">
          <div>
            {/* Sidebar Branding */}
            <div className="px-4 py-3 mb-3 border-bottom border-secondary d-flex align-items-center">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#00a8cc" strokeWidth="2.5" className="me-2">
                <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                <path d="M7 11V7a5 5 0 0 1 10 0v4" />
              </svg>
              <span className="fw-bold text-uppercase tracking-wider small">PORTPASS SafeGuard</span>
            </div>

            <ul className="sidebar-menu">
              <li>
                <button
                  onClick={() => setActiveSection('dashboard')}
                  className={`sidebar-link border-0 w-100 text-start bg-transparent ${activeSection === 'dashboard' ? 'active' : ''}`}
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="me-2" style={{ verticalAlign: 'middle' }}>
                    <rect x="3" y="3" width="7" height="9" />
                    <rect x="14" y="3" width="7" height="5" />
                    <rect x="14" y="12" width="7" height="9" />
                    <rect x="3" y="16" width="7" height="5" />
                  </svg>
                  Dashboard
                </button>
              </li>
              <li>
                <button
                  onClick={() => {
                    setActiveSection('apply');
                    // Pre-fill name if form is empty
                    setPassForm(prev => ({ ...prev, visitorName: userName }));
                  }}
                  className={`sidebar-link border-0 w-100 text-start bg-transparent ${activeSection === 'apply' ? 'active' : ''}`}
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="me-2" style={{ verticalAlign: 'middle' }}>
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                    <polyline points="14 2 14 8 20 8" />
                    <line x1="12" y1="18" x2="12" y2="12" />
                    <line x1="9" y1="15" x2="15" y2="15" />
                  </svg>
                  Apply Pass
                </button>
              </li>
              <li>
                <button
                  onClick={() => setActiveSection('my_passes')}
                  className={`sidebar-link border-0 w-100 text-start bg-transparent ${activeSection === 'my_passes' ? 'active' : ''}`}
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="me-2" style={{ verticalAlign: 'middle' }}>
                    <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
                    <line x1="12" y1="11" x2="12" y2="17" />
                    <line x1="9" y1="14" x2="15" y2="14" />
                  </svg>
                  My Passes
                </button>
              </li>
              <li>
                <button
                  onClick={() => setActiveSection('status')}
                  className={`sidebar-link border-0 w-100 text-start bg-transparent ${activeSection === 'status' ? 'active' : ''}`}
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="me-2" style={{ verticalAlign: 'middle' }}>
                    <circle cx="12" cy="12" r="10" />
                    <polyline points="12 6 12 12 16 14" />
                  </svg>
                  Pass Status
                </button>
              </li>
              <li>
                <button
                  onClick={() => setActiveSection('profile')}
                  className={`sidebar-link border-0 w-100 text-start bg-transparent ${activeSection === 'profile' ? 'active' : ''}`}
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="me-2" style={{ verticalAlign: 'middle' }}>
                    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                    <circle cx="12" cy="7" r="4" />
                  </svg>
                  Profile Settings
                </button>
              </li>
            </ul>
          </div>

          {/* Sidebar Footer Logout */}
          <div className="p-3 border-top border-secondary">
            <button
              onClick={handleLogout}
              className="btn btn-danger w-100 py-2 d-flex align-items-center justify-content-center border-0 shadow-sm"
              style={{ background: 'linear-gradient(135deg, #d62828 0%, #e76f51 100%)' }}
            >
              <svg width="16" height="16" fill="currentColor" className="bi bi-box-arrow-right me-2" viewBox="0 0 16 16">
                <path fillRule="evenodd" d="M10 12.5a.5.5 0 0 1-.5.5h-8a.5.5 0 0 1-.5-.5v-9a.5.5 0 0 1 .5-.5h8a.5.5 0 0 1 .5.5v2a.5.5 0 0 0 1 0v-2A1.5 1.5 0 0 0 9.5 2h-8A1.5 1.5 0 0 0 0 3.5v9A1.5 1.5 0 0 0 1.5 14h8a1.5 1.5 0 0 0 1.5-1.5v-2a.5.5 0 0 0-1 0v2z"/>
                <path fillRule="evenodd" d="M15.854 8.354a.5.5 0 0 0 0-.708l-3-3a.5.5 0 0 0-.708.708L14.293 7.5H5.5a.5.5 0 0 0 0 1h8.793l-2.147 2.146a.5.5 0 0 0 .708.708l3-3z"/>
              </svg>
              Logout
            </button>
          </div>
        </aside>

        {/* Main Content Area */}
        <main className="main-content">
          
          {/* SECTION 1: DASHBOARD LANDING */}
          {activeSection === 'dashboard' && (
            <div>
              {/* Welcome Banner */}
              <div className="welcome-banner shadow-sm">
                <div className="row align-items-center justify-content-between">
                  <div className="col-md-8 text-start">
                    <h2 className="fw-bold mb-2">Welcome Back, {userName}!</h2>
                    <p className="lead fs-6 mb-0 opacity-90">
                      Welcome to the smart tracing logistics. Actionable control rooms, digital security options, and instant container gate clearances.
                    </p>
                  </div>
                  <div className="col-md-4 text-md-end mt-3 mt-md-0">
                    <button
                      onClick={() => setActiveSection('apply')}
                      className="btn btn-cyan px-4 py-2 text-navy-dark fw-bold d-inline-flex align-items-center"
                    >
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="me-2">
                        <line x1="12" y1="5" x2="12" y2="19"></line>
                        <line x1="5" y1="12" x2="19" y2="12"></line>
                      </svg>
                      Apply New Pass
                    </button>
                  </div>
                </div>
              </div>

              {/* Metrics Summary Cards Grid */}
              <div className="row g-4 mb-5">
                <div className="col-xl-3 col-sm-6">
                  <div className="metric-card bg-metric-total">
                    <div className="metric-card-info">
                      <span className="metric-card-num">{totalCount}</span>
                      <span className="metric-card-label">Total Passes</span>
                    </div>
                    {/* SVG File icon */}
                    <svg width="36" height="36" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24">
                      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                      <polyline points="14 2 14 8 20 8" />
                    </svg>
                  </div>
                </div>

                <div className="col-xl-3 col-sm-6">
                  <div className="metric-card bg-metric-active">
                    <div className="metric-card-info">
                      <span className="metric-card-num">{approvedCount}</span>
                      <span className="metric-card-label">Approved / Active</span>
                    </div>
                    {/* SVG Check icon */}
                    <svg width="36" height="36" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24">
                      <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" strokeLinecap="round" />
                      <polyline points="22 4 12 14.01 9 11.01" />
                    </svg>
                  </div>
                </div>

                <div className="col-xl-3 col-sm-6">
                  <div className="metric-card bg-metric-pending">
                    <div className="metric-card-info">
                      <span className="metric-card-num">{pendingCount}</span>
                      <span className="metric-card-label">Pending Review</span>
                    </div>
                    {/* SVG Clock icon */}
                    <svg width="36" height="36" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24">
                      <circle cx="12" cy="12" r="10" />
                      <polyline points="12 6 12 12 16 14" />
                    </svg>
                  </div>
                </div>

                <div className="col-xl-3 col-sm-6">
                  <div className="metric-card bg-metric-rejected">
                    <div className="metric-card-info">
                      <span className="metric-card-num">{rejectedCount}</span>
                      <span className="metric-card-label">Rejected Passes</span>
                    </div>
                    {/* SVG Close Alert icon */}
                    <svg width="36" height="36" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24">
                      <circle cx="12" cy="12" r="10" />
                      <line x1="15" y1="9" x2="9" y2="15" />
                      <line x1="9" y1="9" x2="15" y2="15" />
                    </svg>
                  </div>
                </div>
              </div>

              {/* Recent Pass Requests Table */}
              <div className="card card-custom p-4 mb-4">
                <div className="d-flex justify-content-between align-items-center mb-3">
                  <h5 className="fw-bold text-navy-dark mb-0">Recent Pass Requests</h5>
                  <button 
                    onClick={() => setActiveSection('my_passes')} 
                    className="btn btn-link text-cyan fw-bold text-decoration-none p-0 small"
                  >
                    View All &rarr;
                  </button>
                </div>
                
                <div className="table-responsive">
                  <table className="table table-custom table-hover mb-0">
                    <thead>
                      <tr>
                        <th>Pass ID</th>
                        <th>Visitor Name</th>
                        <th>Purpose of Visit</th>
                        <th>Status</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {passes.length === 0 ? (
                        <tr>
                          <td colSpan="5" className="text-center text-muted py-4">
                            No recent gate pass requests found. Click "Apply Pass" to create one.
                          </td>
                        </tr>
                      ) : (
                        passes.slice(0, 3).map((pass, idx) => (
                          <tr key={idx}>
                            <td className="fw-bold text-navy-mid">{pass.id}</td>
                            <td>{pass.visitorName}</td>
                            <td>{pass.purpose}</td>
                            <td>
                              <span className={`badge ${
                                pass.status === 'Approved' ? 'bg-success' : 
                                pass.status === 'Pending' ? 'bg-warning text-dark' : 'bg-danger'
                              }`}>
                                {pass.status.toUpperCase()}
                              </span>
                            </td>
                            <td>
                              <button
                                onClick={() => setSelectedPass(pass)}
                                className="btn btn-cyan btn-sm px-3"
                              >
                                View Pass
                              </button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Portal Access Information Section */}
              <div className="card card-custom bg-white p-4">
                <h5 className="fw-bold text-navy-dark mb-2">PORTPASS ACCESS INFORMATION</h5>
                <p className="text-secondary mb-0 small">
                  PORTPASS provides a digital visitor registration concept for secure port and harbor environments. The portal demonstrates how visitor information can be organized and presented through a modern web interface. Built for AWD viva and academic assessment.
                </p>
              </div>
            </div>
          )}

          {/* SECTION 2: APPLY PASS FORM */}
          {activeSection === 'apply' && (
            <div className="row justify-content-center">
              <div className="col-lg-8">
                <div className="card card-custom p-4 p-md-5">
                  <h4 className="fw-bold text-navy-dark mb-2">Apply for Gate Pass</h4>
                  <p className="text-muted small mb-4">Submit your visitor port clearance request below</p>

                  {formAlert && (
                    <div className={`alert alert-${formAlert.type}`} role="alert">
                      {formAlert.msg}
                    </div>
                  )}

                  <form onSubmit={handleApplyPass}>
                    
                    <div className="mb-3">
                      <label className="form-label fw-semibold text-navy-dark small">Visitor Full Name</label>
                      <input
                        type="text"
                        className="form-control"
                        name="visitorName"
                        value={passForm.visitorName}
                        onChange={handleFormChange}
                        placeholder="Enter full name"
                        required
                      />
                    </div>

                    <div className="mb-3">
                      <label className="form-label fw-semibold text-navy-dark small">Purpose of Visit</label>
                      <input
                        type="text"
                        className="form-control"
                        name="purpose"
                        value={passForm.purpose}
                        onChange={handleFormChange}
                        placeholder="e.g. Container Inspection, Cargo Loading, Meeting"
                        required
                      />
                    </div>

                    <div className="row">
                      <div className="col-md-6 mb-3">
                        <label className="form-label fw-semibold text-navy-dark small">Vehicle Number (if any)</label>
                        <input
                          type="text"
                          className="form-control"
                          name="vehicleNumber"
                          value={passForm.vehicleNumber}
                          onChange={handleFormChange}
                          placeholder="e.g. MH-04-AB-1234"
                        />
                      </div>
                      <div className="col-md-6 mb-3">
                        <label className="form-label fw-semibold text-navy-dark small">Pass Validity Duration</label>
                        <select
                          className="form-select"
                          name="duration"
                          value={passForm.duration}
                          onChange={handleFormChange}
                        >
                          <option value="1 Day">1 Day (Single Entry)</option>
                          <option value="3 Days">3 Days (Multiple Entries)</option>
                          <option value="1 Week">1 Week (Term Pass)</option>
                        </select>
                      </div>
                    </div>

                    <div className="row">
                      <div className="col-md-6 mb-3">
                        <label className="form-label fw-semibold text-navy-dark small">Visit Date</label>
                        <input
                          type="date"
                          className="form-control"
                          name="visitDate"
                          value={passForm.visitDate}
                          onChange={handleFormChange}
                          required
                        />
                      </div>
                      <div className="col-md-6 mb-4">
                        <label className="form-label fw-semibold text-navy-dark small">Scheduled Time</label>
                        <input
                          type="time"
                          className="form-control"
                          name="visitTime"
                          value={passForm.visitTime}
                          onChange={handleFormChange}
                          required
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      className="btn btn-cyan w-100 py-2 fw-bold"
                    >
                      Submit Pass Application
                    </button>
                  </form>
                </div>
              </div>
            </div>
          )}

          {/* SECTION 3: MY PASSES */}
          {activeSection === 'my_passes' && (
            <div className="card card-custom p-4">
              <div className="d-flex justify-content-between align-items-center mb-3">
                <h4 className="fw-bold text-navy-dark mb-0">My Port Entry Passes</h4>
                <span className="badge bg-navy-mid text-white px-3 py-2 fs-6 rounded-pill">Total: {totalCount}</span>
              </div>
              
              <div className="table-responsive">
                <table className="table table-custom table-hover mb-0">
                  <thead>
                    <tr>
                      <th>Pass ID</th>
                      <th>Visitor Name</th>
                      <th>Purpose</th>
                      <th>Validity</th>
                      <th>Visit Date / Time</th>
                      <th>Status</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {passes.length === 0 ? (
                      <tr>
                        <td colSpan="7" className="text-center text-muted py-5">
                          No gate passes submitted yet. Use the 'Apply Pass' tab to submit a clearance request.
                        </td>
                      </tr>
                    ) : (
                      passes.map((pass, idx) => (
                        <tr key={idx}>
                          <td className="fw-bold text-navy-mid">{pass.id}</td>
                          <td>{pass.visitorName}</td>
                          <td>{pass.purpose}</td>
                          <td>{pass.duration}</td>
                          <td>{pass.visitDate} ({pass.visitTime})</td>
                          <td>
                            <span className={`badge ${
                              pass.status === 'Approved' ? 'bg-success' : 
                              pass.status === 'Pending' ? 'bg-warning text-dark' : 'bg-danger'
                            }`}>
                              {pass.status.toUpperCase()}
                            </span>
                          </td>
                          <td>
                            <button
                              onClick={() => setSelectedPass(pass)}
                              className="btn btn-cyan btn-sm px-3"
                            >
                              View Pass
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* SECTION 4: PASS STATUS */}
          {activeSection === 'status' && (
            <div className="card card-custom p-4">
              <h4 className="fw-bold text-navy-dark mb-3">Port Pass Security Log Status</h4>
              
              <div className="alert alert-info border-0 shadow-sm d-flex align-items-center mb-4">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="me-2 text-primary flex-shrink-0">
                  <circle cx="12" cy="12" r="10"></circle>
                  <line x1="12" y1="16" x2="12" y2="12"></line>
                  <line x1="12" y1="8" x2="12.01" y2="8"></line>
                </svg>
                <div className="small text-start">
                  This panel displays real-time clearances from Harbor Security control logs. All active passes require a government photo ID scan at Gate checkposts.
                </div>
              </div>

              <div className="row g-4">
                {passes.length === 0 ? (
                  <div className="col-12 text-center text-muted py-5">
                    No active entry clearance registers available.
                  </div>
                ) : (
                  passes.map((pass, idx) => (
                    <div className="col-md-6" key={idx}>
                      <div className={`card h-100 p-4 border-2 ${
                        pass.status === 'Approved' ? 'border-success' : 
                        pass.status === 'Pending' ? 'border-warning' : 'border-danger'
                      }`} style={{ background: '#fcfdff', borderRadius: '12px' }}>
                        <div className="d-flex justify-content-between mb-3">
                          <div>
                            <span className="text-secondary small">REGISTER LOG</span>
                            <h5 className="fw-bold text-navy-mid mb-0">{pass.id}</h5>
                          </div>
                          <span className={`badge px-3 py-2 h-fit ${
                            pass.status === 'Approved' ? 'bg-success' : 
                            pass.status === 'Pending' ? 'bg-warning text-dark' : 'bg-danger'
                          }`} style={{ alignSelf: 'center' }}>
                            {pass.status.toUpperCase()}
                          </span>
                        </div>

                        <div className="row text-start g-2 mb-3">
                          <div className="col-6">
                            <span className="text-muted d-block small">Visitor</span>
                            <span className="fw-semibold text-navy-dark">{pass.visitorName}</span>
                          </div>
                          <div className="col-6">
                            <span className="text-muted d-block small">Vehicle Info</span>
                            <span className="fw-semibold text-navy-dark">{pass.vehicleNumber}</span>
                          </div>
                          <div className="col-6">
                            <span className="text-muted d-block small">Expected Visit</span>
                            <span className="fw-semibold text-navy-dark">{pass.visitDate}</span>
                          </div>
                          <div className="col-6">
                            <span className="text-muted d-block small">Pass Type</span>
                            <span className="fw-semibold text-navy-dark">{pass.duration}</span>
                          </div>
                        </div>

                        <button
                          onClick={() => setSelectedPass(pass)}
                          className="btn btn-outline-cyan w-100 mt-auto btn-sm"
                        >
                          Show digital gate pass
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* SECTION 5: PROFILE SETTINGS */}
          {activeSection === 'profile' && (
            <div className="row justify-content-center">
              <div className="col-lg-8">
                <div className="card card-custom p-4 p-md-5">
                  <h4 className="fw-bold text-navy-dark mb-4">PORTPASS Visitor Profile</h4>
                  
                  <div className="text-center mb-4">
                    <div className="p-3 bg-light rounded-circle d-inline-block border border-secondary shadow-sm mb-3">
                      <svg width="60" height="60" fill="none" stroke="var(--navy-mid)" strokeWidth="1.5" viewBox="0 0 24 24">
                        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                        <circle cx="12" cy="7" r="4" />
                      </svg>
                    </div>
                    <h5 className="fw-bold mb-0 text-navy-dark">{userName}</h5>
                    <span className="badge bg-secondary mt-1">{userEmail || 'visitor@portpass.com'}</span>
                    <div className="mt-2"><span className="badge bg-info text-dark">ID: {visitorId}</span></div>
                  </div>

                  <div className="card bg-light border-0 p-4 rounded-4 mb-4 text-start">
                    <div className="row g-3">
                      <div className="col-sm-6">
                        <span className="text-muted d-block small">Account Type</span>
                        <span className="fw-semibold text-navy-mid">Visitor Clearing Portal</span>
                      </div>
                      <div className="col-sm-6">
                        <span className="text-muted d-block small">Authorization Role</span>
                        <span className="fw-semibold text-navy-mid">External Contractor</span>
                      </div>
                      <div className="col-sm-6">
                        <span className="text-muted d-block small">Visitor ID Code</span>
                        <span className="fw-semibold text-navy-mid">{visitorId}</span>
                      </div>
                      <div className="col-sm-6">
                        <span className="text-muted d-block small">Access Status</span>
                        <span className="badge bg-success px-3 py-1.5 mt-1 fs-7">ACTIVE</span>
                      </div>
                      <div className="col-sm-6">
                        <span className="text-muted d-block small">Clearance Level</span>
                        <span className="badge bg-cyan text-navy-dark px-3 py-1.5 mt-1 fs-7">READY</span>
                      </div>
                    </div>
                  </div>

                  <div className="text-start">
                    <h5 className="fw-bold text-navy-dark small mb-3">Portal Security Statement</h5>
                    <p className="text-muted small mb-0">
                      As an authorized registered contractor on PORTPASS, your personal profile data is securely salted and compiled using scrypt cryptography algorithms. For verification demonstration purposes, your profile information can be simulated here. Any updates or changes in your credentials must be reported to the Harbor master.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

        </main>
      </div>

      {/* PORTPASS DIGITAL GATE PASS MODAL (POPUP) */}
      {selectedPass && (
        <div className="modal show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(11, 19, 43, 0.85)' }} role="dialog">
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content border-cyan border-2 rounded-4 shadow-lg overflow-hidden">
              
              {/* Pass Header */}
              <div className="modal-header bg-navy-dark text-white border-bottom border-secondary p-3">
                <Logo width={35} height={35} showText={true} textClass="text-cyan" />
                <button
                  type="button"
                  className="btn-close btn-close-white shadow-none"
                  onClick={() => setSelectedPass(null)}
                  aria-label="Close"
                ></button>
              </div>

              {/* Pass Body (Gate Ticket Concept) */}
              <div className="modal-body p-4 bg-white text-dark text-start">
                <div className="text-center mb-3">
                  <span className="text-uppercase tracking-wider fw-bold text-muted small">Port Authority Entry Pass</span>
                  <h4 className="fw-extrabold text-navy-dark mt-1 mb-2">{selectedPass.id}</h4>
                  
                  <span className={`badge px-3 py-2 fs-6 ${
                    selectedPass.status === 'Approved' ? 'bg-success' : 
                    selectedPass.status === 'Pending' ? 'bg-warning text-dark' : 'bg-danger'
                  }`}>
                    {selectedPass.status.toUpperCase()}
                  </span>
                </div>

                <hr className="border-secondary opacity-25" />

                <div className="row g-3 small">
                  <div className="col-6">
                    <span className="text-muted d-block">VISITOR NAME</span>
                    <strong className="text-navy-mid">{selectedPass.visitorName}</strong>
                  </div>
                  <div className="col-6">
                    <span className="text-muted d-block">VEHICLE NUMBER</span>
                    <strong className="text-navy-mid">{selectedPass.vehicleNumber}</strong>
                  </div>
                  <div className="col-6">
                    <span className="text-muted d-block">PURPOSE</span>
                    <strong className="text-navy-mid">{selectedPass.purpose}</strong>
                  </div>
                  <div className="col-6">
                    <span className="text-muted d-block">DURATION</span>
                    <strong className="text-navy-mid">{selectedPass.duration}</strong>
                  </div>
                  <div className="col-6">
                    <span className="text-muted d-block">VISIT DATE</span>
                    <strong className="text-navy-mid">{selectedPass.visitDate}</strong>
                  </div>
                  <div className="col-6">
                    <span className="text-muted d-block">SCHEDULED TIME</span>
                    <strong className="text-navy-mid">{selectedPass.visitTime}</strong>
                  </div>
                </div>

                <hr className="border-secondary opacity-25" />

                {/* Simulated Barcode */}
                <div className="d-flex flex-column align-items-center py-2 bg-light rounded-3 border">
                  {/* Barcode lines via CSS */}
                  <div className="d-flex justify-content-center align-items-center mb-1" style={{ height: '40px', letterSpacing: '2px', opacity: 0.8 }}>
                    <div style={{ width: '3px', height: '100%', background: 'black', margin: '0 1px' }}></div>
                    <div style={{ width: '1px', height: '100%', background: 'black', margin: '0 1px' }}></div>
                    <div style={{ width: '4px', height: '100%', background: 'black', margin: '0 1px' }}></div>
                    <div style={{ width: '2px', height: '100%', background: 'black', margin: '0 1px' }}></div>
                    <div style={{ width: '1px', height: '100%', background: 'black', margin: '0 1px' }}></div>
                    <div style={{ width: '3px', height: '100%', background: 'black', margin: '0 1px' }}></div>
                    <div style={{ width: '4px', height: '100%', background: 'black', margin: '0 1px' }}></div>
                    <div style={{ width: '2px', height: '100%', background: 'black', margin: '0 1px' }}></div>
                    <div style={{ width: '1px', height: '100%', background: 'black', margin: '0 1px' }}></div>
                    <div style={{ width: '3px', height: '100%', background: 'black', margin: '0 1px' }}></div>
                    <div style={{ width: '2px', height: '100%', background: 'black', margin: '0 1px' }}></div>
                    <div style={{ width: '4px', height: '100%', background: 'black', margin: '0 1px' }}></div>
                    <div style={{ width: '1px', height: '100%', background: 'black', margin: '0 1px' }}></div>
                    <div style={{ width: '3px', height: '100%', background: 'black', margin: '0 1px' }}></div>
                    <div style={{ width: '1px', height: '100%', background: 'black', margin: '0 1px' }}></div>
                    <div style={{ width: '2px', height: '100%', background: 'black', margin: '0 1px' }}></div>
                  </div>
                  <span className="text-secondary font-monospace" style={{ fontSize: '0.72rem' }}>{selectedPass.id}</span>
                </div>

                <div className="alert alert-warning text-center mt-3 mb-0 py-2 border-0 small" style={{ fontSize: '0.78rem' }}>
                  <strong>NOTICE:</strong> Show this barcode at Harbor Gate 3 for screening.
                </div>
              </div>

              {/* Pass Footer */}
              <div className="modal-footer bg-light justify-content-center p-2">
                <button
                  type="button"
                  className="btn btn-cyan btn-sm px-4 fw-bold"
                  onClick={() => setSelectedPass(null)}
                >
                  Close Gate Pass
                </button>
              </div>

            </div>
          </div>
        </div>
      )}

      {/* Footer */}
      <footer className="bg-navy-dark text-white text-center py-4 border-top border-secondary mt-auto">
        <div className="container">
          <p className="mb-0 small opacity-75">&copy; 2026 PORTPASS Port Pass Management System. Developed for AWD Viva.</p>
        </div>
      </footer>
    </div>
  );
}
