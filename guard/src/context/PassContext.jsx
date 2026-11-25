import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  authApi,
  guardApi,
  gateApi,
  passApi,
  verificationApi,
  getToken,
  setToken,
  removeToken
} from '../config/api';
import { initialGates, initialGuardProfile, initialPasses } from '../data/mockData';
import { normalizeIdProofType, formatIdProofInput, formatPhoneInput } from '../utils/idProof';

const PassContext = createContext(null);

// Normalize pass status to Capitalized format (e.g., 'Approved', 'Pending', 'Active', 'Used', 'Rejected')
export const normalizeStatus = (status) => {
  if (!status) return 'Pending';
  const lower = String(status).toLowerCase();
  switch (lower) {
    case 'active':
      return 'Active';
    case 'approved':
      return 'Approved';
    case 'pending':
      return 'Pending';
    case 'rejected':
      return 'Rejected';
    case 'used':
      return 'Used';
    case 'expired':
      return 'Expired';
    case 'cancelled':
      return 'Cancelled';
    default:
      return status.charAt(0).toUpperCase() + status.slice(1);
  }
};

export const normalizePass = (p, idx = 0) => {
  if (!p) return null;
  const passNumber = p.passNumber || p.passNo || p.pass_no || `PP-${8020 + idx}`;
  const visitorObj = p.visitor || p.client || {};
  const visitorId = visitorObj.clientId || p.clientId || '—';
  const visitorName =
    p.clientName ||
    p.visitorName ||
    visitorObj.name ||
    visitorObj.fullName ||
    'Visitor';

  const email = p.email || visitorObj.email || '';
  const phone = p.phone || visitorObj.phone || '';
  const gender = p.gender || visitorObj.gender || 'Male';
  const company = p.company || visitorObj.company || 'Port Logistics Partner';
  const purpose = p.purpose || 'Port Operations & Berth Clearance';
  const destination = p.destination || p.destinationBerth || 'Berth 1 - Main Terminal';
  const duration = p.duration || '8 Hours';
  const vehicleNo = p.vehicleNumber || p.vehicleNo || 'None (Walk-in)';
  const status = normalizeStatus(p.status);
  const visitCount = p.visitCount || 1;

  let appliedAt = '2026-09-02 11:20:00';
  if (p.createdAt) {
    try {
      appliedAt = new Date(p.createdAt).toISOString().replace('T', ' ').slice(0, 19);
    } catch {
      appliedAt = String(p.createdAt);
    }
  } else if (p.issueDate) {
    appliedAt = String(p.issueDate);
  }

  let checkIn = null;
  if (p.checkInTime) {
    try {
      checkIn = new Date(p.checkInTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } catch {
      checkIn = String(p.checkInTime);
    }
  } else if (p.checkIn) {
    checkIn = p.checkIn;
  }

  let checkOut = null;
  if (p.checkOutTime) {
    try {
      checkOut = new Date(p.checkOutTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } catch {
      checkOut = String(p.checkOutTime);
    }
  } else if (p.checkOut) {
    checkOut = p.checkOut;
  }

  const gate =
    p.gateName ||
    (p.gate && (p.gate.gateName || p.gate.name)) ||
    p.gateCode ||
    p.gate ||
    'Gate A - North Terminal';

  const idProofType = p.idProofType || visitorObj.idProofType || 'Aadhaar Card';
  const idProofNumber = p.idProofNumber || visitorObj.idProofNumber || '';
  const authorizedBy =
    p.authorizedBy ||
    (p.approvedBy && p.approvedBy.name) ||
    (p.approvedByAdmin && p.approvedByAdmin.name) ||
    (status === 'Approved' || status === 'Active' || status === 'Used'
      ? 'Port Security Authority'
      : null);

  const rejectReason = p.rejectionReason || p.rejectReason || '';

  return {
    id: p._id || p.id || passNumber,
    _id: p._id || p.id,
    passNo: passNumber,
    passNumber,
    visitorId,
    visitorName,
    email,
    phone,
    gender,
    company,
    purpose,
    destination,
    duration,
    vehicleNo,
    status,
    visitCount,
    appliedAt,
    checkIn,
    checkOut,
    gate,
    idProofType,
    idProofNumber,
    authorizedBy,
    rejectReason,
    raw: p
  };
};

export const normalizeGate = (g) => {
  if (!g) return null;
  const gateCode = g.gateCode || g.id || 'GATE-A';
  const gateLetter = g.gateLetter || gateCode.replace('GATE-', '').replace('GATE', '') || 'A';
  const name = g.gateName || g.name || `Gate ${gateLetter} - Terminal`;
  const sector = g.description || g.locationDescription || g.sector || 'Port Berth Operations Area';

  const guardObj = g.assignedGuard || {};
  const guardUser = guardObj.userId || {};
  const guardName = guardObj.name || guardUser.name || g.guardName || 'Officer Arjun Rathod';
  const guardEmail = guardObj.email || guardUser.email || g.guardEmail || 'guard.arjun@portpass.port';
  const guardPhone = guardObj.phone || guardUser.phone || g.guardPhone || '+91 98240 55667';
  const badgeNumber = guardObj.badgeNumber || g.badgeNumber || 'PP-SEC-101';
  const shift = guardObj.shift || g.shift || 'Day Shift (06:00 - 18:00)';
  const status = g.status === 'inactive' ? 'Inactive' : 'Active / Open';
  const trafficCount = typeof g.trafficCount === 'number' ? g.trafficCount : 0;
  const clearanceLevel = g.securityLevel ? `Level ${g.securityLevel}` : (g.clearanceLevel || 'Level 4 - High Security');

  return {
    id: g._id || g.id || gateCode,
    _id: g._id || g.id,
    gateCode,
    gateLetter,
    name,
    sector,
    guardName,
    guardEmail,
    guardPhone,
    badgeNumber,
    shift,
    status,
    trafficCount,
    clearanceLevel,
    raw: g
  };
};

export const PassProvider = ({ children }) => {
  const [currentUser, setCurrentUser] = useState(() => {
    try {
      const saved = localStorage.getItem('portpass_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [guardProfile, setGuardProfile] = useState(() => {
    try {
      const saved = localStorage.getItem('portpass_guard_profile_v4');
      return saved ? JSON.parse(saved) : initialGuardProfile;
    } catch {
      return initialGuardProfile;
    }
  });

  const [passes, setPasses] = useState(initialPasses);
  const [gates, setGates] = useState(initialGates);
  const [guardRoster, setGuardRoster] = useState([]);
  const [selectedGate, setSelectedGate] = useState('ALL');
  const [toasts, setToasts] = useState([]);
  const [authChecking, setAuthChecking] = useState(true);
  const [loading, setLoading] = useState(false);

  const addToast = (type, message, title = '') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, type, message, title }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  };

  const removeToast = (id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  // Fetch gates from backend
  const fetchGates = useCallback(async () => {
    try {
      const res = await gateApi.getGates();
      if (res && res.data && Array.isArray(res.data) && res.data.length > 0) {
        const normalized = res.data.map(normalizeGate);
        setGates(normalized);
        try {
          localStorage.setItem('portpass_gates_v4', JSON.stringify(normalized));
        } catch {}
      }
    } catch (err) {
      console.warn('Failed to fetch gates from backend, keeping current state:', err.message);
    }
  }, []);

  // Fetch passes from backend
  const fetchPasses = useCallback(async (params = {}) => {
    try {
      const res = await passApi.getPasses(params);
      if (res && res.data && Array.isArray(res.data)) {
        const normalized = res.data.map((p, idx) => normalizePass(p, idx));
        setPasses(normalized);
      }
    } catch (err) {
      console.warn('Failed to fetch passes from backend:', err.message);
    }
  }, []);

  // Fetch all guards for multi-gate switching
  const fetchGuardRoster = useCallback(async () => {
    try {
      const res = await guardApi.getGuards({ limit: 50 });
      if (res && res.data && Array.isArray(res.data)) {
        setGuardRoster(res.data);
      }
    } catch (err) {
      console.warn('Failed to fetch guard roster:', err.message);
    }
  }, []);

  // Fetch Guard profile from backend
  const fetchGuardProfile = useCallback(async () => {
    try {
      const res = await guardApi.getMyProfile();
      if (res && res.data) {
        const g = res.data;
        const gateObj = g.assignedGate || {};
        const gateName =
          g.assignedGateName ||
          gateObj.gateName ||
          gateObj.name ||
          'Gate A - North Terminal';
        const derivedMatch = String(gateName).match(/\bGate\s+([A-Z])\b/i);
        const gateLetter =
          gateObj.gateLetter ||
          (g.assignedGateCode ? String(g.assignedGateCode).replace(/^GATE-?/i, '') : '') ||
          (gateObj.gateCode ? String(gateObj.gateCode).replace(/^GATE-?/i, '') : '') ||
          (derivedMatch ? derivedMatch[1].toUpperCase() : 'A');
        const gateCode =
          g.assignedGateCode ||
          gateObj.gateCode ||
          `GATE-${gateLetter}`;

        const profileData = {
          name: g.name || (g.userId && g.userId.name) || 'Security Guard',
          email: g.email || (g.userId && g.userId.email) || '',
          phone: g.phone || (g.userId && g.userId.phone) || '+91 98240 55667',
          address: g.address || (g.userId && g.userId.address) || '',
          role: 'Security Guard',
          badgeNumber: g.badgeNumber || 'PP-SEC-101',
          assignedGate: gateName,
          gate: gateName,
          gateCode,
          gateLetter,
          idProofType: g.idProofType || 'aadhaar',
          idProofNumber: g.idProofNumber || '',
          joinedAt: g.createdAt
            ? new Date(g.createdAt).toISOString().replace('T', ' ').slice(0, 19)
            : '2026-09-02 17:08:03',
          clearanceLevel: g.clearanceLevel || 'Level 4 - High Security Maritime Access',
          shift: g.shiftDisplay || g.shift || 'Day Shift (06:00 - 18:00)',
          raw: g
        };

        setGuardProfile(profileData);
        try {
          localStorage.setItem('portpass_guard_profile_v4', JSON.stringify(profileData));
        } catch {}
        return profileData;
      }
    } catch (err) {
      console.warn('Failed to load guard profile from backend:', err.message);
    }
    return null;
  }, []);

  // Shared post-auth hydration for login, session restore, guard switching, and guard registration
  const hydrateGuardSession = useCallback(async (user, { selectOwnGate = false } = {}) => {
    setCurrentUser(user);
    try {
      localStorage.setItem('portpass_user', JSON.stringify(user));
    } catch {}

    if (user && (user.role === 'guard' || user.role === 'admin')) {
      const [profileData] = await Promise.all([
        fetchGuardProfile(),
        fetchGates(),
        fetchPasses(),
        fetchGuardRoster()
      ]);
      if (selectOwnGate && profileData && profileData.assignedGate) {
        setSelectedGate(profileData.assignedGate);
      }
    }
  }, [fetchGuardProfile, fetchGates, fetchPasses, fetchGuardRoster]);

  // Check auth session on startup
  useEffect(() => {
    const verifySession = async () => {
      const token = getToken();
      if (!token) {
        setCurrentUser(null);
        setAuthChecking(false);
        return;
      }

      try {
        const res = await authApi.getMe();
        if (res && res.user) {
          await hydrateGuardSession(res.user, { selectOwnGate: true });
        } else {
          setCurrentUser(null);
          removeToken();
        }
      } catch (err) {
        console.warn('Auth session check failed:', err.message);
        setCurrentUser(null);
        removeToken();
      } finally {
        setAuthChecking(false);
      }
    };

    verifySession();
  }, [hydrateGuardSession]);

  // Login function
  const login = async (email, password) => {
    setLoading(true);
    try {
      const res = await authApi.login(email, password);
      const user = res.user;

      await hydrateGuardSession(user, { selectOwnGate: true });

      addToast(
        'success',
        `Welcome back, ${user.name}! Authenticated as ${user.role}.`,
        'Secure Login Verified'
      );

      setLoading(false);
      return { success: true, user };
    } catch (err) {
      setLoading(false);
      const msg = err.message || 'Invalid email or password';
      addToast('error', msg, 'Authentication Failed');
      return { success: false, message: msg };
    }
  };

  // One-click switch between different Gate Guard accounts
  const switchGuardAccount = async (email, password = 'Guard123!') => {
    setLoading(true);
    try {
      const res = await authApi.login(email, password);
      const user = res.user;
      await hydrateGuardSession(user, { selectOwnGate: true });
      addToast(
        'success',
        `Switched station post to ${user.name}.`,
        'Guard Session Switched'
      );
      setLoading(false);
      return { success: true, user };
    } catch (err) {
      setLoading(false);
      const msg = err.message || 'Unable to switch guard account';
      addToast('error', msg, 'Switch Guard Failed');
      return { success: false, message: msg };
    }
  };

  // Register a new Guard officer for any port gate (Gate A - Gate D)
  const registerGuard = async (guardData) => {
    setLoading(true);
    try {
      const payload = {
        name: guardData.fullName || guardData.name,
        email: guardData.email,
        password: guardData.password,
        countryCode: guardData.countryCode || '+91',
        phone: formatPhoneInput(guardData.phone),
        badgeNumber: guardData.badgeNumber ? guardData.badgeNumber.trim().toUpperCase() : undefined,
        assignedGate: guardData.assignedGate || 'GATE-A',
        shift: guardData.shift || 'day',
        idProofType: normalizeIdProofType(guardData.idProofType) || 'aadhaar',
        idProofNumber: formatIdProofInput(guardData.idProofType, guardData.idProofNumber),
        address: guardData.address
      };

      const res = await authApi.registerGuard(payload);
      await hydrateGuardSession(res.user, { selectOwnGate: true });
      addToast(
        'success',
        `Guard account ${res.user?.name} registered for ${res.user?.assignedGate || 'assigned gate'}!`,
        'Guard Account Created'
      );
      setLoading(false);
      return { success: true, data: res };
    } catch (err) {
      setLoading(false);
      const msg = err.message || 'Guard registration failed';
      addToast('error', msg, 'Registration Error');
      return { success: false, message: msg };
    }
  };

  // Logout function
  const logout = async () => {
    try {
      await authApi.logout();
    } catch {}
    setCurrentUser(null);
    removeToken();
    try {
      localStorage.removeItem('portpass_user');
      localStorage.removeItem('portpass_guard_profile_v4');
    } catch {}
    addToast('info', 'You have been securely logged out of the PortPass portal.', 'Logged Out');
  };

  // Register function
  const registerUser = async (userData) => {
    setLoading(true);
    try {
      const payload = {
        name: userData.fullName || userData.name,
        email: userData.email,
        password: userData.password,
        role: 'visitor',
        countryCode: userData.countryCode || '+91',
        phone: formatPhoneInput(userData.phone),
        gender: userData.gender,
        dateOfBirth: userData.dob || userData.dateOfBirth,
        idProofType: normalizeIdProofType(userData.idProofType) || 'aadhaar',
        idProofNumber: formatIdProofInput(userData.idProofType, userData.idProofNumber),
        address: userData.address,
        company: userData.company || 'Port Visiting Contractor'
      };

      const res = await authApi.register(payload);
      setLoading(false);
      return { success: true, data: res };
    } catch (err) {
      setLoading(false);
      const msg = err.message || 'Registration failed';
      addToast('error', msg, 'Registration Error');
      return { success: false, message: msg };
    }
  };

  // Check-In pass at gate
  const checkInPass = async (passIdentifier, options = {}) => {
    try {
      const cleanId = String(passIdentifier || '').trim().toUpperCase();
      const target = (passes || []).find(
        (p) =>
          (p.passNo && p.passNo.toUpperCase() === cleanId) ||
          (p.passNumber && p.passNumber.toUpperCase() === cleanId) ||
          (p._id && String(p._id).toUpperCase() === cleanId) ||
          (p.id && String(p.id).toUpperCase() === cleanId)
      );

      // If pass is pending, ensure approval is triggered first
      if (target && target.status && target.status.toLowerCase() === 'pending') {
        const targetId = target._id || target.id || target.passNumber || target.passNo;
        try {
          await passApi.approvePass(targetId, 'Authorized upon checkpoint arrival');
        } catch (approveErr) {
          console.warn('Pre-checkin auto-approval notice:', approveErr.message);
        }
      }

      const res = await verificationApi.checkIn({
        passNumber: passIdentifier,
        remarks: options.remarks || 'Gate entry authorized by stationed guard'
      });

      // Refresh passes list
      await fetchPasses();

      const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      addToast(
        'success',
        `Gate Check-In recorded for ${passIdentifier} at ${timeStr}.`,
        'Gate Entry Authorized'
      );

      return { success: true, data: res.data };
    } catch (err) {
      const msg = err.message || `Failed to check in pass ${passIdentifier}`;
      addToast('error', msg, 'Check-In Error');
      return { success: false, message: msg };
    }
  };

  // Check-Out pass at gate
  const checkOutPass = async (passIdentifier, options = {}) => {
    try {
      const res = await verificationApi.checkOut({
        passNumber: passIdentifier,
        remarks: options.remarks || 'Gate exit recorded by stationed guard'
      });

      // Refresh passes list
      await fetchPasses();

      const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      addToast(
        'info',
        `Gate Check-Out completed for ${passIdentifier} at ${timeStr}.`,
        'Gate Exit Logged'
      );

      return { success: true, data: res.data };
    } catch (err) {
      const msg = err.message || `Failed to check out pass ${passIdentifier}`;
      addToast('error', msg, 'Check-Out Error');
      return { success: false, message: msg };
    }
  };

  // Verify pass credential (for scanner/manual input)
  const verifyPass = async (passIdentifier, qrCodeData = null) => {
    try {
      const res = await verificationApi.verifyPass({
        passNumber: passIdentifier,
        qrCodeData
      });
      return { success: true, data: res.data };
    } catch (err) {
      const msg = err.message || `Verification failed for pass ${passIdentifier}`;
      return { success: false, message: msg };
    }
  };

  // Update Guard Profile
  const updateGuardProfile = async (updateData) => {
    try {
      const res = await guardApi.updateMyProfile(updateData);
      if (res && res.data) {
        const [updatedProfile, meRes] = await Promise.all([
          fetchGuardProfile(),
          authApi.getMe().catch(() => null),
          fetchGates(),
          fetchGuardRoster()
        ]);
        if (meRes && meRes.user) {
          setCurrentUser(meRes.user);
          try {
            localStorage.setItem('portpass_user', JSON.stringify(meRes.user));
          } catch {}
        } else if (updatedProfile) {
          setCurrentUser((prev) => {
            if (!prev) return prev;
            const syncedUser = {
              ...prev,
              name: updatedProfile.name || prev.name,
              email: updatedProfile.email || prev.email,
              phone: updatedProfile.phone || prev.phone
            };
            try {
              localStorage.setItem('portpass_user', JSON.stringify(syncedUser));
            } catch {}
            return syncedUser;
          });
        }
        if (updatedProfile && updatedProfile.assignedGate) {
          setSelectedGate(updatedProfile.assignedGate);
        }
      }
      addToast('success', 'Guard Profile updated and saved successfully.', 'Changes Saved');
      return { success: true };
    } catch (err) {
      const msg = err.message || 'Failed to update guard profile';
      addToast('error', msg, 'Update Error');
      return { success: false, message: msg };
    }
  };

  // Adapter methods for UI compatibility
  const acceptPass = async (passIdentifier) => {
    try {
      const cleanId = String(passIdentifier || '').trim().toUpperCase();
      const target = (passes || []).find(
        (p) =>
          (p.passNo && p.passNo.toUpperCase() === cleanId) ||
          (p.passNumber && p.passNumber.toUpperCase() === cleanId) ||
          (p._id && String(p._id).toUpperCase() === cleanId) ||
          (p.id && String(p.id).toUpperCase() === cleanId)
      );
      const targetId = target ? (target._id || target.id || target.passNumber || target.passNo) : passIdentifier;
      await passApi.approvePass(targetId, `Approved at gate station by Guard Officer (${guardProfile?.assignedGate || 'Gate A'})`);
      await fetchPasses();
      addToast('success', `Pass ${passIdentifier} has been authorized.`, 'Gate Pass Approved');
      return { success: true };
    } catch (err) {
      addToast('error', err.message || 'Failed to approve pass', 'Approval Error');
      return { success: false, message: err.message };
    }
  };

  const rejectPass = async (passIdentifier, reason = 'Security clearance denied or invalid documents') => {
    try {
      const cleanId = String(passIdentifier || '').trim().toUpperCase();
      const target = (passes || []).find(
        (p) =>
          (p.passNo && p.passNo.toUpperCase() === cleanId) ||
          (p.passNumber && p.passNumber.toUpperCase() === cleanId) ||
          (p._id && String(p._id).toUpperCase() === cleanId) ||
          (p.id && String(p.id).toUpperCase() === cleanId)
      );
      const targetId = target ? (target._id || target.id || target.passNumber || target.passNo) : passIdentifier;
      await passApi.rejectPass(targetId, reason);
      await fetchPasses();
      addToast('error', `Pass ${passIdentifier} has been rejected: "${reason}".`, 'Gate Pass Rejected');
      return { success: true };
    } catch (err) {
      addToast('error', err.message || 'Failed to reject pass', 'Rejection Error');
      return { success: false, message: err.message };
    }
  };

  const requestPass = (passData) => {
    const nextNum = Math.floor(8029 + Math.random() * 900);
    const now = new Date();
    const appliedTime = now.toISOString().replace('T', ' ').slice(0, 19);
    const targetGate = passData.gate || 'Gate A - North Terminal';

    const newPass = {
      id: passes.length + 1,
      passNo: `PP-${nextNum}`,
      visitorName: passData.visitorName,
      email: passData.email,
      phone: passData.phone,
      gender: passData.gender || 'Male',
      company: passData.company || 'Port Logistics Partner',
      purpose: passData.purpose || 'Cargo Operations & Berth Visit',
      destination: passData.destination || 'Berth 1 - Main Terminal',
      duration: passData.duration || '8 Hours',
      vehicleNo: passData.vehicleNo || 'None (Walk-in)',
      status: 'Pending',
      visitCount: 1,
      appliedAt: appliedTime,
      checkIn: null,
      checkOut: null,
      gate: targetGate,
      idProofType: passData.idProofType || 'Aadhaar Card',
      idProofNumber: passData.idProofNumber || '123456789012',
      authorizedBy: null
    };

    setPasses((prev) => [newPass, ...prev]);
    return newPass;
  };

  const addLocalPass = (rawPass) => {
    const normalized = normalizePass(rawPass, 0);
    if (!normalized) return null;
    setPasses((prev) => [normalized, ...prev]);
    return normalized;
  };

  return (
    <PassContext.Provider
      value={{
        passes,
        gates,
        guardRoster,
        selectedGate,
        setSelectedGate,
        guardProfile,
        currentUser,
        authChecking,
        loading,
        login,
        logout,
        registerUser,
        registerGuard,
        switchGuardAccount,
        toasts,
        addToast,
        removeToast,
        requestPass,
        addLocalPass,
        acceptPass,
        rejectPass,
        checkInPass,
        checkOutPass,
        verifyPass,
        updateGuardProfile,
        fetchPasses,
        fetchGates,
        fetchGuardProfile,
        fetchGuardRoster
      }}
    >
      {children}
    </PassContext.Provider>
  );
};

export const usePasses = () => {
  const context = useContext(PassContext);
  if (!context) {
    throw new Error('usePasses must be used within a PassProvider');
  }
  return context;
};
