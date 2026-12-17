const Notification = require('../models/Notification');
const User = require('../models/User');

// Fire-and-forget: a failed notification must never break the request that
// triggered it (booking, accepting, reviewing...).
async function notify(userId, { type, message, link = '/' }) {
  if (!userId) return null;
  try {
    return await Notification.create({ user: userId, type, message, link });
  } catch (err) {
    console.error('Could not create notification:', err.message);
    return null;
  }
}

// Same contract, but fans out to every admin account (new registrations,
// disputes). Failures are swallowed so the calling action still succeeds.
async function notifyAdmins({ type, message, link = '/' }) {
  try {
    const admins = await User.find({ role: 'admin' }).select('_id');
    return await Promise.all(
      admins.map((admin) => Notification.create({ user: admin._id, type, message, link }))
    );
  } catch (err) {
    console.error('Could not create admin notifications:', err.message);
    return null;
  }
}

module.exports = { notify, notifyAdmins };
