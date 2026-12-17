const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const { createReview, getProviderReviews, replyToReview } = require('../controllers/reviewController');
const { protect, requireRole } = require('../middleware/auth');

router.post('/', protect, requireRole('customer'), createReview);
router.put(
  '/:id/reply',
  protect,
  requireRole('provider'),
  [
    body('reply')
      .trim()
      .notEmpty()
      .withMessage('Write a reply before saving')
      .bail()
      .isLength({ max: 500 })
      .withMessage('Keep your reply under 500 characters')
  ],
  replyToReview
);
router.get('/provider/:providerId', getProviderReviews);

module.exports = router;