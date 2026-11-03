import { useEffect, useState } from 'react';
import api from '../api/axios';
import StatusPill from '../components/StatusPill';
import PhoneNotice from '../components/PhoneNotice';

function MyRequests() {
  const [requests, setRequests] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [reviewForms, setReviewForms] = useState({});

  const loadRequests = () => {
    api.get('/requests/customer')
      .then((res) => setRequests(res.data.requests))
      .catch((err) => setError(err.response?.data?.message || 'Failed to load requests'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadRequests();
  }, []);

  const cancelRequest = async (id) => {
    if (!window.confirm('Cancel this request?')) return;
    try {
      await api.put(`/requests/${id}/cancel`, { cancellationReason: 'Changed my mind' });
      loadRequests();
    } catch (err) {
      setError(err.response?.data?.message || 'Cancel failed');
    }
  };

  const confirmWork = async (id, confirmation, reason = '') => {
    try {
      await api.put(`/requests/${id}/confirm`, { confirmation, disputeReason: reason });
      setError('');
      loadRequests();
    } catch (err) {
      setError(err.response?.data?.message || 'Confirmation failed');
    }
  };

  const disputeWork = (id) => {
    const reason = prompt('What went wrong?');
    if (reason === null) return;
    confirmWork(id, 'disputed', reason);
  };

  const updateReviewForm = (id, field, value) => {
    setReviewForms({
      ...reviewForms,
      [id]: { ...reviewForms[id], [field]: value }
    });
  };

  const submitReview = async (id) => {
    const form = reviewForms[id] || {};
    if (!form.rating) {
      setError('Please select a rating');
      return;
    }
    try {
      await api.post('/reviews', {
        requestId: id,
        rating: Number(form.rating),
        comment: form.comment || ''
      });
      setError('');
      loadRequests();
    } catch (err) {
      setError(err.response?.data?.message || 'Review submission failed');
    }
  };

  const phoneLine = (r) => {
    if (!['accepted', 'completed'].includes(r.status)) {
      return <span>Provider phone: shared after the provider accepts</span>;
    }
    const phone = r.provider?.user?.phone;
    return phone
      ? <span>Provider phone: <a href={`tel:${phone}`}>{phone}</a></span>
      : <span>Provider phone: not provided yet</span>;
  };

  return (
    <div>
      <h1>My jobs</h1>
      <p className="page-lead">Requests you have sent to providers.</p>
      <PhoneNotice />
      {error && <p style={{ color: 'red' }}>{error}</p>}
      {loading && <p className="meta">Loading...</p>}
      {!loading && requests.length === 0 && !error && (
        <div className="empty-state">You have not booked anyone yet. Browse providers to send a request.</div>
      )}

      <ul>
        {requests.map((r) => (
          <li key={r._id}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap' }}>
              <strong>{r.provider?.businessName}</strong>
              <span>
                <StatusPill status={r.status} />{' '}
                {r.status === 'completed' && r.customerConfirmation !== 'pending' && (
                  <StatusPill status={r.customerConfirmation} />
                )}
              </span>
            </div>
            <p className="meta" style={{ marginBottom: '0.4rem' }}>
              {new Date(r.createdAt).toLocaleDateString()} · {r.location}
            </p>
            <p style={{ margin: '0 0 0.4rem' }}>{r.description}</p>
            {!['rejected', 'cancelled'].includes(r.status) && (
              <p className="meta" style={{ margin: '0 0 0.6rem' }}>{phoneLine(r)}</p>
            )}

            {['pending', 'accepted'].includes(r.status) && (
              <button className="btn-danger" onClick={() => cancelRequest(r._id)}>Cancel request</button>
            )}

            {r.status === 'completed' && (
              <div>
                {r.completionPhotoUrl && (
                  <div>
                    <p className="meta">Provider's completion photo:</p>
                    <img
                      src={`${r.completionPhotoUrl}`}
                      alt="Completion proof"
                      style={{ maxWidth: '220px', borderRadius: '10px', border: '1px solid var(--border)' }}
                    />
                  </div>
                )}

                {r.customerConfirmation === 'pending' && (
                  <div style={{ marginTop: '0.75rem' }}>
                    <p style={{ margin: '0 0 0.5rem' }}>Did the provider actually complete this work?</p>
                    <button className="btn-success" onClick={() => confirmWork(r._id, 'confirmed')}>Yes, it's done</button>
                    <button className="btn-danger" onClick={() => disputeWork(r._id)}>No, dispute this</button>
                  </div>
                )}

                {r.customerConfirmation === 'confirmed' && !r.reviewed && (
                  <div style={{ marginTop: '0.75rem', display: 'grid', gap: '0.6rem' }}>
                    <p style={{ margin: 0 }}>Work confirmed. Leave a review:</p>
                    <select onChange={(e) => updateReviewForm(r._id, 'rating', e.target.value)} defaultValue="">
                      <option value="" disabled>Rating</option>
                      <option value="1">1 star</option>
                      <option value="2">2 stars</option>
                      <option value="3">3 stars</option>
                      <option value="4">4 stars</option>
                      <option value="5">5 stars</option>
                    </select>
                    <input
                      placeholder="Optional comment"
                      onChange={(e) => updateReviewForm(r._id, 'comment', e.target.value)}
                    />
                    <div>
                      <button onClick={() => submitReview(r._id)}>Submit review</button>
                    </div>
                  </div>
                )}

                {r.customerConfirmation === 'confirmed' && r.reviewed && (
                  <p className="meta" style={{ marginTop: '0.75rem' }}>You confirmed and reviewed this request. Thank you!</p>
                )}

                {r.customerConfirmation === 'disputed' && (
                  <p className="meta" style={{ marginTop: '0.75rem' }}>
                    You disputed this: {r.disputeReason || 'no reason given'}
                  </p>
                )}
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

export default MyRequests;