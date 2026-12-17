import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios';
import StatusPill from '../components/StatusPill';
import RequestTimeline from '../components/RequestTimeline';
import PhoneNotice from '../components/PhoneNotice';
import EmptyState from '../components/EmptyState';
import { ConfirmDialog, Modal } from '../components/Modal';
import { ListSkeleton } from '../components/Skeletons';
import { useToast } from '../context/toast';
import useDocumentTitle from '../hooks/useDocumentTitle';

function MyRequests() {
  useDocumentTitle('My requests');

  const toast = useToast();
  const [requests, setRequests] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [reviewForms, setReviewForms] = useState({});
  const [cancelId, setCancelId] = useState(null);
  const [disputeId, setDisputeId] = useState(null);
  const [disputeReason, setDisputeReason] = useState('');
  const [disputeError, setDisputeError] = useState('');
  const [busy, setBusy] = useState(false);
  const [reviewBusyId, setReviewBusyId] = useState(null);

  const loadRequests = () => {
    api.get('/requests/customer')
      .then((res) => setRequests(res.data.requests))
      .catch((err) => setError(err.response?.data?.message || 'Failed to load requests'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadRequests();
  }, []);

  const confirmWork = async (id, confirmation, reason = '') => {
    try {
      await api.put(`/requests/${id}/confirm`, { confirmation, disputeReason: reason });
      toast.success(confirmation === 'confirmed' ? 'Work confirmed. Thanks!' : 'Dispute sent to the admin.');
      loadRequests();
      return true;
    } catch (err) {
      toast.error(err.response?.data?.message || 'Confirmation failed');
      return false;
    }
  };

  const cancelRequest = async () => {
    setBusy(true);
    try {
      await api.put(`/requests/${cancelId}/cancel`, { cancellationReason: 'Changed my mind' });
      toast.success('Request cancelled.');
      setCancelId(null);
      loadRequests();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Cancel failed');
    } finally {
      setBusy(false);
    }
  };

  const submitDispute = async () => {
    if (!disputeReason.trim()) {
      setDisputeError('Please describe what went wrong before sending.');
      return;
    }
    setBusy(true);
    const ok = await confirmWork(disputeId, 'disputed', disputeReason.trim());
    setBusy(false);
    if (ok) {
      setDisputeId(null);
      setDisputeReason('');
    }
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
      setError('Please select a rating before submitting your review.');
      return;
    }
    setError('');
    setReviewBusyId(id);
    try {
      await api.post('/reviews', {
        requestId: id,
        rating: Number(form.rating),
        comment: form.comment || ''
      });
      toast.success('Review posted. Thank you!');
      loadRequests();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Review submission failed');
    } finally {
      setReviewBusyId(null);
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
      <h1>My requests</h1>
      <p className="page-lead">Requests you have sent to providers.</p>
      <PhoneNotice />
      {error && <p className="alert alert-error" role="alert">{error}</p>}

      {loading && <ListSkeleton rows={3} />}

      {!loading && requests.length === 0 && !error && (
        <EmptyState
          icon="✉"
          title="No requests yet"
          actions={<Link to="/providers" className="btn-link">Browse providers</Link>}
        >
          When you send a request to a provider, it will show up here with its status.
        </EmptyState>
      )}

      <ul>
        {requests.map((r) => (
          <li key={r._id}>
            <div className="request-head">
              <strong>{r.provider?.businessName}</strong>
              <span className="request-pills">
                <StatusPill status={r.status} />
                {r.status === 'completed' && r.customerConfirmation !== 'pending' && (
                  <StatusPill status={r.customerConfirmation} />
                )}
              </span>
            </div>
            <RequestTimeline status={r.status} confirmation={r.customerConfirmation} />
            <p className="meta request-meta">
              {new Date(r.createdAt).toLocaleDateString()} · {r.location}
            </p>
            <p className="request-line">{r.description}</p>
            {!['rejected', 'cancelled'].includes(r.status) && (
              <p className="meta request-line">{phoneLine(r)}</p>
            )}

            {['pending', 'accepted'].includes(r.status) && (
              <div className="request-actions">
                <button className="btn-danger" onClick={() => setCancelId(r._id)}>Cancel request</button>
              </div>
            )}

            {r.status === 'completed' && (
              <div className="request-outcome">
                {r.completionPhotoUrl && (
                  <div>
                    <p className="meta">Provider&apos;s completion photo:</p>
                    <img className="request-proof" src={r.completionPhotoUrl} alt="Completion proof" />
                  </div>
                )}

                {r.customerConfirmation === 'pending' && (
                  <div className="request-outcome-actions">
                    <p className="request-line">Did the provider actually complete this work?</p>
                    <button className="btn-success" onClick={() => confirmWork(r._id, 'confirmed')}>
                      Yes, it&apos;s done
                    </button>
                    <button className="btn-danger" onClick={() => setDisputeId(r._id)}>No, dispute this</button>
                  </div>
                )}

                {r.customerConfirmation === 'confirmed' && !r.reviewed && (
                  <div className="review-form">
                    <p className="request-line">Work confirmed. Leave a review:</p>
                    <label className="field">
                      Rating
                      <select onChange={(e) => updateReviewForm(r._id, 'rating', e.target.value)} defaultValue="">
                        <option value="" disabled>Choose a rating</option>
                        <option value="1">1 star</option>
                        <option value="2">2 stars</option>
                        <option value="3">3 stars</option>
                        <option value="4">4 stars</option>
                        <option value="5">5 stars</option>
                      </select>
                    </label>
                    <label className="field">
                      Comment <span className="optional">(optional)</span>
                      <input
                        placeholder="How did it go?"
                        onChange={(e) => updateReviewForm(r._id, 'comment', e.target.value)}
                      />
                    </label>
                    <button onClick={() => submitReview(r._id)} disabled={reviewBusyId === r._id}>
                      {reviewBusyId === r._id ? 'Saving…' : 'Submit review'}
                    </button>
                  </div>
                )}

                {r.customerConfirmation === 'confirmed' && r.reviewed && (
                  <p className="meta">You confirmed and reviewed this request. Thank you!</p>
                )}

                {r.customerConfirmation === 'disputed' && (
                  <div className="dispute-notes">
                    <p className="meta">
                      You disputed this: {r.disputeReason || 'no reason given'}
                    </p>
                    {r.resolvedAt ? (
                      <div className="resolution-note">
                        <span className="pill pill-resolved">Resolved</span>
                        <p className="request-line">{r.resolutionNote}</p>
                        <p className="meta">
                          Resolved by an admin on {new Date(r.resolvedAt).toLocaleDateString()}
                        </p>
                      </div>
                    ) : (
                      <p className="meta">An admin is reviewing this dispute.</p>
                    )}
                  </div>
                )}
              </div>
            )}
          </li>
        ))}
      </ul>

      <ConfirmDialog
        open={cancelId !== null}
        title="Cancel this request?"
        message="The provider will stop working on it. This cannot be undone."
        confirmLabel="Cancel request"
        cancelLabel="Keep request"
        busy={busy}
        onCancel={() => setCancelId(null)}
        onConfirm={cancelRequest}
      />

      <Modal
        open={disputeId !== null}
        title="Report a problem"
        description="Tell the admin what went wrong. Your provider will see that the job was disputed."
        onClose={() => {
          if (!busy) setDisputeId(null);
        }}
        footer={
          <>
            <button
              type="button"
              className="btn-link btn-secondary"
              onClick={() => setDisputeId(null)}
              disabled={busy}
            >
              Never mind
            </button>
            <button type="button" className="btn-danger" onClick={submitDispute} disabled={busy}>
              {busy ? 'Sending…' : 'Submit dispute'}
            </button>
          </>
        }
      >
        <label className="field">
          What went wrong? <span className="optional">(required)</span>
          <textarea
            data-autofocus
            value={disputeReason}
            onChange={(e) => {
              setDisputeReason(e.target.value);
              if (disputeError) setDisputeError('');
            }}
            placeholder="e.g. The tap still leaks after the visit"
            aria-invalid={Boolean(disputeError)}
            aria-describedby={disputeError ? 'dispute-error' : undefined}
          />
        </label>
        {disputeError && (
          <p className="field-error" id="dispute-error" role="alert">{disputeError}</p>
        )}
      </Modal>
    </div>
  );
}

export default MyRequests;
