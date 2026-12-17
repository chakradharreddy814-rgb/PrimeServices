import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios';
import ProviderCard from '../components/ProviderCard';
import EmptyState from '../components/EmptyState';
import { CardGridSkeleton } from '../components/Skeletons';
import { useFavorites } from '../context/favorites';
import useDocumentTitle from '../hooks/useDocumentTitle';

function Saved() {
  useDocumentTitle('Saved providers');

  const { ids } = useFavorites();
  const [providers, setProviders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/favorites')
      .then((res) => setProviders(res.data.favorites || []))
      .catch((err) => setError(err.response?.data?.message || 'Could not load your saved providers'))
      .finally(() => setLoading(false));
  }, []);

  // Filter by the shared list so unsaving a card removes it straight away.
  const visible = providers.filter((p) => ids.includes(String(p._id)));

  return (
    <div>
      <header className="page-header">
        <div>
          <h1>Saved providers</h1>
          <p className="page-lead">Providers you saved to come back to later.</p>
        </div>
        <Link to="/providers" className="btn-link btn-secondary">Find more providers</Link>
      </header>

      {error && <p className="alert alert-error" role="alert">{error}</p>}

      {loading && <CardGridSkeleton count={3} />}

      {!loading && !error && visible.length === 0 && (
        <EmptyState
          icon="♡"
          title="Nothing saved yet"
          actions={<Link to="/providers" className="btn-link">Browse providers</Link>}
        >
          Tap the heart on a provider card or profile to keep it here. Only approved providers are listed.
        </EmptyState>
      )}

      {visible.length > 0 && (
        <ul className="provider-grid">
          {visible.map((p) => (
            <li key={p._id}><ProviderCard provider={p} /></li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default Saved;
