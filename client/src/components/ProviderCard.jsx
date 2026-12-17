import { Link } from 'react-router-dom';
import FavoriteButton from './FavoriteButton';
import { averageRating, initials } from '../utils/provider';

function ProviderCard({ provider }) {
  const paused = provider.acceptingRequests === false;
  const avg = averageRating(provider);
  const verified = provider.status === 'approved';

  return (
    <article className="provider-card">
      <div className="provider-card-head">
        {provider.photoUrl ? (
          <img
            className="card-avatar"
            src={provider.photoUrl}
            alt={`${provider.businessName} profile photo`}
            loading="lazy"
          />
        ) : (
          <div className="card-avatar card-avatar-fallback" aria-hidden="true">
            {initials(provider.businessName)}
          </div>
        )}
        <div className="provider-card-title">
          <h3>
            <Link to={`/providers/${provider._id}`}>{provider.businessName}</Link>
          </h3>
          <p className="card-meta">
            {provider.location?.city || 'Local'} · {provider.experienceYears || 0} yrs
          </p>
        </div>
        <FavoriteButton
          providerId={provider._id}
          providerName={provider.businessName}
          className="card-favorite"
        />
      </div>

      <div className="card-badges">
        {provider.category?.name && <span className="badge">{provider.category.name}</span>}
        {verified && (
          <span className="badge badge-verified">
            <span aria-hidden="true">✓</span> Verified
          </span>
        )}
      </div>

      <div className="rating">
        {provider.reviewCount > 0 ? (
          <>
            <span className="rating-star" aria-hidden="true">★</span>
            <strong>{avg.toFixed(1)}</strong>
            <span className="rating-count">
              ({provider.reviewCount} review{provider.reviewCount === 1 ? '' : 's'})
            </span>
          </>
        ) : (
          <span className="rating-new">New</span>
        )}
      </div>

      <div className="provider-card-actions">
        <Link to={`/providers/${provider._id}`} className="btn-link btn-secondary">
          View profile
        </Link>
        {paused ? (
          <span className="badge badge-paused">Not accepting requests</span>
        ) : (
          <Link to={`/request/${provider._id}`} className="btn-link">
            Request
          </Link>
        )}
      </div>
    </article>
  );
}

export default ProviderCard;
