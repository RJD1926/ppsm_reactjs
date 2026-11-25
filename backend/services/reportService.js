const mongoose = require('mongoose');
const Pass = require('../models/Pass');
const Client = require('../models/Client');
const Guard = require('../models/Guard');
const Gate = require('../models/Gate');
const User = require('../models/User');
const PassVerification = require('../models/PassVerification');

/**
 * Helper to get day name abbreviation (Mon, Tue, etc.)
 */
const getDayName = (date) => {
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  return days[date.getDay()];
};

/**
 * Helper to get month name abbreviation (Jan, Feb, etc.)
 */
const getMonthName = (monthIndex) => {
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return months[monthIndex];
};

/**
 * 1. Admin Dashboard Statistics & Metric Trends
 */
const getAdminDashboardStats = async () => {
  // Aggregate Pass counts by status
  const passStatusAgg = await Pass.aggregate([
    { $group: { _id: '$status', count: { $sum: 1 } } }
  ]);

  const passStatusMap = {
    pending: 0,
    approved: 0,
    active: 0,
    used: 0,
    rejected: 0,
    cancelled: 0,
    expired: 0
  };

  let totalPasses = 0;
  passStatusAgg.forEach((item) => {
    if (item._id && passStatusMap[item._id] !== undefined) {
      passStatusMap[item._id] = item.count;
    }
    totalPasses += item.count;
  });

  // Client & User Counts
  const [totalClients, activeClients, totalGuards, onDutyGuards, totalGates, openGates] =
    await Promise.all([
      Client.countDocuments(),
      Client.countDocuments({ status: 'active' }),
      Guard.countDocuments({ status: { $ne: 'inactive' } }),
      Guard.countDocuments({ status: 'on_duty' }),
      Gate.countDocuments(),
      Gate.countDocuments({ status: 'open' })
    ]);

  // Weekly Pass Activity (Last 7 Days)
  const now = new Date();
  const sevenDaysAgo = new Date(now.getTime() - 6 * 24 * 60 * 60 * 1000);
  sevenDaysAgo.setHours(0, 0, 0, 0);

  const weeklyAgg = await Pass.aggregate([
    { $match: { createdAt: { $gte: sevenDaysAgo } } },
    {
      $group: {
        _id: {
          year: { $year: '$createdAt' },
          month: { $month: '$createdAt' },
          day: { $dayOfMonth: '$createdAt' },
          dayOfWeek: { $dayOfWeek: '$createdAt' }
        },
        count: { $sum: 1 }
      }
    }
  ]);

  // Format 7 days array
  const weeklyPassActivity = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
    const dayLabel = getDayName(d);
    const dateStr = d.toISOString().split('T')[0];

    const found = weeklyAgg.find(
      (w) =>
        w._id.year === d.getFullYear() &&
        w._id.month === d.getMonth() + 1 &&
        w._id.day === d.getDate()
    );

    weeklyPassActivity.push({
      name: dayLabel,
      date: dateStr,
      passes: found ? found.count : 0
    });
  }

  // Monthly Client Registration Trend (Last 7-12 Months)
  const monthlyClientAgg = await Client.aggregate([
    {
      $group: {
        _id: {
          year: { $year: '$createdAt' },
          month: { $month: '$createdAt' }
        },
        count: { $sum: 1 }
      }
    },
    { $sort: { '_id.year': 1, '_id.month': 1 } }
  ]);

  const monthlyClientData = [];
  const currentMonth = now.getMonth();
  const currentYear = now.getFullYear();

  for (let i = 6; i >= 0; i--) {
    let targetMonth = currentMonth - i;
    let targetYear = currentYear;
    if (targetMonth < 0) {
      targetMonth += 12;
      targetYear -= 1;
    }

    const monthLabel = getMonthName(targetMonth);
    const found = monthlyClientAgg.find(
      (m) => m._id.year === targetYear && m._id.month === targetMonth + 1
    );

    monthlyClientData.push({
      name: monthLabel,
      year: targetYear,
      clients: found ? found.count : 0
    });
  }

  // Recent 5 pass requests for live dashboard display
  const recentRequests = await Pass.find()
    .populate('client', 'clientId name company email')
    .populate('gate', 'gateCode name')
    .sort('-createdAt')
    .limit(5);

  const summary = {
    totalClients,
    activeClients,
    totalPasses,
    pendingRequests: passStatusMap.pending,
    pendingPasses: passStatusMap.pending,
    approvedPasses: passStatusMap.approved,
    activeInside: passStatusMap.active,
    usedPasses: passStatusMap.used,
    rejectedPasses: passStatusMap.rejected,
    cancelledPasses: passStatusMap.cancelled,
    expiredPasses: passStatusMap.expired,
    totalGuards,
    activeGuards: totalGuards,
    onDutyGuards,
    totalGates,
    openGates
  };

  const formattedWeekly = weeklyPassActivity.map((item) => ({
    ...item,
    day: item.name,
    count: item.passes
  }));

  const formattedMonthly = monthlyClientData.map((item) => ({
    ...item,
    month: item.name,
    count: item.clients
  }));

  return {
    summary,
    metrics: summary,
    weeklyPassActivity: formattedWeekly,
    monthlyClientData: formattedMonthly,
    charts: {
      weeklyPassActivity: formattedWeekly,
      monthlyClientData: formattedMonthly
    },
    recentRequests
  };
};

/**
 * 2. Guard Dashboard Statistics
 */
const getGuardDashboardStats = async (requestingUser) => {
  let guard = null;
  if (requestingUser.role === 'guard') {
    guard = await Guard.findOne({ userId: requestingUser._id })
      .populate('assignedGate', 'gateCode gateLetter name sector status clearanceLevel trafficCount');

    if (!guard && requestingUser.email) {
      guard = await Guard.findOne({ email: requestingUser.email.toLowerCase() })
        .populate('assignedGate', 'gateCode gateLetter name sector status clearanceLevel trafficCount');
    }
  }

  // All gates status and traffic overview
  const gates = await Gate.find()
    .populate('assignedGuard', 'badgeNumber name phone shift status')
    .sort('gateLetter');

  // Network-wide and gate-specific metrics
  const gateFilter = guard && guard.assignedGate ? { gate: guard.assignedGate._id } : {};

  const [
    totalPassesCount,
    assignedGatePassesCount,
    pendingCount,
    approvedCount,
    activeCount,
    usedCount,
    rejectedCount,
    todayCheckIns,
    todayCheckOuts
  ] = await Promise.all([
    Pass.countDocuments(),
    guard && guard.assignedGate ? Pass.countDocuments(gateFilter) : Pass.countDocuments(),
    Pass.countDocuments({ ...gateFilter, status: 'pending' }),
    Pass.countDocuments({ ...gateFilter, status: 'approved' }),
    Pass.countDocuments({ ...gateFilter, status: 'active' }),
    Pass.countDocuments({ ...gateFilter, status: 'used' }),
    Pass.countDocuments({ ...gateFilter, status: 'rejected' }),
    PassVerification.countDocuments({
      action: 'check_in',
      timestamp: { $gte: new Date(new Date().setHours(0, 0, 0, 0)) },
      ...(guard && guard.assignedGate ? { gate: guard.assignedGate._id } : {})
    }),
    PassVerification.countDocuments({
      action: 'check_out',
      timestamp: { $gte: new Date(new Date().setHours(0, 0, 0, 0)) },
      ...(guard && guard.assignedGate ? { gate: guard.assignedGate._id } : {})
    })
  ]);

  // Recent 10 passes for checkpoint feed
  const recentPasses = await Pass.find(gateFilter)
    .populate('gate', 'gateCode gateLetter name')
    .sort('-createdAt')
    .limit(10);

  return {
    guardProfile: guard
      ? {
          id: guard._id,
          name: guard.name,
          badgeNumber: guard.badgeNumber,
          shift: guard.shiftDisplay || guard.shift,
          status: guard.status,
          assignedGate: guard.assignedGate
            ? {
                id: guard.assignedGate._id,
                gateCode: guard.assignedGate.gateCode,
                gateLetter: guard.assignedGate.gateLetter,
                name: guard.assignedGate.name,
                trafficCount: guard.assignedGate.trafficCount
              }
            : null
        }
      : null,
    metrics: {
      totalPasses: totalPassesCount,
      gateStationPasses: assignedGatePassesCount,
      pending: pendingCount,
      approved: approvedCount,
      activeInside: activeCount,
      completedUsed: usedCount,
      rejected: rejectedCount,
      todayCheckIns,
      todayCheckOuts
    },
    gates: gates.map((g) => ({
      id: g._id,
      gateCode: g.gateCode,
      gateLetter: g.gateLetter,
      name: g.name,
      sector: g.sector,
      status: g.status,
      trafficCount: g.trafficCount,
      guardName: g.assignedGuard ? g.assignedGuard.name : 'Unassigned',
      guardBadge: g.assignedGuard ? g.assignedGuard.badgeNumber : 'N/A'
    })),
    recentPasses
  };
};

/**
 * 3. Pass Statistics (Breakdown by status, passType, and validity)
 */
const getPassStatistics = async (queryParams = {}) => {
  const [statusAgg, typeAgg, total] = await Promise.all([
    Pass.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Pass.aggregate([{ $group: { _id: '$passType', count: { $sum: 1 } } }]),
    Pass.countDocuments()
  ]);

  const statusDistribution = {
    pending: 0,
    approved: 0,
    active: 0,
    used: 0,
    rejected: 0,
    cancelled: 0,
    expired: 0
  };

  statusAgg.forEach((s) => {
    if (s._id && statusDistribution[s._id] !== undefined) {
      statusDistribution[s._id] = s.count;
    }
  });

  const typeDistribution = {};
  typeAgg.forEach((t) => {
    if (t._id) {
      typeDistribution[t._id] = t.count;
    }
  });

  return {
    totalPasses: total,
    statusDistribution,
    typeDistribution,
    approvalRate: total > 0 ? ((statusDistribution.approved + statusDistribution.active + statusDistribution.used) / total) * 100 : 0,
    rejectionRate: total > 0 ? (statusDistribution.rejected / total) * 100 : 0
  };
};

/**
 * 4. Visitor / Client Statistics
 */
const getClientStatistics = async () => {
  const [totalClients, activeClients, frequentVisitors, companyDist] = await Promise.all([
    Client.countDocuments(),
    Client.countDocuments({ status: 'active' }),
    Pass.aggregate([
      {
        $group: {
          _id: { email: '$email', name: '$visitorName', company: '$company' },
          totalPasses: { $sum: 1 },
          completedVisits: {
            $sum: { $cond: [{ $eq: ['$status', 'used'] }, 1, 0] }
          }
        }
      },
      { $sort: { totalPasses: -1 } },
      { $limit: 10 }
    ]),
    Client.aggregate([
      { $group: { _id: '$company', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 8 }
    ])
  ]);

  return {
    totalClients,
    activeClients,
    frequentVisitors: frequentVisitors.map((v) => ({
      name: v._id.name,
      email: v._id.email,
      company: v._id.company,
      totalPasses: v.totalPasses,
      completedVisits: v.completedVisits
    })),
    topCompanies: companyDist.map((c) => ({
      company: c._id || 'Individual Visitor',
      count: c.count
    }))
  };
};

/**
 * 5. Gate Traffic Report & Throughput
 */
const getGateTrafficReport = async () => {
  const gates = await Gate.find()
    .populate('assignedGuard', 'badgeNumber name phone shift')
    .sort('gateLetter');

  const gateActivityAgg = await PassVerification.aggregate([
    {
      $group: {
        _id: { gate: '$gate', action: '$action' },
        count: { $sum: 1 }
      }
    }
  ]);

  const gateReports = gates.map((gate) => {
    const gateIdStr = String(gate._id);

    const checkIns =
      gateActivityAgg.find(
        (g) => g._id.gate && String(g._id.gate) === gateIdStr && g._id.action === 'check_in'
      )?.count || 0;

    const checkOuts =
      gateActivityAgg.find(
        (g) => g._id.gate && String(g._id.gate) === gateIdStr && g._id.action === 'check_out'
      )?.count || 0;

    return {
      gateId: gate._id,
      gateCode: gate.gateCode,
      gateLetter: gate.gateLetter,
      name: gate.name,
      sector: gate.sector,
      status: gate.status,
      clearanceLevel: gate.clearanceLevel,
      trafficCount: gate.trafficCount,
      totalCheckIns: checkIns,
      totalCheckOuts: checkOuts,
      stationedGuard: gate.assignedGuard
        ? {
            name: gate.assignedGuard.name,
            badgeNumber: gate.assignedGuard.badgeNumber,
            shift: gate.assignedGuard.shift
          }
        : null
    };
  });

  const totalNetworkTraffic = gateReports.reduce((acc, g) => acc + g.trafficCount, 0);

  return {
    totalNetworkTraffic,
    totalGates: gates.length,
    gateReports
  };
};

/**
 * 6. Checkpoint Check-In / Check-Out Metrics & Average Stay Duration
 */
const getCheckpointStatistics = async () => {
  const [totalCheckIns, totalCheckOuts, activeInside, durationAgg] = await Promise.all([
    PassVerification.countDocuments({ action: 'check_in' }),
    PassVerification.countDocuments({ action: 'check_out' }),
    Pass.countDocuments({ status: 'active' }),
    Pass.aggregate([
      {
        $match: {
          status: 'used',
          checkInTime: { $ne: null },
          checkOutTime: { $ne: null }
        }
      },
      {
        $project: {
          durationMinutes: {
            $divide: [{ $subtract: ['$checkOutTime', '$checkInTime'] }, 1000 * 60]
          }
        }
      },
      {
        $group: {
          _id: null,
          avgDurationMinutes: { $avg: '$durationMinutes' },
          minDurationMinutes: { $min: '$durationMinutes' },
          maxDurationMinutes: { $max: '$durationMinutes' },
          totalSampled: { $sum: 1 }
        }
      }
    ])
  ]);

  const durationData = durationAgg.length > 0 ? durationAgg[0] : null;

  return {
    totalCheckIns,
    totalCheckOuts,
    activeInsidePort: activeInside,
    averageStayMinutes: durationData ? Math.round(durationData.avgDurationMinutes) : 0,
    maxStayMinutes: durationData ? Math.round(durationData.maxDurationMinutes) : 0,
    completedVisits: durationData ? durationData.totalSampled : 0
  };
};

/**
 * 7. Date-Filtered General Pass Report Summary
 */
const getReportSummary = async (queryParams = {}) => {
  const {
    startDate = '',
    endDate = '',
    status = '',
    gate = '',
    passType = '',
    page = 1,
    limit = 20,
    sort = '-createdAt'
  } = queryParams;

  const parsedPage = Math.max(1, parseInt(page, 10) || 1);
  const parsedLimit = Math.max(1, Math.min(100, parseInt(limit, 10) || 20));
  const skip = (parsedPage - 1) * parsedLimit;

  const filter = {};

  if (status && status.toUpperCase() !== 'ALL') {
    filter.status = status.toLowerCase();
  }

  if (passType && passType.toUpperCase() !== 'ALL') {
    filter.passType = passType.toLowerCase().replace(/[\s-]/g, '_');
  }

  if (gate && gate.toUpperCase() !== 'ALL') {
    filter.gateName = { $regex: gate.trim(), $options: 'i' };
  }

  if (startDate || endDate) {
    const dateFilter = {};
    if (startDate) {
      const sDate = new Date(startDate);
      if (!isNaN(sDate.getTime())) {
        dateFilter.$gte = new Date(sDate.setHours(0, 0, 0, 0));
      }
    }
    if (endDate) {
      const eDate = new Date(endDate);
      if (!isNaN(eDate.getTime())) {
        dateFilter.$lte = new Date(eDate.setHours(23, 59, 59, 999));
      }
    }
    if (dateFilter.$gte || dateFilter.$lte) {
      filter.createdAt = dateFilter;
    }
  }

  const [totalFiltered, passes, statusCountsAgg] = await Promise.all([
    Pass.countDocuments(filter),
    Pass.find(filter)
      .populate('gate', 'gateCode gateLetter name')
      .populate('approvedBy', 'name email role')
      .sort(sort)
      .skip(skip)
      .limit(parsedLimit),
    Pass.aggregate([
      { $match: filter },
      { $group: { _id: '$status', count: { $sum: 1 } } }
    ])
  ]);

  const summaryCounts = {
    total: totalFiltered,
    approved: 0,
    active: 0,
    pending: 0,
    rejected: 0,
    used: 0,
    cancelled: 0,
    expired: 0
  };

  statusCountsAgg.forEach((s) => {
    if (s._id && summaryCounts[s._id] !== undefined) {
      summaryCounts[s._id] = s.count;
    }
  });

  const totalPages = Math.ceil(totalFiltered / parsedLimit) || 1;

  return {
    summary: summaryCounts,
    pagination: {
      total: totalFiltered,
      page: parsedPage,
      pages: totalPages,
      limit: parsedLimit,
      hasMore: parsedPage < totalPages
    },
    passes
  };
};

/**
 * 8. Verification Audit Summary
 */
const getAuditSummary = async () => {
  const [actionAgg, guardAgg, gateAgg, recentAudits] = await Promise.all([
    PassVerification.aggregate([
      { $group: { _id: '$action', count: { $sum: 1 } } }
    ]),
    PassVerification.aggregate([
      { $group: { _id: { guard: '$guard', guardName: '$guardName' }, count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 10 }
    ]),
    PassVerification.aggregate([
      { $group: { _id: { gate: '$gate', gateName: '$gateName' }, count: { $sum: 1 } } },
      { $sort: { count: -1 } }
    ]),
    PassVerification.find()
      .populate('guard', 'badgeNumber name')
      .populate('gate', 'gateCode name')
      .sort('-timestamp')
      .limit(10)
  ]);

  const actionDistribution = {};
  actionAgg.forEach((a) => {
    if (a._id) actionDistribution[a._id] = a.count;
  });

  return {
    actionDistribution,
    topGuards: guardAgg.map((g) => ({
      guardName: g._id.guardName,
      totalActions: g.count
    })),
    gateDistribution: gateAgg.map((g) => ({
      gateName: g._id.gateName,
      totalEvents: g.count
    })),
    recentAudits
  };
};

module.exports = {
  getAdminDashboardStats,
  getGuardDashboardStats,
  getPassStatistics,
  getClientStatistics,
  getGateTrafficReport,
  getCheckpointStatistics,
  getReportSummary,
  getAuditSummary
};
