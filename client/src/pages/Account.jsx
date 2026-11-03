import { useEffect, useState } from 'react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';

function Account() {
    const { login } = useAuth();
    const [form, setForm] = useState(null);
    const [error, setError] = useState('');
    const [saved, setSaved] = useState(false);

    useEffect(() => {
        api.get('/auth/account')
            .then((res) => setForm({ name: res.data.user.name, email: res.data.user.email, phone: res.data.user.phone || '' }))
            .catch((err) => setError(err.response?.data?.message || 'Could not load your account'));
    }, []);

    const handleChange = (e) => {
        setSaved(false);
        setForm({ ...form, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        try {
            const res = await api.put('/auth/account', { name: form.name, phone: form.phone });
            login(localStorage.getItem('token'), res.data.user);
            setSaved(true);
        } catch (err) {
            setError(err.response?.data?.errors?.[0]?.msg || err.response?.data?.message || 'Could not save');
        }
    };

    if (!form) {
        return error
            ? <div><h1>My account</h1><p style={{ color: 'red' }}>{error}</p></div>
            : <p className="meta" style={{ textAlign: 'center' }}>Loading...</p>;
    }

    return (
        <div>
            <h1>My account</h1>
            <p className="page-lead">Your phone number is shared with the other person once a request is accepted.</p>
            {error && <p style={{ color: 'red' }}>{error}</p>}
            {saved && <p style={{ color: 'green' }}>Account saved.</p>}

            <form onSubmit={handleSubmit}>
                <label className="field">
                    Name
                    <input name="name" value={form.name} onChange={handleChange} required />
                </label>
                <label className="field">
                    Email
                    <input value={form.email} disabled />
                </label>
                <label className="field">
                    Phone number
                    <input name="phone" placeholder="+919876543210" value={form.phone} onChange={handleChange} required />
                </label>
                <button type="submit">Save</button>
            </form>
        </div>
    );
}

export default Account;