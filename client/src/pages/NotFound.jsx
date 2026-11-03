import { Link } from 'react-router-dom';

function NotFound() {
    return (
        <div style={{ textAlign: 'center', padding: '3rem 0' }}>
            <h2>Page not found</h2>
            <p className="subtitle">The page you are looking for doesn't exist or has moved.</p>
            <Link to="/" className="btn-link btn-secondary">Home</Link>
            <Link to="/providers" className="btn-link" style={{ marginRight: 0 }}>Find a provider</Link>
        </div>
    );
}

export default NotFound;