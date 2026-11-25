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
import { formatIdProofLabel } from '../../../utils/idProof';
import './GuardDashboard.scss';

const normalizeGateCodeToken = (value) => {
  const str = String(value || '').trim().toLowerCase();
  if (!str) return '';
  if (str === 'all') return 'all';
  const match = str.match(/\bgate[-\s_]*([a-z0-9]+)\b/i);
  return match ? `gate-${match[1].toLowerCase()}` : str;
};

const matchesSelectedGate = (passGateValue, selectedGate) => {
  const safeGate = String(selectedGate || 'ALL').trim();
  if (!safeGate || safeGate.toUpperCase() === 'ALL') return true;
  const passLower = String(passGateValue || '').trim().toLowerCase();
  const gateLower = safeGate.toLowerCase();
  if (!passLower) return false;
  if (passLower.includes(gateLower) || gateLower.includes(passLower)) return true;
  const selectedToken = normalizeGateCodeToken(safeGate);
  const passToken = normalizeGateCodeToken(passGateValue);
  return Boolean(selectedToken && passToken && selectedToken === passToken);
};

const matchesPassSearchAndStatus = (pass, searchTerm, statusFilter) => {
  const sTerm = String(searchTerm || '').trim().toLowerCase();
  const matchesSearch =
    !sTerm ||
    [
      pass.visitorName,
      pass.visitorId,
      pass.passNo,
      pass.passNumber,
      pass.vehicleNo,
      pass.company,
      pass.purpose,
      pass.destination,
      pass.gate,
      pass.email,
      pass.phone,
      pass.idProofNumber
    ].some((field) => String(field || '').toLowerCase().includes(sTerm));

  const matchesStatus =
    !statusFilter ||
    statusFilter === 'All' ||
    String(pass.status || '').toLowerCase() === String(statusFilter).toLowerCase();

  return matchesSearch && matchesStatus;
};

const GuardDashboard = () => {
  const {
    passes,
    gates,
    guardProfile,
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
  const [filterLoading, setFilterLoading] = useState(false);
  const [selectedPass, setSelectedPass] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [isRejecting, setIsRejecting] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    fetchPasses({ limit: 100 });
    fetchGates();
  }, [fetchPasses, fetchGates]);

  const handleApplyFilter = async (e) => {
    if (e && typeof e.preventDefault === 'function') {
      e.preventDefault();
    }
    setSearchInput((prev) => prev.trim());
    setFilterLoading(true);
    try {
      await Promise.all([fetchPasses({ limit: 100 }), fetchGates()]);
    } finally {
      setFilterLoading(false);
    }
  };

  const handleClearFilter = async () => {
    setSearchInput('');
    setSelectedStatus('All');
    setSelectedGate('ALL');
    setFilterLoading(true);
    try {
      await Promise.all([fetchPasses({ limit: 100 }), fetchGates()]);
    } finally {
      setFilterLoading(false);
    }
  };

  const acrossAllGatesMatches = (passes || []).filter((p) =>
    matchesPassSearchAndStatus(p, searchInput, selectedStatus)
  );

  const filteredPasses = acrossAllGatesMatches.filter((p) =>
    matchesSelectedGate(p.gate, selectedGate)
  );

  // Guard Gate Actions
  const handleAcceptPass = async (passNo) => {
    setActionLoading(true);
    const res = await acceptPass(passNo);
    if (res && res.success !== false) {
      setSelectedPass((prev) => (prev ? { ...prev, status: 'Approved' } : null));
    }
    setActionLoading(false);
  };

  const handleApproveAndCheckIn = async (passNo) => {
    setActionLoading(true);
    const res = await acceptPass(passNo);
    if (res && res.success !== false) {
      const checkInRes = await checkInPass(passNo);
      if (checkInRes.success) {
        const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        setSelectedPass((prev) => (prev ? { ...prev, status: 'Active', checkIn: timeStr } : null));
      } else {
        setSelectedPass((prev) => (prev ? { ...prev, status: 'Approved' } : null));
      }
    }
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

        <form className="search-filter-controls" onSubmit={handleApplyFilter}>
          <input
            type="text"
            aria-label="Search passes"
            placeholder="Search pass, name, ID, vehicle..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
          />

          <select
            aria-label="Filter passes by status"
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
          >
            <option value="All">All Statuses</option>
            <option value="Approved">Approved</option>
            <option value="Pending">Pending</option>
            <option value="Active">Active</option>
            <option value="Used">Used</option>
            <option value="Rejected">Rejected</option>
            <option value="Expired">Expired</option>
            <option value="Cancelled">Cancelled</option>
          </select>

          <button
            type="submit"
            className="btn-apply-filter"
            disabled={filterLoading}
          >
            {filterLoading ? 'Syncing...' : 'Apply'}
          </button>
          <button
            type="button"
            className="btn-clear-filter"
            onClick={handleClearFilter}
            disabled={filterLoading}
          >
            Clear
          </button>
        </form>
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

          {(gates || []).map((g) => {
            const isStationedHere =
              (guardProfile?.gateCode && g.gateCode === guardProfile.gateCode) ||
              (guardProfile?.assignedGate && g.name === guardProfile.assignedGate);
            return (
              <div
                key={g.id || g.gateCode}
                className={`gate-chip-card ${selectedGate === g.name ? 'active' : ''}`}
                onClick={() => setSelectedGate(g.name)}
              >
                <div className="chip-top">
                  <span className="gate-letter">Gate {g.gateLetter}</span>
                  <span className="gate-status-pill online">
                    {isStationedHere ? 'My Post' : 'Open'}
                  </span>
                </div>
                <strong className="gate-label">{g.name}</strong>
                <span className="guard-duty">Guard: {g.guardName}</span>
                <span className="gate-traffic">{g.trafficCount} Gate Logs</span>
              </div>
            );
          })}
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
                            <span className="visitor-name">
                              {p.visitorName}{' '}
                              {p.visitorId && p.visitorId !== '—' && (
                                <small style={{ color: '#0284c7', fontWeight: 600 }}>({p.visitorId})</small>
                              )}
                            </span>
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
                      <div className="empty-passes-state">
                        <span>
                          {selectedGate !== 'ALL' && acrossAllGatesMatches.length > 0
                            ? `No ${selectedStatus !== 'All' ? `${selectedStatus} ` : ''}passes found under ${selectedGate}. ${acrossAllGatesMatches.length} matching pass(es) exist on other port gates.`
                            : 'No passes found for selected criteria.'}
                        </span>
                        <div className="empty-state-actions">
                          {selectedGate !== 'ALL' && acrossAllGatesMatches.length > 0 && (
                            <button
                              type="button"
                              className="btn-show-all-gates"
                              onClick={() => setSelectedGate('ALL')}
                            >
                              Show {acrossAllGatesMatches.length} Across All Gates
                            </button>
                          )}
                          {(searchInput.trim() || selectedStatus !== 'All' || selectedGate !== 'ALL') && (
                            <button
                              type="button"
                              className="btn-reset-filters"
                              onClick={handleClearFilter}
                            >
                              Reset All Filters
                            </button>
                          )}
                        </div>
                      </div>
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
              {/* If status is Pending: Guard can APPROVE & CHECK-IN, APPROVE ONLY, or REJECT */}
              {selectedPass.status === 'Pending' && !isRejecting && (
                <>
                  <button
                    type="button"
                    className="action-btn btn-checkin"
                    onClick={() => handleApproveAndCheckIn(selectedPass.passNo || selectedPass.passNumber)}
                    disabled={actionLoading}
                    style={{ background: '#16a34a', color: 'white' }}
                  >
                    <FiCheck className="btn-icon" /> Approve & Mark Check-In
                  </button>
                  <button
                    type="button"
                    className="action-btn btn-accept"
                    onClick={() => handleAcceptPass(selectedPass.passNo || selectedPass.passNumber)}
                    disabled={actionLoading}
                  >
                    <FiCheckCircle className="btn-icon" /> Approve Only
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
              <strong>Visitor ID:</strong> <span className="code-val">{selectedPass.visitorId || '—'}</span>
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
              <strong>Government ID Type:</strong> <span>{formatIdProofLabel(selectedPass.idProofType)}</span>
            </div>
            <div className="detail-item">
              <strong>ID Number:</strong> <span>{selectedPass.idProofNumber || 'Not Provided'}</span>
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
