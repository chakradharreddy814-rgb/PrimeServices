const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema({
  request: { type: mongoose.Schema.Types.ObjectId, ref: 'ServiceRequest', required: true, unique: true },
  provider: { type: mongoose.Schema.Types.ObjectId, ref: 'Provider', required: true },
  customer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  rating: { type: Number, min: 1, max: 5, required: true },
  comment: { type: String },
  // One reply written by the provider who owns the review.
  reply: { type: String, maxlength: 500 },
  repliedAt: { type: Date }
}, { timestamps: true });

module.exports = mongoose.model('Review', reviewSchema);