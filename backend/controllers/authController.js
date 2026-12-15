const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const asyncHandler = require('../utils/asyncHandler');
const { ROLES } = require('../config/constants');
const {
  isEmailConfigured,
  sendPasswordResetEmail,
} = require('../utils/emailService');
const { verifyGoogleIdToken } = require('../utils/googleAuth');

const RESET_CODE_TTL_MINUTES = 10;
const RESET_CODE_TTL_MS = RESET_CODE_TTL_MINUTES * 60 * 1000;
const MAX_RESET_ATTEMPTS = 5;
const RESET_GENERIC_MESSAGE =
  'If an account exists for that email, a 6-digit reset code has been sent.';

const generateToken = (userId) => {
  return jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
};

const hashResetCode = (code) => {
  return crypto.createHash('sha256').update(String(code)).digest('hex');
};

/**
 * @desc    Register a new citizen account
 * @route   POST /api/auth/register
 * @access  Public
 */
const register = asyncHandler(async (req, res) => {
  const { name, email, password, phone } = req.body;

  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) {
    return res.status(409).json({
      success: false,
      message: 'An account with this email already exists',
    });
  }

  // Public registration always creates a citizen account
  const user = await User.create({
    name,
    email,
    password,
    phone: phone || '',
    role: ROLES.CITIZEN,
  });

  const token = generateToken(user._id);

  res.status(201).json({
    success: true,
    message: 'Registration successful',
    token,
    user,
  });
});

/**
 * @desc    Authenticate user and return JWT
 * @route   POST /api/auth/login
 * @access  Public
 */
const login = asyncHandler(async (req, res) => {
  const { email, password, portalRole } = req.body;

  const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
  if (!user) {
    return res.status(401).json({
      success: false,
      message: 'Invalid email or password',
    });
  }

  // Google-only accounts have no password hash stored
  if (!user.password) {
    return res.status(401).json({
      success: false,
      message:
        'Invalid email or password. If you signed up with Google, use Continue with Google.',
    });
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    return res.status(401).json({
      success: false,
      message: 'Invalid email or password',
    });
  }

  if (!user.isActive) {
    return res.status(403).json({
      success: false,
      message: 'Your account has been deactivated. Contact an administrator.',
    });
  }

  if (
    portalRole &&
    Object.values(ROLES).includes(portalRole) &&
    user.role !== portalRole
  ) {
    return res.status(403).json({
      success: false,
      message: `Please use the ${user.role} login option for this account.`,
    });
  }

  const token = generateToken(user._id);

  res.json({
    success: true,
    message: 'Login successful',
    token,
    user: user.toJSON(),
  });
});

/**
 * @desc    Get current authenticated user profile
 * @route   GET /api/auth/me
 * @access  Private
 */
const getMe = asyncHandler(async (req, res) => {
  res.json({
    success: true,
    user: req.user,
  });
});

/**
 * @desc    Update current user's own profile (name, phone)
 * @route   PUT /api/auth/me
 * @access  Private
 */
const updateProfile = asyncHandler(async (req, res) => {
  const { name, phone } = req.body;
  const user = await User.findById(req.user._id);

  if (name) user.name = name;
  if (phone !== undefined) user.phone = phone;

  await user.save();

  res.json({
    success: true,
    message: 'Profile updated successfully',
    user,
  });
});

/**
 * Creates or signs in a citizen from a verified Google profile.
 */
const completeGoogleSignIn = async (res, profile) => {
  const email = String(profile.email || '').trim().toLowerCase();
  const googleId = String(profile.googleId || '').trim();

  if (!email || !googleId) {
    return res.status(400).json({
      success: false,
      message: 'Google account information is incomplete',
    });
  }

  if (!profile.emailVerified) {
    return res.status(401).json({
      success: false,
      message: 'Google account email could not be verified',
    });
  }

  let user = await User.findOne({ googleId });
  let isNewUser = false;

  if (user) {
    if (user.role !== ROLES.CITIZEN) {
      return res.status(403).json({
        success: false,
        message:
          'Google Sign-In is only available for citizen accounts. Please use your email and password.',
      });
    }
    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: 'Your account has been deactivated. Contact an administrator.',
      });
    }
  } else {
    user = await User.findOne({ email });

    if (user) {
      if (user.role !== ROLES.CITIZEN) {
        return res.status(403).json({
          success: false,
          message:
            'Google Sign-In is only available for citizen accounts. Please use your email and password.',
        });
      }
      if (!user.isActive) {
        return res.status(403).json({
          success: false,
          message: 'Your account has been deactivated. Contact an administrator.',
        });
      }
      if (user.googleId && user.googleId !== googleId) {
        return res.status(409).json({
          success: false,
          message: 'This email is already linked to a different Google account.',
        });
      }

      // Link Google to an existing password-based citizen account
      if (!user.googleId) {
        user.googleId = googleId;
        await user.save();
      }
    } else {
      let name = String(profile.name || '').trim() || email.split('@')[0] || 'Citizen';
      if (name.length < 2) name = 'Citizen';

      user = await User.create({
        name: name.slice(0, 80),
        email,
        googleId,
        role: ROLES.CITIZEN,
        phone: '',
      });
      isNewUser = true;
    }
  }

  const token = generateToken(user._id);

  return res.json({
    success: true,
    message: isNewUser ? 'Account created with Google' : 'Login successful',
    token,
    user: user.toJSON(),
  });
};

/**
 * @desc    Google Sign-In configuration for the frontend
 * @route   GET /api/auth/google/config
 * @access  Public
 */
const googleAuthConfig = (req, res) => {
  const clientId = process.env.GOOGLE_CLIENT_ID || '';
  res.json({
    success: true,
    enabled: Boolean(clientId),
    clientId: clientId || null,
    demoMode: !clientId && process.env.NODE_ENV !== 'production',
  });
};

/**
 * @desc    Sign up / sign in a citizen with a Google ID token
 * @route   POST /api/auth/google
 * @access  Public
 */
const googleLogin = asyncHandler(async (req, res) => {
  if (!process.env.GOOGLE_CLIENT_ID) {
    return res.status(503).json({
      success: false,
      message: 'Google Sign-In is not configured on this server.',
    });
  }

  let payload;
  try {
    payload = await verifyGoogleIdToken(req.body.credential);
  } catch (err) {
    return res.status(401).json({
      success: false,
      message: err.message || 'Google sign-in failed. Please try again.',
    });
  }

  return completeGoogleSignIn(res, {
    googleId: payload.sub,
    email: payload.email,
    name: payload.name,
    emailVerified:
      payload.email_verified === true || payload.email_verified === 'true',
  });
});

/**
 * @desc    Local-only simulated Google sign-in used when GOOGLE_CLIENT_ID is not configured
 * @route   POST /api/auth/google/demo
 * @access  Public (non-production only)
 */
const googleDemoLogin = asyncHandler(async (req, res) => {
  if (
    process.env.NODE_ENV === 'production' ||
    process.env.GOOGLE_CLIENT_ID
  ) {
    return res.status(403).json({
      success: false,
      message: 'Demo Google Sign-In is not available on this server.',
    });
  }

  const name = req.body.name.trim();
  const email = req.body.email.trim().toLowerCase();
  const googleId = `demo-google-${crypto
    .createHash('sha256')
    .update(email)
    .digest('hex')
    .slice(0, 32)}`;

  return completeGoogleSignIn(res, {
    googleId,
    email,
    name,
    emailVerified: true,
  });
});

/**
 * @desc    Request a 6-digit password reset code by email
 * @route   POST /api/auth/forgot-password
 * @access  Public
 */
const forgotPassword = asyncHandler(async (req, res) => {
  const email = req.body.email.trim().toLowerCase();
  const emailConfigured = isEmailConfigured();

  if (!emailConfigured && process.env.NODE_ENV === 'production') {
    return res.status(503).json({
      success: false,
      message: 'Email delivery is not configured. Please contact the administrator.',
    });
  }

  const user = await User.findOne({ email });
  if (!user || !user.isActive) {
    return res.json({
      success: true,
      message: RESET_GENERIC_MESSAGE,
    });
  }

  const code = String(crypto.randomInt(0, 1000000)).padStart(6, '0');

  await User.updateOne(
    { _id: user._id },
    {
      $set: {
        resetPasswordToken: hashResetCode(code),
        resetPasswordExpires: new Date(Date.now() + RESET_CODE_TTL_MS),
        resetPasswordAttempts: 0,
      },
    }
  );

  if (emailConfigured) {
    const sent = await sendPasswordResetEmail({
      to: user.email,
      name: user.name,
      code,
      expiresInMinutes: RESET_CODE_TTL_MINUTES,
    });

    if (!sent) {
      await User.updateOne(
        { _id: user._id },
        {
          $unset: { resetPasswordToken: 1, resetPasswordExpires: 1 },
          $set: { resetPasswordAttempts: 0 },
        }
      );
      return res.status(502).json({
        success: false,
        message: 'Unable to send the reset email right now. Please try again shortly.',
      });
    }

    return res.json({
      success: true,
      message: RESET_GENERIC_MESSAGE,
      expiresInMinutes: RESET_CODE_TTL_MINUTES,
    });
  }

  // Local development / demo fallback when email delivery is not configured.
  console.log(`[Password Reset] Reset code for ${user.email}: ${code}`);

  return res.json({
    success: true,
    message: `We generated a 6-digit reset code for ${user.email}.`,
    expiresInMinutes: RESET_CODE_TTL_MINUTES,
    devCode: code,
  });
});

/**
 * @desc    Verify the reset code and set a new password
 * @route   POST /api/auth/reset-password
 * @access  Public
 */
const resetPassword = asyncHandler(async (req, res) => {
  const email = req.body.email.trim().toLowerCase();
  const code = String(req.body.code).trim();
  const { password } = req.body;

  const user = await User.findOne({ email }).select(
    '+password +resetPasswordToken +resetPasswordExpires +resetPasswordAttempts'
  );

  const invalidMessage =
    'This reset code is invalid or has expired. Please request a new one.';

  if (
    !user ||
    !user.resetPasswordToken ||
    !user.resetPasswordExpires ||
    user.resetPasswordExpires.getTime() <= Date.now()
  ) {
    return res.status(400).json({
      success: false,
      message: invalidMessage,
    });
  }

  if ((user.resetPasswordAttempts || 0) >= MAX_RESET_ATTEMPTS) {
    await User.updateOne(
      { _id: user._id },
      {
        $unset: { resetPasswordToken: 1, resetPasswordExpires: 1 },
        $set: { resetPasswordAttempts: 0 },
      }
    );
    return res.status(429).json({
      success: false,
      message: 'Too many incorrect attempts. Please request a new reset code.',
    });
  }

  const expected = user.resetPasswordToken;
  const actual = hashResetCode(code);
  const matches =
    expected.length === actual.length &&
    crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(actual));

  if (!matches) {
    await User.updateOne(
      { _id: user._id },
      { $inc: { resetPasswordAttempts: 1 } }
    );
    return res.status(400).json({
      success: false,
      message: 'Invalid reset code. Please check the code and try again.',
    });
  }

  user.password = password;
  user.resetPasswordToken = undefined;
  user.resetPasswordExpires = undefined;
  user.resetPasswordAttempts = 0;
  await user.save();

  return res.json({
    success: true,
    message:
      'Password updated successfully. You can now sign in with your new password.',
  });
});

module.exports = {
  register,
  login,
  getMe,
  updateProfile,
  googleAuthConfig,
  googleLogin,
  googleDemoLogin,
  forgotPassword,
  resetPassword,
};
