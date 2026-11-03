const path = require('path');
const Provider = require('../models/Provider');
const ServiceRequest = require('../models/ServiceRequest');
const User = require('../models/User');

exports.getProvidersByStatus = async (req, res) => {
  try {
    const status = req.query.status || 'pending';
    const providers = await Provider.find({ status }).populate('user', 'name email phone').populate('category', 'name');
    res.json({ providers });
  } catch (err) {
    res.status(500).json({ message: 'Something went wrong', error: err.message });
  }
};

exports.updateProviderStatus = async (req, res) => {
  try {
    const { status, rejectionNote } = req.body;
    const allowed = ['pending', 'approved', 'rejected', 'suspended'];
    if (!allowed.includes(status)) {
      return res.status(400).json({ message: 'Invalid status' });
    }

    const provider = await Provider.findById(req.params.id);
    if (!provider) {
      return res.status(404).json({ message: 'Provider not found' });
    }

    provider.status = status;
    if (status === 'rejected' && rejectionNote) provider.rejectionNote = rejectionNote;

    await provider.save();
    res.json({ provider });
  } catch (err) {
    res.status(500).json({ message: 'Something went wrong', error: err.message });
  }
};

exports.getVerificationDoc = async (req, res) => {
  try {
    const provider = await Provider.findById(req.params.id);
    if (!provider || !provider.verificationDocUrl) {
      return res.status(404).json({ message: 'No verification document found' });
    }
    res.sendFile(path.resolve(provider.verificationDocUrl));
  } catch (err) {
    res.status(500).json({ message: 'Something went wrong', error: err.message });
  }
};

exports.getAllRequests = async (req, res) => {
  try {
    const { filter } = req.query;
    const query = {};

    if (filter === 'disputed') {
      query.customerConfirmation = 'disputed';
    } else if (['pending', 'accepted', 'rejected', 'completed', 'cancelled'].includes(filter)) {
      query.status = filter;
    }

    const requests = await ServiceRequest.find(query)
      .populate('customer', 'name email phone')
      .populate({
        path: 'provider',
        select: 'businessName status user',
        populate: { path: 'user', select: 'name email phone' }
      })
      .sort('-createdAt')
      .limit(100);

    res.json({ requests });
  } catch (err) {
    res.status(500).json({ message: 'Something went wrong', error: err.message });
  }
};

exports.getStats = async (req, res) => {
  try {
    const [
      totalUsers,
      pendingProviders,
      approvedProviders,
      suspendedProviders,
      totalRequests,
      pendingRequests,
      acceptedRequests,
      completedRequests,
      disputedRequests
    ] = await Promise.all([
      User.countDocuments(),
      Provider.countDocuments({ status: 'pending' }),
      Provider.countDocuments({ status: 'approved' }),
      Provider.countDocuments({ status: 'suspended' }),
      ServiceRequest.countDocuments(),
      ServiceRequest.countDocuments({ status: 'pending' }),
      ServiceRequest.countDocuments({ status: 'accepted' }),
      ServiceRequest.countDocuments({ status: 'completed' }),
      ServiceRequest.countDocuments({ customerConfirmation: 'disputed' })
    ]);

    res.json({
      users: { total: totalUsers },
      providers: { pending: pendingProviders, approved: approvedProviders, suspended: suspendedProviders },
      requests: {
        total: totalRequests,
        pending: pendingRequests,
        accepted: acceptedRequests,
        completed: completedRequests,
        disputed: disputedRequests
      }
    });
  } catch (err) {
    res.status(500).json({ message: 'Something went wrong', error: err.message });
  }
};