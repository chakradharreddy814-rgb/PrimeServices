const express = require('express');
const router = express.Router();
const { getCategories, createCategory, deleteCategory } = require('../controllers/categoryController');
const { protect, requireRole } = require('../middleware/auth');

router.get('/', getCategories);
router.post('/', protect, requireRole('admin'), createCategory);
router.delete('/:id', protect, requireRole('admin'), deleteCategory);

module.exports = router;