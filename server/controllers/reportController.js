const { validationResult } = require('express-validator');
const Report = require('../models/Report');
const Provider = require('../models/Provider');
const { notifyAdmins, notify } = require('../services/notifyService');

const REASON_LABELS = {
  'fake-profile': 'Fake or misleading profile',
  unprofessional: 'Unprofessional behaviour',
  'no-show': 'Did not show up',
  other: 'Something else'
};

// A customer reports an approved provider. Only one open report per pair.
exports.createReport = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  try {
    const { provider: providerId, reason } = req.body;
    const note = (req.body.note || '').trim();

    const provider = await Provider.findOne({ _id: providerId, status: 'approved' }).select('businessName user');
    if (!provider) {
      return res.status(404).json({ message: 'Provider not found' });
    }

    const open = await Report.findOne({ reporter: req.user.id, provider: provider._id, status: 'open' });
    if (open) {
      return res.status(409).json({
        message: 'You already have an open report for this provider. An admin will review it soon.'
      });
    }

    const report = await Report.create({
      reporter: req.user.id,
      provider: provider._id,
      reason,
      note: note || undefined
    });

    notifyAdmins({
      type: 'provider.reported',
      message: `A customer reported ${provider.businessName}: ${REASON_LABELS[reason] || reason}`,
      link: '/admin-reports'
    });

    res.status(201).json({
      report: {
        _id: report._id,
        provider: provider._id,
        reason: report.reason,
        note: report.note,
        status: report.status,
        createdAt: report.createdAt
      }
    });
  } catch (err) {
    res.status(500).json({ message: 'Something went wrong', error: err.message });
  }
};

exports.getReports = async (req, res) => {
  try {
    const reports = await Report.find()
      .populate('reporter', 'name email')
      .populate({
        path: 'provider',
        select: 'businessName status user',
        populate: { path: 'user', select: 'name email' }
      })
      .sort('-createdAt')
      .limit(200);

    res.json({ reports, reasons: REASON_LABELS });
  } catch (err) {
    res.status(500).json({ message: 'Something went wrong', error: err.message });
  }
};

exports.resolveReport = async (req, res) => {
  try {
    const report = await Report.findById(req.params.id);
    if (!report) {
      return res.status(404).json({ message: 'Report not found' });
    }
    if (report.status === 'resolved') {
      return res.status(400).json({ message: 'This report is already resolved' });
    }

    report.status = 'resolved';
    report.resolvedAt = new Date();
    report.resolvedBy = req.user.id;
    await report.save();

    notify(report.reporter, {
      type: 'report.resolved',
      message: 'Your report was reviewed and closed by an admin',
      link: `/providers/${report.provider}`
    });

    res.json({ report });
  } catch (err) {
    res.status(500).json({ message: 'Something went wrong', error: err.message });
  }
};
