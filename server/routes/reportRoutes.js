const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const Report = require('../models/Report');
const { createReport } = require('../controllers/reportController');
const { protect, requireRole } = require('../middleware/auth');

router.post(
  '/',
  protect,
  requireRole('customer'),
  [
    body('provider').isMongoId().withMessage('Choose a provider to report'),
    body('reason').isIn(Report.REASONS).withMessage('Choose a reason for the report'),
    body('note')
      .optional({ checkFalsy: true })
      .trim()
      .isLength({ max: 500 })
      .withMessage('Keep the note under 500 characters')
  ],
  createReport
);

module.exports = router;
