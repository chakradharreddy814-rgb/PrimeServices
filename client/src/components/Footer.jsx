import { Link } from 'react-router-dom';

function Footer() {
  return (
    <footer className="footer">
      <div className="footer-inner">
        <div>
          <strong>PrimeServices</strong>
          <p style={{ margin: 0 }}>Local help from admin-verified providers. Payments are made directly between you and the provider.</p>
        </div>
        <div className="footer-links">
          <strong>Explore</strong>
          <Link to="/providers">Browse providers</Link>
          <Link to="/become-provider">Become a provider</Link>
          <Link to="/my-requests">My jobs</Link>
        </div>
        <div className="footer-links">
          <strong>Account</strong>
          <Link to="/login">Log in</Link>
          <Link to="/register">Create account</Link>
          <Link to="/account">Account settings</Link>
        </div>
      </div>
      <p style={{ maxWidth: 1120, margin: '1.5rem auto 0', padding: '0 1.25rem' }}>
        © {new Date().getFullYear()} PrimeServices
      </p>
    </footer>
  );
}

export default Footer;
