const express = require('express');
const { body } = require('express-validator');
const {
  getUsers,
  getOfficials,
  createUser,
  updateUser,
  deleteUser,
} = require('../controllers/userController');
const { protect, authorize } = require('../middleware/auth');
const handleValidationErrors = require('../middleware/validate');
const { ROLES, DEPARTMENTS } = require('../config/constants');

const router = express.Router();

router.use(protect);

router.get('/officials', authorize(ROLES.ADMIN, ROLES.OFFICIAL), getOfficials);

router
  .route('/')
  .get(authorize(ROLES.ADMIN), getUsers)
  .post(
    authorize(ROLES.ADMIN),
    [
      body('name')
        .trim()
        .isLength({ min: 2, max: 80 })
        .withMessage('Name must be between 2 and 80 characters'),
      body('email').isEmail().normalizeEmail().withMessage('Valid email is required'),
      body('password')
        .isLength({ min: 6 })
        .withMessage('Password must be at least 6 characters'),
      body('role')
        .isIn(Object.values(ROLES))
        .withMessage('Invalid user role'),
      body('department')
        .optional({ nullable: true, checkFalsy: true })
        .isIn(DEPARTMENTS)
        .withMessage('Invalid department'),
    ],
    handleValidationErrors,
    createUser
  );

router
  .route('/:id')
  .put(
    authorize(ROLES.ADMIN),
    [
      body('name')
        .optional()
        .trim()
        .isLength({ min: 2, max: 80 })
        .withMessage('Name must be between 2 and 80 characters'),
      body('role')
        .optional()
        .isIn(Object.values(ROLES))
        .withMessage('Invalid user role'),
      body('department')
        .optional({ nullable: true, checkFalsy: true })
        .isIn(DEPARTMENTS)
        .withMessage('Invalid department'),
      body('isActive')
        .optional()
        .isBoolean()
        .withMessage('isActive must be a boolean'),
    ],
    handleValidationErrors,
    updateUser
  )
  .delete(authorize(ROLES.ADMIN), deleteUser);

module.exports = router;

