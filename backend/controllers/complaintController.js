const Complaint = require('../models/Complaint');
const asyncHandler = require('../utils/asyncHandler');
const { persistUploadedPhoto } = require('../middleware/upload');
const { getDepartmentForCategory } = require('../utils/departmentRouter');
const { calculateSlaDeadline } = require('../utils/slaCalculator');
const {
  DUPLICATE_RADIUS_METERS,
  NOTIFICATION_TYPES,
  ROLES,
} = require('../config/constants');
const {
  createNotification,
  notifyUsers,
  getActiveAdmins,
  getDepartmentOfficials,
} = require('../utils/notificationHelper');

/**
 * Helper to query unresolved complaints of the same category within 50m.
 */
const findNearbyDuplicates = async ({ category, lat, lng }) => {
  return Complaint.find({
    category,
    status: { $ne: 'Resolved' },
    location: {
      $near: {
        $geometry: {
          type: 'Point',
          coordinates: [Number(lng), Number(lat)],
        },
        $maxDistance: DUPLICATE_RADIUS_METERS,
      },
    },
  })
    .populate('createdBy', 'name')
    .select(
      'title description category status address area location supportCount supporters slaDeadline createdAt createdBy'
    )
    .limit(5);
};

/**
 * @desc    Check for nearby duplicate complaints of the same category within 50m
 * @route   POST /api/complaints/check-duplicate
 * @access  Private
 */
const checkDuplicate = asyncHandler(async (req, res) => {
  const { category, lat, lng } = req.body;

  const matches = await findNearbyDuplicates({ category, lat, lng });

  res.json({
    success: true,
    duplicateFound: matches.length > 0,
    radiusMeters: DUPLICATE_RADIUS_METERS,
    existingComplaints: matches,
  });
});

/**
 * @desc    Create a new civic complaint (with auto-routing, SLA, and 50m duplicate check)
 * @route   POST /api/complaints
 * @access  Private (Citizen, Official, Admin)
 */
const createComplaint = asyncHandler(async (req, res) => {
  const { title, description, category, lat, lng, address, area, forceCreate } =
    req.body;

  const parsedLat = Number(lat);
  const parsedLng = Number(lng);
  const shouldForce = forceCreate === true || forceCreate === 'true';

  if (!shouldForce) {
    const duplicates = await findNearbyDuplicates({
      category,
      lat: parsedLat,
      lng: parsedLng,
    });

    if (duplicates.length > 0) {
      return res.status(409).json({
        success: false,
        duplicateFound: true,
        message: `Found ${duplicates.length} similar unresolved ${category} complaint(s) within ${DUPLICATE_RADIUS_METERS}m.`,
        existingComplaints: duplicates,
      });
    }
  }

  let photoUrl = '';
  if (req.file) {
    photoUrl = await persistUploadedPhoto(req.file);
  }

  const department = getDepartmentForCategory(category);
  const now = new Date();
  const slaDeadline = calculateSlaDeadline(category, now);

  const complaint = await Complaint.create({
    title,
    description,
    category,
    photoUrl,
    location: {
      type: 'Point',
      coordinates: [parsedLng, parsedLat],
    },
    address,
    area,
    status: 'Pending',
    department,
    slaDeadline,
    createdBy: req.user._id,
    statusHistory: [
      {
        status: 'Pending',
        changedBy: req.user._id,
        remark: `Complaint submitted and auto-routed to ${department}`,
        timestamp: now,
      },
    ],
  });

  // Notify citizen, department officials, and admins
  const [officials, admins] = await Promise.all([
    getDepartmentOfficials(department),
    getActiveAdmins(),
  ]);

  await Promise.all([
    createNotification({
      userId: req.user._id,
      userEmail: req.user.email,
      message: `Your complaint "${complaint.title}" has been submitted and routed to ${department}.`,
      type: NOTIFICATION_TYPES.COMPLAINT_SUBMITTED,
      complaintId: complaint._id,
      emailSubject: 'Complaint Submitted - Bengaluru Civic Connect',
    }),
    notifyUsers({
      users: [...officials, ...admins].filter(
        (u) => String(u._id) !== String(req.user._id)
      ),
      message: `New ${category} complaint "${complaint.title}" reported in ${area} (Department: ${department}).`,
      type: NOTIFICATION_TYPES.COMPLAINT_SUBMITTED,
      complaintId: complaint._id,
      emailSubject: `New ${category} Complaint in ${area}`,
    }),
  ]);

  const populated = await Complaint.findById(complaint._id)
    .populate('createdBy', 'name email role')
    .populate('assignedTo', 'name email department');

  res.status(201).json({
    success: true,
    message: `Complaint submitted and routed to ${department}`,
    complaint: populated,
  });
});

/**
 * @desc    List complaints with filtering, search, pagination, and role-based scoping
 * @route   GET /api/complaints
 * @access  Private
 */
const getComplaints = asyncHandler(async (req, res) => {
  const {
    category,
    status,
    area,
    search,
    startDate,
    endDate,
    overdue,
    department,
    mine,
    page = 1,
    limit = 10,
  } = req.query;

  const filter = {};

  // Scope by role
  if (req.user.role === ROLES.CITIZEN) {
    if (mine === 'true') {
      filter.createdBy = req.user._id;
    }
  } else if (req.user.role === ROLES.OFFICIAL) {
    filter.department = req.user.department;
  } else if (req.user.role === ROLES.ADMIN && department) {
    filter.department = department;
  }

  if (category) filter.category = category;
  if (status) filter.status = status;
  if (area) filter.area = { $regex: area, $options: 'i' };

  if (overdue === 'true') {
    filter.status = { $ne: 'Resolved' };
    filter.$or = [{ isOverdue: true }, { slaDeadline: { $lt: new Date() } }];
  }

  if (startDate || endDate) {
    filter.createdAt = {};
    if (startDate) filter.createdAt.$gte = new Date(startDate);
    if (endDate) {
      const end = new Date(endDate);
      end.setHours(23, 59, 59, 999);
      filter.createdAt.$lte = end;
    }
  }

  if (search) {
    const searchCondition = [
      { title: { $regex: search, $options: 'i' } },
      { description: { $regex: search, $options: 'i' } },
      { address: { $regex: search, $options: 'i' } },
      { area: { $regex: search, $options: 'i' } },
    ];
    if (filter.$or) {
      filter.$and = [{ $or: filter.$or }, { $or: searchCondition }];
      delete filter.$or;
    } else {
      filter.$or = searchCondition;
    }
  }

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 10));
  const skip = (pageNum - 1) * limitNum;

  const [complaints, total] = await Promise.all([
    Complaint.find(filter)
      .populate('createdBy', 'name email')
      .populate('assignedTo', 'name email department')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum),
    Complaint.countDocuments(filter),
  ]);

  res.json({
    success: true,
    complaints,
    pagination: {
      total,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.ceil(total / limitNum) || 1,
    },
  });
});

/**
 * @desc    Get lightweight complaint pin data for Map View across Bengaluru
 * @route   GET /api/complaints/map
 * @access  Private
 */
const getMapComplaints = asyncHandler(async (req, res) => {
  const { category, status, area, overdue } = req.query;
  const filter = {};

  if (category) filter.category = category;
  if (status) filter.status = status;
  if (area) filter.area = { $regex: area, $options: 'i' };
  if (overdue === 'true') {
    filter.status = { $ne: 'Resolved' };
    filter.$or = [{ isOverdue: true }, { slaDeadline: { $lt: new Date() } }];
  }

  const complaints = await Complaint.find(filter)
    .select(
      'title category status location address area department slaDeadline isOverdue supportCount createdAt'
    )
    .sort({ createdAt: -1 })
    .limit(500);

  res.json({
    success: true,
    count: complaints.length,
    complaints,
  });
});

/**
 * @desc    Get single complaint details with timeline and feedback
 * @route   GET /api/complaints/:id
 * @access  Private
 */
const getComplaintById = asyncHandler(async (req, res) => {
  const complaint = await Complaint.findById(req.params.id)
    .populate('createdBy', 'name email phone')
    .populate('assignedTo', 'name email department phone')
    .populate('statusHistory.changedBy', 'name role department')
    .populate('supporters', 'name');

  if (!complaint) {
    return res.status(404).json({
      success: false,
      message: 'Complaint not found',
    });
  }

  res.json({
    success: true,
    complaint,
  });
});

/**
 * @desc    Update complaint status with remark (Official for own dept, or Admin)
 * @route   PATCH /api/complaints/:id/status
 * @access  Private (Official, Admin)
 */
const updateComplaintStatus = asyncHandler(async (req, res) => {
  const { status, remark } = req.body;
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

  if (
    req.user.role === ROLES.OFFICIAL &&
    complaint.department !== req.user.department
  ) {
    return res.status(403).json({
      success: false,
      message: `Officials can only update complaints routed to ${req.user.department}`,
    });
  }

  const previousStatus = complaint.status;
  complaint.status = status;
  if (status === 'Resolved') {
    complaint.resolvedAt = new Date();
    complaint.isOverdue = false;
  } else {
    complaint.resolvedAt = null;
  }

  complaint.statusHistory.push({
    status,
    changedBy: req.user._id,
    remark:
      remark?.trim() ||
      `Status updated from ${previousStatus} to ${status} by ${req.user.name}`,
    timestamp: new Date(),
  });

  await complaint.save();

  // Notify complaint creator
  if (complaint.createdBy) {
    const isResolved = status === 'Resolved';
    await createNotification({
      userId: complaint.createdBy._id,
      userEmail: complaint.createdBy.email,
      message: isResolved
        ? `Your complaint "${complaint.title}" has been marked Resolved! Please share your feedback.`
        : `Your complaint "${complaint.title}" status was updated to ${status}${
            remark ? `: "${remark}"` : '.'
          }`,
      type: isResolved
        ? NOTIFICATION_TYPES.COMPLAINT_RESOLVED
        : NOTIFICATION_TYPES.STATUS_CHANGED,
      complaintId: complaint._id,
      emailSubject: isResolved
        ? 'Complaint Resolved - Share Your Feedback'
        : `Complaint Status Updated: ${status}`,
    });
  }

  const updated = await Complaint.findById(complaint._id)
    .populate('createdBy', 'name email phone')
    .populate('assignedTo', 'name email department phone')
    .populate('statusHistory.changedBy', 'name role department');

  res.json({
    success: true,
    message: `Complaint status updated to ${status}`,
    complaint: updated,
  });
});

/**
 * @desc    Support / upvote an existing unresolved complaint
 * @route   POST /api/complaints/:id/support
 * @access  Private
 */
const supportComplaint = asyncHandler(async (req, res) => {
  const complaint = await Complaint.findById(req.params.id);

  if (!complaint) {
    return res.status(404).json({
      success: false,
      message: 'Complaint not found',
    });
  }

  if (complaint.status === 'Resolved') {
    return res.status(400).json({
      success: false,
      message: 'Cannot support a complaint that is already resolved',
    });
  }

  const alreadySupported = complaint.supporters.some(
    (id) => String(id) === String(req.user._id)
  );

  if (alreadySupported) {
    return res.status(400).json({
      success: false,
      message: 'You have already supported this complaint',
    });
  }

  complaint.supporters.push(req.user._id);
  complaint.supportCount = complaint.supporters.length;
  await complaint.save();

  res.json({
    success: true,
    message: 'Thank you for supporting this complaint!',
    supportCount: complaint.supportCount,
    complaint,
  });
});

/**
 * @desc    Submit 1-5 star feedback on a resolved complaint (only once by creator)
 * @route   POST /api/complaints/:id/feedback
 * @access  Private (Citizen / Creator)
 */
const submitFeedback = asyncHandler(async (req, res) => {
  const { rating, comment } = req.body;
  const complaint = await Complaint.findById(req.params.id);

  if (!complaint) {
    return res.status(404).json({
      success: false,
      message: 'Complaint not found',
    });
  }

  if (String(complaint.createdBy) !== String(req.user._id)) {
    return res.status(403).json({
      success: false,
      message: 'Only the citizen who raised this complaint can submit feedback',
    });
  }

  if (complaint.status !== 'Resolved') {
    return res.status(400).json({
      success: false,
      message: 'Feedback can only be submitted after the complaint is resolved',
    });
  }

  if (complaint.feedback && complaint.feedback.rating) {
    return res.status(400).json({
      success: false,
      message: 'Feedback has already been submitted for this complaint',
    });
  }

  complaint.feedback = {
    rating: Number(rating),
    comment: comment || '',
    submittedAt: new Date(),
  };

  await complaint.save();

  res.status(201).json({
    success: true,
    message: 'Thank you for your feedback!',
    feedback: complaint.feedback,
    complaint,
  });
});

module.exports = {
  checkDuplicate,
  createComplaint,
  getComplaints,
  getMapComplaints,
  getComplaintById,
  updateComplaintStatus,
  supportComplaint,
  submitFeedback,
};

