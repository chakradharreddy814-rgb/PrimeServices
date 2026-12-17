const express = require('express');
const router = express.Router();
const {
    getProvidersByStatus,
    updateProviderStatus,
    getVerificationDoc,
    getAllRequests,
    resolveDispute,
    getStats
} = require('../controllers/adminController');
const { getReports, resolveReport } = require('../controllers/reportController');
const { body } = require('express-validator');
const { protect, requireRole } = require('../middleware/auth');

router.get('/providers', protect, requireRole('admin'), getProvidersByStatus);
router.put('/providers/:id/status', protect, requireRole('admin'), updateProviderStatus);
router.get('/providers/:id/verification-doc', protect, requireRole('admin'), getVerificationDoc);
router.get('/requests', protect, requireRole('admin'), getAllRequests);
router.put('/requests/:id/resolve', protect, requireRole('admin'),
  [
    body('resolutionNote')
      .trim()
      .notEmpty()
      .withMessage('Write a short resolution note')
      .bail()
      .isLength({ min: 5, max: 1000 })
      .withMessage('The note should be 5 to 1000 characters')
  ],
  resolveDispute
);
router.get('/reports', protect, requireRole('admin'), getReports);
router.put('/reports/:id/resolve', protect, requireRole('admin'), resolveReport);
router.get('/stats', protect, requireRole('admin'), getStats);

module.exports = router;