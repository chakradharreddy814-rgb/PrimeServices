const { validationResult } = require('express-validator');
const Review = require('../models/Review');
const ServiceRequest = require('../models/ServiceRequest');
const Provider = require('../models/Provider');
const { notify } = require('../services/notifyService');

exports.createReview = async (req, res) => {
  try {
    const { requestId, rating, comment } = req.body;

    const request = await ServiceRequest.findOne({ _id: requestId, customer: req.user.id });
    if (!request) {
      return res.status(404).json({ message: 'Request not found' });
    }
    if (request.status !== 'completed') {
      return res.status(400).json({ message: 'Can only review completed requests' });
    }
    if (request.customerConfirmation !== 'confirmed') {
      return res.status(400).json({ message: 'You must confirm the work was done before leaving a review' });
    }
    if (request.reviewed) {
      return res.status(400).json({ message: 'This request has already been reviewed' });
    }

    const review = await Review.create({
      request: requestId,
      provider: request.provider,
      customer: req.user.id,
      rating,
      comment
    });

    request.reviewed = true;
    await request.save();

    const providerDoc = await Provider.findById(request.provider);
    providerDoc.ratingSum += rating;
    providerDoc.reviewCount += 1;
    await providerDoc.save();

    notify(providerDoc.user, {
      type: 'review.created',
      message: `You received a ${rating}-star review`,
      link: '/provider-dashboard'
    });

    res.status(201).json({ review });
  } catch (err) {
    res.status(500).json({ message: 'Something went wrong', error: err.message });
  }
};

// The provider who owns the review can answer it once. Re-sending updates the
// same reply instead of stacking a second one.
exports.replyToReview = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  try {
    const review = await Review.findById(req.params.id);
    if (!review) {
      return res.status(404).json({ message: 'Review not found' });
    }

    const provider = await Provider.findOne({ _id: review.provider, user: req.user.id }).select('_id');
    if (!provider) {
      return res.status(403).json({ message: 'You can only reply to reviews on your own profile' });
    }

    review.reply = req.body.reply.trim();
    review.repliedAt = new Date();
    await review.save();

    notify(review.customer, {
      type: 'review.replied',
      message: 'A provider replied to your review',
      link: `/providers/${review.provider}`
    });

    res.json({ review: { _id: review._id, reply: review.reply, repliedAt: review.repliedAt } });
  } catch (err) {
    res.status(500).json({ message: 'Something went wrong', error: err.message });
  }
};

exports.getProviderReviews = async (req, res) => {
  try {
    const reviews = await Review.find({ provider: req.params.providerId })
      .populate('customer', 'name')
      .sort('-createdAt');
    res.json({ reviews });
  } catch (err) {
    res.status(500).json({ message: 'Something went wrong', error: err.message });
  }
};