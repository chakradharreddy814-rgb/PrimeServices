import { Link } from 'react-router-dom';
import useDocumentTitle from '../hooks/useDocumentTitle';

function NotFound() {
    useDocumentTitle('Page not found');

    return (
        <div className="not-found">
            <h2>Page not found</h2>
            <p className="subtitle">The page you are looking for doesn't exist or has moved.</p>
            <Link to="/" className="btn-link btn-secondary">Home</Link>
            <Link to="/providers" className="btn-link">Find a provider</Link>
        </div>
    );
}

export default NotFound;