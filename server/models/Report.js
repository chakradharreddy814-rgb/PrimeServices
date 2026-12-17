const mongoose = require('mongoose');

const REASONS = ['fake-profile', 'unprofessional', 'no-show', 'other'];

const reportSchema = new mongoose.Schema({
  reporter: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  provider: { type: mongoose.Schema.Types.ObjectId, ref: 'Provider', required: true, index: true },
  reason: { type: String, enum: REASONS, required: true },
  note: { type: String, maxlength: 500 },
  status: { type: String, enum: ['open', 'resolved'], default: 'open', index: true },
  resolvedAt: { type: Date },
  resolvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true });

// One open report per customer per provider (enforced in the controller too,
// so the API can answer with a friendly message instead of a duplicate error).
reportSchema.index({ reporter: 1, provider: 1, status: 1 });

reportSchema.statics.REASONS = REASONS;

module.exports = mongoose.model('Report', reportSchema);
