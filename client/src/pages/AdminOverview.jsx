import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios';
import AdminTabs from '../components/AdminTabs';

function AdminOverview() {
    const [stats, setStats] = useState(null);
    const [error, setError] = useState('');

    useEffect(() => {
        api.get('/admin/stats')
            .then((res) => setStats(res.data))
            .catch((err) => setError(err.response?.data?.message || 'Could not load stats'));
    }, []);

    if (error) {
        return <div><AdminTabs /><h1>Overview</h1><p style={{ color: 'red' }}>{error}</p></div>;
    }

    if (!stats) {
        return <p className="meta" style={{ textAlign: 'center' }}>Loading...</p>;
    }

    const { users, providers, requests } = stats;

    return (
        <div>
            <AdminTabs />
            <h1>Overview</h1>
            <p className="page-lead">What needs your attention right now.</p>

            <h3 className="section-title">Needs action</h3>
            <div className="stats">
                <Link to="/admin-dashboard" className={`stat ${providers.pending > 0 ? 'alert' : ''}`}>
                    <span className="stat-number">{providers.pending}</span>
                    <span className="stat-label">Providers awaiting approval</span>
                </Link>
                <Link to="/admin-requests" className={`stat ${requests.disputed > 0 ? 'alert' : ''}`}>
                    <span className="stat-number">{requests.disputed}</span>
                    <span className="stat-label">Disputed requests</span>
                </Link>
            </div>

            <h3 className="section-title">Providers</h3>
            <div className="stats">
                <div className="stat">
                    <span className="stat-number">{providers.approved}</span>
                    <span className="stat-label">Approved</span>
                </div>
                <div className="stat">
                    <span className="stat-number">{providers.suspended}</span>
                    <span className="stat-label">Suspended</span>
                </div>
                <div className="stat">
                    <span className="stat-number">{users.total}</span>
                    <span className="stat-label">Total users</span>
                </div>
            </div>

            <h3 className="section-title">Requests</h3>
            <div className="stats">
                <div className="stat">
                    <span className="stat-number">{requests.total}</span>
                    <span className="stat-label">Total</span>
                </div>
                <div className="stat">
                    <span className="stat-number">{requests.pending}</span>
                    <span className="stat-label">Pending</span>
                </div>
                <div className="stat">
                    <span className="stat-number">{requests.accepted}</span>
                    <span className="stat-label">In progress</span>
                </div>
                <div className="stat">
                    <span className="stat-number">{requests.completed}</span>
                    <span className="stat-label">Completed</span>
                </div>
            </div>
        </div>
    );
}

export default AdminOverview;