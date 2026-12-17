import { useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import api from '../api/axios';
import ProviderCard from '../components/ProviderCard';
import EmptyState from '../components/EmptyState';
import { CardGridSkeleton } from '../components/Skeletons';
import { useAuth } from '../context/auth';
import useDocumentTitle from '../hooks/useDocumentTitle';
import { averageRating } from '../utils/provider';

const STEPS = [
  {
    title: 'Choose a provider',
    text: 'Pick a trade and city, then compare verified profiles, ratings and experience.'
  },
  {
    title: 'Send a request',
    text: 'Describe the job with your location and preferred time. The provider accepts if they can take it.'
  },
  {
    title: 'Confirm the work',
    text: 'Phones are shared once the request is accepted. Confirm the finished job and leave a review.'
  }
];

const TRUST = [
  {
    icon: '✓',
    title: 'Admin-verified providers',
    text: 'Every professional is checked by an admin before their profile appears in search.'
  },
  {
    icon: '◉',
    title: 'Photo proof of completed work',
    text: 'Providers attach a photo when they mark a job done, so you can see what was actually done.'
  },
  {
    icon: '★',
    title: 'Reviews only after you confirm',
    text: 'Nobody can leave a review until you confirm the work was completed.'
  }
];

function Home() {
  useDocumentTitle('Find trusted local help');

  const navigate = useNavigate();
  const { user } = useAuth();
  const [categories, setCategories] = useState([]);
  const [providers, setProviders] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState('');
  const [city, setCity] = useState('');

  // Signed-in visitors go straight to the searchable list instead of the pitch.
  useEffect(() => {
    if (user) return undefined;
    api.get('/categories').then((res) => setCategories(res.data.categories || [])).catch(() => {});
    // The public list is paged (12 by default); the landing page asks for a
    // wider window so the stats and the top-rated rail are meaningful.
    api.get('/providers/public', { params: { limit: 60 } })
      .then((res) => {
        setProviders(res.data.providers || []);
        setTotal(res.data.total ?? (res.data.providers || []).length);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
    return undefined;
  }, [user]);

  const cities = useMemo(
    () => [...new Set(providers.map((p) => p.location?.city).filter(Boolean))].sort(),
    [providers]
  );

  const featured = useMemo(
    () => [...providers].sort((a, b) => averageRating(b) - averageRating(a)).slice(0, 6),
    [providers]
  );

  const stats = useMemo(() => {
    const rated = providers.filter((p) => p.reviewCount > 0);
    return {
      count: total,
      cities: cities.length,
      avg: rated.length ? rated.reduce((sum, p) => sum + averageRating(p), 0) / rated.length : 0
    };
  }, [providers, cities, total]);

  if (user) {
    return <Navigate to="/providers" replace />;
  }

  const search = (event) => {
    event.preventDefault();
    const params = new URLSearchParams();
    if (q.trim()) params.set('q', q.trim());
    if (city) params.set('city', city);
    navigate(`/providers${params.toString() ? `?${params}` : ''}`);
  };

  return (
    <div className="home">
      <section className="hero">
        <div className="hero-inner">
          <h1>Find trusted local help in minutes</h1>
          <p>
            Book admin-verified plumbers, electricians, cleaners, and more. Pay the provider
            directly once the work is done.
          </p>

          <div className="hero-actions">
            <Link to="/providers" className="btn-link">Find a provider</Link>
            <Link to="/become-provider" className="btn-link btn-secondary">Become a provider</Link>
          </div>

          <form className="hero-search" onSubmit={search}>
            <label className="sr-only" htmlFor="hero-q">Service or provider name</label>
            <input
              id="hero-q"
              placeholder="What do you need?"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
            <label className="sr-only" htmlFor="hero-city">City</label>
            <select id="hero-city" value={city} onChange={(e) => setCity(e.target.value)}>
              <option value="">All cities</option>
              {cities.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
            <button type="submit">Search</button>
          </form>

          {stats.count > 0 && (
            <div className="hero-stats">
              <span><strong>{stats.count}</strong> verified providers</span>
              <span><strong>{stats.cities}</strong> cities covered</span>
              {stats.avg > 0 && <span><strong>{stats.avg.toFixed(1)}★</strong> average rating</span>}
            </div>
          )}
        </div>
      </section>

      <section className="home-section">
        <h2>Browse by category</h2>
        <p className="page-lead">Pick a trade and see who is available near you.</p>
        {categories.length === 0 ? (
          <EmptyState
            icon="✦"
            title="Categories are loading"
            actions={<Link to="/providers" className="btn-link">See all providers</Link>}
          >
            You can still browse every provider while the list loads.
          </EmptyState>
        ) : (
          <ul className="category-grid">
            {categories.map((cat) => (
              <li key={cat._id}>
                <Link className="category-card" to={`/providers?category=${cat._id}`}>
                  <span className="category-name">{cat.name}</span>
                  <span className="category-go" aria-hidden="true">→</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="home-section" id="how-it-works">
        <h2>How it works</h2>
        <p className="page-lead">Three steps from “my tap is leaking” to a finished job.</p>
        <ol className="steps">
          {STEPS.map((step, index) => (
            <li className="step" key={step.title}>
              <div className="step-num" aria-hidden="true">{index + 1}</div>
              <strong>{step.title}</strong>
              <p className="meta">{step.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="home-section">
        <h2>Why people trust PrimeServices</h2>
        <ul className="trust-grid">
          {TRUST.map((item) => (
            <li className="trust-item" key={item.title}>
              <span className="trust-icon" aria-hidden="true">{item.icon}</span>
              <div>
                <strong>{item.title}</strong>
                <p className="meta">{item.text}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="home-section">
        <h2>Top providers</h2>
        <p className="page-lead">Highly rated professionals currently on PrimeServices.</p>
        {loading ? (
          <CardGridSkeleton count={3} />
        ) : featured.length === 0 ? (
          <EmptyState
            icon="✦"
            title="No providers are listed yet"
            actions={<Link to="/become-provider" className="btn-link">Become a provider</Link>}
          >
            Check back soon, or be the first professional in your city.
          </EmptyState>
        ) : (
          <ul className="provider-grid">
            {featured.map((p) => (
              <li key={p._id}><ProviderCard provider={p} /></li>
            ))}
          </ul>
        )}
        <p className="home-more">
          <Link to="/providers" className="btn-link btn-secondary">See all providers</Link>
        </p>
      </section>

      <section className="home-section">
        <div className="home-cta">
          <div>
            <h2>Offer your services</h2>
            <p>Join as a provider, get admin approval, and start receiving local requests.</p>
          </div>
          <Link to="/become-provider" className="btn-link">Become a provider</Link>
        </div>
      </section>
    </div>
  );
}

export default Home;
