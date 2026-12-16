const crypto = require('crypto');
const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { body } = require('express-validator');
const User = require('../models/User');
const { getConfig, isSmtpConfigured } = require('../config/env');
const { authenticate } = require('../middleware/auth');
const { authPostLimiter } = require('../middleware/rateLimit');
const { handleValidation } = require('../middleware/validate');
const { sendPasswordResetEmail } = require('../services/mailer');

const router = express.Router();
const BCRYPT_ROUNDS = 12;

function signToken(user, { rememberMe = true } = {}) {
  const { jwtSecret, jwtExpiresIn } = getConfig();
  return jwt.sign(
    {
      sub: String(user._id),
      role: user.role
    },
    jwtSecret,
    { expiresIn: /** @type {any} */ (rememberMe ? jwtExpiresIn : '12h') }
  );
}

router.use(authPostLimiter);

// POST /api/auth/register — Student self-registration only
router.post(
  '/register',
  [
    body('name').trim().isLength({ min: 2, max: 100 }).withMessage('Name must be 2–100 characters.'),
    body('email').isEmail().normalizeEmail().withMessage('Valid email is required.'),
    body('password')
      .isLength({ min: 8, max: 128 })
      .withMessage('Password must be at least 8 characters.'),
    body('department').optional().trim().isLength({ min: 1, max: 80 }),
    body('yearOfStudy').optional().trim().isLength({ min: 1, max: 20 }),
    body('preferredLanguage').optional().isIn(['en', 'ta', 'hi']),
    body('consentAccepted')
      .custom((val) => val === true || val === 'true')
      .withMessage('Privacy & confidentiality consent must be accepted to register.')
  ],
  handleValidation,
  async (req, res, next) => {
    try {
      const { name, email, password, department, yearOfStudy, preferredLanguage } = req.body;
      const existing = await User.findOne({ email: email.toLowerCase() }).select('_id');
      if (existing) {
        return res.status(409).json({
          error: {
            code: 'EMAIL_EXISTS',
            message: 'An account with this email already exists.'
          }
        });
      }

      const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
      const user = await User.create({
        name,
        email: email.toLowerCase(),
        passwordHash,
        role: 'student',
        department: department || 'General',
        yearOfStudy: yearOfStudy || '1',
        preferredLanguage: preferredLanguage || 'en',
        consent: {
          accepted: true,
          acceptedAt: new Date(),
          version: '1.0'
        }
      });

      const token = signToken(user, { rememberMe: true });
      return res.status(201).json({
        token,
        user: /** @type {any} */ (user).toSafeProfile()
      });
    } catch (err) {
      return next(err);
    }
  }
);

// POST /api/auth/login — All roles
router.post(
  '/login',
  [
    body('email').isEmail().normalizeEmail().withMessage('Valid email is required.'),
    body('password').isString().notEmpty().withMessage('Password is required.'),
    body('rememberMe').optional().isBoolean()
  ],
  handleValidation,
  async (req, res, next) => {
    try {
      const { email, password } = req.body;
      const rememberMe = req.body.rememberMe !== false;
      const user = await User.findOne({ email: email.toLowerCase() }).select('+passwordHash');

      if (!user) {
        return res.status(401).json({
          error: {
            code: 'INVALID_CREDENTIALS',
            message: 'Invalid email or password.'
          }
        });
      }

      if (!user.isActive) {
        return res.status(403).json({
          error: {
            code: 'ACCOUNT_DISABLED',
            message: 'This account has been deactivated. Contact a campus administrator.'
          }
        });
      }

      const ok = await bcrypt.compare(password, user.passwordHash);
      if (!ok) {
        return res.status(401).json({
          error: {
            code: 'INVALID_CREDENTIALS',
            message: 'Invalid email or password.'
          }
        });
      }

      const token = signToken(user, { rememberMe });
      return res.json({
        token,
        user: /** @type {any} */ (user).toSafeProfile()
      });
    } catch (err) {
      return next(err);
    }
  }
);

// POST /api/auth/forgot-password — Honest SMTP check; never fakes email delivery
router.post(
  '/forgot-password',
  [body('email').isEmail().normalizeEmail().withMessage('Valid email is required.')],
  handleValidation,
  async (req, res, next) => {
    try {
      if (!isSmtpConfigured()) {
        return res.status(503).json({
          smtpConfigured: false,
          error: {
            code: 'SMTP_NOT_CONFIGURED',
            message:
              'Password reset emails are unavailable because SMTP is not configured on this server.'
          }
        });
      }

      const { email } = req.body;
      const user = await User.findOne({ email: email.toLowerCase(), isActive: true });

      if (user) {
        const rawToken = crypto.randomBytes(32).toString('hex');
        const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
        user.resetPasswordTokenHash = tokenHash;
        user.resetPasswordExpiresAt = new Date(Date.now() + 30 * 60 * 1000);
        await user.save();

        const { appBaseUrl } = getConfig();
        const resetUrl = `${appBaseUrl}/reset-password?token=${encodeURIComponent(rawToken)}`;
        await sendPasswordResetEmail({
          to: user.email,
          name: user.name,
          resetUrl
        });
      }

      return res.json({
        smtpConfigured: true,
        message: 'If an active account matches that email, a password reset link has been sent.'
      });
    } catch (err) {
      return next(err);
    }
  }
);

// POST /api/auth/reset-password
router.post(
  '/reset-password',
  [
    body('token').isString().isLength({ min: 20, max: 200 }).withMessage('Valid reset token is required.'),
    body('password')
      .isLength({ min: 8, max: 128 })
      .withMessage('New password must be at least 8 characters.')
  ],
  handleValidation,
  async (req, res, next) => {
    try {
      const { token, password } = req.body;
      const tokenHash = crypto.createHash('sha256').update(token).digest('hex');

      const user = await User.findOne({
        resetPasswordTokenHash: tokenHash,
        resetPasswordExpiresAt: { $gt: new Date() },
        isActive: true
      }).select('+passwordHash +resetPasswordTokenHash +resetPasswordExpiresAt');

      if (!user) {
        return res.status(400).json({
          error: {
            code: 'INVALID_RESET_TOKEN',
            message: 'Reset link is invalid or has expired.'
          }
        });
      }

      user.passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
      user.resetPasswordTokenHash = undefined;
      user.resetPasswordExpiresAt = undefined;
      await user.save();

      return res.json({ message: 'Password updated successfully. You may now sign in.' });
    } catch (err) {
      return next(err);
    }
  }
);

// GET /api/auth/me
router.get('/me', authenticate, (req, res) => {
  return res.json({ user: req.user.toSafeProfile() });
});

// PATCH /api/auth/profile
router.patch(
  '/profile',
  authenticate,
  [
    body('name').optional().trim().isLength({ min: 2, max: 100 }),
    body('department').optional().trim().isLength({ min: 1, max: 80 }),
    body('yearOfStudy').optional().trim().isLength({ min: 1, max: 20 }),
    body('phone').optional().trim().isLength({ max: 25 }),
    body('preferredLanguage').optional().isIn(['en', 'ta', 'hi']),
    body('specialization').optional().trim().isLength({ max: 160 }),
    body('bio').optional().trim().isLength({ max: 600 }),
    body('availableHours').optional().trim().isLength({ max: 120 }),
    body('officeLocation').optional().trim().isLength({ max: 120 }),
    body('modes').optional().isArray()
  ],
  handleValidation,
  async (req, res, next) => {
    try {
      const allowedGeneral = ['name', 'department', 'yearOfStudy', 'phone', 'preferredLanguage'];
      for (const field of allowedGeneral) {
        if (req.body[field] !== undefined) {
          req.user[field] = req.body[field];
        }
      }

      if (req.user.role === 'counsellor') {
        const allowedCounsellor = ['specialization', 'bio', 'availableHours', 'officeLocation'];
        for (const field of allowedCounsellor) {
          if (req.body[field] !== undefined) {
            req.user[field] = req.body[field];
          }
        }
        if (Array.isArray(req.body.modes)) {
          const filteredModes = req.body.modes.filter((m) => m === 'online' || m === 'offline');
          if (filteredModes.length > 0) {
            req.user.modes = Array.from(new Set(filteredModes));
          }
        }
      }

      await req.user.save();
      return res.json({ user: req.user.toSafeProfile() });
    } catch (err) {
      return next(err);
    }
  }
);

// POST /api/auth/change-password
router.post(
  '/change-password',
  authenticate,
  [
    body('currentPassword').isString().notEmpty().withMessage('Current password is required.'),
    body('newPassword')
      .isLength({ min: 8, max: 128 })
      .withMessage('New password must be at least 8 characters.')
  ],
  handleValidation,
  async (req, res, next) => {
    try {
      const userWithHash = await User.findById(req.user._id).select('+passwordHash');
      const ok = await bcrypt.compare(req.body.currentPassword, userWithHash.passwordHash);
      if (!ok) {
        return res.status(400).json({
          error: {
            code: 'WRONG_PASSWORD',
            message: 'Current password is incorrect.'
          }
        });
      }

      userWithHash.passwordHash = await bcrypt.hash(req.body.newPassword, BCRYPT_ROUNDS);
      await userWithHash.save();
      return res.json({ message: 'Password updated successfully.' });
    } catch (err) {
      return next(err);
    }
  }
);

module.exports = router;
