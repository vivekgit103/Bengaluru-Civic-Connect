const cron = require('node-cron');
const Complaint = require('../models/Complaint');
const { NOTIFICATION_TYPES } = require('../config/constants');
const { getActiveAdmins, notifyUsers } = require('../utils/notificationHelper');

/**
 * Finds unresolved complaints past their SLA deadline that haven't been flagged yet,
 * marks them as overdue/escalated, appends a history entry, and notifies admins.
 */
const runSlaEscalationCheck = async () => {
  const now = new Date();

  const breachedComplaints = await Complaint.find({
    status: { $ne: 'Resolved' },
    slaDeadline: { $lt: now },
    isOverdue: false,
  }).populate('assignedTo', '_id email name');

  if (breachedComplaints.length === 0) {
    return { escalatedCount: 0, complaintIds: [] };
  }

  const admins = await getActiveAdmins();
  const escalatedIds = [];

  for (const complaint of breachedComplaints) {
    complaint.isOverdue = true;
    complaint.escalatedAt = now;
    complaint.statusHistory.push({
      status: 'Escalated',
      changedBy: null,
      remark: 'SLA deadline exceeded — automatically flagged as escalated/overdue',
      timestamp: now,
    });
    await complaint.save();
    escalatedIds.push(complaint._id);

    const recipients = [...admins];
    if (complaint.assignedTo) {
      recipients.push(complaint.assignedTo);
    }

    await notifyUsers({
      users: recipients,
      message: `SLA Escalation: "${complaint.title}" (${complaint.category} in ${complaint.area}) is overdue!`,
      type: NOTIFICATION_TYPES.COMPLAINT_ESCALATED,
      complaintId: complaint._id,
      emailSubject: `SLA Breached: ${complaint.title}`,
    });
  }

  return {
    escalatedCount: escalatedIds.length,
    complaintIds: escalatedIds,
  };
};

/**
 * Starts the recurring node-cron job running every 15 minutes.
 */
const startSlaCronJob = () => {
  // Runs every 15 minutes
  const task = cron.schedule('*/15 * * * *', async () => {
    try {
      const result = await runSlaEscalationCheck();
      if (result.escalatedCount > 0) {
        console.log(
          `[SLA Cron] Escalated ${result.escalatedCount} overdue complaint(s).`
        );
      }
    } catch (err) {
      console.error('[SLA Cron] Error checking overdue complaints:', err.message);
    }
  });

  console.log('[SLA Cron] Scheduled SLA escalation check every 15 minutes.');
  return task;
};

module.exports = {
  runSlaEscalationCheck,
  startSlaCronJob,
};

