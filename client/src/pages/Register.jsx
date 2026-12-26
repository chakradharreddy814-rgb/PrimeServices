import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { useAuth } from '../context/auth';
import { useToast } from '../context/toast';
import useDocumentTitle from '../hooks/useDocumentTitle';
import './Auth.css';

function Register() {
  useDocumentTitle('Create account');

  const [formData, setFormData] = useState({ name: '', email: '', phone: '', password: '' });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const { login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setError('');
    setSubmitting(true);
    try {
      const res = await api.post('/auth/register', formData);
      login(res.data.token, res.data.user);
      toast.success('Account created. Welcome to PrimeServices!');
      navigate('/', { replace: true });
    } catch (err) {
      let message = err.response?.data?.errors?.[0]?.msg || err.response?.data?.message;
      if (!message && err.code === 'ERR_NETWORK') {
        message = 'Cannot reach the server. Make sure the server is running, then try again.';
      } else if (!message && (err.response?.status >= 500 || !err.response)) {
        message = 'The server is not ready. Make sure the server is running and connected to the database, then try again.';
      }
      setError(message || 'Registration failed');
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-wrapper">
      <h1 className="auth-brand"><img src="/primeservices-logo.webp" alt="PrimeServices" /></h1>
      <p className="auth-subtitle">Find trusted local service providers</p>

      <div className="auth-card">
        <h2>Create account</h2>
        {error && <p className="alert alert-error" role="alert">{error}</p>}
        <form onSubmit={handleSubmit}>
          <label className="field">
            Name
            <input name="name" autoComplete="name" value={formData.name} onChange={handleChange} required />
          </label>
          <label className="field">
            Email
            <input
              name="email"
              type="email"
              autoComplete="email"
              value={formData.email}
              onChange={handleChange}
              required
            />
          </label>
          <label className="field">
            Phone number
            <input
              name="phone"
              placeholder="+919876543210"
              autoComplete="tel"
              value={formData.phone}
              onChange={handleChange}
              required
            />
          </label>
          <label className="field">
            Password
            <input
              name="password"
              type="password"
              autoComplete="new-password"
              value={formData.password}
              onChange={handleChange}
              required
            />
          </label>
          <button type="submit" disabled={submitting}>
            {submitting ? 'Creating account…' : 'Register'}
          </button>
        </form>
        <p className="auth-switch">Already have an account? <Link to="/login">Login</Link></p>
      </div>
    </div>
  );
}

export default Register;
