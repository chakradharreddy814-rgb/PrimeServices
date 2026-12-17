const mongoose = require('mongoose');

const providerSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  businessName: { type: String, required: true },
  category: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', required: true },
  servicesOffered: { type: String },
  location: {
    address: { type: String },
    city: { type: String, required: true }
  },
  experienceYears: { type: Number, default: 0 },
  description: { type: String },
  priceFrom: { type: Number },
  priceUnit: { type: String, enum: ['visit', 'hour', 'job'], default: 'visit' },
  availability: { type: String },
  acceptingRequests: { type: Boolean, default: true },
  photoUrl: { type: String },
  // Past-work photos shown on the public profile (max 6, enforced by the controller).
  gallery: [{ url: { type: String, required: true } }],
  verificationDocUrl: { type: String },
  status: { type: String, enum: ['pending', 'approved', 'rejected', 'suspended'], default: 'pending' },
  rejectionNote: { type: String },
  ratingSum: { type: Number, default: 0 },
  reviewCount: { type: Number, default: 0 }
}, { timestamps: true });

module.exports = mongoose.model('Provider', providerSchema);