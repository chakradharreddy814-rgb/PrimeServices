const mongoose = require('mongoose');

const serviceRequestSchema = new mongoose.Schema({
  customer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  provider: { type: mongoose.Schema.Types.ObjectId, ref: 'Provider', required: true },
  category: { type: mongoose.Schema.Types.ObjectId, ref: 'Category' },
  description: { type: String, required: true },
  preferredDate: { type: String },
  preferredTime: { type: String },
  location: { type: String, required: true },
  status: {
    type: String,
    enum: ['pending', 'accepted', 'rejected', 'completed', 'cancelled'],
    default: 'pending'
  },
  cancelledBy: { type: String, enum: ['customer', 'provider', null], default: null },
  cancellationReason: { type: String },
  completionPhotoUrl: { type: String },
  customerConfirmation: {
    type: String,
    enum: ['pending', 'confirmed', 'disputed'],
    default: 'pending'
  },
  disputeReason: { type: String },
  reviewed: { type: Boolean, default: false }
}, { timestamps: true });

module.exports = mongoose.model('ServiceRequest', serviceRequestSchema);