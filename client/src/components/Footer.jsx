import { Link } from 'react-router-dom';

function Footer() {
  return (
    <footer className="footer">
      <div className="footer-inner">
        <div>
          <img className="footer-logo" src="/primeservices-logo.webp" alt="PrimeServices" />
          <p className="footer-tagline">Local help from admin-verified providers. Payments are made directly between you and the provider.</p>
        </div>
        <div className="footer-links">
          <strong>Explore</strong>
          <Link to="/providers">Browse providers</Link>
          <Link to="/become-provider">Become a provider</Link>
          <Link to="/my-requests">My requests</Link>
        </div>
        <div className="footer-links">
          <strong>Account</strong>
          <Link to="/login">Log in</Link>
          <Link to="/register">Create account</Link>
          <Link to="/account">Account settings</Link>
        </div>
        <div className="footer-links">
          <strong>Legal</strong>
          <Link to="/terms">Terms of use</Link>
          <Link to="/privacy">Privacy</Link>
          <Link to="/contact">Contact</Link>
        </div>
      </div>
      <p className="footer-legal">
        © {new Date().getFullYear()} PrimeServices
      </p>
    </footer>
  );
}

export default Footer;
