import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import api from '../api/axios';
import ProviderCard, { averageRating } from '../components/ProviderCard';

function Providers() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [categories, setCategories] = useState([]);
  const [providers, setProviders] = useState([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState(searchParams.get('q') || '');
  const [city, setCity] = useState(searchParams.get('city') || '');
  const [sort, setSort] = useState('rating');
  const selectedCategory = searchParams.get('category') || '';

  useEffect(() => {
    api.get('/categories').then((res) => setCategories(res.data.categories || []));
  }, []);

  useEffect(() => {
    setSearch(searchParams.get('q') || '');
    setCity(searchParams.get('city') || '');
  }, [searchParams]);

  useEffect(() => {
    setLoading(true);
    api.get('/providers/public', { params: { category: selectedCategory || undefined } })
      .then((res) => setProviders(res.data.providers || []))
      .finally(() => setLoading(false));
  }, [selectedCategory]);

  const cities = useMemo(
    () => [...new Set(providers.map((p) => p.location?.city).filter(Boolean))].sort(),
    [providers]
  );

  const visible = useMemo(() => {
    const term = search.trim().toLowerCase();
    return providers
      .filter((p) => !city || p.location?.city === city)
      .filter((p) => !term || p.businessName.toLowerCase().includes(term) || p.category?.name?.toLowerCase().includes(term))
      .sort((a, b) =>
        sort === 'experience'
          ? (b.experienceYears || 0) - (a.experienceYears || 0)
          : averageRating(b) - averageRating(a)
      );
  }, [providers, search, city, sort]);

  const setCategory = (id) => {
    const next = new URLSearchParams(searchParams);
    if (id) next.set('category', id);
    else next.delete('category');
    setSearchParams(next);
  };

  return (
    <div>
      <header className="page-header">
        <div>
          <h1>Find a provider</h1>
          <p className="page-lead">Trusted, admin-verified professionals near you.</p>
        </div>
      </header>

      <div className="filters">
        <input
          placeholder="Search by name or trade"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select value={selectedCategory} onChange={(e) => setCategory(e.target.value)}>
          <option value="">All categories</option>
          {categories.map((cat) => (
            <option key={cat._id} value={cat._id}>{cat.name}</option>
          ))}
        </select>
        <select value={city} onChange={(e) => setCity(e.target.value)}>
          <option value="">All cities</option>
          {cities.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
        <select value={sort} onChange={(e) => setSort(e.target.value)}>
          <option value="rating">Top rated</option>
          <option value="experience">Most experienced</option>
        </select>
      </div>

      <div className="chip-row">
        <button type="button" className={`chip ${!selectedCategory ? 'active' : ''}`} onClick={() => setCategory('')}>
          All
        </button>
        {categories.map((cat) => (
          <button
            key={cat._id}
            type="button"
            className={`chip ${selectedCategory === cat._id ? 'active' : ''}`}
            onClick={() => setCategory(cat._id)}
          >
            {cat.name}
          </button>
        ))}
      </div>

      {loading && <p className="meta">Loading providers...</p>}
      {!loading && visible.length === 0 && (
        <div className="empty-state">No providers match those filters. Try another city or category.</div>
      )}

      <ul className="provider-grid">
        {visible.map((p) => (
          <li key={p._id}><ProviderCard provider={p} /></li>
        ))}
      </ul>
    </div>
  );
}

export default Providers;
