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
const { protect } = require('../middleware/auth');
const upload = require('../middleware/upload');

router.get('/public', getPublicProviders);
router.post('/', protect, upload.providerFiles, registerProvider);
router.get('/me', protect, getMyProvider);
router.put('/me', protect, updateMyProvider);
// Own past-work gallery. Must stay above '/:id' so it is not read as an id.
router.post('/me/gallery', protect, upload.single('photo'), addGalleryPhoto);
router.delete('/me/gallery/:photoId', protect, removeGalleryPhoto);
router.get('/:id', getPublicProviderById);

module.exports = router;