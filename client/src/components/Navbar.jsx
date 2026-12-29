import { useEffect, useRef, useState } from 'react';
import { NavLink, Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/auth';
import api from '../api/axios';

function initials(name = '') {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('') || '?';
}

function timeAgo(value) {
  const seconds = Math.max(0, (Date.now() - new Date(value).getTime()) / 1000);
  if (seconds < 60) return 'just now';
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
  return `${Math.floor(seconds / 86400)}d ago`;
}

// Each role only sees the links it can actually use. A `count` key names the
// badge number for that link, and `countLabel` says what the number means.
const ADMIN_LINKS = [
  { to: '/admin-overview', label: 'Overview' },
  { to: '/admin-dashboard', label: 'Providers', count: 'providers', countLabel: 'pending approvals' },
  { to: '/admin-requests', label: 'Requests', count: 'requests', countLabel: 'open disputes' },
  { to: '/admin-reports', label: 'Reports', count: 'reports', countLabel: 'open reports' },
  { to: '/admin-categories', label: 'Categories' }
];

const PROVIDER_LINKS = [
  { to: '/provider-dashboard', label: 'Received requests', count: 'requests', countLabel: 'new requests' },
  { to: '/edit-profile', label: 'Edit profile' },
  { to: '/providers', label: 'Browse' }
];

const CUSTOMER_LINKS = [
  { to: '/providers', label: 'Browse' },
  { to: '/my-requests', label: 'My requests' },
  { to: '/saved', label: 'Saved' }
];

const GUEST_LINKS = [
  { to: '/providers', label: 'Browse' },
  { to: '/login', label: 'Log in' },
  { to: '/register', label: 'Register' }
];

// What the provider needs to know when the profile is not live yet.
const STATUS_COPY = {
  pending: 'Approval pending',
  rejected: 'Profile rejected',
  suspended: 'Account suspended'
};

function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [counts, setCounts] = useState({});
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [bellOpen, setBellOpen] = useState(false);
  // undefined = not loaded yet, null = this account has no provider profile
  const [myProvider, setMyProvider] = useState(undefined);
  const [theme, setTheme] = useState(() => document.documentElement.dataset.theme || 'light');
  const menuRef = useRef(null);
  const bellRef = useRef(null);
  const navRef = useRef(null);

  const isAdmin = user?.role === 'admin';
  const isProvider = user?.role === 'provider';

  const links = isAdmin
    ? ADMIN_LINKS
    : isProvider
      ? PROVIDER_LINKS
      : user
        ? CUSTOMER_LINKS
        : GUEST_LINKS;

  // The logo goes to the home page each role starts on.
  const homeTo = isAdmin ? '/admin-overview' : isProvider ? '/provider-dashboard' : user ? '/providers' : '/';

  // Close menus whenever the route changes (adjust state during render — the
  // React-recommended alternative to an effect for responding to prop changes).
  const [prevPath, setPrevPath] = useState(location.pathname);
  if (location.pathname !== prevPath) {
    setPrevPath(location.pathname);
    setOpen(false);
    setMenuOpen(false);
    setBellOpen(false);
  }

  // Close the mobile menu and account dropdown on outside clicks.
  useEffect(() => {
    const onClick = (event) => {
      if (!menuRef.current?.contains(event.target)) setMenuOpen(false);
      if (!bellRef.current?.contains(event.target)) setBellOpen(false);
      if (navRef.current && !navRef.current.contains(event.target)) {
        setOpen(false);
        setBellOpen(false);
      }
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  // Escape closes every menu.
  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key !== 'Escape') return;
      setMenuOpen(false);
      setBellOpen(false);
      setOpen(false);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, []);

  // Deepen the header shadow once the page is scrolled.
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Own provider profile (status badge, public link) and the badge numbers.
  // Reset during render when the account changes, so a new user never sees the
  // previous one's badges.
  const profileKey = user ? user.id : null;
  const [profilesFor, setProfilesFor] = useState(profileKey);
  if (profileKey !== profilesFor) {
    setProfilesFor(profileKey);
    setMyProvider(undefined);
    setCounts({});
  }

  useEffect(() => {
    if (!user) {
      return undefined;
    }
    let alive = true;

    const loadProfile = async () => {
      try {
        const res = await api.get('/providers/me');
        if (alive) setMyProvider(res.data.provider || null);
      } catch {
        // 404 means no provider profile; any other error hides the badge too.
        if (alive) setMyProvider(null);
      }
    };

    const loadCounts = async () => {
      try {
        if (isAdmin) {
          const res = await api.get('/admin/stats');
          if (!alive) return;
          setCounts({
            providers: res.data.providers?.pending || 0,
            requests: res.data.requests?.disputed || 0,
            reports: res.data.reports?.open || 0
          });
        } else if (isProvider) {
          const res = await api.get('/requests/provider/unread');
          if (alive) setCounts({ requests: res.data.count || 0 });
        }
      } catch {
        /* a badge is optional: the nav still works if a count fails */
      }
    };

    loadProfile();
    loadCounts();
    const timer = window.setInterval(loadCounts, 60000);
    window.addEventListener('focus', loadCounts);
    return () => {
      alive = false;
      window.clearInterval(timer);
      window.removeEventListener('focus', loadCounts);
    };
  }, [user, isAdmin, isProvider]);

  // In-app notifications for signed-in users (polled + refreshed on focus).
  useEffect(() => {
    if (!user) {
      // The bell only renders when signed in.
      return undefined;
    }
    let alive = true;
    const load = async () => {
      try {
        const res = await api.get('/notifications');
        if (!alive) return;
        setNotifications(res.data.notifications || []);
        setUnreadCount(res.data.unreadCount || 0);
      } catch {
        /* silent: the bell simply stays empty on a transient error */
      }
    };
    load();
    const timer = window.setInterval(load, 60000);
    window.addEventListener('focus', load);
    return () => {
      alive = false;
      window.clearInterval(timer);
      window.removeEventListener('focus', load);
    };
  }, [user, location.pathname]);

  const openNotification = async (item) => {
    setBellOpen(false);
    if (!item.read) {
      try {
        await api.put(`/notifications/${item._id}/read`);
        setNotifications((prev) => prev.map((n) => (n._id === item._id ? { ...n, read: true } : n)));
        setUnreadCount((count) => Math.max(0, count - 1));
      } catch {
        /* keep it unread if the update fails */
      }
    }
    if (item.link) navigate(item.link);
  };

  const markAllRead = async () => {
    try {
      await api.put('/notifications/read-all');
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
      setUnreadCount(0);
    } catch {
      /* ignore */
    }
  };

  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem('theme', next);
    } catch {
      /* private mode: the choice just won't persist */
    }
    setTheme(next);
  };

  const handleLogout = () => {
    logout();
    setMenuOpen(false);
    setOpen(false);
    navigate('/');
  };

  // "How it works" is a section on the home page, not a route of its own.
  const goHowItWorks = (event) => {
    event.preventDefault();
    setOpen(false);
    const jump = () => {
      const section = document.getElementById('how-it-works');
      if (section) section.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };
    if (location.pathname === '/') {
      jump();
    } else {
      navigate('/');
      window.setTimeout(jump, 80);
    }
  };

  const providerStatus = isProvider && myProvider?.status ? myProvider.status : null;

  return (
    <header className={`navbar-wrap${scrolled ? ' scrolled' : ''}`}>
      <nav className="navbar" ref={navRef}>
        <Link to={homeTo} className="brand" aria-label="PrimeServices home">
          <img className="brand-mark" src="/primeservices-mark.webp" alt="" aria-hidden="true" />
          Prime<span>Services</span>
        </Link>

        <button
          className="nav-toggle"
          type="button"
          onClick={() => setOpen(!open)}
          aria-label={open ? 'Close menu' : 'Open menu'}
          aria-expanded={open}
          aria-controls="nav-links"
        >
          <span className="nav-burger" aria-hidden="true" />
        </button>

        <div className={`nav-links ${open ? 'open' : ''}`} id="nav-links">
          {links.map((link) => {
            const count = link.count ? counts[link.count] || 0 : 0;
            return (
              <NavLink key={link.to} to={link.to}>
                {link.label}
                {count > 0 && (
                  <>
                    <span className="nav-badge" aria-hidden="true">{count > 99 ? '99+' : count}</span>
                    <span className="sr-only">{` ${count} ${link.countLabel}`}</span>
                  </>
                )}
              </NavLink>
            );
          })}

          {!user && (
            <a href="/#how-it-works" onClick={goHowItWorks}>
              How it works
            </a>
          )}

          {providerStatus && providerStatus !== 'approved' && (
            <Link
              to="/edit-profile"
              className={`nav-status nav-status-${providerStatus}`}
              title={providerStatus === 'rejected' ? 'Open your profile to see why' : 'Open your profile'}
            >
              {STATUS_COPY[providerStatus] || 'Not approved'}
            </Link>
          )}

          {user && (
            <div className="nav-bell" ref={bellRef}>
              <button
                type="button"
                className="bell-btn"
                aria-label={`Notifications${unreadCount > 0 ? `, ${unreadCount} unread` : ''}`}
                aria-expanded={bellOpen}
                aria-haspopup="menu"
                onClick={() => setBellOpen((v) => !v)}
              >
                <span className="bell-icon" aria-hidden="true" />
                {unreadCount > 0 && (
                  <span className="nav-badge bell-badge">{unreadCount > 9 ? '9+' : unreadCount}</span>
                )}
              </button>
              {bellOpen && (
                <div className="nav-dropdown nav-notifications" role="menu">
                  <div className="notif-head">
                    <strong>Notifications</strong>
                    {unreadCount > 0 && (
                      <button type="button" className="notif-all" onClick={markAllRead}>
                        Mark all as read
                      </button>
                    )}
                  </div>
                  {notifications.length === 0 ? (
                    <div className="notif-empty">
                      <span className="notif-empty-icon" aria-hidden="true">✓</span>
                      <strong>No notifications yet</strong>
                      <p>Request updates, approvals and reviews will show up here.</p>
                    </div>
                  ) : (
                    notifications.map((item) => (
                      <button
                        key={item._id}
                        type="button"
                        className={`notif-item${item.read ? '' : ' unread'}`}
                        onClick={() => openNotification(item)}
                      >
                        <span className="notif-message">{item.message}</span>
                        <span className="notif-time">{timeAgo(item.createdAt)}</span>
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>
          )}

          {user && (
            <div className="nav-user" ref={menuRef}>
              <button
                type="button"
                className="avatar-btn"
                aria-expanded={menuOpen}
                aria-haspopup="menu"
                aria-label="Account menu"
                onClick={() => setMenuOpen((v) => !v)}
              >
                {initials(user.name)}
              </button>
              {menuOpen && (
                <div className="nav-dropdown" role="menu">
                  <span className="nav-dd-name">{user.name}</span>
                  <Link to="/account">Account</Link>
                  {isAdmin && <Link to="/">View site</Link>}
                  {isProvider && <Link to="/my-requests">My requests</Link>}
                  {isProvider && myProvider?._id && (
                    <Link to={`/providers/${myProvider._id}`}>View my public profile</Link>
                  )}
                  {!isAdmin && !isProvider && myProvider === null && (
                    <Link to="/become-provider">Become a provider</Link>
                  )}
                  <button type="button" className="danger" onClick={handleLogout}>
                    Logout
                  </button>
                </div>
              )}
            </div>
          )}

          <button
            type="button"
            className="theme-toggle"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            <span className="theme-icon" aria-hidden="true" />
          </button>
        </div>
      </nav>
    </header>
  );
}

export default Navbar;
