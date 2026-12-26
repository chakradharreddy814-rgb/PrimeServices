import { useState } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import api from '../api/axios';
import useDocumentTitle from '../hooks/useDocumentTitle';
import './Auth.css';

function ResetPassword() {
    useDocumentTitle('Reset password');

    const { token } = useParams();
    const navigate = useNavigate();
    const [password, setPassword] = useState('');
    const [confirm, setConfirm] = useState('');
    const [message, setMessage] = useState('');
    const [error, setError] = useState('');
    const [submitting, setSubmitting] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (submitting) return;
        setError('');
        setMessage('');

        if (password !== confirm) {
            setError('Passwords do not match.');
            return;
        }

        setSubmitting(true);
        try {
            const res = await api.post(`/auth/reset-password/${token}`, { password });
            setMessage(res.data.message);
            setTimeout(() => navigate('/login'), 1500);
        } catch (err) {
            setError(err.response?.data?.errors?.[0]?.msg || err.response?.data?.message || 'Reset failed');
            setSubmitting(false);
        }
    };

    return (
        <div className="auth-wrapper">
            <h1 className="auth-brand"><img src="/primeservices-logo.webp" alt="PrimeServices" /></h1>
            <p className="auth-subtitle">Find trusted local service providers</p>

            <div className="auth-card">
                <h2>Set a new password</h2>
                {error && <p className="alert alert-error" role="alert">{error}</p>}
                {message && <p className="alert alert-success" role="status">{message}</p>}
                <form onSubmit={handleSubmit}>
                    <label className="field">
                        New password
                        <input
                            type="password"
                            autoComplete="new-password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            required
                        />
                    </label>
                    <label className="field">
                        Confirm new password
                        <input
                            type="password"
                            autoComplete="new-password"
                            value={confirm}
                            onChange={(e) => setConfirm(e.target.value)}
                            required
                        />
                    </label>
                    <button type="submit" disabled={submitting}>
                        {submitting ? 'Updating…' : 'Update password'}
                    </button>
                </form>
                <p className="auth-switch"><Link to="/login">Back to login</Link></p>
            </div>
        </div>
    );
}

export default ResetPassword;
