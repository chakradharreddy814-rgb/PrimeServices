const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    // Google accounts have no local password, so the hash is only required
    // when the account is not linked to Google.
    passwordHash: { type: String, required: function () { return !this.googleId; } },
    googleId: { type: String },
    avatar: { type: String },
    phone: { type: String },
    role: { type: String, enum: ['customer', 'provider', 'admin'], default: 'customer' },
    resetPasswordToken: { type: String, select: false },
    resetPasswordExpires: { type: Date, select: false }
}, { timestamps: true });

module.exports = mongoose.model('User', userSchema);
