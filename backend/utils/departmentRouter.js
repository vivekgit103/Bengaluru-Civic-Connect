const { CATEGORY_TO_DEPARTMENT } = require('../config/constants');

/**
 * Automatically maps a complaint category to the responsible Bengaluru civic department.
 */
const getDepartmentForCategory = (category) => {
  return CATEGORY_TO_DEPARTMENT[category] || 'General/Admin';
};

module.exports = {
  getDepartmentForCategory,
};

