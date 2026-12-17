const express = require('express');
const rateLimit = require('express-rate-limit');
const { body } = require('express-validator');
const { sendContactMessage } = require('../controllers/contactController');

const router = express.Router();

// A small public form still deserves a limit so it cannot be used to spam the
// admin inbox.
const contactLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  message: { message: 'Too many messages from this device. Please try again in a little while.' }
});

router.post(
  '/',
  contactLimiter,
  [
    body('name').trim().notEmpty().withMessage('Your name is required').isLength({ max: 80 })
      .withMessage('Keep your name under 80 characters'),
    body('email').trim().isEmail().withMessage('Enter a valid email address').normalizeEmail(),
    body('message').trim().notEmpty().withMessage('Please write a message').bail()
      .isLength({ min: 10, max: 1000 }).withMessage('Your message should be 10 to 1000 characters')
  ],
  sendContactMessage
);

module.exports = router;
