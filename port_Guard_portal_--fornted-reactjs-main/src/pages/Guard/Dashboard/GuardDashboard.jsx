import React, { useState, useEffect } from 'react';
import {
  FiEye,
  FiCheck,
  FiX,
  FiLogOut,
  FiCheckCircle,
  FiXCircle,
  FiClock,
  FiMapPin,
  FiUser,
  FiTruck,
  FiAlertCircle,
  FiShield,
  FiActivity
} from 'react-icons/fi';
import StatusBadge from '../../../components/StatusBadge/StatusBadge';
import Modal from '../../../components/Modal/Modal';
import Button from '../../../components/Button/Button';
import { usePasses } from '../../../context/PassContext';
import './GuardDashboard.scss';

const GuardDashboard = () => {
  const {
    passes,
    gates,
    selectedGate,
    setSelectedGate,
    acceptPass,
    rejectPass,
    checkInPass,
    checkOutPass,
    fetchPasses,
    fetchGates
  } = usePasses();

  const [searchInput, setSearchInput] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('All');
  const [activeFilter, setActiveFilter] = useState({ search: '', status: 'All' });
  const [selectedPass, setSelectedPass] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [isRejecting, setIsRejecting] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    fetchPasses();
    fetchGates();
  }, [fetchPasses, fetchGates]);

  const handleApplyFilter = () => {
    setActiveFilter({
      search: searchInput.trim(),
      status: selectedStatus
    });
  };

  const handleClearFilter = () => {
    setSearchInput('');
    setSelectedStatus('All');
    setActiveFilter({ search: '', status: 'All' });
    setSelectedGate('ALL');
  };

  const filteredPasses = (passes || []).filter((p) => {
    const sTerm = (activeFilter.search || '').toLowerCase();
    const visitorName = (p.visitorName || '').toLowerCase();
    const passNo = (p.passNo || p.passNumber || '').toLowerCase();
    const vehicleNo = (p.vehicleNo || '').toLowerCase();
    const company = (p.company || '').toLowerCase();
    const purpose = (p.purpose || '').toLowerCase();

    const matchesSearch =
      !sTerm ||
      visitorName.includes(sTerm) ||
      passNo.includes(sTerm) ||
      vehicleNo.includes(sTerm) ||
      company.includes(sTerm) ||
      purpose.includes(sTerm);

    const matchesStatus =
      activeFilter.status === 'All' ||
      (p.status && p.status.toLowerCase() === activeFilter.status.toLowerCase());

    const safeGate = String(selectedGate || 'ALL');
    const passGate = String(p.gate || '');
    const matchesGate =
      safeGate === 'ALL' ||
      passGate.toLowerCase().includes(safeGate.toLowerCase()) ||
      (safeGate.includes('Gate A') && (!p.gate || passGate.includes('Gate A')));

    return matchesSearch && matchesStatus && matchesGate;
  });

  // Guard Gate Actions
  const handleAcceptPass = async (passNo) => {
    setActionLoading(true);
    await acceptPass(passNo);
    const updated = passes.find((p) => (p.passNo || p.passNumber) === passNo);
    setSelectedPass(updated ? { ...updated, status: 'Approved' } : null);
    setActionLoading(false);
  };

  const handleRejectPass = async (passNo) => {
    if (!rejectReason.trim()) {
      setIsRejecting(true);
      return;
    }
    setActionLoading(true);
    await rejectPass(passNo, rejectReason);
    const updated = passes.find((p) => (p.passNo || p.passNumber) === passNo);
    setSelectedPass(updated ? { ...updated, status: 'Rejected', rejectReason } : null);
    setIsRejecting(false);
    setRejectReason('');
    setActionLoading(false);
  };

  const handleCheckIn = async (passNo) => {
    setActionLoading(true);
    const res = await checkInPass(passNo);
    if (res.success) {
      const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      setSelectedPass((prev) => (prev ? { ...prev, status: 'Active', checkIn: timeStr } : null));
    }
    setActionLoading(false);
  };

  const handleCheckOut = async (passNo) => {
    setActionLoading(true);
    const res = await checkOutPass(passNo);
    if (res.success) {
      const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      setSelectedPass((prev) => (prev ? { ...prev, status: 'Used', checkOut: timeStr } : null));
    }
    setActionLoading(false);
  };

  return (
    <div className="ppms-check-pass-status-page">
      {/* Top Header */}
      <div className="status-page-header">
        <div className="title-area">
          <h2>Check Pass Status</h2>
          <p>Track recent pass requests and their current status</p>
        </div>

        <div className="search-filter-controls">
          <input
            type="text"
            placeholder="Search..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleApplyFilter()}
          />

          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
          >
            <option value="All">All</option>
            <option value="Approved">Approved</option>
            <option value="Pending">Pending</option>
            <option value="Active">Active</option>
            <option value="Used">Used</option>
            <option value="Rejected">Rejected</option>
          </select>

          <button type="button" className="btn-apply-filter" onClick={handleApplyFilter}>
            Apply
          </button>
          {(activeFilter.search || activeFilter.status !== 'All' || selectedGate !== 'ALL') && (
            <button type="button" className="btn-clear-filter" onClick={handleClearFilter}>
              Clear
            </button>
          )}
        </div>
      </div>

      {/* Port Gate System Bar showing all gates (A, B, C, D) and guards */}
      <div className="port-gate-system-bar">
        <div className="gate-bar-header">
          <div className="header-left">
            <FiShield className="shield-icon" />
            <div>
              <span className="bar-title">Port Gate System Network</span>
              <span className="bar-subtitle">
                Active Checkpoints: Gate A, Gate B, Gate C, Gate D
              </span>
            </div>
          </div>
          <div className="active-gate-indicator">
            <FiActivity className="pulse-icon" />
            <span>Active Sector: {selectedGate === 'ALL' ? 'All Port Gates' : selectedGate}</span>
          </div>
        </div>

        <div className="gate-cards-strip">
          <div
            className={`gate-chip-card ${selectedGate === 'ALL' ? 'active' : ''}`}
            onClick={() => setSelectedGate('ALL')}
          >
            <div className="chip-top">
              <span className="gate-letter all">ALL</span>
              <span className="gate-status-pill online">Online</span>
            </div>
            <strong className="gate-label">All Port Gates</strong>
            <span className="guard-duty">Network Wide Traffic</span>
            <span className="gate-traffic">Total Passes: {(passes || []).length}</span>
          </div>

          {(gates || []).map((g) => (
            <div
              key={g.id || g.gateCode}
              className={`gate-chip-card ${selectedGate === g.name ? 'active' : ''}`}
              onClick={() => setSelectedGate(g.name)}
            >
              <div className="chip-top">
                <span className="gate-letter">Gate {g.gateLetter}</span>
                <span className="gate-status-pill online">Open</span>
              </div>
              <strong className="gate-label">{g.name}</strong>
              <span className="guard-duty">Guard: {g.guardName}</span>
              <span className="gate-traffic">{g.trafficCount} Gate Logs</span>
            </div>
          ))}
        </div>
      </div>

      {/* Section Title */}
      <div className="passes-table-section">
        <div className="section-header-row">
          <h3 className="section-title">Recent Passes</h3>
          <span className="results-count">
            Showing {filteredPasses.length} records{' '}
            {selectedGate !== 'ALL' && `(Filtered by ${selectedGate})`}
          </span>
        </div>

        <div className="passes-table-card">
          <div className="table-responsive">
            <table className="passes-status-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Pass No</th>
                  <th>Visitor Name</th>
                  <th>Gate Station</th>
                  <th>Purpose</th>
                  <th>Destination</th>
                  <th>Duration</th>
                  <th>Vehicle No</th>
                  <th>Status</th>
                  <th>Visit Count</th>
                  <th>Applied At</th>
                  <th className="text-center">Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredPasses.length > 0 ? (
                  filteredPasses.map((p, idx) => {
                    const passIdentifier = p.passNo || p.passNumber;
                    return (
                      <tr key={passIdentifier || p.id || idx} className={`status-row-${(p.status || '').toLowerCase()}`}>
                        <td>{idx + 1}</td>
                        <td>
                          <strong className="pass-no-code">{passIdentifier}</strong>
                        </td>
                        <td>
                          <div className="visitor-meta-cell">
                            <span className="visitor-name">{p.visitorName}</span>
                            {p.company && <span className="visitor-comp">{p.company}</span>}
                          </div>
                        </td>
                        <td>
                          <span className="gate-badge-pill">
                            {p.gate || 'Gate A - North Terminal'}
                          </span>
                        </td>
                        <td>
                          <span className="purpose-text" title={p.purpose}>
                            {p.purpose}
                          </span>
                        </td>
                        <td>{p.destination}</td>
                        <td>{p.duration}</td>
                        <td>
                          <span className="vehicle-tag">{p.vehicleNo || 'None'}</span>
                        </td>
                        <td>
                          <StatusBadge status={p.status} size="sm" />
                        </td>
                        <td className="text-center">
                          <span className="visit-count-badge">{p.visitCount}</span>
                        </td>
                        <td>
                          <span className="applied-time">{p.appliedAt}</span>
                        </td>
                        <td className="text-center">
                          <div className="table-inline-actions">
                            {p.status === 'Pending' && (
                              <>
                                <button
                                  type="button"
                                  className="table-quick-btn accept"
                                  onClick={() => handleAcceptPass(passIdentifier)}
                                  title="Accept & Approve Pass"
                                  disabled={actionLoading}
                                >
                                  <FiCheck /> Accept
                                </button>
                                <button
                                  type="button"
                                  className="table-quick-btn reject"
                                  onClick={() => {
                                    setSelectedPass(p);
                                    setIsRejecting(true);
                                  }}
                                  title="Reject Pass"
                                  disabled={actionLoading}
                                >
                                  <FiX /> Reject
                                </button>
                              </>
                            )}
                            {p.status === 'Approved' && (
                              <button
                                type="button"
                                className="table-quick-btn in"
                                onClick={() => handleCheckIn(passIdentifier)}
                                title="Mark Gate Check-In"
                                disabled={actionLoading}
                              >
                                <FiCheck /> IN
                              </button>
                            )}
                            {p.status === 'Active' && (
                              <button
                                type="button"
                                className="table-quick-btn out"
                                onClick={() => handleCheckOut(passIdentifier)}
                                title="Mark Gate Check-Out"
                                disabled={actionLoading}
                              >
                                <FiLogOut /> OUT
                              </button>
                            )}
                            <button
                              type="button"
                              className="table-view-btn"
                              onClick={() => {
                                setSelectedPass(p);
                                setIsRejecting(false);
                                setRejectReason('');
                              }}
                              title="View Pass Details"
                            >
                              <FiEye />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={12} className="no-passes-cell">
                      No passes found for selected criteria.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Verification / Action Modal with Accept, Reject, Check-In, Check-Out */}
      {selectedPass && (
        <Modal
          isOpen={Boolean(selectedPass)}
          onClose={() => {
            setSelectedPass(null);
            setIsRejecting(false);
          }}
          title={`Gate Pass Verification: ${selectedPass.passNo || selectedPass.passNumber}`}
          subtitle={`Visitor: ${selectedPass.visitorName} • Assigned Gate: ${selectedPass.gate || 'Gate A'}`}
          footer={
            <div className="modal-footer-actions">
              {/* If status is Pending: Guard can ACCEPT or REJECT */}
              {selectedPass.status === 'Pending' && !isRejecting && (
                <>
                  <button
                    type="button"
                    className="action-btn btn-accept"
                    onClick={() => handleAcceptPass(selectedPass.passNo || selectedPass.passNumber)}
                    disabled={actionLoading}
                  >
                    <FiCheckCircle className="btn-icon" /> Guard Accept & Approve Pass
                  </button>
                  <button
                    type="button"
                    className="action-btn btn-reject"
                    onClick={() => setIsRejecting(true)}
                    disabled={actionLoading}
                  >
                    <FiXCircle className="btn-icon" /> Guard Reject Pass
                  </button>
                </>
              )}

              {/* If status is Approved: Guard can CHECK-IN */}
              {selectedPass.status === 'Approved' && (
                <button
                  type="button"
                  className="action-btn btn-checkin"
                  onClick={() => handleCheckIn(selectedPass.passNo || selectedPass.passNumber)}
                  disabled={actionLoading}
                >
                  <FiCheck className="btn-icon" /> Mark Gate Check-In
                </button>
              )}

              {/* If status is Active: Guard can CHECK-OUT */}
              {selectedPass.status === 'Active' && (
                <button
                  type="button"
                  className="action-btn btn-checkout"
                  onClick={() => handleCheckOut(selectedPass.passNo || selectedPass.passNumber)}
                  disabled={actionLoading}
                >
                  <FiLogOut className="btn-icon" /> Mark Gate Check-Out
                </button>
              )}

              <button
                type="button"
                className="action-btn btn-close"
                onClick={() => {
                  setSelectedPass(null);
                  setIsRejecting(false);
                }}
              >
                Close
              </button>
            </div>
          }
        >
          <div className="pass-detail-grid">
            <div className="detail-item">
              <strong>Pass Number:</strong> <span className="code-val">{selectedPass.passNo || selectedPass.passNumber}</span>
            </div>
            <div className="detail-item">
              <strong>Visitor Full Name:</strong> <span>{selectedPass.visitorName}</span>
            </div>
            <div className="detail-item">
              <strong>Assigned Gate Station:</strong>{' '}
              <span className="gate-hl">{selectedPass.gate || 'Gate A - North Terminal'}</span>
            </div>
            <div className="detail-item">
              <strong>Company / Organization:</strong>{' '}
              <span>{selectedPass.company || 'Visiting Personnel'}</span>
            </div>
            <div className="detail-item">
              <strong>Phone Number:</strong> <span>{selectedPass.phone || 'N/A'}</span>
            </div>
            <div className="detail-item">
              <strong>Government ID Type:</strong> <span>{selectedPass.idProofType || 'Aadhaar Card'}</span>
            </div>
            <div className="detail-item">
              <strong>ID Number:</strong> <span>{selectedPass.idProofNumber || '••••••••••••'}</span>
            </div>
            <div className="detail-item">
              <strong>Destination Berth:</strong> <span>{selectedPass.destination}</span>
            </div>
            <div className="detail-item">
              <strong>Duration Permitted:</strong> <span>{selectedPass.duration}</span>
            </div>
            <div className="detail-item">
              <strong>Vehicle Number:</strong> <span>{selectedPass.vehicleNo || 'None (Walk-in)'}</span>
            </div>
            <div className="detail-item">
              <strong>Current Status:</strong> <StatusBadge status={selectedPass.status} />
            </div>
            <div className="detail-item">
              <strong>Gate In Time:</strong> <span>{selectedPass.checkIn || 'Not Checked In'}</span>
            </div>
            <div className="detail-item">
              <strong>Gate Out Time:</strong> <span>{selectedPass.checkOut || 'Not Checked Out'}</span>
            </div>
            {selectedPass.authorizedBy && (
              <div className="detail-item">
                <strong>Authorization Officer:</strong>{' '}
                <span className="auth-val">{selectedPass.authorizedBy}</span>
              </div>
            )}

            <div className="detail-item full">
              <strong>Purpose of Entry:</strong>
              <p className="purpose-box">{selectedPass.purpose}</p>
            </div>

            {selectedPass.rejectReason && (
              <div className="detail-item full reject-box">
                <strong className="text-danger">Rejection Reason:</strong>
                <p>{selectedPass.rejectReason}</p>
              </div>
            )}

            {/* Rejection Form Drawer if Guard clicked Reject */}
            {isRejecting && (
              <div className="rejection-input-panel">
                <h4>Specify Rejection Reason (Guard Gate Decision)</h4>
                <input
                  type="text"
                  placeholder="e.g. Incomplete IMO Safety induction, Invalid ID proof..."
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  autoFocus
                />
                <div className="rejection-confirm-btns">
                  <button
                    type="button"
                    className="btn-confirm-reject"
                    onClick={() => handleRejectPass(selectedPass.passNo || selectedPass.passNumber)}
                    disabled={actionLoading}
                  >
                    Confirm Rejection
                  </button>
                  <button
                    type="button"
                    className="btn-cancel-reject"
                    onClick={() => setIsRejecting(false)}
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>
        </Modal>
      )}
    </div>
  );
};

export default GuardDashboard;
