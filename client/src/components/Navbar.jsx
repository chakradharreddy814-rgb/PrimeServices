import { useEffect, useRef, useState } from 'react';
import { NavLink, Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

function initials(name = '') {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('') || '?';
}

function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [q, setQ] = useState('');
  const menuRef = useRef(null);

  const isHome = location.pathname === '/';
  const isAdmin = user?.role === 'admin';
  const isProvider = user?.role === 'provider';

  useEffect(() => {
    setOpen(false);
    setMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const onClick = (event) => {
      if (!menuRef.current?.contains(event.target)) setMenuOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  const handleLogout = () => {
    logout();
    setMenuOpen(false);
    navigate('/');
  };

  const search = (event) => {
    event.preventDefault();
    const term = q.trim();
    navigate(term ? `/providers?q=${encodeURIComponent(term)}` : '/providers');
  };

  return (
    <header className="navbar-wrap">
      <nav className="navbar">
        <Link to="/" className="brand">Prime<span>Services</span></Link>

        {!isHome && (
          <form className="nav-search" onSubmit={search}>
            <input
              aria-label="Search providers"
              placeholder="Search plumbers, electricians..."
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
            <button type="submit">Search</button>
          </form>
        )}

        <button className="nav-toggle" onClick={() => setOpen(!open)} aria-label="Toggle menu">
          {open ? 'Close' : 'Menu'}
        </button>

        <div className={`nav-links ${open ? 'open' : ''}`}>
          <NavLink to="/providers">Browse</NavLink>
          {user && <NavLink to="/my-requests">My jobs</NavLink>}
          {isProvider && <NavLink to="/provider-dashboard">Inbox</NavLink>}
          {isAdmin && <NavLink to="/admin-overview">Admin</NavLink>}
          <Link to="/providers" className="btn-link nav-cta">Book a service</Link>

          {user ? (
            <div className="nav-user" ref={menuRef}>
              <button
                type="button"
                className="avatar-btn"
                aria-expanded={menuOpen}
                aria-haspopup="menu"
                onClick={() => setMenuOpen((v) => !v)}
              >
                {initials(user.name)}
              </button>
              {menuOpen && (
                <div className="nav-dropdown" role="menu">
                  <Link to="/account">{user.name}</Link>
                  {isProvider && <Link to="/edit-profile">Provider profile</Link>}
                  {!isProvider && !isAdmin && <Link to="/become-provider">Become a provider</Link>}
                  {isAdmin && <Link to="/admin-dashboard">Manage providers</Link>}
                  <button type="button" className="danger" onClick={handleLogout}>Log out</button>
                </div>
              )}
            </div>
          ) : (
            <div className="nav-user">
              <NavLink to="/login">Log in</NavLink>
              <Link to="/register" className="btn-link nav-cta">Join</Link>
            </div>
          )}
        </div>
      </nav>
    </header>
  );
}

export default Navbar;
