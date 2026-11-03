import { Link, useParams } from 'react-router-dom';
import { useEffect, useState } from 'react';
import api from '../api/axios';
import { initials } from '../components/ProviderCard';

function ProviderDetail() {
  const { id } = useParams();
  const [provider, setProvider] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [error, setError] = useState('');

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

  if (error) {
    return (
      <div>
        <h1>Provider</h1>
        <p style={{ color: 'red' }}>{error}</p>
        <Link to="/providers" className="btn-link btn-secondary" style={{ marginRight: 0 }}>Back to providers</Link>
      </div>
    );
  }

  if (!provider) {
    return <p className="meta">Loading profile...</p>;
  }

  const average = provider.reviewCount > 0
    ? (provider.ratingSum / provider.reviewCount).toFixed(1)
    : null;
  const paused = provider.acceptingRequests === false;

  return (
    <div>
      <div className="detail-hero">
        {provider.photoUrl ? (
          <img src={provider.photoUrl} alt="" />
        ) : (
          <div className="provider-photo-fallback">{initials(provider.businessName)}</div>
        )}
        <div>
          {provider.category?.name && <span className="badge">{provider.category.name}</span>}
          <h1 style={{ marginTop: '0.5rem' }}>{provider.businessName}</h1>
          <p className="meta">
            {provider.location?.city} · {provider.experienceYears || 0} yrs experience ·{' '}
            {average ? `${average} from ${provider.reviewCount} reviews` : 'No reviews yet'}
          </p>
          {paused ? (
            <span className="badge badge-paused">Not accepting requests right now</span>
          ) : (
            <Link to={`/request/${provider._id}`} className="btn-link">Request this provider</Link>
          )}
        </div>
      </div>

      {provider.description && (
        <section>
          <h2>About</h2>
          <p>{provider.description}</p>
        </section>
      )}

      <section>
        <h2>Reviews</h2>
        {reviews.length === 0 && <div className="empty-state">No reviews yet. Be the first after a completed job.</div>}
        <ul>
          {reviews.map((r) => (
            <li key={r._id}>
              <strong>{r.customer?.name || 'Customer'}</strong>{' '}
              <span style={{ color: '#b45309' }}>{'★'.repeat(r.rating)}{'☆'.repeat(5 - r.rating)}</span>
              {r.comment && <p style={{ marginBottom: 0 }}>{r.comment}</p>}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

export default ProviderDetail;
