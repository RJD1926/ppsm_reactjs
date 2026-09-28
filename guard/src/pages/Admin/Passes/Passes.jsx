import React, { useState } from 'react';
import {
  FiFileText,
  FiEye,
  FiDownload,
  FiFilter,
  FiCalendar,
  FiMapPin,
  FiCheckCircle,
  FiClock
} from 'react-icons/fi';
import Card from '../../../components/Card/Card';
import Button from '../../../components/Button/Button';
import SearchBar from '../../../components/SearchBar/SearchBar';
import Pagination from '../../../components/Pagination/Pagination';
import Modal from '../../../components/Modal/Modal';
import StatusBadge from '../../../components/StatusBadge/StatusBadge';
import { usePasses } from '../../../context/PassContext';
import './Passes.scss';

const Passes = () => {
  const { passes, stats, addToast } = usePasses();

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedPass, setSelectedPass] = useState(null);
  const itemsPerPage = 8;

  const filteredPasses = passes.filter((p) => {
    const matchesSearch =
      p.clientName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.company.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === 'ALL' || p.status.toUpperCase() === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const totalPages = Math.ceil(filteredPasses.length / itemsPerPage) || 1;
  const paginated = filteredPasses.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const handleExport = () => {
    addToast('success', `Exported ${filteredPasses.length} pass records as CSV.`, 'Passes Exported');
  };

  return (
    <div className="ppms-passes-page">
      <div className="page-header">
        <div>
          <h2>Passes Management</h2>
          <p>Complete repository of all issued, active, checked-in, and expired maritime passes.</p>
        </div>
        <div className="header-actions">
          <Button
            variant="outline"
            size="sm"
            icon={FiDownload}
            onClick={handleExport}
          >
            Export CSV
          </Button>
        </div>
      </div>

      <Card
        title="Pass Registry"
        subtitle={`Displaying ${filteredPasses.length} total pass records`}
        action={
          <div className="registry-tools">
            <SearchBar
              value={searchQuery}
              onChange={(v) => {
                setSearchQuery(v);
                setCurrentPage(1);
              }}
              placeholder="Search Pass ID, Client, Company..."
            />
            <div className="status-chips">
              {['ALL', 'ACTIVE', 'APPROVED', 'PENDING', 'USED', 'EXPIRED', 'REJECTED'].map((st) => (
                <button
                  key={st}
                  type="button"
                  className={`status-chip ${statusFilter === st ? 'active' : ''}`}
                  onClick={() => {
                    setStatusFilter(st);
                    setCurrentPage(1);
                  }}
                >
                  {st}
                </button>
              ))}
            </div>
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
                <th>Pass Type</th>
                <th>Issue Date</th>
                <th>Valid Until</th>
                <th>Status</th>
                <th>Check-In</th>
                <th>Check-Out</th>
                <th className="text-right">Actions</th>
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
                      <div className="client-meta">
                        <strong>{pass.clientName}</strong>
                        <span className="company">{pass.company}</span>
                      </div>
                    </td>
                    <td>
                      <span className="type-tag">{pass.passType}</span>
                    </td>
                    <td>{pass.issueDate}</td>
                    <td>
                      <span className="validity-date">{pass.validUntil || 'Pending'}</span>
                    </td>
                    <td>
                      <StatusBadge status={pass.status} />
                    </td>
                    <td>
                      {pass.checkIn ? (
                        <span className="timestamp check-in">{pass.checkIn}</span>
                      ) : (
                        <span className="empty-dash">—</span>
                      )}
                    </td>
                    <td>
                      {pass.checkOut ? (
                        <span className="timestamp check-out">{pass.checkOut}</span>
                      ) : (
                        <span className="empty-dash">—</span>
                      )}
                    </td>
                    <td className="text-right">
                      <Button
                        variant="outline"
                        size="sm"
                        icon={FiEye}
                        onClick={() => setSelectedPass(pass)}
                      >
                        Details
                      </Button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={9} className="empty-table-cell">
                    No pass records found matching filter.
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
          totalItems={filteredPasses.length}
          itemsPerPage={itemsPerPage}
        />
      </Card>

      {/* View Pass Details Modal */}
      {selectedPass && (
        <Modal
          isOpen={Boolean(selectedPass)}
          onClose={() => setSelectedPass(null)}
          title={`Port Clearance: ${selectedPass.id}`}
          subtitle={`Issued to ${selectedPass.clientName}`}
          footer={
            <Button variant="outline" size="sm" onClick={() => setSelectedPass(null)}>
              Close
            </Button>
          }
        >
          <div className="pass-full-details-grid">
            <div className="item">
              <span className="lbl">Status</span>
              <StatusBadge status={selectedPass.status} />
            </div>
            <div className="item">
              <span className="lbl">Permit Category</span>
              <span className="val">{selectedPass.passType}</span>
            </div>
            <div className="item">
              <span className="lbl">Client Name</span>
              <span className="val">{selectedPass.clientName}</span>
            </div>
            <div className="item">
              <span className="lbl">Company</span>
              <span className="val">{selectedPass.company}</span>
            </div>
            <div className="item">
              <span className="lbl">Contact Email</span>
              <span className="val">{selectedPass.email}</span>
            </div>
            <div className="item">
              <span className="lbl">Contact Phone</span>
              <span className="val">{selectedPass.phone || 'N/A'}</span>
            </div>
            <div className="item">
              <span className="lbl">Permit Issued On</span>
              <span className="val">{selectedPass.issueDate}</span>
            </div>
            <div className="item">
              <span className="lbl">Designated Checkpoint</span>
              <span className="val">{selectedPass.gate}</span>
            </div>
            <div className="item">
              <span className="lbl">Valid From</span>
              <span className="val">{selectedPass.validFrom || 'N/A'}</span>
            </div>
            <div className="item">
              <span className="lbl">Valid Until</span>
              <span className="val">{selectedPass.validUntil || 'N/A'}</span>
            </div>
            <div className="item">
              <span className="lbl">Recorded Check-In</span>
              <span className="val time">{selectedPass.checkIn || 'Not Checked In'}</span>
            </div>
            <div className="item">
              <span className="lbl">Recorded Check-Out</span>
              <span className="val time">{selectedPass.checkOut || 'Not Checked Out'}</span>
            </div>
            <div className="item full">
              <span className="lbl">Purpose & Safety Authorization</span>
              <p className="purpose-box">{selectedPass.purpose || 'Cargo Logistics & Inspection'}</p>
            </div>
            {selectedPass.rejectReason && (
              <div className="item full reject-box">
                <span className="lbl">Rejection Reason</span>
                <p>{selectedPass.rejectReason}</p>
              </div>
            )}
          </div>
        </Modal>
      )}
    </div>
  );
};

export default Passes;
