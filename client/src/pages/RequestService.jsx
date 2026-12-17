import { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import api from '../api/axios';
import { useToast } from '../context/toast';
import useDocumentTitle from '../hooks/useDocumentTitle';

function RequestService() {
  useDocumentTitle('Request a provider');

  const { providerId } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const [formData, setFormData] = useState({ description: '', preferredDate: '', preferredTime: '', location: '' });
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (sending) return;
    setError('');
    setSending(true);
    try {
      await api.post('/requests', { ...formData, provider: providerId });
      toast.success('Request sent! The provider will accept or decline.');
      navigate('/my-requests');
    } catch (err) {
      const message = err.response?.data?.errors?.[0]?.msg || err.response?.data?.message || 'Request failed';
      setError(message);
      toast.error(message);
      setSending(false);
    }
  };

  return (
    <div>
      <h1>Request this provider</h1>
      <p className="page-lead">Describe the job. The provider will accept or decline, then you can share phones.</p>
      {error && <p className="alert alert-error" role="alert">{error}</p>}

      <form onSubmit={handleSubmit}>
        <label className="field">
          What do you need done?
          <textarea
            name="description"
            placeholder="e.g. The kitchen tap is leaking under the sink"
            value={formData.description}
            onChange={handleChange}
            required
          />
        </label>

        <label className="field">
          Preferred date <span className="optional">(optional)</span>
          <input name="preferredDate" type="date" value={formData.preferredDate} onChange={handleChange} />
        </label>

        <label className="field">
          Preferred time <span className="optional">(optional)</span>
          <input
            name="preferredTime"
            placeholder="e.g. Morning"
            value={formData.preferredTime}
            onChange={handleChange}
          />
        </label>

        <label className="field">
          Your location
          <input
            name="location"
            placeholder="Area, landmark or full address"
            value={formData.location}
            onChange={handleChange}
            required
          />
        </label>

        <div className="form-actions">
          <button type="submit" disabled={sending}>{sending ? 'Sending…' : 'Submit request'}</button>
          <Link to={`/providers/${providerId}`} className="btn-link btn-secondary">Back to profile</Link>
        </div>
      </form>
    </div>
  );
}

export default RequestService;
