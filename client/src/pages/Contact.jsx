import { useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios';
import useDocumentTitle from '../hooks/useDocumentTitle';

function Contact() {
  useDocumentTitle('Contact');

  const [form, setForm] = useState({ name: '', email: '', message: '' });
  const [error, setError] = useState('');
  const [sent, setSent] = useState('');
  const [sending, setSending] = useState(false);

  const handleChange = (event) => {
    setForm({ ...form, [event.target.name]: event.target.value });
    if (error) setError('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (sending) return;
    setError('');
    setSending(true);
    try {
      const res = await api.post('/contact', form);
      setSent(res.data.message || 'Thanks — your message was sent.');
      setForm({ name: '', email: '', message: '' });
    } catch (err) {
      const message =
        err.response?.data?.errors?.[0]?.msg ||
        err.response?.data?.message ||
        'We could not send your message just now. Please try again.';
      setError(message);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="contact-page">
      <h1>Contact</h1>
      <p className="page-lead">
        Questions about your account, a provider, or a dispute? Send the admin a message and you will
        get a reply by email.
      </p>

      <div className="legal-page legal-narrow">
        <h2>Payments</h2>
        <p>
          PrimeServices does not handle payments. You pay the provider directly, and any refund or
          price question is settled with them. If something went wrong on a job, dispute it from your
          request page so an admin can review it.
        </p>
      </div>

      {sent ? (
        <div className="alert alert-success" role="status">
          <p>{sent}</p>
          <p className="meta">
            Need to send another?{' '}
            <button type="button" className="btn-link btn-secondary" onClick={() => setSent('')}>
              Write another message
            </button>
          </p>
        </div>
      ) : (
        <form className="contact-form" onSubmit={handleSubmit} noValidate>
          {error && <p className="alert alert-error" role="alert">{error}</p>}

          <label className="field">
            Your name
            <input
              name="name"
              autoComplete="name"
              value={form.name}
              onChange={handleChange}
              required
              maxLength={80}
            />
          </label>

          <label className="field">
            Email
            <input
              name="email"
              type="email"
              autoComplete="email"
              value={form.email}
              onChange={handleChange}
              required
            />
          </label>

          <label className="field">
            Message
            <textarea
              name="message"
              rows={5}
              value={form.message}
              onChange={handleChange}
              required
              minLength={10}
              maxLength={1000}
              placeholder="Tell us what you need help with"
            />
          </label>

          <div className="form-actions">
            <button type="submit" disabled={sending}>
              {sending ? 'Sending…' : 'Send message'}
            </button>
            <Link to="/providers" className="btn-link btn-secondary">Browse providers</Link>
          </div>
          <p className="meta">
            We use your email only to reply. See the <Link to="/privacy">privacy page</Link> for what we store.
          </p>
        </form>
      )}
    </div>
  );
}

export default Contact;
