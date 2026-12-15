const express = require('express');
const { body } = require('express-validator');
const {
  register,
  login,
  getMe,
  updateProfile,
  googleAuthConfig,
  googleLogin,
  googleDemoLogin,
  forgotPassword,
  resetPassword,
} = require('../controllers/authController');
const { protect } = require('../middleware/auth');
const {
  authLimiter,
  passwordResetLimiter,
} = require('../middleware/rateLimiter');
const handleValidationErrors = require('../middleware/validate');

const router = express.Router();

router.post(
  '/register',
  authLimiter,
  [
    body('name')
      .trim()
      .isLength({ min: 2, max: 80 })
      .withMessage('Name must be between 2 and 80 characters'),
    body('email').isEmail().normalizeEmail().withMessage('Valid email is required'),
    body('password')
      .isLength({ min: 6 })
      .withMessage('Password must be at least 6 characters'),
    body('phone')
      .optional({ checkFalsy: true })
      .isLength({ max: 20 })
      .withMessage('Phone number cannot exceed 20 characters'),
  ],
  handleValidationErrors,
  register
);

router.post(
  '/login',
  authLimiter,
  [
    body('email').isEmail().normalizeEmail().withMessage('Valid email is required'),
    body('password').notEmpty().withMessage('Password is required'),
  ],
  handleValidationErrors,
  login
);

// Google Sign-In (real GIS token or local demo fallback when unconfigured)
router.get('/google/config', googleAuthConfig);

router.post(
  '/google',
  authLimiter,
  [body('credential').isString().notEmpty().withMessage('Google credential is required')],
  handleValidationErrors,
  googleLogin
);

router.post(
  '/google/demo',
  authLimiter,
  [
    body('name')
      .trim()
      .isLength({ min: 2, max: 80 })
      .withMessage('Name must be between 2 and 80 characters'),
    body('email').isEmail().normalizeEmail().withMessage('Valid email is required'),
  ],
  handleValidationErrors,
  googleDemoLogin
);

// Email-code password reset
router.post(
  '/forgot-password',
  passwordResetLimiter,
  [body('email').isEmail().normalizeEmail().withMessage('Valid email is required')],
  handleValidationErrors,
  forgotPassword
);

router.post(
  '/reset-password',
  passwordResetLimiter,
  [
    body('email').isEmail().normalizeEmail().withMessage('Valid email is required'),
    body('code')
      .trim()
      .matches(/^\d{6}$/)
      .withMessage('Enter the 6-digit reset code'),
    body('password')
      .isLength({ min: 6 })
      .withMessage('Password must be at least 6 characters'),
  ],
  handleValidationErrors,
  resetPassword
);

router.get('/me', protect, getMe);

router.put(
  '/me',
  protect,
  [
    body('name')
      .optional()
      .trim()
      .isLength({ min: 2, max: 80 })
      .withMessage('Name must be between 2 and 80 characters'),
    body('phone')
      .optional()
      .isLength({ max: 20 })
      .withMessage('Phone number cannot exceed 20 characters'),
  ],
  handleValidationErrors,
  updateProfile
);

module.exports = router;
