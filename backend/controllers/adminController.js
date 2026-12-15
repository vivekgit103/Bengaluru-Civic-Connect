const Complaint = require('../models/Complaint');
const User = require('../models/User');
const asyncHandler = require('../utils/asyncHandler');
const { NOTIFICATION_TYPES, ROLES } = require('../config/constants');
const { createNotification } = require('../utils/notificationHelper');
const { runSlaEscalationCheck } = require('../jobs/slaEscalationJob');

/**
 * @desc    Get aggregated dashboard statistics, charts, and heatmap points
 * @route   GET /api/admin/stats
 * @access  Private (Admin)
 */
const getAdminStats = asyncHandler(async (req, res) => {
  const now = new Date();
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  const { category } = req.query;

  const heatmapFilter = {};
  if (category) heatmapFilter.category = category;

  const [
    total,
    pending,
    inProgress,
    resolved,
    overdue,
    byCategory,
    byStatus,
    byDepartment,
    trendRaw,
    ratingAgg,
    heatmapDocs,
  ] = await Promise.all([
    Complaint.countDocuments(),
    Complaint.countDocuments({ status: 'Pending' }),
    Complaint.countDocuments({ status: 'In Progress' }),
    Complaint.countDocuments({ status: 'Resolved' }),
    Complaint.countDocuments({
      status: { $ne: 'Resolved' },
      $or: [{ isOverdue: true }, { slaDeadline: { $lt: now } }],
    }),
    Complaint.aggregate([
      { $group: { _id: '$category', count: { $sum: 1 } } },
      { $project: { _id: 0, category: '$_id', count: 1 } },
      { $sort: { count: -1 } },
    ]),
    Complaint.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } },
      { $project: { _id: 0, status: '$_id', count: 1 } },
    ]),
    Complaint.aggregate([
      { $group: { _id: '$department', count: { $sum: 1 } } },
      { $project: { _id: 0, department: '$_id', count: 1 } },
      { $sort: { count: -1 } },
    ]),
    Complaint.aggregate([
      { $match: { createdAt: { $gte: thirtyDaysAgo } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          count: { $sum: 1 },
          resolved: {
            $sum: { $cond: [{ $eq: ['$status', 'Resolved'] }, 1, 0] },
          },
        },
      },
      { $project: { _id: 0, date: '$_id', count: 1, resolved: 1 } },
      { $sort: { date: 1 } },
    ]),
    Complaint.aggregate([
      { $match: { 'feedback.rating': { $exists: true, $ne: null } } },
      {
        $group: {
          _id: null,
          avgRating: { $avg: '$feedback.rating' },
          totalReviews: { $sum: 1 },
        },
      },
    ]),
    Complaint.find(heatmapFilter).select(
      'title category status location area supportCount isOverdue slaDeadline'
    ),
  ]);

  const heatmapPoints = heatmapDocs
    .filter(
      (c) => c.location && Array.isArray(c.location.coordinates) && c.location.coordinates.length === 2
    )
    .map((c) => ({
      id: c._id,
      title: c.title,
      category: c.category,
      status: c.status,
      area: c.area,
      isOverdue: c.isOverdue,
      lng: c.location.coordinates[0],
      lat: c.location.coordinates[1],
      // Higher weight for unresolved/overdue or high-support complaints
      intensity: c.status === 'Resolved' ? 0.4 : c.isOverdue ? 1.0 : 0.75,
    }));

  res.json({
    success: true,
    stats: {
      total,
      pending,
      inProgress,
      resolved,
      overdue,
      avgRating: ratingAgg[0]?.avgRating ? Number(ratingAgg[0].avgRating.toFixed(2)) : 0,
      totalReviews: ratingAgg[0]?.totalReviews || 0,
    },
    charts: {
      byCategory,
      byStatus,
      byDepartment,
      trendOverTime: trendRaw,
    },
    heatmapPoints,
  });
});

/**
 * @desc    List overdue / SLA-escalated complaints
 * @route   GET /api/admin/overdue
 * @access  Private (Admin)
 */
const getOverdueComplaints = asyncHandler(async (req, res) => {
  const now = new Date();
  const complaints = await Complaint.find({
    status: { $ne: 'Resolved' },
    $or: [{ isOverdue: true }, { slaDeadline: { $lt: now } }],
  })
    .populate('createdBy', 'name email phone')
    .populate('assignedTo', 'name email department')
    .sort({ slaDeadline: 1 });

  res.json({
    success: true,
    count: complaints.length,
    complaints,
  });
});

/**
 * @desc    Assign or reassign a complaint to an official and/or override department
 * @route   PATCH /api/admin/complaints/:id/assign
 * @access  Private (Admin)
 */
const assignComplaint = asyncHandler(async (req, res) => {
  const { assignedTo, department, remark } = req.body;

  const complaint = await Complaint.findById(req.params.id).populate(
    'createdBy',
    'name email'
  );
  if (!complaint) {
    return res.status(404).json({
      success: false,
      message: 'Complaint not found',
    });
  }

  let official = null;
  if (assignedTo) {
    official = await User.findById(assignedTo);
    if (!official || ![ROLES.OFFICIAL, ROLES.ADMIN].includes(official.role)) {
      return res.status(400).json({
        success: false,
        message: 'Assigned user must be an active official or admin',
      });
    }
    complaint.assignedTo = official._id;
    if (!department && official.department) {
      complaint.department = official.department;
    }
  } else if (assignedTo === null || assignedTo === '') {
    complaint.assignedTo = null;
  }

  if (department) {
    complaint.department = department;
  }

  const assignmentDetail = official
    ? `Assigned to ${official.name} (${complaint.department})`
    : `Routed to department ${complaint.department}`;

  complaint.statusHistory.push({
    status: complaint.status,
    changedBy: req.user._id,
    remark: remark?.trim() || `${assignmentDetail} by Admin ${req.user.name}`,
    timestamp: new Date(),
  });

  await complaint.save();

  // Notify assigned official and complaint creator
  const notifications = [];
  if (official) {
    notifications.push(
      createNotification({
        userId: official._id,
        userEmail: official.email,
        message: `You have been assigned complaint "${complaint.title}" in ${complaint.area}.`,
        type: NOTIFICATION_TYPES.COMPLAINT_ASSIGNED,
        complaintId: complaint._id,
        emailSubject: 'New Complaint Assigned - Bengaluru Civic Connect',
      })
    );
  }

  if (complaint.createdBy) {
    notifications.push(
      createNotification({
        userId: complaint.createdBy._id,
        userEmail: complaint.createdBy.email,
        message: `Your complaint "${complaint.title}" has been ${
          official ? `assigned to ${official.name}` : `reassigned to ${complaint.department}`
        }.`,
        type: NOTIFICATION_TYPES.COMPLAINT_ASSIGNED,
        complaintId: complaint._id,
        emailSubject: 'Complaint Assignment Update',
      })
    );
  }

  await Promise.all(notifications);

  const updated = await Complaint.findById(complaint._id)
    .populate('createdBy', 'name email')
    .populate('assignedTo', 'name email department')
    .populate('statusHistory.changedBy', 'name role department');

  res.json({
    success: true,
    message: 'Complaint assignment updated',
    complaint: updated,
  });
});

/**
 * @desc    Manually trigger the SLA escalation job (for admin testing/demo)
 * @route   POST /api/admin/sla-check
 * @access  Private (Admin)
 */
const triggerSlaCheck = asyncHandler(async (req, res) => {
  const result = await runSlaEscalationCheck();
  res.json({
    success: true,
    message: `SLA check completed. Escalated ${result.escalatedCount} complaint(s).`,
    ...result,
  });
});

module.exports = {
  getAdminStats,
  getOverdueComplaints,
  assignComplaint,
  triggerSlaCheck,
};

