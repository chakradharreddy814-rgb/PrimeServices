import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';

function BecomeProvider() {
  const [categories, setCategories] = useState([]);
  const [formData, setFormData] = useState({
    businessName: '', category: '', city: '', experienceYears: '', description: ''
  });
  const [photo, setPhoto] = useState(null);
  const [verificationDoc, setVerificationDoc] = useState(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    api.get('/categories').then((res) => setCategories(res.data.categories));
  }, []);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!verificationDoc) {
      setError('Please attach a verification document');
      return;
    }

    const data = new FormData();
    Object.entries(formData).forEach(([key, value]) => data.append(key, value));
    if (photo) data.append('photo', photo);
    data.append('verificationDoc', verificationDoc);

    try {
      await api.post('/providers', data);
      setSuccess(true);
      setTimeout(() => navigate('/providers'), 1500);
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed');
    }
  };

  return (
    <div>
      <h1>Become a provider</h1>
      <p className="page-lead">Tell customers who you are. An admin reviews your verification document before you appear in search.</p>
      {error && <p style={{ color: 'red' }}>{error}</p>}
      {success && <p style={{ color: 'green' }}>Submitted! Awaiting admin approval.</p>}
      <form onSubmit={handleSubmit}>
        <input name="businessName" placeholder="Business Name" value={formData.businessName} onChange={handleChange} required />
        <select name="category" value={formData.category} onChange={handleChange} required>
          <option value="">Select Category</option>
          {categories.map((cat) => (
            <option key={cat._id} value={cat._id}>{cat.name}</option>
          ))}
        </select>
        <input name="city" placeholder="City" value={formData.city} onChange={handleChange} required />
        <input name="experienceYears" type="number" placeholder="Years of Experience" value={formData.experienceYears} onChange={handleChange} />
        <textarea name="description" placeholder="Describe your services" value={formData.description} onChange={handleChange} />

        <label>Profile photo (optional)</label>
        <input type="file" accept="image/*" onChange={(e) => setPhoto(e.target.files[0])} />

        <label>Verification document (ID proof, image or PDF) — only the admin can see this</label>
        <input type="file" accept="image/*,application/pdf" onChange={(e) => setVerificationDoc(e.target.files[0])} required />

        <button type="submit">Submit for Approval</button>
      </form>
    </div>
  );
}

export default BecomeProvider;