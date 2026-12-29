const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const Provider = require('../models/Provider');
const Category = require('../models/Category');
const User = require('../models/User');
const fs = require('fs');
const path = require('path');
const { sendEmail } = require('../services/notificationService');
const { notifyAdmins } = require('../services/notifyService');

const MAX_GALLERY = 6;
const MIN_GALLERY = 3;

// Only ever touches the public uploads folder, and ignores a missing file.
function removeUploadedFile(url) {
  if (!url) return;
  const file = path.resolve(__dirname, '..', 'uploads', path.basename(url));
  fs.unlink(file, () => {});
}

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

    // A customer who becomes a provider now uses the provider side of the app.
    // Give them a fresh token so the browser session switches role at once.
    let token;
    let account;
    if (req.user.role !== 'provider') {
      const user = await User.findByIdAndUpdate(
        req.user.id,
        { $set: { role: 'provider' } },
        { returnDocument: 'after' }
      ).select('-passwordHash -resetPasswordToken -resetPasswordExpires');
      if (user) {
        token = jwt.sign({ id: String(user._id), role: 'provider' }, process.env.JWT_SECRET, {
          expiresIn: '7d'
        });
        account = { id: user._id, name: user.name, email: user.email, role: user.role };
      }
    }

    sendEmail(
      process.env.ADMIN_EMAIL,
      'New Provider Registration',
      `A new provider "${businessName}" has registered and is awaiting approval.`
    );

    notifyAdmins({
      type: 'provider.registered',
      message: `New provider "${businessName}" is waiting for approval`,
      link: '/admin-dashboard'
    });

    res.status(201).json({ provider, ...(token ? { token, user: account } : {}) });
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
    const { q, city, category, sort } = req.query;
    const filter = { status: 'approved' };
    if (category) filter.category = category;
    if (city) filter['location.city'] = city;

    const term = (q || '').trim();
    if (term) {
      const rx = new RegExp(term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      const matchingCategories = await Category.find({ name: rx }).select('_id');
      filter.$or = [
        { businessName: rx },
        { 'location.city': rx },
        { category: { $in: matchingCategories.map((c) => c._id) } }
      ];
    }

    const providers = await Provider.find(filter)
      // Public payloads never include the owner account id or private review data.
      .select('-verificationDocUrl -rejectionNote -user')
      .populate('category', 'name');

    // Ranking happens in memory because the average rating is derived from
    // ratingSum/reviewCount; the approved-provider set is small enough for that.
    const average = (p) => (p.reviewCount > 0 ? p.ratingSum / p.reviewCount : 0);
    if (sort === 'experience') {
      providers.sort((a, b) => (b.experienceYears || 0) - (a.experienceYears || 0));
    } else if (sort === 'newest') {
      providers.sort((a, b) => b.createdAt - a.createdAt);
    } else {
      providers.sort(
        (a, b) => average(b) - average(a) || (b.reviewCount || 0) - (a.reviewCount || 0)
      );
    }

    const total = providers.length;
    // Paged by default so the list stays light; `limit=0` still returns everything.
    const requested = req.query.limit === undefined || req.query.limit === ''
      ? 12
      : Number(req.query.limit);
    const limit = Math.min(Math.max(Number.isFinite(requested) ? requested : 12, 0), 60);
    const page = Math.max(Number(req.query.page) || 1, 1);
    const window = limit > 0 ? providers.slice((page - 1) * limit, page * limit) : providers;

    res.json({ providers: window, total, page, pages: limit > 0 ? Math.ceil(total / limit) : 1 });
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
      .select('-verificationDocUrl -rejectionNote -user')
      .populate('category', 'name');

    if (!provider) {
      return res.status(404).json({ message: 'Provider not found' });
    }

    res.json({ provider });
  } catch (err) {
    res.status(500).json({ message: 'Something went wrong', error: err.message });
  }
};
// ---------- Past-work gallery (provider's own photos) ----------

exports.addGalleryPhoto = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'Choose an image to upload' });
    }

    const provider = await Provider.findOne({ user: req.user.id });
    if (!provider) {
      removeUploadedFile(`/uploads/${req.file.filename}`);
      return res.status(404).json({ message: 'No provider profile found' });
    }

    if (provider.gallery.length >= MAX_GALLERY) {
      removeUploadedFile(`/uploads/${req.file.filename}`);
      return res.status(400).json({ message: `You can show up to ${MAX_GALLERY} work photos` });
    }

    provider.gallery.push({ url: `/uploads/${req.file.filename}` });
    await provider.save();

    res.status(201).json({ gallery: provider.gallery, minimum: MIN_GALLERY, maximum: MAX_GALLERY });
  } catch (err) {
    res.status(500).json({ message: 'Something went wrong', error: err.message });
  }
};

exports.removeGalleryPhoto = async (req, res) => {
  try {
    const provider = await Provider.findOne({ user: req.user.id });
    if (!provider) {
      return res.status(404).json({ message: 'No provider profile found' });
    }

    const photo = provider.gallery.id(req.params.photoId);
    if (!photo) {
      return res.status(404).json({ message: 'Photo not found' });
    }

    const url = photo.url;
    provider.gallery.pull(photo._id);
    await provider.save();

    removeUploadedFile(url);
    res.json({ gallery: provider.gallery, minimum: MIN_GALLERY, maximum: MAX_GALLERY });
  } catch (err) {
    res.status(500).json({ message: 'Something went wrong', error: err.message });
  }
};
