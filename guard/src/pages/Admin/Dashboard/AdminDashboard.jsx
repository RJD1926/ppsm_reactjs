import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FiUsers,
  FiClock,
  FiCheckCircle,
  FiShield,
  FiEye,
  FiCheck,
  FiX,
  FiDownload,
  FiPlus,
  FiActivity,
  FiAlertTriangle
} from 'react-icons/fi';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  CartesianGrid
} from 'recharts';
import StatCard from '../../../components/StatCard/StatCard';
import StatusBadge from '../../../components/StatusBadge/StatusBadge';
import SearchBar from '../../../components/SearchBar/SearchBar';
import Pagination from '../../../components/Pagination/Pagination';
import Modal from '../../../components/Modal/Modal';
import Button from '../../../components/Button/Button';
import Card from '../../../components/Card/Card';
import { usePasses } from '../../../context/PassContext';
import { chartTrafficData, chartPassTypeData } from '../../../data/mockData';
import './AdminDashboard.scss';

const AdminDashboard = () => {
  const { passes, stats, approvePass, rejectPass, addToast } = usePasses();
  const navigate = useNavigate();

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 5;

  // Modals state
  const [selectedPass, setSelectedPass] = useState(null);
  const [rejectModalPass, setRejectModalPass] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [showNewPassModal, setShowNewPassModal] = useState(false);
  const [newPassData, setNewPassData] = useState({
    clientName: '',
    company: '',
    email: '',
    passType: 'Contractor',
    gate: 'Gate A - North',
    purpose: ''
  });

  // Filtering passes
  const filteredPasses = passes.filter((p) => {
    const matchesSearch =
      p.clientName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.company.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesStatus = statusFilter === 'ALL' || p.status.toUpperCase() === statusFilter;
    return matchesSearch && matchesStatus;
  });

  // Pagination
  const totalPages = Math.ceil(filteredPasses.length / itemsPerPage) || 1;
  const paginatedPasses = filteredPasses.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const handleConfirmReject = () => {
    if (rejectModalPass) {
      rejectPass(rejectModalPass.id, rejectReason || 'Administrative security check denied');
      setRejectModalPass(null);
      setRejectReason('');
    }
  };

  const handleExportManifest = () => {
    addToast('info', 'Exporting terminal daily manifest as CSV report...', 'Manifest Export');
  };

  return (
    <div className="ppms-admin-dashboard">
      {/* Welcome Banner matching design sheet */}
      <div className="welcome-banner">
        <div className="banner-content">
          <span className="banner-tag">PORT SECURITY COMMAND CENTER</span>
          <h2>Welcome to PPMS Administration</h2>
          <p>
            Smart booking logistics, industrial control room, agile security systems, and container terminal gate operations.
          </p>
        </div>
        <div className="banner-quick-actions">
          <Button
            variant="glass"
            size="sm"
            icon={FiDownload}
            onClick={handleExportManifest}
          >
            Export Manifest
          </Button>
          <Button
            variant="teal"
            size="sm"
            icon={FiPlus}
            onClick={() => navigate('/admin/pending-requests')}
          >
            Review Pending ({stats.pendingRequests})
          </Button>
        </div>
      </div>

      {/* Top 4 Statistic Cards matching user screenshot */}
      <div className="statistics-grid">
        <StatCard
          title="Total Clients"
          value={stats.totalClients.toLocaleString()}
          icon={FiUsers}
          gradient="cyan"
          trend="+12.4%"
          trendLabel="active accounts"
          onClick={() => navigate('/admin/clients')}
        />

        <StatCard
          title="Pending Requests"
          value={stats.pendingRequests}
          icon={FiClock}
          gradient="indigo"
          trend={`${stats.pendingRequests} New`}
          trendLabel="awaiting decision"
          onClick={() => navigate('/admin/pending-requests')}
        />

        <StatCard
          title="Approved Passes"
          value={stats.approvedPasses}
          icon={FiCheckCircle}
          gradient="emerald"
          trend="+8.2%"
          trendLabel="entry authorized"
          onClick={() => navigate('/admin/passes')}
        />

        <StatCard
          title="Active Inside Port"
          value={stats.activeInside}
          icon={FiShield}
          gradient="blue"
          trend="Live"
          trendLabel="currently on terminal"
          onClick={() => navigate('/guard/check-pass')}
        />
      </div>

      {/* Analytics Charts Section */}
      <div className="dashboard-charts-row">
        {/* Hourly Terminal Traffic */}
        <Card
          title="Checkpoint Ingress & Egress Traffic"
          subtitle="Real-time check-ins vs check-outs across terminal gates"
          className="chart-card flex-2"
        >
          <div className="chart-container" style={{ width: '100%', height: 260 }}>
            <ResponsiveContainer>
              <AreaChart data={chartTrafficData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="checkInGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0284C7" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#0284C7" stopOpacity={0.0} />
                  </linearGradient>
                  <linearGradient id="checkOutGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#5BC0BE" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#5BC0BE" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(100,116,139,0.15)" />
                <XAxis dataKey="name" stroke="#94A3B8" fontSize={12} />
                <YAxis stroke="#94A3B8" fontSize={12} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0F172A',
                    borderRadius: '8px',
                    border: 'none',
                    color: '#fff',
                    fontSize: '12px'
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="checkIns"
                  name="Check-Ins"
                  stroke="#0284C7"
                  strokeWidth={2.5}
                  fillOpacity={1}
                  fill="url(#checkInGrad)"
                />
                <Area
                  type="monotone"
                  dataKey="checkOuts"
                  name="Check-Outs"
                  stroke="#5BC0BE"
                  strokeWidth={2.5}
                  fillOpacity={1}
                  fill="url(#checkOutGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* Pass Category Breakdown */}
        <Card
          title="Pass Distribution"
          subtitle="Categorization by visitor permit type"
          className="chart-card flex-1"
        >
          <div className="donut-wrapper" style={{ width: '100%', height: 220 }}>
            <ResponsiveContainer>
              <PieChart>
                <Pie
                  data={chartPassTypeData}
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={80}
                  paddingAngle={4}
                  dataKey="value"
                >
                  {chartPassTypeData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.fill} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="chart-legend-wrap">
            {chartPassTypeData.map((item, idx) => (
              <div key={idx} className="legend-item">
                <span className="dot" style={{ backgroundColor: item.fill }}></span>
                <span className="name">{item.name}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Recent Pass Requests Table matching design sheet */}
      <Card
        title="Recent Pass Requests"
        subtitle="Manage and monitor access requests across all container gates"
        action={
          <div className="table-header-tools">
            <SearchBar
              value={searchQuery}
              onChange={(val) => {
                setSearchQuery(val);
                setCurrentPage(1);
              }}
              placeholder="Search Client or Pass..."
            />
            <div className="filter-pill-group">
              {['ALL', 'PENDING', 'APPROVED', 'ACTIVE', 'REJECTED'].map((st) => (
                <button
                  key={st}
                  type="button"
                  className={`filter-pill ${statusFilter === st ? 'active' : ''}`}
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
                <th>Company</th>
                <th>Pass Type</th>
                <th>Validity / Duration</th>
                <th>Status</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {paginatedPasses.length > 0 ? (
                paginatedPasses.map((pass) => (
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
                    <td>
                      <span className="company-tag">{pass.company}</span>
                    </td>
                    <td>{pass.passType}</td>
                    <td>
                      <div className="date-cell">
                        <span>{pass.validFrom || pass.issueDate}</span>
                        {pass.validUntil && <small>to {pass.validUntil.split(' ')[1] || pass.validUntil}</small>}
                      </div>
                    </td>
                    <td>
                      <StatusBadge status={pass.status} />
                    </td>
                    <td className="text-right">
                      <div className="action-buttons-group">
                        <button
                          type="button"
                          className="action-btn view"
                          onClick={() => setSelectedPass(pass)}
                          title="View Details"
                        >
                          <FiEye />
                        </button>

                        {pass.status === 'Pending' && (
                          <>
                            <button
                              type="button"
                              className="action-btn approve"
                              onClick={() => approvePass(pass.id)}
                              title="Approve Pass"
                            >
                              <FiCheck />
                            </button>
                            <button
                              type="button"
                              className="action-btn reject"
                              onClick={() => setRejectModalPass(pass)}
                              title="Reject Pass"
                            >
                              <FiX />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={7} className="empty-table-cell">
                    No pass requests found matching criteria.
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
          title={`Pass Clearance: ${selectedPass.id}`}
          subtitle={`Issued for ${selectedPass.clientName}`}
          footer={
            <div className="modal-actions">
              {selectedPass.status === 'Pending' && (
                <>
                  <Button
                    variant="danger"
                    size="sm"
                    onClick={() => {
                      const p = selectedPass;
                      setSelectedPass(null);
                      setRejectModalPass(p);
                    }}
                  >
                    Reject Pass
                  </Button>
                  <Button
                    variant="success"
                    size="sm"
                    onClick={() => {
                      approvePass(selectedPass.id);
                      setSelectedPass(null);
                    }}
                  >
                    Approve Pass
                  </Button>
                </>
              )}
              <Button
                variant="outline"
                size="sm"
                onClick={() => setSelectedPass(null)}
              >
                Close
              </Button>
            </div>
          }
        >
          <div className="pass-details-modal-grid">
            <div className="detail-row">
              <span className="lbl">Status</span>
              <StatusBadge status={selectedPass.status} />
            </div>
            <div className="detail-row">
              <span className="lbl">Company</span>
              <span className="val">{selectedPass.company}</span>
            </div>
            <div className="detail-row">
              <span className="lbl">Contact Phone</span>
              <span className="val">{selectedPass.phone}</span>
            </div>
            <div className="detail-row">
              <span className="lbl">Email</span>
              <span className="val">{selectedPass.email}</span>
            </div>
            <div className="detail-row">
              <span className="lbl">Pass Category</span>
              <span className="val">{selectedPass.passType}</span>
            </div>
            <div className="detail-row">
              <span className="lbl">Authorized Gate</span>
              <span className="val">{selectedPass.gate}</span>
            </div>
            <div className="detail-row">
              <span className="lbl">Validity Window</span>
              <span className="val">{selectedPass.validFrom} to {selectedPass.validUntil}</span>
            </div>
            {selectedPass.checkIn && (
              <div className="detail-row">
                <span className="lbl">Gate Check-In Time</span>
                <span className="val highlighted">{selectedPass.checkIn}</span>
              </div>
            )}
            {selectedPass.checkOut && (
              <div className="detail-row">
                <span className="lbl">Gate Check-Out Time</span>
                <span className="val">{selectedPass.checkOut}</span>
              </div>
            )}
            <div className="detail-row full">
              <span className="lbl">Purpose of Berth Access</span>
              <p className="purpose-text">{selectedPass.purpose || 'Cargo Logistics & Inspection'}</p>
            </div>
            {selectedPass.rejectReason && (
              <div className="detail-row full error-box">
                <span className="lbl">Rejection Reason</span>
                <p className="error-text">{selectedPass.rejectReason}</p>
              </div>
            )}
          </div>
        </Modal>
      )}

      {/* Reject Reason Modal */}
      {rejectModalPass && (
        <Modal
          isOpen={Boolean(rejectModalPass)}
          onClose={() => setRejectModalPass(null)}
          title="Reject Pass Request"
          subtitle={`Provide rejection reason for Pass ${rejectModalPass.id}`}
          footer={
            <div className="modal-actions">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setRejectModalPass(null)}
              >
                Cancel
              </Button>
              <Button
                variant="danger"
                size="sm"
                onClick={handleConfirmReject}
              >
                Confirm Rejection
              </Button>
            </div>
          }
        >
          <div className="reject-reason-form">
            <label htmlFor="reasonSelect">Select Predefined Reason or Type Details:</label>
            <select
              id="reasonSelect"
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              className="reason-select"
            >
              <option value="">Select standard security reason...</option>
              <option value="Incomplete IMO Maritime Security clearance certificates provided">
                Incomplete IMO Maritime Security certificates
              </option>
              <option value="Designated berth currently closed for hazardous cargo unloading">
                Designated berth closed for hazardous cargo
              </option>
              <option value="Security background clearance check failed">
                Security background clearance check failed
              </option>
              <option value="Requested timeframe outside allowable contractor shift">
                Requested timeframe outside allowable shift
              </option>
            </select>

            <textarea
              rows="3"
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="Or write custom specific reason here..."
              className="reason-textarea"
            ></textarea>
          </div>
        </Modal>
      )}
    </div>
  );
};

export default AdminDashboard;
