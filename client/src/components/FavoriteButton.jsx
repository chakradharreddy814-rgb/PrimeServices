import { useFavorites } from '../context/favorites';

// Icon-only heart. Renders nothing for guests, providers and admins because
// saving providers is a customer feature.
function FavoriteButton({ providerId, providerName = 'provider', className = '' }) {
  const { canSave, isSaved, toggle, busyId } = useFavorites();
  if (!canSave) return null;

  const saved = isSaved(providerId);
  const label = saved
    ? `Remove ${providerName} from your saved providers`
    : `Save ${providerName} to your list`;

  return (
    <button
      type="button"
      className={`favorite-btn${saved ? ' is-saved' : ''}${className ? ` ${className}` : ''}`}
      aria-label={label}
      aria-pressed={saved}
      title={label}
      disabled={busyId === String(providerId)}
      onClick={(event) => {
        event.preventDefault();
        event.stopPropagation();
        toggle(providerId);
      }}
    >
      <span aria-hidden="true">{saved ? '♥' : '♡'}</span>
    </button>
  );
}

export default FavoriteButton;
