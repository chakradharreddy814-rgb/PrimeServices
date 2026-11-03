import { useEffect, useState } from 'react';
import api from '../api/axios';
import AdminTabs from '../components/AdminTabs';

function AdminDashboard() {
  const [providers, setProviders] = useState([]);
  const [statusFilter, setStatusFilter] = useState('pending');
  const [error, setError] = useState('');

  const loadProviders = () => {
    setError('');
    api.get('/admin/providers', { params: { status: statusFilter } })
      .then((res) => setProviders(res.data.providers))
      .catch((err) => setError(err.response?.data?.message || 'Failed to load providers'));
  };

  useEffect(() => {
    loadProviders();
  }, [statusFilter]);

  const updateStatus = async (id, status) => {
    try {
      await api.put(`/admin/providers/${id}/status`, { status });
      loadProviders();
    } catch (err) {
      setError(err.response?.data?.message || 'Update failed');
    }
  };

  const viewDocument = async (id) => {
    try {
      setError('');
      const res = await api.get(`/admin/providers/${id}/verification-doc`, { responseType: 'blob' });
      const url = URL.createObjectURL(res.data);
      window.open(url, '_blank');
    } catch (err) {
      let message = 'Could not load the verification document';
      if (err.response?.data instanceof Blob) {
        try {
          const text = await err.response.data.text();
          message = JSON.parse(text).message || message;
        } catch {
          // keep the default message
        }
      }
      setError(message);
    }
  };

  return (
    <div>
      <AdminTabs />
      <h1>Provider approvals</h1>
      <p className="page-lead">Review applications before they appear in search.</p>
      {error && <p style={{ color: 'red' }}>{error}</p>}

      <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} style={{ maxWidth: '240px' }}>
        <option value="pending">Pending</option>
        <option value="approved">Approved</option>
        <option value="rejected">Rejected</option>
        <option value="suspended">Suspended</option>
      </select>

      {providers.length === 0 && !error && <p className="meta">No providers with this status.</p>}

      <ul>
        {providers.map((p) => (
          <li key={p._id} style={{ display: 'flex', gap: '1rem', alignItems: 'flex-start' }}>
            {p.photoUrl ? (
              <img
                src={`${p.photoUrl}`}
                alt={p.businessName}
                style={{ width: 64, height: 64, borderRadius: '50%', objectFit: 'cover', flexShrink: 0 }}
              />
            ) : (
              <div style={{ width: 64, height: 64, borderRadius: '50%', background: '#eef2ff', flexShrink: 0 }} />
            )}
            <div>
              <strong>{p.businessName}</strong> — {p.user?.name} ({p.user?.email}) — {p.category?.name} — {p.location?.city}
              <br />
              Status: <strong>{p.status}</strong>
              <div style={{ marginTop: '0.5rem' }}>
                {p.verificationDocUrl && (
                  <button onClick={() => viewDocument(p._id)}>View verification document</button>
                )}

                {p.status === 'pending' && (
                  <>
                    <button onClick={() => updateStatus(p._id, 'approved')}>Approve</button>
                    <button onClick={() => updateStatus(p._id, 'rejected')}>Reject</button>
                  </>
                )}

                {p.status === 'approved' && (
                  <button onClick={() => updateStatus(p._id, 'suspended')}>Suspend</button>
                )}

                {p.status === 'suspended' && (
                  <button onClick={() => updateStatus(p._id, 'approved')}>Unsuspend</button>
                )}

                {p.status === 'rejected' && (
                  <button onClick={() => updateStatus(p._id, 'approved')}>Approve instead</button>
                )}
              </div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default AdminDashboard;