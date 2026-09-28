import React, { useState } from 'react';
import {
  FiClock,
  FiCheck,
  FiX,
  FiEye,
  FiFilter,
  FiAlertCircle,
  FiShield
} from 'react-icons/fi';
import Card from '../../../components/Card/Card';
import Button from '../../../components/Button/Button';
import SearchBar from '../../../components/SearchBar/SearchBar';
import Pagination from '../../../components/Pagination/Pagination';
import Modal from '../../../components/Modal/Modal';
import StatusBadge from '../../../components/StatusBadge/StatusBadge';
import { usePasses } from '../../../context/PassContext';
import './PendingRequests.scss';

const PendingRequests = () => {
  const { passes, approvePass, rejectPass } = usePasses();

  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 6;

  const [selectedPass, setSelectedPass] = useState(null);
  const [rejectPassTarget, setRejectPassTarget] = useState(null);
  const [rejectReason, setRejectReason] = useState('');

  // Only consider pending passes
  const pendingList = passes.filter((p) => p.status === 'Pending');

  const filtered = pendingList.filter((p) => {
    const matchesSearch =
      p.clientName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.company.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesType = typeFilter === 'ALL' || p.passType === typeFilter;
    return matchesSearch && matchesType;
  });

  const totalPages = Math.ceil(filtered.length / itemsPerPage) || 1;
  const paginated = filtered.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const handleApprove = (id) => {
    approvePass(id);
    if (selectedPass?.id === id) setSelectedPass(null);
  };

  const handleRejectConfirm = () => {
    if (rejectPassTarget) {
      rejectPass(rejectPassTarget.id, rejectReason || 'Did not meet safety protocol');
      setRejectPassTarget(null);
      setRejectReason('');
      if (selectedPass?.id === rejectPassTarget.id) setSelectedPass(null);
    }
  };

  return (
    <div className="ppms-pending-requests-page">
      <div className="page-heading">
        <div>
          <h2>Pending Pass Requests</h2>
          <p>Review and screen incoming access permit applications before authorization.</p>
        </div>
        <div className="pending-counter-badge">
          <FiClock className="icon" />
          <span>{pendingList.length} Awaiting Review</span>
        </div>
      </div>

      <Card
        title="Application Screening Queue"
        subtitle="Verify client credentials and grant biometric port clearance"
        action={
          <div className="screening-tools">
            <SearchBar
              value={searchQuery}
              onChange={(val) => {
                setSearchQuery(val);
                setCurrentPage(1);
              }}
              placeholder="Search by name, company, pass ID..."
            />
            <select
              value={typeFilter}
              onChange={(e) => {
                setTypeFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="type-filter-select"
            >
              <option value="ALL">All Permit Types</option>
              <option value="Contractor">Contractor</option>
              <option value="Cargo Crew">Cargo Crew</option>
              <option value="Official Inspector">Official Inspector</option>
              <option value="Port Agent">Port Agent</option>
              <option value="Day Visitor">Day Visitor</option>
            </select>
          </div>
        }
        noPadding
      >
        <div className="table-responsive">
          <table className="ppms-data-table">
            <thead>
              <tr>
                <th>Pass ID</th>
                <th>Client Name</th>
                <th>Company</th>
                <th>Permit Type</th>
                <th>Target Gate</th>
                <th>Valid Window</th>
                <th className="text-right">Screening Actions</th>
              </tr>
            </thead>
            <tbody>
              {paginated.length > 0 ? (
                paginated.map((pass) => (
                  <tr key={pass.id}>
                    <td>
                      <span className="pass-id-code">{pass.id}</span>
                    </td>
                    <td>
                      <div className="client-cell">
                        <strong>{pass.clientName}</strong>
                        <span className="sub">{pass.email}</span>
                      </div>
                    </td>
                    <td>{pass.company}</td>
                    <td>
                      <span className="type-pill">{pass.passType}</span>
                    </td>
                    <td>{pass.gate}</td>
                    <td>
                      <div className="date-cell">
                        <span>{pass.validFrom}</span>
                        <small>until {pass.validUntil?.split(' ')[1] || pass.validUntil}</small>
                      </div>
                    </td>
                    <td className="text-right">
                      <div className="action-buttons-group">
                        <Button
                          variant="outline"
                          size="sm"
                          icon={FiEye}
                          onClick={() => setSelectedPass(pass)}
                        >
                          Review
                        </Button>
                        <Button
                          variant="success"
                          size="sm"
                          icon={FiCheck}
                          onClick={() => handleApprove(pass.id)}
                        >
                          Approve
                        </Button>
                        <Button
                          variant="danger"
                          size="sm"
                          icon={FiX}
                          onClick={() => setRejectPassTarget(pass)}
                        >
                          Reject
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={7} className="empty-table-cell">
                    <FiShield className="empty-icon" />
                    <p>No pending pass requests found. All clear!</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          onPageChange={setCurrentPage}
          totalItems={filtered.length}
          itemsPerPage={itemsPerPage}
        />
      </Card>

      {/* Review Modal */}
      {selectedPass && (
        <Modal
          isOpen={Boolean(selectedPass)}
          onClose={() => setSelectedPass(null)}
          title={`Review Pass Application: ${selectedPass.id}`}
          subtitle={`Submitted by ${selectedPass.clientName}`}
          footer={
            <div className="modal-actions">
              <Button
                variant="danger"
                size="sm"
                onClick={() => {
                  setRejectPassTarget(selectedPass);
                }}
              >
                Reject Application
              </Button>
              <Button
                variant="success"
                size="sm"
                onClick={() => handleApprove(selectedPass.id)}
              >
                Approve & Grant Clearance
              </Button>
            </div>
          }
        >
          <div className="screening-modal-content">
            <div className="screening-info-grid">
              <div className="info-block">
                <span className="label">Client Name</span>
                <span className="val">{selectedPass.clientName}</span>
              </div>
              <div className="info-block">
                <span className="label">Company / Agency</span>
                <span className="val">{selectedPass.company}</span>
              </div>
              <div className="info-block">
                <span className="label">Corporate Email</span>
                <span className="val">{selectedPass.email}</span>
              </div>
              <div className="info-block">
                <span className="label">Phone Number</span>
                <span className="val">{selectedPass.phone || 'N/A'}</span>
              </div>
              <div className="info-block">
                <span className="label">Pass Category</span>
                <span className="val">{selectedPass.passType}</span>
              </div>
              <div className="info-block">
                <span className="label">Designated Checkpoint</span>
                <span className="val">{selectedPass.gate}</span>
              </div>
              <div className="info-block full">
                <span className="label">Clearance Date & Time</span>
                <span className="val">{selectedPass.validFrom} to {selectedPass.validUntil}</span>
              </div>
              <div className="info-block full">
                <span className="label">Purpose of Port Berth Access</span>
                <p className="purpose-box">{selectedPass.purpose}</p>
              </div>
            </div>
          </div>
        </Modal>
      )}

      {/* Rejection Modal */}
      {rejectPassTarget && (
        <Modal
          isOpen={Boolean(rejectPassTarget)}
          onClose={() => setRejectPassTarget(null)}
          title="Reject Access Application"
          subtitle={`Pass ID: ${rejectPassTarget.id} - ${rejectPassTarget.clientName}`}
          footer={
            <div className="modal-actions">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setRejectPassTarget(null)}
              >
                Cancel
              </Button>
              <Button
                variant="danger"
                size="sm"
                onClick={handleRejectConfirm}
              >
                Confirm & Send Rejection
              </Button>
            </div>
          }
        >
          <div className="reject-modal-body">
            <p>
              Select or specify the official Maritime Security reason for denying this gate clearance request:
            </p>
            <select
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              className="reason-select"
            >
              <option value="">Choose standard regulatory reason...</option>
              <option value="Incomplete IMO Maritime Security clearance certificates provided">
                Incomplete IMO Maritime Security clearance certificates provided
              </option>
              <option value="Designated berth currently closed for hazardous cargo unloading">
                Designated berth currently closed for hazardous cargo unloading
              </option>
              <option value="Security background clearance check failed">
                Security background clearance check failed
              </option>
              <option value="Requested timeframe outside allowable contractor shift">
                Requested timeframe outside allowable contractor shift
              </option>
            </select>
            <textarea
              rows="3"
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="Or enter custom rejection explanation..."
              className="reason-textarea"
            ></textarea>
          </div>
        </Modal>
      )}
    </div>
  );
};

export default PendingRequests;
