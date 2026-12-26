import { useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios';
import useDocumentTitle from '../hooks/useDocumentTitle';
import './Auth.css';

function ForgotPassword() {
    useDocumentTitle('Forgot password');

    const [email, setEmail] = useState('');
    const [message, setMessage] = useState('');
    const [error, setError] = useState('');
    const [submitting, setSubmitting] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (submitting) return;
        setError('');
        setMessage('');
        setSubmitting(true);
        try {
            const res = await api.post('/auth/forgot-password', { email });
            setMessage(res.data.message);
        } catch (err) {
            setError(err.response?.data?.errors?.[0]?.msg || err.response?.data?.message || 'Request failed');
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="auth-wrapper">
            <h1 className="auth-brand"><img src="/primeservices-logo.webp" alt="PrimeServices" /></h1>
            <p className="auth-subtitle">Find trusted local service providers</p>

            <div className="auth-card">
                <h2>Forgot password</h2>
                {error && <p className="alert alert-error" role="alert">{error}</p>}
                {message && <p className="alert alert-success" role="status">{message}</p>}
                <form onSubmit={handleSubmit}>
                    <label className="field">
                        Account email
                        <input
                            type="email"
                            autoComplete="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            required
                        />
                    </label>
                    <button type="submit" disabled={submitting}>
                        {submitting ? 'Sending…' : 'Send reset link'}
                    </button>
                </form>
                <p className="auth-switch"><Link to="/login">Back to login</Link></p>
            </div>
        </div>
    );
}

export default ForgotPassword;
