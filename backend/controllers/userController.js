const User = require('../models/User');
const asyncHandler = require('../utils/asyncHandler');
const { ROLES } = require('../config/constants');

/**
 * @desc    Get all users (Admin only) with optional role/department/search filters
 * @route   GET /api/users
 * @access  Private (Admin)
 */
const getUsers = asyncHandler(async (req, res) => {
  const { role, department, search } = req.query;
  const filter = {};

  if (role) filter.role = role;
  if (department) filter.department = department;
  if (search) {
    filter.$or = [
      { name: { $regex: search, $options: 'i' } },
      { email: { $regex: search, $options: 'i' } },
    ];
  }

  const users = await User.find(filter).sort({ createdAt: -1 });
  res.json({
    success: true,
    count: users.length,
    users,
  });
});

/**
 * @desc    Get list of active officials (optionally filtered by department)
 * @route   GET /api/users/officials
 * @access  Private (Admin, Official)
 */
const getOfficials = asyncHandler(async (req, res) => {
  const { department } = req.query;
  const filter = { role: ROLES.OFFICIAL, isActive: true };
  if (department) filter.department = department;

  const officials = await User.find(filter)
    .select('name email department phone')
    .sort({ department: 1, name: 1 });

  res.json({
    success: true,
    officials,
  });
});

/**
 * @desc    Create a user (citizen, official, or admin) - Admin only
 * @route   POST /api/users
 * @access  Private (Admin)
 */
const createUser = asyncHandler(async (req, res) => {
  const { name, email, password, role, department, phone } = req.body;

  if (role === ROLES.OFFICIAL && !department) {
    return res.status(400).json({
      success: false,
      message: 'Department is required when creating an official account',
    });
  }

  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) {
    return res.status(409).json({
      success: false,
      message: 'A user with this email already exists',
    });
  }

  const user = await User.create({
    name,
    email,
    password,
    role: role || ROLES.CITIZEN,
    department: role === ROLES.OFFICIAL ? department : null,
    phone: phone || '',
  });

  res.status(201).json({
    success: true,
    message: 'User created successfully',
    user,
  });
});

/**
 * @desc    Update user role, department, active status, or details
 * @route   PUT /api/users/:id
 * @access  Private (Admin)
 */
const updateUser = asyncHandler(async (req, res) => {
  const { name, role, department, phone, isActive } = req.body;
  const user = await User.findById(req.params.id);

  if (!user) {
    return res.status(404).json({
      success: false,
      message: 'User not found',
    });
  }

  const nextRole = role || user.role;
  const nextDept = department !== undefined ? department : user.department;

  if (nextRole === ROLES.OFFICIAL && !nextDept) {
    return res.status(400).json({
      success: false,
      message: 'Department is required for official accounts',
    });
  }

  if (name) user.name = name;
  if (role) user.role = role;
  user.department = nextRole === ROLES.OFFICIAL ? nextDept : null;
  if (phone !== undefined) user.phone = phone;
  if (typeof isActive === 'boolean') user.isActive = isActive;

  await user.save();

  res.json({
    success: true,
    message: 'User updated successfully',
    user,
  });
});

/**
 * @desc    Delete a user account (Admin only, cannot delete own account)
 * @route   DELETE /api/users/:id
 * @access  Private (Admin)
 */
const deleteUser = asyncHandler(async (req, res) => {
  if (String(req.params.id) === String(req.user._id)) {
    return res.status(400).json({
      success: false,
      message: 'You cannot delete your own admin account',
    });
  }

  const user = await User.findByIdAndDelete(req.params.id);
  if (!user) {
    return res.status(404).json({
      success: false,
      message: 'User not found',
    });
  }

  res.json({
    success: true,
    message: 'User deleted successfully',
  });
});

module.exports = {
  getUsers,
  getOfficials,
  createUser,
  updateUser,
  deleteUser,
};

