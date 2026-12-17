const mongoose = require('mongoose');
const Favorite = require('../models/Favorite');
const Provider = require('../models/Provider');

// Saved providers for the signed-in customer. Only approved profiles are
// returned, but ids include every saved provider so hearts stay filled when a
// profile is temporarily suspended.
exports.getFavorites = async (req, res) => {
  try {
    const favorites = await Favorite.find({ user: req.user.id }).populate({
      path: 'provider',
      select: '-verificationDocUrl -rejectionNote -gallery',
      populate: { path: 'category', select: 'name' }
    });

    const saved = favorites.filter((f) => f.provider);
    res.json({
      favorites: saved.filter((f) => f.provider.status === 'approved').map((f) => f.provider),
      providerIds: saved.map((f) => String(f.provider._id)),
      total: saved.filter((f) => f.provider.status === 'approved').length
    });
  } catch (err) {
    res.status(500).json({ message: 'Something went wrong', error: err.message });
  }
};

exports.addFavorite = async (req, res) => {
  try {
    const { providerId } = req.params;
    if (!mongoose.isValidObjectId(providerId)) {
      return res.status(404).json({ message: 'Provider not found' });
    }

    const provider = await Provider.findOne({ _id: providerId, status: 'approved' }).select('_id');
    if (!provider) {
      return res.status(404).json({ message: 'Provider not found' });
    }

    try {
      await Favorite.create({ user: req.user.id, provider: provider._id });
    } catch (err) {
      // Already saved: treat the duplicate as success so the heart stays filled.
      if (err.code !== 11000) throw err;
    }

    res.status(201).json({ saved: true, providerId: String(provider._id) });
  } catch (err) {
    res.status(500).json({ message: 'Something went wrong', error: err.message });
  }
};

exports.removeFavorite = async (req, res) => {
  try {
    const { providerId } = req.params;
    if (!mongoose.isValidObjectId(providerId)) {
      return res.status(404).json({ message: 'Provider not found' });
    }

    await Favorite.deleteOne({ user: req.user.id, provider: providerId });
    res.json({ saved: false, providerId });
  } catch (err) {
    res.status(500).json({ message: 'Something went wrong', error: err.message });
  }
};
