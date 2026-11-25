import React, { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { MdConfirmationNumber, MdSearch, MdRefresh, MdVisibility, MdDownload } from 'react-icons/md';
import Card from '../components/Card/Card';
import Table from '../components/Table/Table';
import Modal from '../components/Modal/Modal';
import Button from '../components/Button/Button';
import Toast from '../components/Toast/Toast';
import { passApi } from '../config/api';
import { formatIdProofLabel } from '../utils/idProof';

const Passes = () => {
  const [passes, setPasses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [selectedPass, setSelectedPass] = useState(null);
  const [toast, setToast] = useState({ message: '', type: '' });

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast({ message: '', type: '' }), 3500);
  };

  const fetchPasses = useCallback(async (params = {}) => {
    setLoading(true);
    try {
      const query = {};
      if (params.search || searchQuery) query.search = params.search !== undefined ? params.search : searchQuery;
      if ((params.status || statusFilter) && (params.status || statusFilter) !== 'All') {
        query.status = (params.status || statusFilter).toLowerCase();
      }

      const res = await passApi.getPasses(query);
      if (res && res.data && Array.isArray(res.data)) {
        const normalized = res.data.map(p => {
          const visitorObj = p.visitor || p.client || {};
          const visitorName = p.clientName || visitorObj.name || visitorObj.fullName || 'Visitor';
          const email = p.email || visitorObj.email || '';
          const phone = p.phone || visitorObj.phone || '';
          const company = p.company || visitorObj.company || 'Port Logistics Partner';
          const status = p.status ? p.status.charAt(0).toUpperCase() + p.status.slice(1) : 'Pending';

          let date = 'Today';
          if (p.createdAt) {
            date = new Date(p.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
          } else if (p.issueDate) {
            date = p.issueDate;
          }

          let checkIn = '—';
          if (p.checkInTime) {
            checkIn = new Date(p.checkInTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
          } else if (p.checkIn) {
            checkIn = p.checkIn;
          }

          let checkOut = '—';
          if (p.checkOutTime) {
            checkOut = new Date(p.checkOutTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
          } else if (p.checkOut) {
            checkOut = p.checkOut;
          }

          const gate = p.gateName || (p.gate && p.gate.gateName) || p.gateCode || p.gate || 'Gate A - North Terminal';

          return {
            id: p.passNumber || p._id,
            _id: p._id,
            passNumber: p.passNumber,
            visitorId: visitorObj.clientId || p.clientId || '—',
            visitor: visitorName,
            email,
            phone,
            company,
            idProofType: p.idProofType || visitorObj.idProofType || 'aadhaar',
            idProofNumber: p.idProofNumber || visitorObj.idProofNumber || '',
            type: p.passType ? p.passType.toUpperCase() : 'STANDARD',
            purpose: p.purpose || 'Port Operations & Access',
            destination: p.destination || p.destinationBerth || 'Berth 1 - Main Terminal',
            duration: p.duration || '8 Hours',
            vehicleNo: p.vehicleNumber || p.vehicleNo || 'None',
            gate,
            checkIn,
            checkOut,
            date,
            status,
            rejectionReason: p.rejectionReason || p.rejectReason || '',
            authorizedBy: (p.approvedBy && p.approvedBy.name) || p.authorizedBy || '',
            raw: p
          };
        });
        setPasses(normalized);
      } else {
        setPasses([]);
      }
    } catch (err) {
      console.warn('Failed to load passes:', err.message);
      showToast(err.message || 'Failed to load passes manifest.', 'error');
    } finally {
      setLoading(false);
    }
  }, [searchQuery, statusFilter]);

  useEffect(() => {
    fetchPasses();
  }, [fetchPasses]);

  const getStatusColor = (status) => {
    switch (status.toLowerCase()) {
      case 'approved':
        return { bg: '#dcfce7', text: '#16a34a', dot: '#16a34a' };
      case 'active':
        return { bg: '#e0f2fe', text: '#0284c7', dot: '#0284c7' };
      case 'pending':
        return { bg: '#fef3c7', text: '#d97706', dot: '#d97706' };
      case 'rejected':
        return { bg: '#fee2e2', text: '#ef4444', dot: '#ef4444' };
      case 'used':
        return { bg: '#f1f5f9', text: '#64748b', dot: '#64748b' };
      default:
        return { bg: '#f1f5f9', text: '#64748b', dot: '#64748b' };
    }
  };

  const handleExportCsv = () => {
    if (!passes || passes.length === 0) {
      showToast('No pass records available to export.', 'error');
      return;
    }
    const headers = ['Pass ID', 'Visitor ID', 'Visitor Name', 'Company', 'Gate', 'Status', 'Check In', 'Check Out', 'ID Proof'];
    const escapeCell = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;
    const rows = passes.map((p) => [
      p.id,
      p.visitorId,
      p.visitor,
      p.company,
      p.gate,
      p.status,
      p.checkIn,
      p.checkOut,
      `${formatIdProofLabel(p.idProofType)} ${p.idProofNumber}`.trim()
    ].map(escapeCell).join(','));

    const csvContent = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `ppms-passes-${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast(`Exported ${passes.length} pass records to CSV.`);
  };

  const columns = [
    {
      header: 'Pass ID',
      cell: (row) => (
        <span style={{
          padding: '0.25rem 0.5rem',
          borderRadius: '4px',
          border: '1px solid #bae6fd',
          background: '#f0f9ff',
          color: '#0284c7',
          fontWeight: '600',
          fontSize: '0.85rem'
        }}>
          {row.id}
        </span>
      )
    },
    {
      header: 'Visitor / Holder',
      cell: (row) => (
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <span style={{ fontWeight: '600', color: '#1e293b' }}>
            {row.visitor}{' '}
            {row.visitorId && row.visitorId !== '—' && (
              <span style={{ fontSize: '0.75rem', color: '#0284c7', fontWeight: 700 }}>({row.visitorId})</span>
            )}
          </span>
          <span style={{ fontSize: '0.8rem', color: '#64748b' }}>{row.company}</span>
        </div>
      )
    },
    { header: 'Checkpoint Gate', cell: (row) => <span style={{ color: '#334155' }}>{row.gate}</span> },
    { header: 'Check In', cell: (row) => <span style={{ color: '#334155' }}>{row.checkIn}</span> },
    { header: 'Check Out', cell: (row) => <span style={{ color: '#334155' }}>{row.checkOut}</span> },
    {
      header: 'Status',
      cell: (row) => {
        const color = getStatusColor(row.status);
        return (
          <span style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.5rem',
            padding: '0.25rem 0.75rem',
            borderRadius: '9999px',
            background: color.bg,
            color: color.text,
            fontWeight: '600',
            fontSize: '0.85rem'
          }}>
            <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: color.dot }}></span>
            {row.status}
          </span>
        );
      }
    },
    {
      header: 'Action',
      cell: (row) => (
        <button
          onClick={() => setSelectedPass(row)}
          style={{
            background: 'transparent',
            border: '1px solid #e2e8f0',
            borderRadius: '4px',
            padding: '0.4rem',
            cursor: 'pointer',
            color: '#0284c7',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}
          title="View Pass Details"
        >
          <MdVisibility size={16} />
        </button>
      )
    }
  ];

  return (
    <motion.div
      className="page-container"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
    >
      <Toast message={toast.message} type={toast.type} onClose={() => setToast({ message: '', type: '' })} />

      {/* Header Card */}
      <Card style={{ marginBottom: '1.5rem', padding: '1.5rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1.25rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <div style={{ background: '#e0f2fe', padding: '0.75rem', borderRadius: '50%', color: '#0284c7' }}>
              <MdConfirmationNumber size={24} />
            </div>
            <div>
              <h2 style={{ margin: 0, fontSize: '1.25rem', color: '#0f172a', fontWeight: 'bold' }}>
                Pass Management & Logs
              </h2>
              <p style={{ margin: '0.25rem 0 0 0', color: '#64748b', fontSize: '0.9rem' }}>
                View, track, and inspect all issued port visitor and contractor passes
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
            <button
              onClick={handleExportCsv}
              style={{
                display: 'flex', alignItems: 'center', gap: '0.35rem', borderRadius: '6px',
                padding: '0.6rem 1rem', background: '#1e6496', color: 'white', border: 'none',
                fontWeight: '500', fontSize: '0.9rem', cursor: 'pointer'
              }}
              title="Export Passes CSV"
            >
              <MdDownload size={18} /> Export CSV
            </button>
            <button
              onClick={() => fetchPasses()}
              style={{
                display: 'flex', alignItems: 'center', gap: '0.35rem', borderRadius: '6px',
                padding: '0.6rem 1rem', background: '#f8fafc', color: '#0f172a', border: '1px solid #cbd5e1',
                fontWeight: '500', fontSize: '0.9rem', cursor: 'pointer'
              }}
              title="Refresh Passes List"
            >
              <MdRefresh size={18} /> Refresh
            </button>
          </div>
        </div>

        {/* Filter Bar */}
        <div style={{ display: 'flex', gap: '1rem', marginTop: '1.25rem', flexWrap: 'wrap' }}>
          <div style={{ position: 'relative', flex: 1, minWidth: '220px' }}>
            <MdSearch style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: '#64748b' }} size={18} />
            <input
              type="text"
              placeholder="Search by Pass ID, visitor, company, or purpose..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && fetchPasses({ search: searchQuery })}
              style={{
                width: '100%',
                padding: '0.6rem 0.75rem 0.6rem 2.25rem',
                border: '1px solid #cbd5e1',
                borderRadius: '6px',
                fontSize: '0.9rem'
              }}
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              fetchPasses({ status: e.target.value });
            }}
            style={{
              padding: '0.6rem 1rem',
              border: '1px solid #cbd5e1',
              borderRadius: '6px',
              background: 'white',
              fontSize: '0.9rem',
              color: '#334155'
            }}
          >
            <option value="All">All Statuses</option>
            <option value="Approved">Approved</option>
            <option value="Active">Active</option>
            <option value="Pending">Pending</option>
            <option value="Rejected">Rejected</option>
            <option value="Used">Used</option>
            <option value="Expired">Expired</option>
            <option value="Cancelled">Cancelled</option>
          </select>
        </div>
      </Card>

      {/* Main Table Card */}
      <Card style={{ padding: '1.5rem' }}>
        {loading ? (
          <p style={{ padding: '2rem', textAlign: 'center', color: '#64748b' }}>Loading passes manifest from database...</p>
        ) : passes.length === 0 ? (
          <p style={{ padding: '2rem', textAlign: 'center', color: '#888' }}>No passes found for selected criteria.</p>
        ) : (
          <Table columns={columns} data={passes} />
        )}
      </Card>

      {/* Pass Detail Modal */}
      {selectedPass && (
        <Modal
          isOpen={Boolean(selectedPass)}
          onClose={() => setSelectedPass(null)}
          title={`Pass Details: ${selectedPass.id}`}
        >
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
            <div>
              <strong style={{ display: 'block', fontSize: '0.8rem', color: '#64748b' }}>Visitor ID:</strong>
              <span style={{ fontSize: '0.95rem', fontWeight: 700, color: '#0284c7' }}>{selectedPass.visitorId || '—'}</span>
            </div>
            <div>
              <strong style={{ display: 'block', fontSize: '0.8rem', color: '#64748b' }}>Visitor Name:</strong>
              <span style={{ fontSize: '0.95rem', fontWeight: 600, color: '#0f172a' }}>{selectedPass.visitor}</span>
            </div>
            <div>
              <strong style={{ display: 'block', fontSize: '0.8rem', color: '#64748b' }}>Govt ID Proof:</strong>
              <span style={{ fontSize: '0.95rem', color: '#0f172a' }}>
                {formatIdProofLabel(selectedPass.idProofType)}: {selectedPass.idProofNumber || 'Not Provided'}
              </span>
            </div>
            <div>
              <strong style={{ display: 'block', fontSize: '0.8rem', color: '#64748b' }}>Company:</strong>
              <span style={{ fontSize: '0.95rem', color: '#0f172a' }}>{selectedPass.company}</span>
            </div>
            <div>
              <strong style={{ display: 'block', fontSize: '0.8rem', color: '#64748b' }}>Contact Email:</strong>
              <span style={{ fontSize: '0.95rem', color: '#0f172a' }}>{selectedPass.email || 'N/A'}</span>
            </div>
            <div>
              <strong style={{ display: 'block', fontSize: '0.8rem', color: '#64748b' }}>Contact Phone:</strong>
              <span style={{ fontSize: '0.95rem', color: '#0f172a' }}>{selectedPass.phone || 'N/A'}</span>
            </div>
            <div>
              <strong style={{ display: 'block', fontSize: '0.8rem', color: '#64748b' }}>Destination Berth:</strong>
              <span style={{ fontSize: '0.95rem', color: '#0f172a' }}>{selectedPass.destination}</span>
            </div>
            <div>
              <strong style={{ display: 'block', fontSize: '0.8rem', color: '#64748b' }}>Duration Permitted:</strong>
              <span style={{ fontSize: '0.95rem', color: '#0f172a' }}>{selectedPass.duration}</span>
            </div>
            <div>
              <strong style={{ display: 'block', fontSize: '0.8rem', color: '#64748b' }}>Assigned Gate:</strong>
              <span style={{ fontSize: '0.95rem', color: '#0f172a' }}>{selectedPass.gate}</span>
            </div>
            <div>
              <strong style={{ display: 'block', fontSize: '0.8rem', color: '#64748b' }}>Status:</strong>
              <span style={{ fontSize: '0.95rem', fontWeight: 600, color: getStatusColor(selectedPass.status).text }}>{selectedPass.status}</span>
            </div>
          </div>

          <div style={{ background: '#f8fafc', padding: '1rem', borderRadius: '8px', marginBottom: '1.5rem', border: '1px solid #e2e8f0' }}>
            <strong style={{ display: 'block', fontSize: '0.85rem', color: '#475569', marginBottom: '0.35rem' }}>Purpose of Entry:</strong>
            <p style={{ margin: 0, fontSize: '0.9rem', color: '#1e293b' }}>{selectedPass.purpose}</p>
          </div>

          {selectedPass.rejectionReason && (
            <div style={{ background: '#fee2e2', padding: '1rem', borderRadius: '8px', marginBottom: '1.5rem', border: '1px solid #f87171' }}>
              <strong style={{ display: 'block', fontSize: '0.85rem', color: '#b91c1c', marginBottom: '0.35rem' }}>Rejection Reason:</strong>
              <p style={{ margin: 0, fontSize: '0.9rem', color: '#7f1d1d' }}>{selectedPass.rejectionReason}</p>
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <Button variant="primary" onClick={() => setSelectedPass(null)}>
              Close
            </Button>
          </div>
        </Modal>
      )}
    </motion.div>
  );
};

export default Passes;
