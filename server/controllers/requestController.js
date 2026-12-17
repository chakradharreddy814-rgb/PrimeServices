const ServiceRequest = require('../models/ServiceRequest');
const Provider = require('../models/Provider');
const User = require('../models/User');
const { sendEmail } = require('../services/notificationService');
const { notify, notifyAdmins } = require('../services/notifyService');

exports.createRequest = async (req, res) => {
  try {
    const { provider, description, preferredDate, preferredTime, location } = req.body;

    const providerDoc = await Provider.findById(provider);
    if (!providerDoc || providerDoc.status !== 'approved') {
      return res.status(400).json({ message: 'Provider not available' });
    }

    if (providerDoc.acceptingRequests === false) {
      return res.status(400).json({ message: 'This provider is not accepting new requests right now' });
    }

    if (String(providerDoc.user) === String(req.user.id)) {
      return res.status(400).json({ message: 'You cannot request your own service' });
    }

    const request = await ServiceRequest.create({
      customer: req.user.id,
      provider,
      category: providerDoc.category,
      description,
      preferredDate,
      preferredTime,
      location
    });

    const providerUser = await User.findById(providerDoc.user);
    const customer = await User.findById(req.user.id);

    if (providerUser) {
      sendEmail(
        providerUser.email,
        'New service request on PrimeServices',
        `${customer?.name || 'A customer'} has requested your service.\n\n` +
        `Problem: ${description}\n` +
        `Location: ${location}\n` +
        `Preferred time: ${preferredDate || 'any date'} ${preferredTime || ''}\n\n` +
        `Log in to PrimeServices and open your Provider Dashboard to accept or reject this request.`
      );

      notify(providerDoc.user, {
        type: 'request.created',
        message: `${customer?.name || 'A customer'} requested your service`,
        link: '/provider-dashboard'
      });
    }

    res.status(201).json({ request });
  } catch (err) {
    res.status(500).json({ message: 'Something went wrong', error: err.message });
  }
};

exports.getMyRequestsAsCustomer = async (req, res) => {
  try {
    const requests = await ServiceRequest.find({ customer: req.user.id })
      .populate({
        path: 'provider',
        select: 'businessName user',
        populate: { path: 'user', select: 'name phone' }
      })
      .sort('-createdAt');
    res.json({ requests });
  } catch (err) {
    res.status(500).json({ message: 'Something went wrong', error: err.message });
  }
};

exports.getMyRequestsAsProvider = async (req, res) => {
  try {
    const providerDoc = await Provider.findOne({ user: req.user.id });
    if (!providerDoc) {
      return res.status(404).json({ message: 'No provider profile found' });
    }

    const requests = await ServiceRequest.find({ provider: providerDoc._id })
      .populate('customer', 'name phone')
      .sort('-createdAt');
    res.json({ requests });
  } catch (err) {
    res.status(500).json({ message: 'Something went wrong', error: err.message });
  }
};

exports.getProviderUnreadCount = async (req, res) => {
  try {
    const providerDoc = await Provider.findOne({ user: req.user.id }).select('_id');
    if (!providerDoc) {
      return res.json({ count: 0 });
    }

    // "Unread" = new requests waiting for the provider to accept or reject.
    const count = await ServiceRequest.countDocuments({ provider: providerDoc._id, status: 'pending' });
    res.json({ count });
  } catch (err) {
    res.status(500).json({ message: 'Something went wrong', error: err.message });
  }
};

exports.updateRequestStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const allowed = ['accepted', 'rejected', 'completed'];
    if (!allowed.includes(status)) {
      return res.status(400).json({ message: 'Invalid status' });
    }

    const providerDoc = await Provider.findOne({ user: req.user.id });
    if (!providerDoc) {
      return res.status(404).json({ message: 'No provider profile found' });
    }

    const request = await ServiceRequest.findOne({ _id: req.params.id, provider: providerDoc._id });
    if (!request) {
      return res.status(404).json({ message: 'Request not found' });
    }

    if (status === 'completed') {
      if (!req.file) {
        return res.status(400).json({ message: 'A completion photo is required to mark this request as completed' });
      }
      request.completionPhotoUrl = `/uploads/${req.file.filename}`;
    }

    request.status = status;
    await request.save();

    const customer = await User.findById(request.customer);
    if (customer) {
      sendEmail(
        customer.email,
        `Your service request was ${status}`,
        status === 'completed'
          ? `${providerDoc.businessName} marked your request as completed. Please confirm in the app whether the work was actually done.`
          : `${providerDoc.businessName} has ${status} your request.`
      );

      notify(request.customer, {
        type: `request.${status}`,
        message: status === 'completed'
          ? `${providerDoc.businessName} marked your job as completed — please confirm`
          : `${providerDoc.businessName} ${status} your request`,
        link: '/my-requests'
      });
    }

    res.json({ request });
  } catch (err) {
    res.status(500).json({ message: 'Something went wrong', error: err.message });
  }
};

exports.confirmCompletion = async (req, res) => {
  try {
    const { confirmation, disputeReason } = req.body;
    if (!['confirmed', 'disputed'].includes(confirmation)) {
      return res.status(400).json({ message: 'Invalid confirmation value' });
    }

    const request = await ServiceRequest.findOne({ _id: req.params.id, customer: req.user.id });
    if (!request) {
      return res.status(404).json({ message: 'Request not found' });
    }
    if (request.status !== 'completed') {
      return res.status(400).json({ message: 'This request has not been marked completed yet' });
    }

    request.customerConfirmation = confirmation;
    if (confirmation === 'disputed') {
      request.disputeReason = disputeReason;
    }
    await request.save();

    const providerDoc = await Provider.findById(request.provider).select('user businessName');
    if (providerDoc) {
      notify(providerDoc.user, {
        type: `request.${confirmation}`,
        message: confirmation === 'confirmed'
          ? 'A customer confirmed your completed job'
          : 'A customer disputed your completed job',
        link: '/provider-dashboard'
      });
    }

    if (confirmation === 'disputed') {
      notifyAdmins({
        type: 'request.disputed',
        message: `A customer disputed a job marked complete by ${providerDoc?.businessName || 'a provider'}`,
        link: '/admin-requests'
      });
    }

    res.json({ request });
  } catch (err) {
    res.status(500).json({ message: 'Something went wrong', error: err.message });
  }
};

exports.cancelRequest = async (req, res) => {
  try {
    const { cancellationReason } = req.body;

    const request = await ServiceRequest.findOne({ _id: req.params.id, customer: req.user.id });
    if (!request) {
      return res.status(404).json({ message: 'Request not found' });
    }

    if (['completed', 'cancelled'].includes(request.status)) {
      return res.status(400).json({ message: 'Cannot cancel this request' });
    }

    request.status = 'cancelled';
    request.cancelledBy = 'customer';
    request.cancellationReason = cancellationReason;
    await request.save();

    const providerDoc = await Provider.findById(request.provider).select('user');
    if (providerDoc) {
      notify(providerDoc.user, {
        type: 'request.cancelled',
        message: 'A customer cancelled their service request',
        link: '/provider-dashboard'
      });
    }

    res.json({ request });
  } catch (err) {
    res.status(500).json({ message: 'Something went wrong', error: err.message });
  }
};