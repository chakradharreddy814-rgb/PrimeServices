const express = require('express');
const router = express.Router();
const {
    getProvidersByStatus,
    updateProviderStatus,
    getVerificationDoc,
    getAllRequests,
    getStats
} = require('../controllers/adminController');
const { protect, requireRole } = require('../middleware/auth');

router.get('/providers', protect, requireRole('admin'), getProvidersByStatus);
router.put('/providers/:id/status', protect, requireRole('admin'), updateProviderStatus);
router.get('/providers/:id/verification-doc', protect, requireRole('admin'), getVerificationDoc);
router.get('/requests', protect, requireRole('admin'), getAllRequests);
router.get('/stats', protect, requireRole('admin'), getStats);

module.exports = router;