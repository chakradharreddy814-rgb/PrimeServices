import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios';
import StatusPill from '../components/StatusPill';
import PhoneNotice from '../components/PhoneNotice';

function ProviderDashboard() {
  const [requests, setRequests] = useState([]);
  const [error, setError] = useState('');
  const [noProfile, setNoProfile] = useState(false);
  const [photoFiles, setPhotoFiles] = useState({});

  const loadRequests = () => {
    api.get('/requests/provider')
      .then((res) => setRequests(res.data.requests))
      .catch((err) => {
        if (err.response?.status === 404) {
          setNoProfile(true);
        } else {
          setError(err.response?.data?.message || 'Failed to load requests');
        }
      });
  };

  useEffect(() => {
    loadRequests();
  }, []);

  const updateStatus = async (id, status) => {
    try {
      if (status === 'completed') {
        const file = photoFiles[id];
        if (!file) {
          setError('Please select a completion photo first');
          return;
        }
        const formData = new FormData();
        formData.append('status', status);
        formData.append('completionPhoto', file);
        await api.put(`/requests/${id}/status`, formData);
      } else {
        await api.put(`/requests/${id}/status`, { status });
      }
      setError('');
      loadRequests();
    } catch (err) {
      setError(err.response?.data?.message || 'Update failed');
    }
  };

  const handleFileChange = (id, file) => {
    setPhotoFiles({ ...photoFiles, [id]: file });
  };

  const phoneLine = (r) => {
    if (!['accepted', 'completed'].includes(r.status)) {
      return <span>Customer phone: shared after you accept</span>;
    }
    const phone = r.customer?.phone;
    return phone
      ? <span>Customer phone: <a href={`tel:${phone}`}>{phone}</a></span>
      : <span>Customer phone: not provided</span>;
  };

  if (noProfile) {
    return (
      <div>
        <h1>Provider inbox</h1>
        <div className="empty-state">
          <p>You do not have a provider profile yet.</p>
          <Link to="/become-provider" className="btn-link">Become a provider</Link>
        </div>
      </div>
    );
  }

  return (
    <div>
      <header className="page-header">
        <div>
          <h1>Provider inbox</h1>
          <p className="page-lead">Requests customers have sent to you.</p>
        </div>
        <Link to="/edit-profile" className="btn-link btn-secondary" style={{ marginRight: 0 }}>Edit profile</Link>
      </header>
      <PhoneNotice />

      {error && <p style={{ color: 'red' }}>{error}</p>}
      {requests.length === 0 && !error && <div className="empty-state">No requests yet. When a customer books you, it will show up here.</div>}

      <ul>
        {requests.map((r) => (
          <li key={r._id}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap' }}>
              <strong>{r.customer?.name}</strong>
              <span>
                <StatusPill status={r.status} />{' '}
                {r.customerConfirmation !== 'pending' && <StatusPill status={r.customerConfirmation} />}
              </span>
            </div>
            <p className="meta" style={{ marginBottom: '0.4rem' }}>{r.location}</p>
            <p style={{ margin: '0 0 0.4rem' }}>{r.description}</p>
            {!['rejected', 'cancelled'].includes(r.status) && (
              <p className="meta" style={{ margin: '0 0 0.6rem' }}>{phoneLine(r)}</p>
            )}

            {r.status === 'pending' && (
              <div>
                <button className="btn-success" onClick={() => updateStatus(r._id, 'accepted')}>Accept</button>
                <button className="btn-danger" onClick={() => updateStatus(r._id, 'rejected')}>Reject</button>
              </div>
            )}
            {r.status === 'accepted' && (
              <div>
                <input type="file" accept="image/*" onChange={(e) => handleFileChange(r._id, e.target.files[0])} />
                <button onClick={() => updateStatus(r._id, 'completed')} style={{ marginTop: '0.5rem' }}>
                  Mark Completed
                </button>
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

export default ProviderDashboard;