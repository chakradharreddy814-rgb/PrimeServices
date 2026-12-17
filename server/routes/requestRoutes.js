const express = require('express');
const router = express.Router();
const {
  createRequest,
  getMyRequestsAsCustomer,
  getMyRequestsAsProvider,
  getProviderUnreadCount,
  updateRequestStatus,
  confirmCompletion,
  cancelRequest
} = require('../controllers/requestController');
const { protect } = require('../middleware/auth');
const upload = require('../middleware/upload');

router.post('/', protect, createRequest);
router.get('/customer', protect, getMyRequestsAsCustomer);
router.get('/provider', protect, getMyRequestsAsProvider);
router.get('/provider/unread', protect, getProviderUnreadCount);
router.put('/:id/status', protect, upload.single('completionPhoto'), updateRequestStatus);
router.put('/:id/confirm', protect, confirmCompletion);
router.put('/:id/cancel', protect, cancelRequest);

module.exports = router;