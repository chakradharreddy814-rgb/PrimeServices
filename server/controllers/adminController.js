const path = require('path');
const Provider = require('../models/Provider');
const ServiceRequest = require('../models/ServiceRequest');
const User = require('../models/User');
const Report = require('../models/Report');
const { validationResult } = require('express-validator');
const { notify } = require('../services/notifyService');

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

    const messages = {
      approved: 'Your provider profile was approved — customers can now find you',
      rejected: 'Your provider profile was rejected',
      suspended: 'Your provider profile has been suspended',
      pending: 'Your provider profile is back in review'
    };
    const message = status === 'rejected' && rejectionNote
      ? `${messages.rejected}: ${rejectionNote}`
      : messages[status];

    notify(provider.user, {
      type: `provider.${status}`,
      message,
      link: status === 'approved' ? '/provider-dashboard' : '/edit-profile'
    });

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
      // Resolved disputes stay in this list until an admin resolves them.
      query.customerConfirmation = 'disputed';
    } else if (filter === 'resolved') {
      query.customerConfirmation = 'disputed';
      query.resolvedAt = { $ne: null };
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

// Closing a dispute: the admin writes what was decided and both sides are told.
exports.resolveDispute = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  try {
    const request = await ServiceRequest.findById(req.params.id).populate('provider', 'user businessName');
    if (!request) {
      return res.status(404).json({ message: 'Request not found' });
    }
    if (request.customerConfirmation !== 'disputed') {
      return res.status(400).json({ message: 'Only disputed requests can be resolved' });
    }
    if (request.resolvedAt) {
      return res.status(400).json({ message: 'This dispute is already resolved' });
    }

    request.resolutionNote = req.body.resolutionNote.trim();
    request.resolvedAt = new Date();
    request.resolvedBy = req.user.id;
    await request.save();

    const summary = request.resolutionNote.length > 120
      ? `${request.resolutionNote.slice(0, 117)}…`
      : request.resolutionNote;

    notify(request.customer, {
      type: 'dispute.resolved',
      message: `An admin resolved your dispute: ${summary}`,
      link: '/my-requests'
    });
    notify(request.provider?.user, {
      type: 'dispute.resolved',
      message: `An admin resolved a dispute on your job: ${summary}`,
      link: '/provider-dashboard'
    });

    res.json({ request });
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
      disputedRequests,
      openReports
    ] = await Promise.all([
      User.countDocuments(),
      Provider.countDocuments({ status: 'pending' }),
      Provider.countDocuments({ status: 'approved' }),
      Provider.countDocuments({ status: 'suspended' }),
      ServiceRequest.countDocuments(),
      ServiceRequest.countDocuments({ status: 'pending' }),
      ServiceRequest.countDocuments({ status: 'accepted' }),
      ServiceRequest.countDocuments({ status: 'completed' }),
      ServiceRequest.countDocuments({ customerConfirmation: 'disputed' }),
      Report.countDocuments({ status: 'open' })
    ]);

    res.json({
      users: { total: totalUsers },
      providers: { pending: pendingProviders, approved: approvedProviders, suspended: suspendedProviders },
      reports: { open: openReports },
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