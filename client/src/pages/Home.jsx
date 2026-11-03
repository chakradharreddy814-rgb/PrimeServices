import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../api/axios';
import ProviderCard, { averageRating } from '../components/ProviderCard';

function Home() {
  const navigate = useNavigate();
  const [categories, setCategories] = useState([]);
  const [providers, setProviders] = useState([]);
  const [q, setQ] = useState('');
  const [city, setCity] = useState('');

  useEffect(() => {
    api.get('/categories').then((res) => setCategories(res.data.categories || [])).catch(() => {});
    api.get('/providers/public').then((res) => setProviders(res.data.providers || [])).catch(() => {});
  }, []);

  const cities = useMemo(
    () => [...new Set(providers.map((p) => p.location?.city).filter(Boolean))].sort(),
    [providers]
  );

  const featured = useMemo(
    () => [...providers].sort((a, b) => averageRating(b) - averageRating(a)).slice(0, 6),
    [providers]
  );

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
          <p>Book admin-verified plumbers, electricians, cleaners, and more. Pay the provider directly once the work is done.</p>
          <form className="hero-search" onSubmit={search}>
            <input
              aria-label="Service or provider name"
              placeholder="What do you need?"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
            <select aria-label="City" value={city} onChange={(e) => setCity(e.target.value)}>
              <option value="">All cities</option>
              {cities.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
            <button type="submit">Search</button>
          </form>
        </div>
      </section>

      <section className="home-section">
        <h2>Browse by category</h2>
        <p className="page-lead">Pick a trade and see who is available near you.</p>
        <div className="chip-row">
          {categories.map((cat) => (
            <Link key={cat._id} className="chip" to={`/providers?category=${cat._id}`}>
              {cat.name}
            </Link>
          ))}
        </div>
      </section>

      <section className="home-section">
        <h2>How it works</h2>
        <div className="steps">
          <div className="step">
            <div className="step-num">1</div>
            <strong>Search</strong>
            <p className="meta">Choose a service and city. Browse verified profiles, ratings, and experience.</p>
          </div>
          <div className="step">
            <div className="step-num">2</div>
            <strong>Book</strong>
            <p className="meta">Send a request with your timing and location. The provider accepts if they can take it.</p>
          </div>
          <div className="step">
            <div className="step-num">3</div>
            <strong>Confirm</strong>
            <p className="meta">Phones are shared after accept. You confirm the work and leave a review.</p>
          </div>
        </div>
      </section>

      <section className="home-section">
        <h2>Top providers</h2>
        <p className="page-lead">Highly rated professionals currently on PrimeServices.</p>
        {featured.length === 0 ? (
          <div className="empty-state">No providers are listed yet. Check back soon or become one.</div>
        ) : (
          <ul className="provider-grid">
            {featured.map((p) => (
              <li key={p._id}><ProviderCard provider={p} /></li>
            ))}
          </ul>
        )}
        <p style={{ marginTop: '1.25rem' }}>
          <Link to="/providers" className="btn-link btn-secondary" style={{ marginRight: 0 }}>See all providers</Link>
        </p>
      </section>

      <section className="home-section">
        <div className="home-cta">
          <div>
            <h2 style={{ color: '#fff', margin: 0 }}>Offer your services</h2>
            <p>Join as a provider, get admin approval, and start receiving local requests.</p>
          </div>
          <Link to="/become-provider" className="btn-link">Become a provider</Link>
        </div>
      </section>
    </div>
  );
}

export default Home;
