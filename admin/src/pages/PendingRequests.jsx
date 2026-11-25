import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { MdHourglassTop, MdCheck, MdClose, MdRefresh } from 'react-icons/md';
import Card from '../components/Card/Card';
import Toast from '../components/Toast/Toast';
import Modal from '../components/Modal/Modal';
import Button from '../components/Button/Button';
import { passApi } from '../config/api';

const PendingRequests = () => {
  const [toast, setToast] = useState({ message: '', type: '' });
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [animatingId, setAnimatingId] = useState(null);
  const [animationType, setAnimationType] = useState('');
  
  // Rejection modal state
  const [rejectingItem, setRejectingItem] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [processing, setProcessing] = useState(false);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast({ message: '', type: '' }), 3500);
  };

  const fetchPendingPasses = useCallback(async () => {
    setLoading(true);
    try {
      const res = await passApi.getPasses({ status: 'pending' });
      if (res && res.data && Array.isArray(res.data)) {
        const normalized = res.data.map(p => {
          const visitorObj = p.visitor || p.client || {};
          const visitorName = p.clientName || visitorObj.name || visitorObj.fullName || 'Visitor';
          const email = p.email || visitorObj.email || '';
          let date = 'Today';
          if (p.createdAt) {
            date = new Date(p.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
          } else if (p.issueDate) {
            date = p.issueDate;
          }

          return {
            id: p.passNumber || p._id,
            _id: p._id,
            visitorId: visitorObj.clientId || p.clientId || '—',
            name: visitorName,
            email,
            purpose: p.purpose || 'Port Operations & Berth Access',
            date,
            status: 'Pending',
            raw: p
          };
        });
        setData(normalized);
      } else {
        setData([]);
      }
    } catch (err) {
      console.warn('Failed to load pending requests:', err.message);
      showToast(err.message || 'Failed to load pending queue.', 'error');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPendingPasses();
  }, [fetchPendingPasses]);

  const handleApprove = async (row) => {
    const targetId = row._id || row.id;
    setAnimatingId(row.id);
    setAnimationType('approved');

    try {
      await passApi.approvePass(targetId, 'Authorized by Administrator');
      setTimeout(async () => {
        setData(prev => prev.filter(item => item.id !== row.id));
        setAnimatingId(null);
        setAnimationType('');
        showToast(`Pass ${row.id} approved successfully!`);
        await fetchPendingPasses();
      }, 500);
    } catch (err) {
      setAnimatingId(null);
      setAnimationType('');
      showToast(err.message || `Failed to approve pass ${row.id}`, 'error');
    }
  };

  const handleOpenRejectModal = (row) => {
    setRejectingItem(row);
    setRejectReason('');
  };

  const handleConfirmReject = async () => {
    if (!rejectReason.trim()) {
      showToast('Please provide a specific reason for rejection.', 'error');
      return;
    }

    if (!rejectingItem) return;
    const targetId = rejectingItem._id || rejectingItem.id;
    const passCode = rejectingItem.id;

    setProcessing(true);
    try {
      await passApi.rejectPass(targetId, rejectReason.trim());
      setRejectingItem(null);
      setRejectReason('');
      showToast(`Pass ${passCode} rejected: "${rejectReason.trim()}"`);
      await fetchPendingPasses();
    } catch (err) {
      showToast(err.message || `Failed to reject pass ${passCode}`, 'error');
    } finally {
      setProcessing(false);
    }
  };

  const getInitials = (name) => {
    return name.replace(' (Re-Applied)', '').split(' ').map(n => n[0]).join('').toUpperCase().substring(0, 2);
  };

  return (
    <motion.div 
      className="page-container"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
    >
      <Toast message={toast.message} type={toast.type} onClose={() => setToast({ message: '', type: '' })} />
      
      {/* Header Card */}
      <Card style={{ marginBottom: '1.5rem', padding: '1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '1rem' }}>
          <div style={{ color: '#d97706', fontSize: '1.5rem', marginTop: '0.2rem' }}>
            <MdHourglassTop />
          </div>
          <div>
            <h2 style={{ margin: 0, fontSize: '1.25rem', color: '#0f172a', fontWeight: 'bold' }}>
              Pending Approval Queue
            </h2>
            <p style={{ margin: '0.25rem 0 0 0', color: '#64748b', fontSize: '0.9rem' }}>
              {data.length} visitor applications awaiting security authorization
            </p>
          </div>
        </div>
        
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <div style={{ 
            background: '#fef3c7', color: '#d97706', border: '1px solid #fde68a',
            padding: '0.5rem 1rem', borderRadius: '9999px', fontWeight: 'bold', fontSize: '0.9rem'
          }}>
            • {data.length} Awaiting Action
          </div>
          <button
            onClick={() => fetchPendingPasses()}
            style={{
              display: 'flex', alignItems: 'center', gap: '0.35rem', borderRadius: '6px',
              padding: '0.5rem 0.85rem', background: '#f8fafc', color: '#0f172a', border: '1px solid #cbd5e1',
              fontWeight: '500', fontSize: '0.85rem', cursor: 'pointer'
            }}
            title="Refresh Pending List"
          >
            <MdRefresh size={16} /> Refresh
          </button>
        </div>
      </Card>
      
      {/* Main Table Card */}
      <Card style={{ padding: '1.5rem' }}>
        <div className="table-responsive">
          <table className="custom-table">
            <thead>
              <tr>
                <th>Visitor Info</th>
                <th>Request Code</th>
                <th>Purpose / Terminal Details</th>
                <th>Applied On</th>
                <th>Security Status</th>
                <th>Action Required</th>
              </tr>
            </thead>
            <tbody>
              <AnimatePresence>
                {loading ? (
                  <tr>
                    <td colSpan="6" style={{ textAlign: 'center', padding: '2rem', color: '#64748b' }}>
                      Loading pending approval queue...
                    </td>
                  </tr>
                ) : data.length === 0 ? (
                  <motion.tr initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                    <td colSpan="6" style={{ textAlign: 'center', padding: '2rem', color: '#888' }}>
                      No pending requests. All applications have been processed.
                    </td>
                  </motion.tr>
                ) : (
                  data.map(row => (
                    <motion.tr 
                      key={row.id}
                      layout
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ 
                        opacity: animatingId === row.id ? 0 : 1, 
                        scale: animatingId === row.id ? (animationType === 'approved' ? 1.05 : 0.95) : 1,
                        backgroundColor: animatingId === row.id ? (animationType === 'approved' ? '#dcfce7' : '#fee2e2') : 'transparent',
                        x: animatingId === row.id && animationType === 'rejected' ? [-10, 10, -10, 10, 0] : 0
                      }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.5 }}
                    >
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                          <div style={{
                            width: '40px', height: '40px', borderRadius: '50%',
                            background: '#e0f2fe',
                            color: '#0284c7',
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            fontWeight: 'bold', fontSize: '0.9rem'
                          }}>
                            {getInitials(row.name)}
                          </div>
                          <div style={{ display: 'flex', flexDirection: 'column' }}>
                            <span style={{ fontWeight: '600', color: '#1e293b' }}>
                              {row.name}{' '}
                              {row.visitorId && row.visitorId !== '—' && (
                                <span style={{ fontSize: '0.75rem', color: '#0284c7', fontWeight: 700 }}>({row.visitorId})</span>
                              )}
                            </span>
                            <span style={{ fontSize: '0.8rem', color: '#64748b' }}>{row.email}</span>
                          </div>
                        </div>
                      </td>
                      <td>
                        <span style={{ 
                          padding: '0.25rem 0.5rem', 
                          borderRadius: '4px', border: '1px solid #bae6fd', 
                          background: '#f0f9ff', color: '#0284c7',
                          fontWeight: '600', fontSize: '0.85rem'
                        }}>
                          {row.id}
                        </span>
                      </td>
                      <td><span style={{ color: '#334155' }}>{row.purpose}</span></td>
                      <td><span style={{ color: '#334155', whiteSpace: 'nowrap' }}>{row.date}</span></td>
                      <td>
                        <span style={{ 
                          display: 'inline-flex', alignItems: 'center', gap: '0.5rem',
                          padding: '0.25rem 0.75rem', borderRadius: '9999px',
                          background: '#fef3c7', border: '1px solid #fde68a',
                          color: '#d97706', fontWeight: '600', fontSize: '0.85rem', whiteSpace: 'nowrap'
                        }}>
                          <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#d97706' }}></span>
                          {row.status}
                        </span>
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: '0.5rem' }}>
                          <button 
                            onClick={() => handleApprove(row)}
                            style={{ 
                              background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '9999px', 
                              padding: '0.4rem 0.8rem', cursor: 'pointer', color: '#1e293b', display: 'flex',
                              alignItems: 'center', gap: '0.25rem', fontWeight: '500', fontSize: '0.85rem',
                              transition: 'all 0.2s'
                            }}
                            onMouseEnter={(e) => e.currentTarget.style.background = '#dcfce7'}
                            onMouseLeave={(e) => e.currentTarget.style.background = '#f8fafc'}
                            title="Authorize & Approve Pass"
                          >
                            <MdCheck size={16} color="#16a34a" /> Approve
                          </button>
                          <button 
                            onClick={() => handleOpenRejectModal(row)}
                            style={{ 
                              background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '9999px', 
                              padding: '0.4rem 0.8rem', cursor: 'pointer', color: '#1e293b', display: 'flex',
                              alignItems: 'center', gap: '0.25rem', fontWeight: '500', fontSize: '0.85rem',
                              transition: 'all 0.2s'
                            }}
                            onMouseEnter={(e) => e.currentTarget.style.background = '#fee2e2'}
                            onMouseLeave={(e) => e.currentTarget.style.background = '#f8fafc'}
                            title="Reject Pass with Reason"
                          >
                            <MdClose size={16} color="#ef4444" /> Reject
                          </button>
                        </div>
                      </td>
                    </motion.tr>
                  ))
                )}
              </AnimatePresence>
            </tbody>
          </table>
        </div>
      </Card>

      {/* Rejection Modal with mandatory reason input */}
      {rejectingItem && (
        <Modal
          isOpen={Boolean(rejectingItem)}
          onClose={() => {
            setRejectingItem(null);
            setRejectReason('');
          }}
          title={`Reject Pass: ${rejectingItem.id}`}
        >
          <div style={{ marginBottom: '1rem' }}>
            <p style={{ margin: '0 0 0.5rem 0', color: '#475569', fontSize: '0.9rem' }}>
              Specify the official security reason for rejecting this pass application for <strong>{rejectingItem.name}</strong>.
            </p>
            <textarea
              rows="3"
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="e.g. Incomplete safety induction, unverified destination berth, missing cargo manifest..."
              style={{
                width: '100%',
                padding: '0.75rem',
                borderRadius: '6px',
                border: '1px solid #cbd5e1',
                fontSize: '0.9rem',
                fontFamily: 'inherit'
              }}
              autoFocus
            />
          </div>

          <div className="modal-actions">
            <Button
              variant="outline"
              onClick={() => {
                setRejectingItem(null);
                setRejectReason('');
              }}
            >
              Cancel
            </Button>
            <Button
              variant="danger"
              onClick={handleConfirmReject}
              disabled={processing || !rejectReason.trim()}
            >
              {processing ? 'Rejecting...' : 'Confirm Rejection'}
            </Button>
          </div>
        </Modal>
      )}
    </motion.div>
  );
};

export default PendingRequests;
