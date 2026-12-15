const Notification = require('../models/Notification');
const User = require('../models/User');
const { sendEmailNotification } = require('./emailService');

/**
 * Creates an in-app notification for a single user and optionally sends an email.
 */
const createNotification = async ({
  userId,
  userEmail,
  message,
  type,
  complaintId = null,
  emailSubject = 'Bengaluru Civic Connect Update',
}) => {
  if (!userId) return null;

  const notification = await Notification.create({
    user: userId,
    message,
    type,
    complaintId,
  });

  if (userEmail) {
    await sendEmailNotification({
      to: userEmail,
      subject: emailSubject,
      text: message,
    });
  }

  return notification;
};

/**
 * Creates notifications for multiple users (deduplicated by user ID).
 */
const notifyUsers = async ({ users, message, type, complaintId = null, emailSubject }) => {
  if (!Array.isArray(users) || users.length === 0) return [];

  const uniqueUsers = new Map();
  for (const u of users) {
    if (u && u._id) {
      uniqueUsers.set(String(u._id), u);
    }
  }

  const docs = Array.from(uniqueUsers.values()).map((u) => ({
    user: u._id,
    message,
    type,
    complaintId,
  }));

  if (docs.length === 0) return [];
  const created = await Notification.insertMany(docs);

  await Promise.all(
    Array.from(uniqueUsers.values()).map((u) =>
      u.email
        ? sendEmailNotification({
            to: u.email,
            subject: emailSubject || 'Bengaluru Civic Connect Update',
            text: message,
          })
        : Promise.resolve()
    )
  );

  return created;
};

/**
 * Helper to fetch active admins.
 */
const getActiveAdmins = async () => {
  return User.find({ role: 'admin', isActive: true }).select('_id email name');
};

/**
 * Helper to fetch active officials in a department.
 */
const getDepartmentOfficials = async (department) => {
  return User.find({ role: 'official', department, isActive: true }).select(
    '_id email name department'
  );
};

module.exports = {
  createNotification,
  notifyUsers,
  getActiveAdmins,
  getDepartmentOfficials,
};

