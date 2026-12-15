const ROLES = {
  CITIZEN: 'citizen',
  OFFICIAL: 'official',
  ADMIN: 'admin',
};

const CATEGORIES = [
  'Pothole',
  'Garbage',
  'Water Leakage',
  'Streetlight',
  'Drainage',
  'Other',
];

const DEPARTMENTS = [
  'Roads & Infrastructure',
  'Solid Waste Management',
  'Water Supply (BWSSB)',
  'Electricity (BESCOM)',
  'Storm Water Drain',
  'General/Admin',
];

const CATEGORY_TO_DEPARTMENT = {
  Pothole: 'Roads & Infrastructure',
  Garbage: 'Solid Waste Management',
  'Water Leakage': 'Water Supply (BWSSB)',
  Streetlight: 'Electricity (BESCOM)',
  Drainage: 'Storm Water Drain',
  Other: 'General/Admin',
};

// SLA thresholds in hours per complaint category
const CATEGORY_SLA_HOURS = {
  Pothole: 72,
  Garbage: 24,
  'Water Leakage': 48,
  Streetlight: 72,
  Drainage: 48,
  Other: 72,
};

const COMPLAINT_STATUSES = ['Pending', 'In Progress', 'Resolved'];

const NOTIFICATION_TYPES = {
  COMPLAINT_SUBMITTED: 'complaint_submitted',
  STATUS_CHANGED: 'status_changed',
  COMPLAINT_ASSIGNED: 'complaint_assigned',
  COMPLAINT_ESCALATED: 'complaint_escalated',
  COMPLAINT_RESOLVED: 'complaint_resolved',
};

const BENGALURU_AREAS = [
  'Koramangala',
  'Indiranagar',
  'Whitefield',
  'Jayanagar',
  'HSR Layout',
  'Malleshwaram',
  'Marathahalli',
  'Electronic City',
  'JP Nagar',
  'Yelahanka',
  'Banashankari',
  'Rajajinagar',
  'BTM Layout',
  'Hebbal',
  'Basavanagudi',
];

const DUPLICATE_RADIUS_METERS = 50;

module.exports = {
  ROLES,
  CATEGORIES,
  DEPARTMENTS,
  CATEGORY_TO_DEPARTMENT,
  CATEGORY_SLA_HOURS,
  COMPLAINT_STATUSES,
  NOTIFICATION_TYPES,
  BENGALURU_AREAS,
  DUPLICATE_RADIUS_METERS,
};

