import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { useAuth } from '../context/auth';
import { useToast } from '../context/toast';
import useDocumentTitle from '../hooks/useDocumentTitle';
import './Auth.css';

function Login() {
  useDocumentTitle('Log in');

  const [formData, setFormData] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const { login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const fromPath = location.state?.from?.pathname;
  const from = fromPath && !['/login', '/register'].includes(fromPath) ? fromPath : null;

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setError('');
    setSubmitting(true);
    try {
      const res = await api.post('/auth/login', formData);
      const { token, user } = res.data;
      login(token, user);
      toast.success(`Welcome back, ${user.name}.`);
      // Send each role to the page it starts on when there is no page to return to.
      const roleHome = user.role === 'admin' ? '/admin-overview' : user.role === 'provider' ? '/provider-dashboard' : '/';
      navigate(from || roleHome, { replace: true });
    } catch (err) {
      let message = err.response?.data?.message || err.response?.data?.errors?.[0]?.msg;
      if (!message && err.code === 'ERR_NETWORK') {
        message = 'Cannot reach the server. Make sure the server is running, then try again.';
      } else if (!message && (err.response?.status >= 500 || !err.response)) {
        message = 'The server is not ready. Make sure the server is running and connected to the database, then try again.';
      }
      message = message || 'Login failed. Check your email and password.';
      setError(message);
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-wrapper">
      <h1 className="auth-brand"><img src="/primeservices-logo.webp" alt="PrimeServices" /></h1>
      <p className="auth-subtitle">Find trusted local service providers</p>

      <div className="auth-card">
        <h2>Log in</h2>
        {error && <p className="alert alert-error" role="alert">{error}</p>}
        <form onSubmit={handleSubmit}>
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
            Password
            <input
              name="password"
              type="password"
              autoComplete="current-password"
              value={formData.password}
              onChange={handleChange}
              required
            />
          </label>
          <button type="submit" disabled={submitting}>{submitting ? 'Logging in…' : 'Log in'}</button>
        </form>
        <p className="auth-switch"><Link to="/forgot-password">Forgot password?</Link></p>
        <p className="auth-switch">New here? <Link to="/register">Create an account</Link></p>
        <p className="auth-switch"><Link to="/">Browse providers without logging in</Link></p>
      </div>
    </div>
  );
}

export default Login;
