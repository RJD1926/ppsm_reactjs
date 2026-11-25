import React, { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { MdPeopleAlt, MdPersonAdd, MdEdit, MdSearch, MdDeleteOutline, MdRefresh } from 'react-icons/md';
import Card from '../components/Card/Card';
import Table from '../components/Table/Table';
import Button from '../components/Button/Button';
import Toast from '../components/Toast/Toast';
import Modal from '../components/Modal/Modal';
import { clientApi } from '../config/api';
import {
  ID_PROOF_OPTIONS,
  getIdProofConfig,
  formatIdProofInput,
  validateIdProofNumber,
  formatIdProofLabel,
  normalizeIdProofType,
  ISD_CODES,
  formatPhoneInput,
  validatePhoneNumber,
  splitPhoneWithIsd
} from '../utils/idProof';

const Clients = () => {
  const [toast, setToast] = useState({ message: '', type: '' });
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingClient, setEditingClient] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  
  const [formData, setFormData] = useState({
    name: '',
    company: '',
    email: '',
    countryCode: '+91',
    phone: '',
    password: '',
    idProofType: 'aadhaar',
    idProofNumber: '',
    address: '',
    status: 'Active'
  });

  const [clients, setClients] = useState([]);
  const idProofCfg = getIdProofConfig(formData.idProofType);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast({ message: '', type: '' }), 3500);
  };

  const fetchClients = useCallback(async (params = {}) => {
    setLoading(true);
    try {
      const query = {};
      if (params.search || searchQuery) query.search = params.search !== undefined ? params.search : searchQuery;
      if ((params.status || statusFilter) && (params.status || statusFilter) !== 'All') {
        query.status = (params.status || statusFilter).toLowerCase();
      }

      const res = await clientApi.getClients(query);
      if (res && res.data && Array.isArray(res.data)) {
        const normalized = res.data.map(c => ({
          id: c.clientId || c._id,
          _id: c._id,
          clientId: c.clientId,
          name: c.name || (c.userId && c.userId.name) || 'Client',
          email: c.email || (c.userId && c.userId.email) || '',
          phone: c.phone || (c.userId && c.userId.phone) || '',
          company: c.company || 'Port Logistics Partner',
          idProofType: c.idProofType || 'Aadhaar Card',
          idProofNumber: c.idProofNumber || '',
          address: c.address || '',
          status: c.status ? (c.status.charAt(0).toUpperCase() + c.status.slice(1)) : 'Active',
          raw: c
        }));
        setClients(normalized);
      } else {
        setClients([]);
      }
    } catch (err) {
      console.warn('Failed to load clients:', err.message);
      showToast(err.message || 'Failed to load clients.', 'error');
    } finally {
      setLoading(false);
    }
  }, [searchQuery, statusFilter]);

  useEffect(() => {
    fetchClients();
  }, [fetchClients]);

  const handleOpenModal = (client = null) => {
    if (client) {
      setEditingClient(client);
      const parsedPhone = splitPhoneWithIsd(client.phone);
      setFormData({
        name: client.name,
        company: client.company,
        email: client.email,
        countryCode: parsedPhone.countryCode,
        phone: parsedPhone.localNumber,
        password: '',
        idProofType: normalizeIdProofType(client.idProofType) || 'aadhaar',
        idProofNumber: client.idProofNumber || '',
        address: client.address || '',
        status: client.status
      });
    } else {
      setEditingClient(null);
      setFormData({
        name: '',
        company: '',
        email: '',
        countryCode: '+91',
        phone: '',
        password: '',
        idProofType: 'aadhaar',
        idProofNumber: '',
        address: '',
        status: 'Active'
      });
    }
    setIsModalOpen(true);
  };

  const handleSave = async () => {
    if (!formData.name || !formData.company || !formData.email) {
      showToast('Name, Email, and Company are required.', 'error');
      return;
    }

    const hasPhone = Boolean(formData.phone && formData.phone.trim());
    const phoneError = validatePhoneNumber(formData.phone, !editingClient || hasPhone);
    if (phoneError) {
      showToast(phoneError, 'error');
      return;
    }

    const hasIdNum = Boolean(formData.idProofNumber && formData.idProofNumber.trim());
    const idError = validateIdProofNumber(formData.idProofType, formData.idProofNumber, !editingClient || hasIdNum);
    if (idError) {
      showToast(idError, 'error');
      return;
    }

    setSaving(true);
    try {
      if (editingClient) {
        // Update existing client
        const payload = {
          name: formData.name,
          company: formData.company,
          countryCode: formData.countryCode,
          phone: formatPhoneInput(formData.phone),
          idProofType: formData.idProofType,
          idProofNumber: formData.idProofNumber,
          address: formData.address
        };
        await clientApi.updateClient(editingClient._id || editingClient.id, payload);

        // Update status if changed
        if (formData.status && formData.status.toLowerCase() !== editingClient.status.toLowerCase()) {
          await clientApi.updateStatus(editingClient._id || editingClient.id, formData.status.toLowerCase());
        }

        showToast('Client account updated successfully');
      } else {
        // Create new client (clientId is auto-generated sequentially on backend)
        const payload = {
          name: formData.name,
          company: formData.company,
          email: formData.email,
          countryCode: formData.countryCode,
          phone: formatPhoneInput(formData.phone),
          password: formData.password || 'password123',
          idProofType: formData.idProofType,
          idProofNumber: formData.idProofNumber.trim(),
          address: formData.address || 'Port Logistics Area'
        };
        await clientApi.createClient(payload);
        showToast('Client account created successfully');
      }

      setIsModalOpen(false);
      await fetchClients();
    } catch (err) {
      showToast(err.message || 'Operation failed.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (client) => {
    if (!window.confirm(`Are you sure you want to deactivate account for ${client.name}?`)) {
      return;
    }
    try {
      await clientApi.deleteClient(client._id || client.id);
      showToast(`Client ${client.name} deactivated.`);
      await fetchClients();
    } catch (err) {
      showToast(err.message || 'Failed to deactivate client.', 'error');
    }
  };

  const getInitials = (name) => {
    return name.split(' ').map(n => n[0]).join('').toUpperCase().substring(0, 2);
  };

  const columns = [
    { 
      header: 'Client / Representative', 
      cell: (row) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <div style={{
            width: '40px', height: '40px', borderRadius: '50%',
            background: row.status === 'Inactive' ? '#f3f4f6' : '#e0f2fe',
            color: row.status === 'Inactive' ? '#6b7280' : '#0284c7',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontWeight: 'bold', fontSize: '0.9rem'
          }}>
            {getInitials(row.name)}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <span style={{ fontWeight: '600', color: '#1e293b' }}>{row.name}</span>
            <span style={{ fontSize: '0.8rem', color: '#64748b' }}>{row.email}</span>
            {row.phone && <span style={{ fontSize: '0.78rem', color: '#0284c7', fontWeight: '500' }}>{row.phone}</span>}
          </div>
        </div>
      )
    },
    { 
      header: 'Client ID', 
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
    { header: 'Affiliated Company', cell: (row) => <span style={{ color: '#334155', fontWeight: '500' }}>{row.company}</span> },
    {
      header: 'ID Proof',
      cell: (row) => (
        <div style={{ display: 'flex', flexDirection: 'column', fontSize: '0.82rem' }}>
          <span style={{ fontWeight: '600', color: '#334155' }}>{formatIdProofLabel(row.idProofType)}</span>
          <span style={{ color: '#64748b' }}>{row.idProofNumber || 'Not Provided'}</span>
        </div>
      )
    },
    { 
      header: 'Account Status', 
      cell: (row) => (
        <span style={{ 
          display: 'inline-flex',
          alignItems: 'center',
          gap: '0.5rem',
          padding: '0.25rem 0.75rem', 
          borderRadius: '9999px',
          background: row.status === 'Active' ? '#dcfce7' : '#f1f5f9',
          color: row.status === 'Active' ? '#16a34a' : '#64748b',
          fontWeight: '600',
          fontSize: '0.85rem'
        }}>
          <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: row.status === 'Active' ? '#16a34a' : '#64748b' }}></span>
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
            title="Edit Client Account"
          >
            <MdEdit size={16} />
          </button>
          <button 
            onClick={() => handleDelete(row)} 
            style={{ 
              background: 'transparent', border: '1px solid #e2e8f0', borderRadius: '4px', 
              padding: '0.4rem', cursor: 'pointer', color: '#ef4444', display: 'flex'
            }}
            title="Deactivate Client Account"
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
              <MdPeopleAlt size={24} />
            </div>
            <div>
              <h2 style={{ margin: 0, fontSize: '1.25rem', color: '#0f172a', fontWeight: 'bold' }}>
                Client Directory & Accounts
              </h2>
              <p style={{ margin: '0.25rem 0 0 0', color: '#64748b', fontSize: '0.9rem' }}>
                Manage registered port clients, shipping lines, and logistics partners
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
              Add Client Account
            </button>
            <button
              onClick={() => fetchClients()}
              style={{
                display: 'flex', alignItems: 'center', gap: '0.35rem', borderRadius: '6px',
                padding: '0.6rem 1rem', background: '#f8fafc', color: '#0f172a', border: '1px solid #cbd5e1',
                fontWeight: '500', fontSize: '0.9rem', cursor: 'pointer'
              }}
              title="Refresh Client List"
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
              placeholder="Search by name, company, or email..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && fetchClients({ search: searchQuery })}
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
              fetchClients({ status: e.target.value });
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
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
          </select>
        </div>
      </Card>
      
      {/* Main Table Card */}
      <Card style={{ padding: '1.5rem' }}>
        {loading ? (
          <p style={{ padding: '2rem', textAlign: 'center', color: '#64748b' }}>Loading client accounts from database...</p>
        ) : clients.length === 0 ? (
          <p style={{ padding: '2rem', textAlign: 'center', color: '#888' }}>No clients found for the selected filter.</p>
        ) : (
          <Table columns={columns} data={clients} />
        )}
      </Card>

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={editingClient ? 'Edit Client Account' : 'Add New Client Account'}>
        <div className="form-group">
          <label>Visitor / Client ID</label>
          <input
            type="text"
            value={editingClient ? (editingClient.clientId || editingClient.id) : 'Auto-generated sequentially on save (e.g. C-106)'}
            readOnly
            disabled
            style={{ background: '#f8fafc', color: '#64748b', fontWeight: 600 }}
          />
        </div>
        <div className="form-group">
          <label>Representative Full Name *</label>
          <input 
            type="text" 
            value={formData.name} 
            onChange={(e) => setFormData({...formData, name: e.target.value})} 
            placeholder="e.g. James Sterling" 
            required
          />
        </div>
        <div className="form-group">
          <label>Email Address *</label>
          <input 
            type="email" 
            value={formData.email} 
            onChange={(e) => setFormData({...formData, email: e.target.value})} 
            placeholder="e.g. j.sterling@maersk.com" 
            disabled={Boolean(editingClient)}
            required
          />
        </div>
        <div className="form-group">
          <label>Affiliated Company *</label>
          <input 
            type="text" 
            value={formData.company} 
            onChange={(e) => setFormData({...formData, company: e.target.value})} 
            placeholder="e.g. Maersk Line Shipping" 
            required
          />
        </div>
        <div className="form-group">
          <label>Phone Number (ISD + 10 Digits) {!editingClient ? '*' : ''}</label>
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
              required={!editingClient}
              style={{ flex: 1 }}
            />
          </div>
          <small style={{ color: '#64748b', fontSize: '0.78rem', display: 'block', marginTop: '0.25rem' }}>
            10 digits only (duplicate phone numbers are blocked)
          </small>
        </div>
        <div className="form-group">
          <label>ID Proof Type *</label>
          <select
            value={formData.idProofType}
            onChange={(e) =>
              setFormData({
                ...formData,
                idProofType: e.target.value,
                idProofNumber: formatIdProofInput(e.target.value, formData.idProofNumber)
              })
            }
          >
            {ID_PROOF_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <label>ID Proof Number {!editingClient ? '*' : ''}</label>
          <input
            type="text"
            value={formData.idProofNumber}
            onChange={(e) =>
              setFormData({
                ...formData,
                idProofNumber: formatIdProofInput(formData.idProofType, e.target.value)
              })
            }
            placeholder={idProofCfg.placeholder}
            maxLength={idProofCfg.maxLength}
            required={!editingClient}
          />
          <small style={{ color: '#64748b', fontSize: '0.78rem', display: 'block', marginTop: '0.25rem' }}>
            {idProofCfg.hint}
          </small>
        </div>
        {!editingClient && (
          <div className="form-group">
            <label>Initial Account Password</label>
            <input 
              type="password" 
              value={formData.password} 
              onChange={(e) => setFormData({...formData, password: e.target.value})} 
              placeholder="Default: password123" 
            />
          </div>
        )}
        <div className="form-group">
          <label>Account Status</label>
          <select value={formData.status} onChange={(e) => setFormData({...formData, status: e.target.value})}>
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
          </select>
        </div>
        <div className="modal-actions">
          <Button variant="outline" onClick={() => setIsModalOpen(false)}>Cancel</Button>
          <Button variant="primary" onClick={handleSave} disabled={saving}>
            {saving ? 'Saving...' : editingClient ? 'Update Client' : 'Save Client'}
          </Button>
        </div>
      </Modal>
    </motion.div>
  );
};

export default Clients;
