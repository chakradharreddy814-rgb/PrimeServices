import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';

function EditProfile() {
    const navigate = useNavigate();
    const [categories, setCategories] = useState([]);
    const [form, setForm] = useState(null);
    const [error, setError] = useState('');
    const [saved, setSaved] = useState(false);

    useEffect(() => {
        Promise.all([api.get('/providers/me'), api.get('/categories')])
            .then(([meRes, catRes]) => {
                const p = meRes.data.provider;
                setCategories(catRes.data.categories);
                setForm({
                    businessName: p.businessName || '',
                    category: p.category?._id || p.category || '',
                    city: p.location?.city || '',
                    address: p.location?.address || '',
                    experienceYears: p.experienceYears ?? '',
                    description: p.description || '',
                    priceFrom: p.priceFrom ?? '',
                    acceptingRequests: p.acceptingRequests !== false
                });
            })
            .catch((err) => {
                if (err.response?.status === 404) navigate('/become-provider');
                else setError(err.response?.data?.message || 'Could not load your profile');
            });
    }, [navigate]);

    const handleChange = (e) => {
        const { name, value, type, checked } = e.target;
        setSaved(false);
        setForm({ ...form, [name]: type === 'checkbox' ? checked : value });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        try {
            await api.put('/providers/me', {
                businessName: form.businessName,
                category: form.category,
                location: { city: form.city, address: form.address },
                experienceYears: form.experienceYears === '' ? undefined : Number(form.experienceYears),
                description: form.description,
                priceFrom: form.priceFrom === '' ? undefined : Number(form.priceFrom),
                acceptingRequests: form.acceptingRequests
            });
            setSaved(true);
            window.scrollTo({ top: 0, behavior: 'smooth' });
        } catch (err) {
            setError(err.response?.data?.message || 'Could not save changes');
        }
    };

    if (!form) {
        return error
            ? <div><h1>Provider profile</h1><p style={{ color: 'red' }}>{error}</p></div>
            : <p className="meta" style={{ textAlign: 'center' }}>Loading...</p>;
    }

    return (
        <div>
            <h1>Provider profile</h1>
            <p className="page-lead">Keep your details up to date so customers can trust you.</p>
            {error && <p style={{ color: 'red' }}>{error}</p>}
            {saved && <p style={{ color: 'green', textAlign: 'center' }}>Profile saved.</p>}

            <form onSubmit={handleSubmit}>
                <label className="field">
                    Business name
                    <input name="businessName" value={form.businessName} onChange={handleChange} required />
                </label>

                <label className="field">
                    Category
                    <select name="category" value={form.category} onChange={handleChange} required>
                        <option value="">Select category</option>
                        {categories.map((c) => (
                            <option key={c._id} value={c._id}>{c.name}</option>
                        ))}
                    </select>
                </label>

                <label className="field">
                    City
                    <input name="city" value={form.city} onChange={handleChange} required />
                </label>

                <label className="field">
                    Address / service area <span className="optional">(optional)</span>
                    <input name="address" value={form.address} onChange={handleChange} />
                </label>

                <div className="field-row">
                    <label className="field">
                        Years of experience
                        <input name="experienceYears" type="number" min="0" value={form.experienceYears} onChange={handleChange} />
                    </label>
                    <label className="field">
                        Starting price (₹)
                        <input name="priceFrom" type="number" min="0" placeholder="e.g. 300" value={form.priceFrom} onChange={handleChange} />
                    </label>
                </div>

                <label className="field">
                    About your services
                    <textarea name="description" value={form.description} onChange={handleChange} />
                </label>

                <label className="checkbox-field">
                    <input type="checkbox" name="acceptingRequests" checked={form.acceptingRequests} onChange={handleChange} />
                    I'm currently accepting new requests
                </label>

                <button type="submit">Save changes</button>
            </form>
        </div>
    );
}

export default EditProfile;