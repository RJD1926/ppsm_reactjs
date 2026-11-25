import React, { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { MdSecurity, MdPersonAdd, MdEdit, MdSearch, MdDeleteOutline, MdRefresh } from 'react-icons/md';
import Card from '../components/Card/Card';
import Table from '../components/Table/Table';
import Button from '../components/Button/Button';
import Toast from '../components/Toast/Toast';
import Modal from '../components/Modal/Modal';
import { guardApi, gateApi } from '../config/api';
import {
  ISD_CODES,
  formatPhoneInput,
  validatePhoneNumber,
  splitPhoneWithIsd
} from '../utils/idProof';

const Guards = () => {
  const [toast, setToast] = useState({ message: '', type: '' });
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingGuard, setEditingGuard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  
  const [formData, setFormData] = useState({ 
    name: '', 
    email: '',
    countryCode: '+91',
    phone: '',
    password: '',
    badgeNumber: '',
    shift: 'Day Shift (06:00 - 18:00)', 
    gate: '', 
    status: 'On Duty' 
  });

  const [guards, setGuards] = useState([]);
  const [gates, setGates] = useState([]);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast({ message: '', type: '' }), 3500);
  };

  const fetchGates = async () => {
    try {
      const res = await gateApi.getGates();
      if (res && res.data) {
        setGates(res.data);
      }
    } catch (err) {
      console.warn('Failed to load gates list:', err.message);
    }
  };

  const fetchGuards = useCallback(async (params = {}) => {
    setLoading(true);
    try {
      const query = {};
      if (params.search || searchQuery) query.search = params.search !== undefined ? params.search : searchQuery;
      if ((params.status || statusFilter) && (params.status || statusFilter) !== 'All') {
        const s = (params.status || statusFilter).toLowerCase();
        query.status = s === 'on duty' ? 'on_duty' : s === 'off duty' ? 'off_duty' : s === 'inactive' ? 'inactive' : s === 'standby' ? 'standby' : s;
      }

      const res = await guardApi.getGuards(query);
      if (res && res.data && Array.isArray(res.data)) {
        const normalized = res.data.map(g => {
          const gateName = g.assignedGateName || (g.assignedGate && (g.assignedGate.gateName || g.assignedGate.name)) || g.assignedGateCode || 'Unassigned Gate';
          let displayStatus = 'On Duty';
          if (g.status === 'on_duty') displayStatus = 'On Duty';
          else if (g.status === 'off_duty') displayStatus = 'Off Duty';
          else if (g.status === 'standby') displayStatus = 'Standby';
          else if (g.status === 'inactive') displayStatus = 'Inactive';

          return {
            id: g.badgeNumber || g._id,
            _id: g._id,
            badgeNumber: g.badgeNumber,
            name: g.name || (g.userId && g.userId.name) || 'Guard Officer',
            email: g.email || (g.userId && g.userId.email) || '',
            phone: g.phone || (g.userId && g.userId.phone) || '+91 98240 00000',
            shift: g.shiftDisplay || g.shift || 'Day Shift (06:00 - 18:00)',
            zone: gateName,
            gateId: g.assignedGate?._id || g.assignedGate || null,
            status: displayStatus,
            raw: g
          };
        });
        setGuards(normalized);
      } else {
        setGuards([]);
      }
    } catch (err) {
      console.warn('Failed to load guards:', err.message);
      showToast(err.message || 'Failed to load guards.', 'error');
    } finally {
      setLoading(false);
    }
  }, [searchQuery, statusFilter]);

  useEffect(() => {
    fetchGuards();
    fetchGates();
  }, [fetchGuards]);

  const handleOpenModal = (guard = null) => {
    if (guard) {
      setEditingGuard(guard);
      const parsedPhone = splitPhoneWithIsd(guard.phone);
      setFormData({
        name: guard.name,
        email: guard.email,
        countryCode: parsedPhone.countryCode,
        phone: parsedPhone.localNumber,
        password: '',
        badgeNumber: guard.badgeNumber || guard.id,
        shift: guard.shift,
        gate: guard.gateId || (guard.zone && !guard.zone.includes('Unassigned') ? guard.zone : ''),
        status: guard.status
      });
    } else {
      setEditingGuard(null);
      const defaultGate = gates[0] ? (gates[0]._id || gates[0].gateCode || gates[0].name) : '';
      setFormData({
        name: '',
        email: '',
        countryCode: '+91',
        phone: '',
        password: '',
        badgeNumber: `PP-SEC-${Math.floor(100 + Math.random() * 900)}`,
        shift: 'Day Shift (06:00 - 18:00)',
        gate: defaultGate,
        status: 'On Duty'
      });
    }
    setIsModalOpen(true);
  };

  const handleSave = async () => {
    if (!formData.name) {
      showToast('Guard name is required', 'error');
      return;
    }

    const phoneError = validatePhoneNumber(formData.phone, true);
    if (phoneError) {
      showToast(phoneError, 'error');
      return;
    }

    setSaving(true);
    try {
      const backendStatus =
        formData.status === 'On Duty' ? 'on_duty' :
        formData.status === 'Standby' ? 'standby' :
        formData.status === 'Inactive' ? 'inactive' : 'off_duty';

      if (editingGuard) {
        // Update guard details and assigned gate in single atomic call
        const updatePayload = {
          name: formData.name,
          countryCode: formData.countryCode,
          phone: formatPhoneInput(formData.phone),
          shift: formData.shift,
          status: backendStatus,
          assignedGate: formData.gate || 'unassign'
        };
        await guardApi.updateGuard(editingGuard._id || editingGuard.id, updatePayload);
        showToast('Guard officer details and gate post updated successfully');
      } else {
        // Create new guard (with linked User account)
        const email = formData.email || `${formData.name.toLowerCase().replace(/\s+/g, '.')}@portpass.port`;
        const createPayload = {
          name: formData.name,
          email,
          countryCode: formData.countryCode,
          phone: formatPhoneInput(formData.phone),
          password: formData.password || 'password123',
          badgeNumber: formData.badgeNumber || `PP-SEC-${Math.floor(100 + Math.random() * 900)}`,
          shift: formData.shift,
          assignedGate: formData.gate || undefined,
          status: backendStatus,
          clearanceLevel: 'Level 4 - High Security Maritime Access'
        };
        await guardApi.createGuard(createPayload);
        showToast('Guard officer account created successfully');
      }

      setIsModalOpen(false);
      await fetchGuards();
    } catch (err) {
      showToast(err.message || 'Operation failed.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (guard) => {
    if (!window.confirm(`Are you sure you want to deactivate security guard ${guard.name}?`)) {
      return;
    }
    try {
      await guardApi.deleteGuard(guard._id || guard.id);
      showToast(`Guard ${guard.name} deactivated.`);
      await fetchGuards();
    } catch (err) {
      showToast(err.message || 'Failed to deactivate guard.', 'error');
    }
  };

  const getInitials = (name) => {
    return name.split(' ').map(n => n[0]).join('').toUpperCase().substring(0, 2);
  };

  const columns = [
    { 
      header: 'Guard Officer', 
      cell: (row) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <div style={{
            width: '40px', height: '40px', borderRadius: '50%',
            background: row.status === 'Standby' ? '#fef3c7' : '#e0f2fe',
            color: row.status === 'Standby' ? '#d97706' : '#0284c7',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontWeight: 'bold', fontSize: '0.9rem'
          }}>
            {getInitials(row.name)}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <span style={{ fontWeight: '600', color: '#1e293b' }}>{row.name}</span>
            <span style={{ fontSize: '0.8rem', color: '#64748b' }}>{row.phone}</span>
          </div>
        </div>
      )
    },
    { 
      header: 'Badge ID', 
      cell: (row) => (
        <span style={{ 
          padding: '0.25rem 0.75rem', 
          borderRadius: '4px', 
          border: '1px solid #bae6fd', 
          color: '#0284c7',
          fontWeight: '600',
          fontSize: '0.85rem'
        }}>
          {row.id}
        </span>
      )
    },
    { header: 'Assigned Station / Gate', cell: (row) => <span style={{ color: '#334155' }}>{row.zone}</span> },
    { header: 'Shift Schedule', cell: (row) => <span style={{ color: '#334155' }}>{row.shift}</span> },
    { 
      header: 'Duty Status', 
      cell: (row) => (
        <span style={{ 
          display: 'inline-flex',
          alignItems: 'center',
          gap: '0.5rem',
          padding: '0.25rem 0.75rem', 
          borderRadius: '9999px',
          background: row.status === 'On Duty' ? '#dcfce7' : row.status === 'Inactive' ? '#fee2e2' : '#fef3c7',
          color: row.status === 'On Duty' ? '#16a34a' : row.status === 'Inactive' ? '#dc2626' : '#d97706',
          fontWeight: '600',
          fontSize: '0.85rem'
        }}>
          <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: row.status === 'On Duty' ? '#16a34a' : row.status === 'Inactive' ? '#dc2626' : '#d97706' }}></span>
          {row.status}
        </span>
      )
    },
    { 
      header: 'Actions', 
      cell: (row) => (
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button 
            onClick={() => handleOpenModal(row)} 
            style={{ 
              background: 'transparent', border: '1px solid #e2e8f0', borderRadius: '4px', 
              padding: '0.4rem', cursor: 'pointer', color: '#0284c7', display: 'flex'
            }}
            title="Edit Guard Officer"
          >
            <MdEdit size={16} />
          </button>
          <button 
            onClick={() => handleDelete(row)} 
            style={{ 
              background: 'transparent', border: '1px solid #e2e8f0', borderRadius: '4px', 
              padding: '0.4rem', cursor: 'pointer', color: '#ef4444', display: 'flex'
            }}
            title="Deactivate Guard Officer"
          >
            <MdDeleteOutline size={16} />
          </button>
        </div>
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
              <MdSecurity size={24} />
            </div>
            <div>
              <h2 style={{ margin: 0, fontSize: '1.25rem', color: '#0f172a', fontWeight: 'bold' }}>
                Security Guard Roster & Gate Station Assignments
              </h2>
              <p style={{ margin: '0.25rem 0 0 0', color: '#64748b', fontSize: '0.9rem' }}>
                Real-time duty status and deployment across active port gates
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
            <button 
              onClick={() => handleOpenModal()} 
              style={{ 
                display: 'flex', alignItems: 'center', gap: '0.5rem', borderRadius: '6px', 
                padding: '0.6rem 1.25rem', background: '#1e6496', color: 'white', border: 'none', 
                fontWeight: '500', fontSize: '0.9rem', cursor: 'pointer', boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
              }}
              onMouseEnter={(e) => e.currentTarget.style.background = '#1a547e'}
              onMouseLeave={(e) => e.currentTarget.style.background = '#1e6496'}
            >
              <MdPersonAdd size={18} />
              Add Guard Officer
            </button>
            <button
              onClick={() => fetchGuards()}
              style={{
                display: 'flex', alignItems: 'center', gap: '0.35rem', borderRadius: '6px',
                padding: '0.6rem 1rem', background: '#f8fafc', color: '#0f172a', border: '1px solid #cbd5e1',
                fontWeight: '500', fontSize: '0.9rem', cursor: 'pointer'
              }}
              title="Refresh Guards Roster"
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
              placeholder="Search by guard name, badge ID, or phone..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && fetchGuards({ search: searchQuery })}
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
              fetchGuards({ status: e.target.value });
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
            <option value="On Duty">On Duty</option>
            <option value="Standby">Standby</option>
            <option value="Off Duty">Off Duty</option>
            <option value="Inactive">Inactive</option>
          </select>
        </div>
      </Card>
      
      {/* Main Table Card */}
      <Card style={{ padding: '1.5rem' }}>
        {loading ? (
          <p style={{ padding: '2rem', textAlign: 'center', color: '#64748b' }}>Loading security guards from database...</p>
        ) : guards.length === 0 ? (
          <p style={{ padding: '2rem', textAlign: 'center', color: '#888' }}>No guard officers found for the selected filter.</p>
        ) : (
          <Table columns={columns} data={guards} />
        )}
      </Card>

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={editingGuard ? 'Edit Guard Officer' : 'Add New Guard Officer'}>
        <div className="form-group">
          <label>Full Name *</label>
          <input 
            type="text" 
            value={formData.name} 
            onChange={(e) => setFormData({...formData, name: e.target.value})} 
            placeholder="e.g. Ramesh Parmar" 
            required
          />
        </div>
        {!editingGuard && (
          <div className="form-group">
            <label>Guard Email *</label>
            <input 
              type="email" 
              value={formData.email} 
              onChange={(e) => setFormData({...formData, email: e.target.value})} 
              placeholder="e.g. ramesh.guard@portpass.port" 
              required
            />
          </div>
        )}
        <div className="form-group">
          <label>Phone Number (ISD + 10 Digits) *</label>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <select
              value={formData.countryCode}
              onChange={(e) => setFormData({ ...formData, countryCode: e.target.value })}
              style={{ width: '150px' }}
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
              value={formData.phone}
              onChange={(e) => setFormData({ ...formData, phone: formatPhoneInput(e.target.value) })}
              placeholder="10-digit mobile number"
              required
              style={{ flex: 1 }}
            />
          </div>
          <small style={{ color: '#64748b', fontSize: '0.78rem', display: 'block', marginTop: '0.25rem' }}>
            10 digits only (duplicate phone numbers are blocked)
          </small>
        </div>
        <div className="form-group">
          <label>Shift Schedule</label>
          <select value={formData.shift} onChange={(e) => setFormData({...formData, shift: e.target.value})}>
            <option value="Day Shift (06:00 - 18:00)">Day Shift (06:00 - 18:00)</option>
            <option value="Night Shift (18:00 - 06:00)">Night Shift (18:00 - 06:00)</option>
            <option value="24/7 Security Rotation">24/7 Security Rotation</option>
          </select>
        </div>
        <div className="form-group">
          <label>Assigned Port Gate Station</label>
          <select 
            value={formData.gate} 
            onChange={(e) => setFormData({...formData, gate: e.target.value})}
          >
            <option value="">-- Select Gate Station --</option>
            {gates.map((g) => (
              <option key={g._id || g.gateCode} value={g._id || g.gateCode}>
                {g.gateName || g.name} ({g.gateCode || 'Gate'})
              </option>
            ))}
          </select>
        </div>
        {!editingGuard && (
          <div className="form-group">
            <label>Initial Guard Account Password</label>
            <input 
              type="password" 
              value={formData.password} 
              onChange={(e) => setFormData({...formData, password: e.target.value})} 
              placeholder="Default: password123" 
            />
          </div>
        )}
        <div className="form-group">
          <label>Duty Status</label>
          <select value={formData.status} onChange={(e) => setFormData({...formData, status: e.target.value})}>
            <option value="On Duty">On Duty</option>
            <option value="Standby">Standby</option>
            <option value="Off Duty">Off Duty</option>
            <option value="Inactive">Inactive</option>
          </select>
        </div>
        <div className="modal-actions">
          <Button variant="outline" onClick={() => setIsModalOpen(false)}>Cancel</Button>
          <Button variant="primary" onClick={handleSave} disabled={saving}>
            {saving ? 'Saving...' : editingGuard ? 'Update Guard' : 'Save Guard'}
          </Button>
        </div>
      </Modal>
    </motion.div>
  );
};

export default Guards;
