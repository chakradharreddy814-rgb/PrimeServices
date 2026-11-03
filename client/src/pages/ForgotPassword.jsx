import { useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios';
import './Auth.css';

function ForgotPassword() {
    const [email, setEmail] = useState('');
    const [message, setMessage] = useState('');
    const [error, setError] = useState('');

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setMessage('');
        try {
            const res = await api.post('/auth/forgot-password', { email });
            setMessage(res.data.message);
        } catch (err) {
            setError(err.response?.data?.errors?.[0]?.msg || err.response?.data?.message || 'Request failed');
        }
    };

    return (
        <div className="auth-wrapper">
            <h1 className="auth-brand">Prime<span>Services</span></h1>
            <p className="auth-subtitle">Find trusted local service providers</p>

            <div className="auth-card">
                <h2>Forgot password</h2>
                {error && <p style={{ color: 'red' }}>{error}</p>}
                {message && <p style={{ color: 'green' }}>{message}</p>}
                <form onSubmit={handleSubmit}>
                    <input type="email" placeholder="Your account email" value={email} onChange={(e) => setEmail(e.target.value)} required />
                    <button type="submit">Send reset link</button>
                </form>
                <p className="auth-switch"><Link to="/login">Back to login</Link></p>
            </div>
        </div>
    );
}

export default ForgotPassword;