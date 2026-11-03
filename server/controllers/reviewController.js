const Review = require('../models/Review');
const ServiceRequest = require('../models/ServiceRequest');
const Provider = require('../models/Provider');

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

    res.status(201).json({ review });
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