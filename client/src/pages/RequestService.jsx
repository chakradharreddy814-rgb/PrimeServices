import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api/axios';

function RequestService() {
  const { providerId } = useParams();
  const navigate = useNavigate();
  const [formData, setFormData] = useState({ description: '', preferredDate: '', preferredTime: '', location: '' });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await api.post('/requests', { ...formData, provider: providerId });
      setSuccess(true);
      setTimeout(() => navigate('/my-requests'), 1500);
    } catch (err) {
      setError(err.response?.data?.message || 'Request failed');
    }
  };

  return (
    <div>
      <h1>Request this provider</h1>
      <p className="page-lead">Describe the job. The provider will accept or decline, then you can share phones.</p>
      {error && <p style={{ color: 'red' }}>{error}</p>}
      {success && <p style={{ color: 'green' }}>Request sent!</p>}
      <form onSubmit={handleSubmit}>
        <textarea name="description" placeholder="Describe your problem" value={formData.description} onChange={handleChange} required />
        <input name="preferredDate" type="date" value={formData.preferredDate} onChange={handleChange} />
        <input name="preferredTime" placeholder="Preferred time (e.g. Morning)" value={formData.preferredTime} onChange={handleChange} />
        <input name="location" placeholder="Your location" value={formData.location} onChange={handleChange} required />
        <button type="submit">Submit Request</button>
      </form>
    </div>
  );
}

export default RequestService;