const mongoose = require('mongoose');

const favoriteSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  provider: { type: mongoose.Schema.Types.ObjectId, ref: 'Provider', required: true }
}, { timestamps: true });

// A provider can only be saved once per customer.
favoriteSchema.index({ user: 1, provider: 1 }, { unique: true });

module.exports = mongoose.model('Favorite', favoriteSchema);
