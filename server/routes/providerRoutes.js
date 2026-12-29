const express = require('express');
const router = express.Router();
const {
    registerProvider,
    getMyProvider,
    updateMyProvider,
    addGalleryPhoto,
    removeGalleryPhoto,
    getPublicProviders,
    getPublicProviderById
} = require('../controllers/providerController');
const { protect, requireRole } = require('../middleware/auth');
const upload = require('../middleware/upload');

router.get('/public', getPublicProviders);
// Any signed-in customer can apply; the controller upgrades the role on success.
router.post('/', protect, upload.providerFiles, registerProvider);
router.get('/me', protect, requireRole('provider'), getMyProvider);
router.put('/me', protect, requireRole('provider'), updateMyProvider);
// Own past-work gallery. Must stay above '/:id' so it is not read as an id.
router.post('/me/gallery', protect, requireRole('provider'), upload.single('photo'), addGalleryPhoto);
router.delete('/me/gallery/:photoId', protect, requireRole('provider'), removeGalleryPhoto);
router.get('/:id', getPublicProviderById);

module.exports = router;