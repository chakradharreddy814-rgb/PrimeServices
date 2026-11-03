import { useState } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import api from '../api/axios';
import './Auth.css';

function ResetPassword() {
    const { token } = useParams();
    const navigate = useNavigate();
    const [password, setPassword] = useState('');
    const [confirm, setConfirm] = useState('');
    const [message, setMessage] = useState('');
    const [error, setError] = useState('');

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setMessage('');

        if (password !== confirm) {
            setError('Passwords do not match');
            return;
        }

        try {
            const res = await api.post(`/auth/reset-password/${token}`, { password });
            setMessage(res.data.message);
            setTimeout(() => navigate('/login'), 1500);
        } catch (err) {
            setError(err.response?.data?.errors?.[0]?.msg || err.response?.data?.message || 'Reset failed');
        }
    };

    return (
        <div className="auth-wrapper">
            <h1 className="auth-brand">Prime<span>Services</span></h1>
            <p className="auth-subtitle">Find trusted local service providers</p>

            <div className="auth-card">
                <h2>Set a new password</h2>
                {error && <p style={{ color: 'red' }}>{error}</p>}
                {message && <p style={{ color: 'green' }}>{message}</p>}
                <form onSubmit={handleSubmit}>
                    <input type="password" placeholder="New password" value={password} onChange={(e) => setPassword(e.target.value)} required />
                    <input type="password" placeholder="Confirm new password" value={confirm} onChange={(e) => setConfirm(e.target.value)} required />
                    <button type="submit">Update password</button>
                </form>
                <p className="auth-switch"><Link to="/login">Back to login</Link></p>
            </div>
        </div>
    );
}

export default ResetPassword;