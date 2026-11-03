import { Link } from 'react-router-dom';

export const averageRating = (p) => (p.reviewCount > 0 ? p.ratingSum / p.reviewCount : 0);

export function initials(name = '') {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');
}

function ProviderCard({ provider }) {
  const paused = provider.acceptingRequests === false;
  const avg = averageRating(provider);

  return (
    <article className="provider-card">
      {provider.photoUrl ? (
        <img className="provider-photo" src={provider.photoUrl} alt="" />
      ) : (
        <div className="provider-photo-fallback">{initials(provider.businessName)}</div>
      )}
      <div className="provider-card-body">
        {provider.category?.name && <span className="badge">{provider.category.name}</span>}
        <h3>
          <Link to={`/providers/${provider._id}`}>{provider.businessName}</Link>
        </h3>
        <p className="meta">
          {provider.location?.city || 'Local'}
          {' · '}
          {provider.experienceYears || 0} yrs
          {' · '}
          {provider.reviewCount > 0 ? `${avg.toFixed(1)} (${provider.reviewCount})` : 'New'}
        </p>
        <div className="provider-card-actions">
          <Link to={`/providers/${provider._id}`} className="btn-link btn-secondary">
            View profile
          </Link>
          {paused ? (
            <span className="badge badge-paused">Not accepting requests</span>
          ) : (
            <Link to={`/request/${provider._id}`} className="btn-link">
              Book
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}

export default ProviderCard;
