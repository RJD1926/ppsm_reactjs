import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { MdPeople, MdPendingActions, MdVerifiedUser, MdSecurity, MdRefresh } from 'react-icons/md';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from 'recharts';
import Card from '../components/Card/Card';
import { reportApi } from '../config/api';

const Dashboard = () => {
  const [filter, setFilter] = useState('All');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [dashboardStats, setDashboardStats] = useState({
    summary: {
      totalClients: 0,
      activeClients: 0,
      totalGuards: 0,
      onDutyGuards: 0,
      totalGates: 0,
      openGates: 0,
      totalPasses: 0,
      pendingRequests: 0,
      approvedPasses: 0,
      activeInside: 0,
      usedPasses: 0,
      rejectedPasses: 0,
      cancelledPasses: 0,
      expiredPasses: 0
    },
    weeklyPassActivity: [],
    monthlyClientData: [],
    recentRequests: []
  });

  const fetchDashboardData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await reportApi.getAdminDashboard();
      if (res && res.data) {
        const payload = res.data;
        setDashboardStats({
          summary: payload.summary || payload.metrics || {},
          weeklyPassActivity: payload.weeklyPassActivity || payload.charts?.weeklyPassActivity || [],
          monthlyClientData: payload.monthlyClientData || payload.charts?.monthlyClientData || [],
          recentRequests: payload.recentRequests || []
        });
      }
    } catch (err) {
      console.warn('Failed to load admin dashboard data:', err.message);
      setError(err.message || 'Failed to load live dashboard statistics.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  // Format weekly chart data
  const passChartData = (dashboardStats.weeklyPassActivity && dashboardStats.weeklyPassActivity.length > 0)
    ? dashboardStats.weeklyPassActivity.map(item => ({
        name: item.name || item.day || item.date || '',
        passes: item.passes ?? item.count ?? 0
      }))
    : [
        { name: 'Mon', passes: 0 },
        { name: 'Tue', passes: 0 },
        { name: 'Wed', passes: 0 },
        { name: 'Thu', passes: 0 },
        { name: 'Fri', passes: 0 },
        { name: 'Sat', passes: 0 },
        { name: 'Sun', passes: 0 }
      ];

  // Format monthly chart data
  const clientChartData = (dashboardStats.monthlyClientData && dashboardStats.monthlyClientData.length > 0)
    ? dashboardStats.monthlyClientData.map(item => ({
        name: item.name || item.month || '',
        clients: item.clients ?? item.count ?? 0
      }))
    : [
        { name: 'Jan', clients: 0 },
        { name: 'Feb', clients: 0 },
        { name: 'Mar', clients: 0 },
        { name: 'Apr', clients: 0 },
        { name: 'May', clients: 0 },
        { name: 'Jun', clients: 0 },
        { name: 'Jul', clients: 0 }
      ];

  // Format recent requests table
  const formattedRequests = (dashboardStats.recentRequests || []).map((r, idx) => {
    const visitorObj = r.visitor || r.client || {};
    const name = r.clientName || r.visitorName || visitorObj.name || visitorObj.fullName || 'Visitor';
    const email = r.email || visitorObj.email || 'visitor@portpass.port';
    const status = r.status ? r.status.charAt(0).toUpperCase() + r.status.slice(1) : 'Pending';

    let applied = 'Today';
    if (r.createdAt) {
      applied = new Date(r.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    } else if (r.issueDate) {
      applied = r.issueDate;
    }

    let expiry = 'End of Day';
    if (r.validUntil) {
      expiry = new Date(r.validUntil).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    } else if (r.duration) {
      expiry = r.duration;
    }

    return {
      id: r.passNumber || r._id || `PP-${8020 + idx}`,
      _id: r._id,
      name,
      email,
      applied,
      expiry,
      status
    };
  });

  const filteredRequests = filter === 'All'
    ? formattedRequests
    : formattedRequests.filter(r => r.status.toLowerCase() === filter.toLowerCase());

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: { 
      opacity: 1,
      transition: { staggerChildren: 0.1 }
    }
  };

  const itemVariants = {
    hidden: { y: 20, opacity: 0 },
    visible: { 
      y: 0, 
      opacity: 1,
      transition: { type: 'spring', stiffness: 100 }
    }
  };

  return (
    <motion.div 
      className="page-container"
      variants={containerVariants}
      initial="hidden"
      animate="visible"
    >
      {/* Banner */}
      <motion.div variants={itemVariants} style={{ background: 'linear-gradient(135deg, #328CC1, #0B3C5D)', borderRadius: '16px', padding: '2rem', color: 'white', marginBottom: '2rem', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>Welcome to PPMS, Admin! 👋</h1>
          <p style={{ opacity: 0.9, margin: 0 }}>Here is what's happening at the port today.</p>
        </div>
        <button
          onClick={fetchDashboardData}
          style={{
            background: 'rgba(255, 255, 255, 0.2)',
            border: '1px solid rgba(255, 255, 255, 0.4)',
            borderRadius: '8px',
            color: 'white',
            padding: '0.5rem 1rem',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            fontWeight: 500,
            fontSize: '0.9rem',
            transition: 'background 0.2s'
          }}
          title="Refresh live analytics from MongoDB"
        >
          <MdRefresh size={18} /> {loading ? 'Refreshing...' : 'Refresh Live Data'}
        </button>
      </motion.div>

      {error && (
        <div style={{
          background: '#fee2e2',
          color: '#b91c1c',
          border: '1px solid #f87171',
          padding: '0.75rem 1rem',
          borderRadius: '8px',
          marginBottom: '1.5rem',
          fontSize: '0.9rem'
        }}>
          {error}
        </div>
      )}

      {/* Stats Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1.5rem', marginBottom: '2rem' }}>
        <motion.div variants={itemVariants}>
          <Card>
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <div style={{ background: 'rgba(50, 140, 193, 0.1)', padding: '1rem', borderRadius: '50%', color: '#0B3C5D' }}><MdPeople size={24}/></div>
              <div>
                <p style={{ color: '#888', fontSize: '0.9rem', margin: 0 }}>Total Clients</p>
                <h3 style={{ fontSize: '1.8rem', margin: '0.2rem 0' }}>{dashboardStats.summary.totalClients || 0}</h3>
                <span style={{ color: '#10b981', fontSize: '0.8rem', fontWeight: 600 }}>
                  {dashboardStats.summary.activeClients || 0} Active Accounts
                </span>
              </div>
            </div>
          </Card>
        </motion.div>
        
        <motion.div variants={itemVariants}>
          <Card>
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <div style={{ background: 'rgba(50, 140, 193, 0.1)', padding: '1rem', borderRadius: '50%', color: '#0B3C5D' }}><MdPendingActions size={24}/></div>
              <div>
                <p style={{ color: '#888', fontSize: '0.9rem', margin: 0 }}>Pending Requests</p>
                <h3 style={{ fontSize: '1.8rem', margin: '0.2rem 0' }}>{dashboardStats.summary.pendingRequests || 0}</h3>
                <span style={{ color: '#d97706', fontSize: '0.8rem', fontWeight: 600 }}>Awaiting Approval</span>
              </div>
            </div>
          </Card>
        </motion.div>

        <motion.div variants={itemVariants}>
          <Card>
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <div style={{ background: 'rgba(50, 140, 193, 0.1)', padding: '1rem', borderRadius: '50%', color: '#0B3C5D' }}><MdVerifiedUser size={24}/></div>
              <div>
                <p style={{ color: '#888', fontSize: '0.9rem', margin: 0 }}>Approved Passes</p>
                <h3 style={{ fontSize: '1.8rem', margin: '0.2rem 0' }}>{dashboardStats.summary.approvedPasses || 0}</h3>
                <span style={{ color: '#10b981', fontSize: '0.8rem', fontWeight: 600 }}>
                  {dashboardStats.summary.activeInside || 0} Active Inside Port
                </span>
              </div>
            </div>
          </Card>
        </motion.div>

        <motion.div variants={itemVariants}>
          <Card>
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <div style={{ background: 'rgba(50, 140, 193, 0.1)', padding: '1rem', borderRadius: '50%', color: '#0B3C5D' }}><MdSecurity size={24}/></div>
              <div>
                <p style={{ color: '#888', fontSize: '0.9rem', margin: 0 }}>Active Guards</p>
                <h3 style={{ fontSize: '1.8rem', margin: '0.2rem 0' }}>{dashboardStats.summary.totalGuards || 0}</h3>
                <span style={{ color: '#10b981', fontSize: '0.8rem', fontWeight: 600 }}>
                  {dashboardStats.summary.onDutyGuards || 0} On Duty Across {dashboardStats.summary.totalGates || 0} Gates
                </span>
              </div>
            </div>
          </Card>
        </motion.div>
      </div>

      {/* Charts Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: '1.5rem' }}>
        <motion.div variants={itemVariants}>
          <Card title="Pass Activity (Weekly)">
            <div style={{ height: '300px', width: '100%', marginTop: '1rem' }}>
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={passChartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorPasses" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#328CC1" stopOpacity={0.8}/>
                      <stop offset="95%" stopColor="#328CC1" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(0,0,0,0.1)"/>
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#888', fontSize: 12}} />
                  <YAxis axisLine={false} tickLine={false} tick={{fill: '#888', fontSize: 12}} />
                  <Tooltip contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px rgba(0,0,0,0.1)' }} />
                  <Area type="monotone" dataKey="passes" stroke="#0B3C5D" strokeWidth={3} fillOpacity={1} fill="url(#colorPasses)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </motion.div>

        <motion.div variants={itemVariants}>
          <Card title="Client Registrations">
            <div style={{ height: '300px', width: '100%', marginTop: '1rem' }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={clientChartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(0,0,0,0.1)"/>
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#888', fontSize: 12}} />
                  <YAxis axisLine={false} tickLine={false} tick={{fill: '#888', fontSize: 12}} />
                  <Tooltip contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px rgba(0,0,0,0.1)' }} cursor={{fill: 'rgba(0,0,0,0.05)'}} />
                  <Bar dataKey="clients" fill="#5BC0BE" radius={[4, 4, 0, 0]} barSize={40} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </motion.div>
      </div>

      {/* Recent Pass Requests Table */}
      <motion.div variants={itemVariants} style={{ marginTop: '1.5rem' }}>
        <Card style={{ padding: '1.5rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
            <div>
              <h2 style={{ margin: 0, fontSize: '1.25rem', color: '#0f172a', fontWeight: 'bold' }}>
                Recent Pass Requests
              </h2>
              <p style={{ margin: '0.25rem 0 0 0', color: '#64748b', fontSize: '0.9rem' }}>
                Live searchable pass applications from port checkpoints
              </p>
            </div>
            <div style={{ display: 'flex', gap: '0.5rem', border: '1px solid #e2e8f0', borderRadius: '4px', padding: '0.25rem', background: '#f8fafc' }}>
              {['All', 'Pending', 'Approved', 'Used', 'Rejected'].map((f) => (
                <button 
                  key={f}
                  onClick={() => setFilter(f)}
                  style={{
                    background: filter === f ? 'white' : 'transparent',
                    border: 'none',
                    borderRadius: '4px',
                    padding: '0.25rem 0.75rem',
                    cursor: 'pointer',
                    fontWeight: filter === f ? '600' : '500',
                    color: filter === f ? '#0f172a' : '#64748b',
                    boxShadow: filter === f ? '0 1px 2px rgba(0,0,0,0.05)' : 'none',
                    fontSize: '0.85rem',
                    transition: 'all 0.2s'
                  }}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>

          <div className="table-responsive">
            <table className="custom-table">
              <thead>
                <tr>
                  <th>Pass ID</th>
                  <th>Visitor Name</th>
                  <th>Applied Date</th>
                  <th>Expiry Date</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                <AnimatePresence mode="popLayout">
                  {filteredRequests.length === 0 ? (
                    <motion.tr initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                      <td colSpan="5" style={{ textAlign: 'center', padding: '2rem', color: '#888' }}>
                        No {filter.toLowerCase()} requests found.
                      </td>
                    </motion.tr>
                  ) : (
                    filteredRequests.map((row) => {
                      const s = (row.status || '').toLowerCase();
                      const badgeBg = s === 'approved' ? '#dcfce7' : s === 'pending' ? '#fef3c7' : s === 'used' ? '#e0e7ff' : s === 'active' ? '#ccfbf1' : '#fee2e2';
                      const badgeColor = s === 'approved' ? '#16a34a' : s === 'pending' ? '#d97706' : s === 'used' ? '#4338ca' : s === 'active' ? '#0f766e' : '#ef4444';

                      return (
                      <motion.tr 
                        key={row.id}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, scale: 0.95 }}
                        transition={{ duration: 0.2 }}
                      >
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
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                            <div style={{
                              width: '40px', height: '40px', borderRadius: '50%',
                              background: '#e0f2fe', color: '#0284c7',
                              display: 'flex', alignItems: 'center', justifyContent: 'center',
                              fontWeight: 'bold', fontSize: '0.9rem'
                            }}>
                              {row.name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()}
                            </div>
                            <div style={{ display: 'flex', flexDirection: 'column' }}>
                              <span style={{ fontWeight: '600', color: '#1e293b' }}>{row.name}</span>
                              <span style={{ fontSize: '0.8rem', color: '#64748b' }}>{row.email}</span>
                            </div>
                          </div>
                        </td>
                        <td><span style={{ color: '#334155' }}>{row.applied}</span></td>
                        <td><span style={{ color: '#334155' }}>{row.expiry}</span></td>
                        <td>
                          <span style={{ 
                            display: 'inline-flex', alignItems: 'center', gap: '0.5rem',
                            padding: '0.25rem 0.75rem', borderRadius: '9999px',
                            background: badgeBg,
                            color: badgeColor,
                            fontWeight: '600', fontSize: '0.85rem'
                          }}>
                            <span style={{ 
                              width: '6px', height: '6px', borderRadius: '50%', 
                              background: badgeColor 
                            }}></span>
                            {row.status}
                          </span>
                        </td>
                      </motion.tr>
                    );})
                  )}
                </AnimatePresence>
              </tbody>
            </table>
          </div>
        </Card>
      </motion.div>
    </motion.div>
  );
};

export default Dashboard;
