export const CATEGORIES = [
  'Pothole',
  'Garbage',
  'Water Leakage',
  'Streetlight',
  'Drainage',
  'Other',
];

export const DEPARTMENTS = [
  'Roads & Infrastructure',
  'Solid Waste Management',
  'Water Supply (BWSSB)',
  'Electricity (BESCOM)',
  'Storm Water Drain',
  'General/Admin',
];

export const CATEGORY_TO_DEPARTMENT = {
  Pothole: 'Roads & Infrastructure',
  Garbage: 'Solid Waste Management',
  'Water Leakage': 'Water Supply (BWSSB)',
  Streetlight: 'Electricity (BESCOM)',
  Drainage: 'Storm Water Drain',
  Other: 'General/Admin',
};

export const CATEGORY_SLA_HOURS = {
  Pothole: 72,
  Garbage: 24,
  'Water Leakage': 48,
  Streetlight: 72,
  Drainage: 48,
  Other: 72,
};

export const COMPLAINT_STATUSES = ['Pending', 'In Progress', 'Resolved'];

export const BENGALURU_CENTER = [12.9716, 77.5946];

export const BENGALURU_AREAS = [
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

export const STATUS_PIN_COLORS = {
  Pending: '#f59e0b',
  'In Progress': '#2563eb',
  Resolved: '#16a34a',
  Overdue: '#dc2626',
};

