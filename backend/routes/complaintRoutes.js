const express = require('express');
const { body } = require('express-validator');
const {
  checkDuplicate,
  createComplaint,
  getComplaints,
  getMapComplaints,
  getComplaintById,
  updateComplaintStatus,
  supportComplaint,
  submitFeedback,
} = require('../controllers/complaintController');
const { protect, authorize } = require('../middleware/auth');
const { upload } = require('../middleware/upload');
const handleValidationErrors = require('../middleware/validate');
const {
  CATEGORIES,
  COMPLAINT_STATUSES,
  ROLES,
} = require('../config/constants');

const router = express.Router();

// All complaint routes require authentication
router.use(protect);

router.get('/map', getMapComplaints);

router.post(
  '/check-duplicate',
  [
    body('category')
      .isIn(CATEGORIES)
      .withMessage(`Category must be one of: ${CATEGORIES.join(', ')}`),
    body('lat').isFloat({ min: -90, max: 90 }).withMessage('Valid latitude is required'),
    body('lng').isFloat({ min: -180, max: 180 }).withMessage('Valid longitude is required'),
  ],
  handleValidationErrors,
  checkDuplicate
);

router
  .route('/')
  .get(getComplaints)
  .post(
    upload.single('photo'),
    [
      body('title')
        .trim()
        .isLength({ min: 5, max: 150 })
        .withMessage('Title must be between 5 and 150 characters'),
      body('description')
        .trim()
        .isLength({ min: 10, max: 2000 })
        .withMessage('Description must be between 10 and 2000 characters'),
      body('category')
        .isIn(CATEGORIES)
        .withMessage(`Category must be one of: ${CATEGORIES.join(', ')}`),
      body('lat')
        .isFloat({ min: -90, max: 90 })
        .withMessage('Valid latitude is required'),
      body('lng')
        .isFloat({ min: -180, max: 180 })
        .withMessage('Valid longitude is required'),
      body('address')
        .trim()
        .isLength({ min: 3, max: 300 })
        .withMessage('Address must be between 3 and 300 characters'),
      body('area')
        .trim()
        .isLength({ min: 2, max: 100 })
        .withMessage('Area / locality is required'),
    ],
    handleValidationErrors,
    createComplaint
  );

router.get('/:id', getComplaintById);

router.patch(
  '/:id/status',
  authorize(ROLES.OFFICIAL, ROLES.ADMIN),
  [
    body('status')
      .isIn(COMPLAINT_STATUSES)
      .withMessage(`Status must be one of: ${COMPLAINT_STATUSES.join(', ')}`),
    body('remark')
      .optional()
      .trim()
      .isLength({ max: 500 })
      .withMessage('Remark cannot exceed 500 characters'),
  ],
  handleValidationErrors,
  updateComplaintStatus
);

router.post('/:id/support', supportComplaint);

router.post(
  '/:id/feedback',
  [
    body('rating')
      .isInt({ min: 1, max: 5 })
      .withMessage('Rating must be an integer between 1 and 5'),
    body('comment')
      .optional()
      .trim()
      .isLength({ max: 500 })
      .withMessage('Comment cannot exceed 500 characters'),
  ],
  handleValidationErrors,
  submitFeedback
);

module.exports = router;

