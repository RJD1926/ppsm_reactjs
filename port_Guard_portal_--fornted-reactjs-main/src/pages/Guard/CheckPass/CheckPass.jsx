import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  FiSearch,
  FiCheckCircle,
  FiXCircle,
  FiAlertTriangle,
  FiCamera,
  FiUser,
  FiBriefcase,
  FiCalendar,
  FiClock,
  FiCheck,
  FiLogOut,
  FiRefreshCw,
  FiShield,
  FiMapPin,
  FiInfo
} from 'react-icons/fi';
import Button from '../../../components/Button/Button';
import StatusBadge from '../../../components/StatusBadge/StatusBadge';
import { usePasses, normalizeStatus } from '../../../context/PassContext';
import './CheckPass.scss';

const CheckPass = () => {
  const { checkInPass, checkOutPass, verifyPass, guardProfile, addToast } = usePasses();

  const [activeTab, setActiveTab] = useState('manual'); // 'manual' | 'qr'
  const [passInput, setPassInput] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);
  const [scannedPass, setScannedPass] = useState(null);
  const [scanError, setScanError] = useState(null);
  const [cameraActive, setCameraActive] = useState(false);

  // Verification lookup helper
  const executeVerification = async (idToSearch) => {
    const cleanId = (idToSearch || passInput).trim().toUpperCase();
    if (!cleanId) return;

    setIsVerifying(true);
    setScanError(null);
    setScannedPass(null);

    try {
      const res = await verifyPass(cleanId);

      if (res.success && res.data) {
        const p = res.data.pass || res.data;
        const visitorObj = p.visitor || p.client || {};
        const normalized = {
          id: p.passNumber || p.passNo || cleanId,
          passNumber: p.passNumber || p.passNo || cleanId,
          clientName: p.clientName || visitorObj.name || visitorObj.fullName || 'Visitor',
          company: p.company || visitorObj.company || 'Port Logistics',
          email: p.email || visitorObj.email || '',
          phone: p.phone || visitorObj.phone || '',
          passType: p.passType ? p.passType.toUpperCase() : 'STANDARD VISITOR',
          status: normalizeStatus(p.status),
          validFrom: p.validFrom ? new Date(p.validFrom).toLocaleString() : (p.issueDate || 'Today'),
          validUntil: p.validUntil ? new Date(p.validUntil).toLocaleString() : (p.duration || '8 Hours'),
          gate: p.gateName || (p.gate && p.gate.gateName) || p.gateCode || guardProfile.assignedGate,
          checkIn: p.checkInTime ? new Date(p.checkInTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : null,
          checkOut: p.checkOutTime ? new Date(p.checkOutTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : null,
          purpose: p.purpose || 'Port Access & Operations',
          rejectReason: p.rejectionReason || p.rejectReason || null
        };
        setScannedPass(normalized);
        addToast('success', `Pass ${normalized.id} verified for ${normalized.clientName}.`, 'Clearance Verified');
      } else {
        setScanError({
          title: 'Verification Failed',
          message: res.message || `Pass ${cleanId} could not be verified.`
        });
        addToast('error', res.message || `Pass ${cleanId} verification failed.`, 'Verification Failed');
      }
    } catch (err) {
      setScanError({
        title: 'Invalid Pass Credential',
        message: err.message || `Credential ${cleanId} is not recognized in the Port Authority manifest database.`
      });
      addToast('error', err.message || `Pass ID ${cleanId} was not found.`, 'Verification Failed');
    } finally {
      setIsVerifying(false);
    }
  };

  const handleManualSubmit = (e) => {
    e.preventDefault();
    executeVerification(passInput);
  };

  const handleSimulatedScan = (sampleId) => {
    setPassInput(sampleId);
    executeVerification(sampleId);
  };

  const handleCheckIn = async () => {
    if (!scannedPass) return;
    const targetId = scannedPass.passNumber || scannedPass.id;
    const res = await checkInPass(targetId);
    if (res.success) {
      const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      setScannedPass((prev) => (prev ? { ...prev, status: 'Active', checkIn: timeStr } : null));
    }
  };

  const handleCheckOut = async () => {
    if (!scannedPass) return;
    const targetId = scannedPass.passNumber || scannedPass.id;
    const res = await checkOutPass(targetId);
    if (res.success) {
      const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      setScannedPass((prev) => (prev ? { ...prev, status: 'Used', checkOut: timeStr } : null));
    }
  };

  const handleReset = () => {
    setPassInput('');
    setScannedPass(null);
    setScanError(null);
  };

  return (
    <div className="ppms-check-pass-page">
      <div className="page-header">
        <div>
          <h2>Gate Verification Terminal</h2>
          <p>Instant pass credential check, barcode scanning, and checkpoint entry authorization.</p>
        </div>
        <div className="gate-pill">
          <FiMapPin className="icon" />
          <span>{guardProfile.assignedGate || guardProfile.gate || 'Gate A - North Terminal'}</span>
        </div>
      </div>

      <div className="verification-grid">
        {/* Left Side: Input / Scanner Controls */}
        <div className="search-control-panel glass-panel">
          {/* Mode Tabs */}
          <div className="scanner-tabs">
            <button
              type="button"
              className={`tab-btn ${activeTab === 'manual' ? 'active' : ''}`}
              onClick={() => setActiveTab('manual')}
            >
              <FiSearch /> Manual Pass ID
            </button>
            <button
              type="button"
              className={`tab-btn ${activeTab === 'qr' ? 'active' : ''}`}
              onClick={() => {
                setActiveTab('qr');
                setCameraActive(true);
              }}
            >
              <FiCamera /> QR Barcode Scanner
            </button>
          </div>

          {activeTab === 'manual' ? (
            <div className="manual-search-view">
              <div className="instruction-box">
                <FiShield className="shield-icon" />
                <h3>Enter Client Pass ID</h3>
                <p>Input the unique alphanumeric ticket identifier presented by the client.</p>
              </div>

              <form onSubmit={handleManualSubmit} className="pass-search-form">
                <div className="input-box">
                  <FiSearch className="icon" />
                  <input
                    type="text"
                    value={passInput}
                    onChange={(e) => setPassInput(e.target.value)}
                    placeholder="e.g. PP-8021, PP-8022"
                    autoFocus
                  />
                </div>
                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  loading={isVerifying}
                  disabled={!passInput.trim()}
                >
                  Verify Clearance
                </Button>
              </form>

              {/* Sample Quick Selectors for easy testing */}
              <div className="sample-id-pills">
                <span className="label">Quick Test Passes:</span>
                <div className="pills-row">
                  <button
                    type="button"
                    className="pill approved"
                    onClick={() => handleSimulatedScan('PP-8022')}
                  >
                    PP-8022 (Approved)
                  </button>
                  <button
                    type="button"
                    className="pill active"
                    onClick={() => handleSimulatedScan('PP-8021')}
                  >
                    PP-8021 (Active)
                  </button>
                  <button
                    type="button"
                    className="pill rejected"
                    onClick={() => handleSimulatedScan('PP-8027')}
                  >
                    PP-8027 (Rejected)
                  </button>
                  <button
                    type="button"
                    className="pill expired"
                    onClick={() => handleSimulatedScan('PP-8026')}
                  >
                    PP-8026 (Expired)
                  </button>
                </div>
              </div>
            </div>
          ) : (
            /* QR Scan Simulation View */
            <div className="qr-scanner-view">
              <div className="video-scanner-viewport">
                <div className="viewfinder-overlay">
                  <div className="corner tl"></div>
                  <div className="corner tr"></div>
                  <div className="corner bl"></div>
                  <div className="corner br"></div>
                  <div className="scanner-line"></div>
                </div>
                <div className="camera-sim-feed">
                  <FiCamera className="feed-icon" />
                  <span>Optical Camera Sensor Active</span>
                  <small>Targeting 2D Matrix / QR Code</small>
                </div>
              </div>

              <div className="qr-actions">
                <span className="qr-guide-text">Click below to simulate scanning a client mobile pass:</span>
                <div className="sample-qr-triggers">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleSimulatedScan('PP-8022')}
                  >
                    Scan PP-8022 (Approved)
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleSimulatedScan('PP-8021')}
                  >
                    Scan PP-8021 (Active Inside)
                  </Button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Right Side: Verification Result Card */}
        <div className="result-display-panel">
          <AnimatePresence mode="wait">
            {!scannedPass && !scanError && (
              <motion.div
                key="empty"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="empty-verification-state glass-panel"
              >
                <div className="empty-icon-wrap">
                  <FiShield />
                </div>
                <h3>Awaiting Pass Verification</h3>
                <p>
                  Scan a QR code or enter a Pass ID on the left to verify client identity, security clearance, and gate eligibility.
                </p>
              </motion.div>
            )}

            {/* Error / Invalid Pass State */}
            {scanError && (
              <motion.div
                key="error"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                className="verification-error-card"
              >
                <div className="error-header">
                  <FiXCircle className="error-icon" />
                  <div>
                    <h3>{scanError.title}</h3>
                    <p>{scanError.message}</p>
                  </div>
                </div>
                <div className="error-actions">
                  <Button variant="outline" size="sm" onClick={handleReset}>
                    Try Another Pass ID
                  </Button>
                </div>
              </motion.div>
            )}

            {/* Valid or Evaluated Pass Result Card */}
            {scannedPass && (
              <motion.div
                key={scannedPass.id}
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className={`pass-clearance-card ${(scannedPass.status || '').toLowerCase()}`}
              >
                {/* Status Bar */}
                <div className={`clearance-banner banner-${(scannedPass.status || '').toLowerCase()}`}>
                  <div className="status-label">
                    {scannedPass.status === 'Approved' && <FiCheckCircle className="icon" />}
                    {scannedPass.status === 'Active' && <FiShield className="icon" />}
                    {scannedPass.status === 'Rejected' && <FiXCircle className="icon" />}
                    {scannedPass.status === 'Expired' && <FiAlertTriangle className="icon" />}
                    {scannedPass.status === 'Used' && <FiCheck className="icon" />}
                    <span>GATE STATUS: {(scannedPass.status || '').toUpperCase()}</span>
                  </div>
                  <span className="pass-code">{scannedPass.id}</span>
                </div>

                <div className="clearance-body">
                  {/* Client Summary Header */}
                  <div className="client-head">
                    <div className="avatar">
                      {(scannedPass.clientName || 'V').charAt(0)}
                    </div>
                    <div className="info">
                      <h3>{scannedPass.clientName}</h3>
                      <span className="company">{scannedPass.company}</span>
                      <span className="email">{scannedPass.email} • {scannedPass.phone}</span>
                    </div>
                  </div>

                  {/* Verification Details Grid */}
                  <div className="details-grid">
                    <div className="grid-item">
                      <span className="lbl">Pass Category</span>
                      <span className="val">{scannedPass.passType}</span>
                    </div>
                    <div className="grid-item">
                      <span className="lbl">Current State</span>
                      <StatusBadge status={scannedPass.status} />
                    </div>
                    <div className="grid-item">
                      <span className="lbl">Authorized From</span>
                      <span className="val">{scannedPass.validFrom}</span>
                    </div>
                    <div className="grid-item">
                      <span className="lbl">Valid Until</span>
                      <span className="val">{scannedPass.validUntil}</span>
                    </div>
                    <div className="grid-item">
                      <span className="lbl">Target Checkpoint</span>
                      <span className="val">{scannedPass.gate}</span>
                    </div>
                    <div className="grid-item">
                      <span className="lbl">Gate Check-In</span>
                      <span className="val highlight">{scannedPass.checkIn || 'Not Yet Logged'}</span>
                    </div>
                    {scannedPass.checkOut && (
                      <div className="grid-item">
                        <span className="lbl">Gate Check-Out</span>
                        <span className="val">{scannedPass.checkOut}</span>
                      </div>
                    )}
                    <div className="grid-item full">
                      <span className="lbl">Purpose & Clearance Details</span>
                      <p className="purpose">{scannedPass.purpose}</p>
                    </div>

                    {scannedPass.rejectReason && (
                      <div className="grid-item full error-alert">
                        <span className="lbl">Denied Clearance Reason:</span>
                        <p>{scannedPass.rejectReason}</p>
                      </div>
                    )}
                  </div>

                  {/* Guard Gate Actions */}
                  <div className="guard-actions-footer">
                    {scannedPass.status === 'Approved' && (
                      <Button
                        variant="success"
                        size="lg"
                        icon={FiCheck}
                        onClick={handleCheckIn}
                      >
                        Authorize & Mark Check-In
                      </Button>
                    )}

                    {scannedPass.status === 'Active' && (
                      <Button
                        variant="primary"
                        size="lg"
                        icon={FiLogOut}
                        onClick={handleCheckOut}
                      >
                        Log Departure & Check-Out
                      </Button>
                    )}

                    {scannedPass.status === 'Used' && (
                      <div className="status-note completed">
                        <FiCheckCircle />
                        <span>This client has already completed their port visit and checked out.</span>
                      </div>
                    )}

                    {scannedPass.status === 'Rejected' && (
                      <div className="status-note alert">
                        <FiXCircle />
                        <span>Access Denied. Pass rejected by Port Security Administrator. Do not permit entry.</span>
                      </div>
                    )}

                    {scannedPass.status === 'Expired' && (
                      <div className="status-note alert">
                        <FiAlertTriangle />
                        <span>Access Denied. Validity timeframe expired. Client must re-apply.</span>
                      </div>
                    )}

                    <Button
                      variant="outline"
                      size="sm"
                      icon={FiRefreshCw}
                      onClick={handleReset}
                    >
                      Clear & Next Pass
                    </Button>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
};

export default CheckPass;
