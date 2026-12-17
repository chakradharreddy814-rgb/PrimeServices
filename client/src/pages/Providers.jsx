import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import api from '../api/axios';
import ProviderCard from '../components/ProviderCard';
import EmptyState from '../components/EmptyState';
import { CardGridSkeleton } from '../components/Skeletons';
import useDocumentTitle from '../hooks/useDocumentTitle';

const PAGE_SIZE = 12;
const SKELETONS = 6;
const DEFAULT_SORT = 'rating';

function Providers() {
  useDocumentTitle('Find a provider');

  const [searchParams, setSearchParams] = useSearchParams();
  const [categories, setCategories] = useState([]);
  const [cityOptions, setCityOptions] = useState([]);
  const [providers, setProviders] = useState([]);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Every filter lives in the URL so a filtered view can be shared or refreshed.
  const search = searchParams.get('q') || '';
  const city = searchParams.get('city') || '';
  const sort = searchParams.get('sort') || DEFAULT_SORT;
  const selectedCategory = searchParams.get('category') || '';
  const page = Math.max(1, Number(searchParams.get('page')) || 1);

  const [term, setTerm] = useState(search);
  const [syncedSearch, setSyncedSearch] = useState(search);

  // Keep the box in sync when the URL changes from elsewhere (e.g. a shared link).
  if (search !== syncedSearch) {
    setSyncedSearch(search);
    setTerm(search);
  }

  const updateParams = useCallback(
    (patch) => {
      setLoading(true);
      setProviders([]);
      setSearchParams((prev) => {
        const next = new URLSearchParams(prev);
        Object.entries(patch).forEach(([key, value]) => {
          if (value) next.set(key, value);
          else next.delete(key);
        });
        if (!('page' in patch)) next.delete('page');
        return next;
      }, { replace: true });
    },
    [setSearchParams]
  );

  useEffect(() => {
    api.get('/categories').then((res) => setCategories(res.data.categories || [])).catch(() => {});
    // A wide window (the API caps at 60) so the city menu is not limited to page 1.
    api.get('/providers/public', { params: { limit: 60 } })
      .then((res) => {
        const cities = [...new Set((res.data.providers || []).map((p) => p.location?.city).filter(Boolean))].sort();
        setCityOptions(cities);
      })
      .catch(() => {});
  }, []);

  // Debounce typing into the URL so we do not refetch on every keystroke.
  useEffect(() => {
    if (term === search) return undefined;
    const timer = setTimeout(() => updateParams({ q: term }), 350);
    return () => clearTimeout(timer);
  }, [term, search, updateParams]);

  useEffect(() => {
    let cancelled = false;
    api
      .get('/providers/public', {
        params: {
          q: search || undefined,
          city: city || undefined,
          category: selectedCategory || undefined,
          sort,
          page,
          limit: PAGE_SIZE
        }
      })
      .then((res) => {
        if (cancelled) return;
        const list = res.data.providers || [];
        setProviders((prev) => (page > 1 ? [...prev, ...list] : list));
        setTotal(res.data.total || 0);
        setPages(res.data.pages || 1);
        setError('');
      })
      .catch(() => {
        if (!cancelled) {
          setProviders([]);
          setError('We could not load providers just now. Please try again.');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [search, city, selectedCategory, sort, page]);

  const loadMore = () => {
    setLoading(true);
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.set('page', String(page + 1));
      return next;
    });
  };

  const setCategory = (id) => updateParams({ category: id });

  const clearFilters = () => {
    setTerm('');
    updateParams({ q: '', city: '', category: '', sort: '' });
  };

  const hasFilters = Boolean(search || city || selectedCategory || sort !== DEFAULT_SORT);
  const shown = providers.length;

  let countLabel = `${total} provider${total === 1 ? '' : 's'} found`;
  if (loading && shown === 0) countLabel = 'Searching…';
  else if (shown > 0 && shown < total) countLabel += ` · showing ${shown}`;

  return (
    <div>
      <header className="page-header">
        <div>
          <h1>Find a provider</h1>
          <p className="page-lead">Trusted, admin-verified professionals near you.</p>
        </div>
      </header>

      <div className="filters">
        <label className="sr-only" htmlFor="provider-search">Search providers</label>
        <input
          id="provider-search"
          placeholder="Search by name, trade or city"
          value={term}
          onChange={(e) => setTerm(e.target.value)}
        />
        <label className="sr-only" htmlFor="provider-city">City</label>
        <select
          id="provider-city"
          value={city}
          onChange={(e) => updateParams({ city: e.target.value })}
        >
          <option value="">All cities</option>
          {cityOptions.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
        <label className="sr-only" htmlFor="provider-sort">Sort by</label>
        <select id="provider-sort" value={sort} onChange={(e) => updateParams({ sort: e.target.value })}>
          <option value="rating">Top rated</option>
          <option value="experience">Most experienced</option>
          <option value="newest">Newest</option>
        </select>
      </div>

      <div className="chip-row">
        <button
          type="button"
          className={`chip ${!selectedCategory ? 'active' : ''}`}
          aria-pressed={!selectedCategory}
          onClick={() => setCategory('')}
        >
          All
        </button>
        {categories.map((cat) => (
          <button
            key={cat._id}
            type="button"
            className={`chip ${selectedCategory === cat._id ? 'active' : ''}`}
            aria-pressed={selectedCategory === cat._id}
            onClick={() => setCategory(cat._id)}
          >
            {cat.name}
          </button>
        ))}
      </div>

      <div className="filter-bar">
        <p className="result-count" aria-live="polite">{countLabel}</p>
        {hasFilters && (
          <button type="button" className="clear-filters" onClick={clearFilters}>
            Clear filters
          </button>
        )}
      </div>

      {error && <p className="alert alert-error" role="alert">{error}</p>}

      {loading && shown === 0 && <CardGridSkeleton count={SKELETONS} />}

      {!loading && shown === 0 && !error && (
        <EmptyState
          icon="⌕"
          title="No providers match your filters"
          actions={
            <button type="button" className="btn-link" onClick={clearFilters}>
              Clear filters
            </button>
          }
        >
          Try a different city, category or search term — or check back soon.
        </EmptyState>
      )}

      <ul className="provider-grid">
        {providers.map((p) => (
          <li key={p._id}><ProviderCard provider={p} /></li>
        ))}
      </ul>

      {page < pages && (
        <div className="load-more">
          <button type="button" className="btn-link btn-secondary" onClick={loadMore} disabled={loading}>
            {loading ? 'Loading…' : 'Load more providers'}
          </button>
        </div>
      )}
    </div>
  );
}

export default Providers;
