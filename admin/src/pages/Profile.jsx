import React, { useState, useEffect } from 'react';
import Card from '../components/Card/Card';
import Button from '../components/Button/Button';
import Toast from '../components/Toast/Toast';
import { useAuth } from '../context/AuthContext';
import { authApi } from '../config/api';

const Profile = () => {
  const { currentUser, verifySession } = useAuth();
  const [toast, setToast] = useState({ message: '', type: '' });
  const [adminName, setAdminName] = useState(currentUser?.name || 'Administrator');
  const [adminEmail, setAdminEmail] = useState(currentUser?.email || 'admin@portpass.port');
  const [adminPhone, setAdminPhone] = useState(currentUser?.phone || '+91 98765 43210');

  useEffect(() => {
    if (currentUser) {
      setAdminName(currentUser.name || 'Administrator');
      setAdminEmail(currentUser.email || 'admin@portpass.port');
      setAdminPhone(currentUser.phone || '+91 98765 43210');
    }
  }, [currentUser]);

  const handleSave = async (e) => {
    e.preventDefault();
    setToast({ message: 'Admin profile information saved.', type: 'success' });
  };

  const getInitials = (name) => {
    return (name || 'Admin')
      .split(' ')
      .map(n => n[0])
      .join('')
      .toUpperCase()
      .substring(0, 2);
  };

  return (
    <div className="page-container" style={{ maxWidth: '800px', margin: '0 auto' }}>
      <Toast message={toast.message} type={toast.type} onClose={() => setToast({ message: '', type: '' })} />
      <h2 style={{ marginBottom: '2rem' }}>Administrator Profile & Security Settings</h2>
      
      <Card>
        <div style={{ display: 'flex', alignItems: 'center', gap: '2rem', marginBottom: '2rem', paddingBottom: '2rem', borderBottom: '1px solid rgba(0,0,0,0.1)' }}>
          <div style={{
            width: '90px',
            height: '90px',
            borderRadius: '50%',
            background: '#0B3C5D',
            color: '#ffffff',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '2rem',
            fontWeight: 'bold',
            border: '4px solid #e0f2fe'
          }}>
            {getInitials(adminName)}
          </div>
          <div>
            <h3 style={{ fontSize: '1.5rem', marginBottom: '0.5rem', color: '#0B3C5D' }}>{adminName}</h3>
            <p style={{ color: '#64748b', margin: '0 0 0.5rem 0' }}>Super Administrator • {adminEmail}</p>
            <span style={{
              display: 'inline-block',
              padding: '0.25rem 0.75rem',
              borderRadius: '9999px',
              background: '#dcfce7',
              color: '#16a34a',
              fontSize: '0.8rem',
              fontWeight: 600
            }}>
              Role: System Administrator (Level 5 Security)
            </span>
          </div>
        </div>

        <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          <div>
            <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 500 }}>Full Name</label>
            <input 
              type="text" 
              value={adminName} 
              onChange={(e) => setAdminName(e.target.value)}
              style={{ width: '100%', padding: '0.75rem', borderRadius: '8px', border: '1px solid #ccc' }} 
            />
          </div>
          <div>
            <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 500 }}>Email Address</label>
            <input 
              type="email" 
              value={adminEmail} 
              disabled
              style={{ width: '100%', padding: '0.75rem', borderRadius: '8px', border: '1px solid #ccc', background: '#f8fafc', color: '#64748b' }} 
            />
          </div>
          <div>
            <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 500 }}>Security Contact Number</label>
            <input 
              type="tel" 
              value={adminPhone} 
              onChange={(e) => setAdminPhone(e.target.value)}
              style={{ width: '100%', padding: '0.75rem', borderRadius: '8px', border: '1px solid #ccc' }} 
            />
          </div>
          <div style={{ marginTop: '1rem' }}>
            <Button type="submit" variant="primary">Save Changes</Button>
          </div>
        </form>
      </Card>
    </div>
  );
};

export default Profile;
