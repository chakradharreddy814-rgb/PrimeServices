const express = require('express');
const router = express.Router();
const {
    registerProvider,
    getMyProvider,
    updateMyProvider,
    getPublicProviders,
    getPublicProviderById
} = require('../controllers/providerController');
const { protect } = require('../middleware/auth');
const upload = require('../middleware/upload');

router.get('/public', getPublicProviders);
router.post('/', protect, upload.providerFiles, registerProvider);
router.get('/me', protect, getMyProvider);
router.put('/me', protect, updateMyProvider);
router.get('/:id', getPublicProviderById);

module.exports = router;