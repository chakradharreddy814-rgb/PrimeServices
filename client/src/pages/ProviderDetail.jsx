import { Link, useParams } from 'react-router-dom';
import { useEffect, useState } from 'react';
import api from '../api/axios';
import { initials } from '../utils/provider';
import EmptyState from '../components/EmptyState';
import Modal from '../components/Modal';
import FavoriteButton from '../components/FavoriteButton';
import { useAuth } from '../context/auth';
import { useToast } from '../context/toast';
import useDocumentTitle from '../hooks/useDocumentTitle';

const REPORT_REASONS = [
  { value: 'fake-profile', label: 'Fake or misleading profile' },
  { value: 'unprofessional', label: 'Unprofessional behaviour' },
  { value: 'no-show', label: 'Did not show up' },
  { value: 'other', label: 'Something else' }
];

function ProviderDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const toast = useToast();

  const [provider, setProvider] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [error, setError] = useState('');
  const [lightbox, setLightbox] = useState(null);

  // Providers only see the reply form on their own profile.
  const [myProviderId, setMyProviderId] = useState(null);
  const [ownerId, setOwnerId] = useState(user?.id || null);
  const [replyingId, setReplyingId] = useState(null);
  const [replyText, setReplyText] = useState('');
  const [replyBusy, setReplyBusy] = useState(false);
  const [replyError, setReplyError] = useState('');

  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState('');
  const [reportNote, setReportNote] = useState('');
  const [reportError, setReportError] = useState('');
  const [reportBusy, setReportBusy] = useState(false);
  const [reportSent, setReportSent] = useState('');

  useDocumentTitle(provider?.businessName || 'Provider profile');

  useEffect(() => {
    Promise.all([
      api.get(`/providers/${id}`),
      api.get(`/reviews/provider/${id}`)
    ])
      .then(([providerRes, reviewsRes]) => {
        setProvider(providerRes.data.provider);
        setReviews(reviewsRes.data.reviews);
      })
      .catch((err) => setError(err.response?.data?.message || 'Could not load this provider'));
  }, [id]);

  // Signing out or switching account clears the "my profile" flag during render.
  if ((user?.id || null) !== ownerId) {
    setOwnerId(user?.id || null);
    setMyProviderId(null);
  }

  useEffect(() => {
    if (user?.role !== 'provider') return undefined;
    let alive = true;
    api.get('/providers/me')
      .then((res) => {
        if (alive) setMyProviderId(String(res.data.provider._id));
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [user]);

  const gallery = provider?.gallery || [];
  const isMyProfile = Boolean(myProviderId) && myProviderId === String(id);

  // Arrow keys move through the gallery while the lightbox is open.
  useEffect(() => {
    if (lightbox === null || gallery.length < 2) return undefined;
    const onKeyDown = (event) => {
      if (event.key === 'ArrowRight') setLightbox((i) => (i + 1) % gallery.length);
      if (event.key === 'ArrowLeft') setLightbox((i) => (i - 1 + gallery.length) % gallery.length);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [lightbox, gallery.length]);

  const startReply = (review) => {
    setReplyingId(review._id);
    setReplyText(review.reply || '');
    setReplyError('');
  };

  const cancelReply = () => {
    setReplyingId(null);
    setReplyText('');
    setReplyError('');
  };

  const submitReply = async (reviewId) => {
    if (!replyText.trim()) {
      setReplyError('Write a reply before saving.');
      return;
    }
    setReplyBusy(true);
    setReplyError('');
    try {
      const res = await api.put(`/reviews/${reviewId}/reply`, { reply: replyText.trim() });
      setReviews((prev) =>
        prev.map((r) =>
          r._id === reviewId
            ? { ...r, reply: res.data.review.reply, repliedAt: res.data.review.repliedAt }
            : r
        )
      );
      cancelReply();
      toast.success('Reply published.');
    } catch (err) {
      setReplyError(
        err.response?.data?.errors?.[0]?.msg ||
          err.response?.data?.message ||
          'Could not save your reply'
      );
    } finally {
      setReplyBusy(false);
    }
  };

  const submitReport = async () => {
    if (!reportReason) {
      setReportError('Choose a reason for the report.');
      return;
    }
    setReportBusy(true);
    setReportError('');
    try {
      await api.post('/reports', {
        provider: id,
        reason: reportReason,
        note: reportNote.trim()
      });
      setReportOpen(false);
      setReportReason('');
      setReportNote('');
      setReportSent('Report sent. An admin will review it.');
      toast.success('Report sent to the admin.');
    } catch (err) {
      setReportError(
        err.response?.data?.errors?.[0]?.msg ||
          err.response?.data?.message ||
          'Could not send that report'
      );
    } finally {
      setReportBusy(false);
    }
  };

  if (error) {
    return (
      <div>
        <h1>Provider</h1>
        <p className="alert alert-error" role="alert">{error}</p>
        <Link to="/providers" className="btn-link btn-secondary">Back to providers</Link>
      </div>
    );
  }

  if (!provider) {
    return (
      <div aria-busy="true">
        <div className="detail-head">
          <div className="skeleton detail-avatar" />
          <div className="skeleton-lines">
            <div className="skeleton skeleton-line short" />
            <div className="skeleton skeleton-line shorter" />
            <div className="skeleton skeleton-line" />
          </div>
        </div>
        <p className="meta">Loading profile…</p>
      </div>
    );
  }

  const average = provider.reviewCount > 0
    ? (provider.ratingSum / provider.reviewCount).toFixed(1)
    : null;
  const paused = provider.acceptingRequests === false;
  const verified = provider.status === 'approved';

  return (
    <div>
      <header className="detail-head">
        {provider.photoUrl ? (
          <img
            className="detail-avatar"
            src={provider.photoUrl}
            alt={`${provider.businessName} profile photo`}
          />
        ) : (
          <div className="detail-avatar detail-avatar-fallback" aria-hidden="true">
            {initials(provider.businessName)}
          </div>
        )}

        <div className="detail-body">
          <div className="detail-title">
            <h1>{provider.businessName}</h1>
            {verified && (
              <span className="badge badge-verified">
                <span aria-hidden="true">✓</span> Verified
              </span>
            )}
            <FavoriteButton
              providerId={provider._id}
              providerName={provider.businessName}
              className="detail-favorite"
            />
          </div>

          <div className="detail-facts">
            {provider.category?.name && <span className="badge">{provider.category.name}</span>}
            <span>{provider.location?.city || 'Local'}</span>
            <span>{provider.experienceYears || 0} yrs experience</span>
            {average ? (
              <span className="rating">
                <span className="rating-star" aria-hidden="true">★</span>
                <strong>{average}</strong>
                <span className="rating-count">({provider.reviewCount} review{provider.reviewCount === 1 ? '' : 's'})</span>
              </span>
            ) : (
              <span className="rating-new">New on PrimeServices</span>
            )}
          </div>

          <div className="detail-actions">
            {paused ? (
              <span className="badge badge-paused">Not accepting requests</span>
            ) : (
              <Link to={`/request/${provider._id}`} className="btn-link">Request this provider</Link>
            )}
            <Link to="/providers" className="btn-link btn-secondary">Back to all providers</Link>
            {user?.role === 'customer' && (
              <button
                type="button"
                className="btn-link btn-danger-quiet"
                onClick={() => {
                  setReportOpen(true);
                  setReportError('');
                }}
              >
                Report provider
              </button>
            )}
          </div>

          {reportSent && <p className="meta report-sent" role="status">{reportSent}</p>}
        </div>
      </header>

      {provider.description && (
        <section>
          <h2>About</h2>
          <p>{provider.description}</p>
        </section>
      )}

      {gallery.length > 0 && (
        <section>
          <h2>Past work</h2>
          <ul className="gallery-grid">
            {gallery.map((photo, index) => (
              <li key={photo._id || photo.url}>
                <button
                  type="button"
                  className="gallery-shot"
                  onClick={() => setLightbox(index)}
                  aria-label={`Open work photo ${index + 1} of ${gallery.length}`}
                >
                  <img
                    src={photo.url}
                    alt={`Work photo ${index + 1} by ${provider.businessName}`}
                    loading="lazy"
                  />
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section>
        <h2>Reviews</h2>
        {reviews.length === 0 ? (
          <EmptyState
            icon="★"
            title="No reviews yet"
            actions={<Link to="/providers" className="btn-link">Browse other providers</Link>}
          >
            Reviews appear here after a customer confirms completed work.
          </EmptyState>
        ) : (
          <ul className="review-list">
            {reviews.map((r) => (
              <li key={r._id} className="review-item">
                <div className="review-head">
                  <strong>{r.customer?.name || 'Customer'}</strong>{' '}
                  <span className="review-stars" aria-label={`${r.rating} out of 5 stars`}>
                    {'★'.repeat(r.rating)}{'☆'.repeat(5 - r.rating)}
                  </span>
                </div>
                {r.comment && <p className="request-line">{r.comment}</p>}

                {r.reply && (
                  <div className="review-reply">
                    <strong>Reply from {provider.businessName}</strong>
                    <p>{r.reply}</p>
                    {r.repliedAt && (
                      <span className="meta">{new Date(r.repliedAt).toLocaleDateString()}</span>
                    )}
                  </div>
                )}

                {isMyProfile && (
                  replyingId === r._id ? (
                    <div className="reply-form">
                      {replyError && <p className="field-error" role="alert">{replyError}</p>}
                      <label className="field">
                        Your reply <span className="optional">(public, up to 500 characters)</span>
                        <textarea
                          data-autofocus
                          rows={3}
                          maxLength={500}
                          value={replyText}
                          onChange={(event) => {
                            setReplyText(event.target.value);
                            if (replyError) setReplyError('');
                          }}
                          placeholder="Thank the customer or explain how you resolved their concern"
                        />
                      </label>
                      <div className="form-actions">
                        <button
                          type="button"
                          onClick={() => submitReply(r._id)}
                          disabled={replyBusy}
                        >
                          {replyBusy ? 'Saving…' : r.reply ? 'Update reply' : 'Post reply'}
                        </button>
                        <button
                          type="button"
                          className="btn-link btn-secondary"
                          onClick={cancelReply}
                          disabled={replyBusy}
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="review-owner-tools">
                      <button
                        type="button"
                        className="btn-link btn-secondary btn-sm"
                        onClick={() => startReply(r)}
                      >
                        {r.reply ? 'Edit your reply' : 'Reply to this review'}
                      </button>
                    </div>
                  )
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <Modal
        open={lightbox !== null && Boolean(gallery[lightbox])}
        title={gallery[lightbox] ? `Work photo ${lightbox + 1} of ${gallery.length}` : 'Work photo'}
        description={`${provider.businessName} · ${provider.category?.name || 'Local provider'}`}
        onClose={() => setLightbox(null)}
        footer={
          gallery.length > 1 ? (
            <>
              <button
                type="button"
                className="btn-link btn-secondary"
                onClick={() => setLightbox((i) => (i - 1 + gallery.length) % gallery.length)}
              >
                Previous
              </button>
              <button
                type="button"
                className="btn-link btn-secondary"
                onClick={() => setLightbox((i) => (i + 1) % gallery.length)}
              >
                Next
              </button>
            </>
          ) : null
        }
      >
        {gallery[lightbox] && (
          <img
            className="lightbox-img"
            src={gallery[lightbox].url}
            alt={`Work photo ${lightbox + 1} by ${provider.businessName}`}
          />
        )}
      </Modal>

      <Modal
        open={reportOpen}
        title={`Report ${provider.businessName}`}
        description="An admin reviews every report. Only you and the admin can see it."
        onClose={() => {
          if (!reportBusy) setReportOpen(false);
        }}
        footer={
          <>
            <button
              type="button"
              className="btn-link btn-secondary"
              onClick={() => setReportOpen(false)}
              disabled={reportBusy}
            >
              Cancel
            </button>
            <button type="button" className="btn-danger" onClick={submitReport} disabled={reportBusy}>
              {reportBusy ? 'Sending…' : 'Send report'}
            </button>
          </>
        }
      >
        {reportError && <p className="alert alert-error" role="alert">{reportError}</p>}

        <label className="field">
          Reason
          <select
            data-autofocus
            value={reportReason}
            onChange={(event) => {
              setReportReason(event.target.value);
              if (reportError) setReportError('');
            }}
          >
            <option value="">Choose a reason</option>
            {REPORT_REASONS.map((reason) => (
              <option key={reason.value} value={reason.value}>{reason.label}</option>
            ))}
          </select>
        </label>

        <label className="field">
          What happened? <span className="optional">(optional, up to 500 characters)</span>
          <textarea
            rows={4}
            maxLength={500}
            value={reportNote}
            onChange={(event) => setReportNote(event.target.value)}
            placeholder="Add details that help the admin review this"
          />
        </label>
      </Modal>
    </div>
  );
}

export default ProviderDetail;
