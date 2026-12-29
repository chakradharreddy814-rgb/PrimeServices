import { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import api from '../api/axios';
import { useAuth } from '../context/auth';
import { useToast } from '../context/toast';
import useDocumentTitle from '../hooks/useDocumentTitle';

function BecomeProvider() {
  useDocumentTitle('Become a provider');

  const [categories, setCategories] = useState([]);
  const [formData, setFormData] = useState({
    businessName: '', category: '', city: '', experienceYears: '', description: ''
  });
  const [photo, setPhoto] = useState(null);
  const [verificationDoc, setVerificationDoc] = useState(null);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();
  const toast = useToast();
  const { login } = useAuth();

  useEffect(() => {
    api.get('/categories').then((res) => setCategories(res.data.categories));
  }, []);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setError('');

    if (!verificationDoc) {
      setError('Please attach a verification document so an admin can review you.');
      return;
    }

    const data = new FormData();
    Object.entries(formData).forEach(([key, value]) => data.append(key, value));
    if (photo) data.append('photo', photo);
    data.append('verificationDoc', verificationDoc);

    setSubmitting(true);
    try {
      const res = await api.post('/providers', data);
      // The server returns a fresh token when the account switches to provider.
      if (res.data.token && res.data.user) {
        login(res.data.token, res.data.user);
      }
      toast.success('Submitted! An admin will review your profile.');
      navigate('/provider-dashboard');
    } catch (err) {
      const message = err.response?.data?.errors?.[0]?.msg || err.response?.data?.message || 'Registration failed';
      setError(message);
      toast.error(message);
      setSubmitting(false);
    }
  };

  return (
    <div>
      <h1>Become a provider</h1>
      <p className="page-lead">Tell customers who you are. An admin reviews your verification document before you appear in search.</p>
      {error && <p className="alert alert-error" role="alert">{error}</p>}

      <form onSubmit={handleSubmit}>
        <label className="field">
          Business name
          <input name="businessName" value={formData.businessName} onChange={handleChange} required />
        </label>

        <label className="field">
          Category
          <select name="category" value={formData.category} onChange={handleChange} required>
            <option value="">Select category</option>
            {categories.map((cat) => (
              <option key={cat._id} value={cat._id}>{cat.name}</option>
            ))}
          </select>
        </label>

        <label className="field">
          City
          <input name="city" value={formData.city} onChange={handleChange} required />
        </label>

        <label className="field">
          Years of experience <span className="optional">(optional)</span>
          <input name="experienceYears" type="number" min="0" value={formData.experienceYears} onChange={handleChange} />
        </label>

        <label className="field">
          About your services <span className="optional">(optional)</span>
          <textarea
            name="description"
            placeholder="What jobs do you take on, and what makes you good at them?"
            value={formData.description}
            onChange={handleChange}
          />
        </label>

        <label className="field field-file">
          Profile photo <span className="optional">(optional)</span>
          <input type="file" accept="image/*" onChange={(e) => setPhoto(e.target.files[0])} />
        </label>

        <label className="field field-file">
          Verification document <span className="optional">(image or PDF, admin only)</span>
          <input
            type="file"
            accept="image/*,application/pdf"
            onChange={(e) => setVerificationDoc(e.target.files[0])}
            required
          />
        </label>

        <div className="form-actions">
          <button type="submit" disabled={submitting}>
            {submitting ? 'Submitting…' : 'Submit for approval'}
          </button>
          <Link to="/providers" className="btn-link btn-secondary">Cancel</Link>
        </div>
      </form>
    </div>
  );
}

export default BecomeProvider;
