const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const { register, login, googleLogin, forgotPassword, resetPassword } = require('../controllers/authController');
const { getAccount, updateAccount } = require('../controllers/accountController');
const { protect } = require('../middleware/auth');

router.post('/register',
  [
    body('name').trim().notEmpty().withMessage('Name is required'),
    body('email').trim().toLowerCase().isEmail().withMessage('Valid email is required'),
    body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
    body('phone').trim().notEmpty().withMessage('Phone number is required').bail()
      .customSanitizer((value) => String(value).replace(/[\s\-().]/g, ''))
      .isMobilePhone('any').withMessage('Enter a valid phone number')
  ],
  register
);

router.post('/login',
  [
    body('email').trim().toLowerCase().isEmail().withMessage('Valid email is required'),
    body('password').notEmpty().withMessage('Password is required')
  ],
  login
);

router.post('/google',
  [body('credential').notEmpty().withMessage('Google credential is required')],
  googleLogin
);

router.post('/forgot-password',
  [body('email').trim().toLowerCase().isEmail().withMessage('Valid email is required')],
  forgotPassword
);

router.post('/reset-password/:token',
  [body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters')],
  resetPassword
);

router.get('/me', protect, (req, res) => {
  res.json({ message: 'You are logged in', user: req.user });
});

router.get('/account', protect, getAccount);
router.put('/account', protect,
  [
    body('name').optional({ checkFalsy: true }).trim().notEmpty().withMessage('Name cannot be empty'),
    body('phone').trim().notEmpty().withMessage('Phone number is required').bail()
      .customSanitizer((value) => String(value).replace(/[\s\-().]/g, ''))
      .isMobilePhone('any').withMessage('Enter a valid phone number')
  ],
  updateAccount
);

module.exports = router;