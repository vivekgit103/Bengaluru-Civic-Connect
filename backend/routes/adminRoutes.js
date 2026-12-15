const express = require('express');
const { body } = require('express-validator');
const {
  getAdminStats,
  getOverdueComplaints,
  assignComplaint,
  triggerSlaCheck,
} = require('../controllers/adminController');
const { protect, authorize } = require('../middleware/auth');
const handleValidationErrors = require('../middleware/validate');
const { ROLES, DEPARTMENTS } = require('../config/constants');

const router = express.Router();

router.use(protect, authorize(ROLES.ADMIN));

router.get('/stats', getAdminStats);
router.get('/overdue', getOverdueComplaints);
router.post('/sla-check', triggerSlaCheck);

router.patch(
  '/complaints/:id/assign',
  [
    body('department')
      .optional({ checkFalsy: true })
      .isIn(DEPARTMENTS)
      .withMessage('Invalid department'),
    body('remark')
      .optional()
      .trim()
      .isLength({ max: 500 })
      .withMessage('Remark cannot exceed 500 characters'),
  ],
  handleValidationErrors,
  assignComplaint
);

module.exports = router;

