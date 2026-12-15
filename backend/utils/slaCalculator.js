const { CATEGORY_SLA_HOURS } = require('../config/constants');

/**
 * Calculates the SLA deadline Date from a start timestamp for the given category.
 */
const calculateSlaDeadline = (category, startDate = new Date()) => {
  const hours = CATEGORY_SLA_HOURS[category] || 72;
  return new Date(startDate.getTime() + hours * 60 * 60 * 1000);
};

/**
 * Computes human-readable SLA metadata for a complaint.
 */
const getSlaStatus = (complaint, now = new Date()) => {
  if (complaint.status === 'Resolved') {
    return {
      isOverdue: false,
      label: 'Resolved',
      remainingMs: 0,
    };
  }

  const deadline = new Date(complaint.slaDeadline);
  const diffMs = deadline.getTime() - now.getTime();

  if (diffMs < 0) {
    const overdueHours = Math.ceil(Math.abs(diffMs) / (1000 * 60 * 60));
    return {
      isOverdue: true,
      label: `Overdue by ${overdueHours}h`,
      remainingMs: diffMs,
    };
  }

  const remainingHours = Math.floor(diffMs / (1000 * 60 * 60));
  return {
    isOverdue: false,
    label: `${remainingHours}h remaining`,
    remainingMs: diffMs,
  };
};

module.exports = {
  calculateSlaDeadline,
  getSlaStatus,
};

