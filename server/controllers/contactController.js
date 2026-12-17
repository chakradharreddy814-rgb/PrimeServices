const { validationResult } = require('express-validator');
const { sendEmail } = require('../services/notificationService');

// Public contact form. The admin address stays in server/.env and is never
// returned to the browser — the reply-to is only described in the email body.
exports.sendContactMessage = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const adminEmail = process.env.ADMIN_EMAIL;
  if (!adminEmail) {
    return res.status(503).json({ message: 'The contact form is not configured yet. Please try again later.' });
  }

  try {
    const name = req.body.name.trim();
    const email = req.body.email.trim();
    const message = req.body.message.trim();

    await sendEmail(
      adminEmail,
      `PrimeServices contact form: ${name}`,
      `New message from the PrimeServices contact form.\n\n` +
      `Name: ${name}\n` +
      `Email: ${email}\n\n` +
      `${message}\n`
    );

    res.json({ message: 'Thanks — your message was sent. The admin will reply to your email.' });
  } catch (err) {
    res.status(500).json({ message: 'Something went wrong', error: err.message });
  }
};
