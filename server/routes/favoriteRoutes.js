const express = require('express');
const router = express.Router();
const {
  getFavorites,
  addFavorite,
  removeFavorite
} = require('../controllers/favoriteController');
const { protect, requireRole } = require('../middleware/auth');

// Favorites are per customer, so every route is scoped to req.user.id.
router.use(protect, requireRole('customer'));

router.get('/', getFavorites);
router.post('/:providerId', addFavorite);
router.delete('/:providerId', removeFavorite);

module.exports = router;
