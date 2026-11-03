const mongoose = require('mongoose');
const Provider = require('../models/Provider');
const { sendEmail } = require('../services/notificationService');

exports.registerProvider = async (req, res) => {
  try {
    const existing = await Provider.findOne({ user: req.user.id });
    if (existing) {
      return res.status(400).json({ message: 'Provider profile already exists for this user' });
    }

    const photo = req.files?.photo?.[0];
    const doc = req.files?.verificationDoc?.[0];

    if (!doc) {
      return res.status(400).json({ message: 'A verification document is required' });
    }

    const { businessName, category, servicesOffered, experienceYears, description, priceFrom, priceUnit, availability } = req.body;
    const city = req.body.city || req.body.location?.city;

    const provider = await Provider.create({
      user: req.user.id,
      businessName,
      category,
      servicesOffered,
      location: { city },
      experienceYears,
      description,
      priceFrom,
      priceUnit,
      availability,
      photoUrl: photo ? `/uploads/${photo.filename}` : undefined,
      verificationDocUrl: `private-uploads/${doc.filename}`
    });

    sendEmail(
      process.env.ADMIN_EMAIL,
      'New Provider Registration',
      `A new provider "${businessName}" has registered and is awaiting approval.`
    );

    res.status(201).json({ provider });
  } catch (err) {
    res.status(500).json({ message: 'Something went wrong', error: err.message });
  }
};

exports.getMyProvider = async (req, res) => {
  try {
    const provider = await Provider.findOne({ user: req.user.id }).populate('category', 'name slug');
    if (!provider) {
      return res.status(404).json({ message: 'No provider profile found' });
    }
    res.json({ provider });
  } catch (err) {
    res.status(500).json({ message: 'Something went wrong', error: err.message });
  }
};

exports.updateMyProvider = async (req, res) => {
  try {
    const provider = await Provider.findOne({ user: req.user.id });
    if (!provider) {
      return res.status(404).json({ message: 'No provider profile found' });
    }

    const allowedFields = ['businessName', 'category', 'servicesOffered', 'location', 'experienceYears', 'description', 'priceFrom', 'priceUnit', 'availability', 'acceptingRequests'];
    allowedFields.forEach(field => {
      if (req.body[field] !== undefined) provider[field] = req.body[field];
    });

    await provider.save();
    res.json({ provider });
  } catch (err) {
    res.status(500).json({ message: 'Something went wrong', error: err.message });
  }
};

exports.getPublicProviders = async (req, res) => {
  try {
    const filter = { status: 'approved' };
    if (req.query.category) filter.category = req.query.category;

    const providers = await Provider.find(filter)
      .select('-verificationDocUrl -rejectionNote')
      .populate('category', 'name');
    res.json({ providers });
  } catch (err) {
    res.status(500).json({ message: 'Something went wrong', error: err.message });
  }
};

exports.getPublicProviderById = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: 'Provider not found' });
    }

    const provider = await Provider.findOne({ _id: req.params.id, status: 'approved' })
      .select('-verificationDocUrl -rejectionNote')
      .populate('category', 'name');

    if (!provider) {
      return res.status(404).json({ message: 'Provider not found' });
    }

    res.json({ provider });
  } catch (err) {
    res.status(500).json({ message: 'Something went wrong', error: err.message });
  }
};