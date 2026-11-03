import { useEffect, useState } from 'react';
import api from '../api/axios';
import StatusPill from '../components/StatusPill';
import AdminTabs from '../components/AdminTabs';

const FILTERS = [
    { key: 'disputed', label: 'Disputed' },
    { key: 'pending', label: 'Pending' },
    { key: 'accepted', label: 'Accepted' },
    { key: 'completed', label: 'Completed' },
    { key: 'cancelled', label: 'Cancelled' },
    { key: '', label: 'All' }
];

function AdminRequests() {
    const [filter, setFilter] = useState('disputed');
    const [requests, setRequests] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const load = () => {
        setLoading(true);
        setError('');
        api.get('/admin/requests', { params: { filter: filter || undefined } })
            .then((res) => setRequests(res.data.requests))
            .catch((err) => setError(err.response?.data?.message || 'Failed to load requests'))
            .finally(() => setLoading(false));
    };

    useEffect(() => {
        load();
    }, [filter]);

    const suspendProvider = async (provider) => {
        if (!window.confirm(`Suspend "${provider.businessName}"? They will disappear from the public list.`)) return;
        try {
            await api.put(`/admin/providers/${provider._id}/status`, { status: 'suspended' });
            load();
        } catch (err) {
            setError(err.response?.data?.message || 'Could not suspend provider');
        }
    };

    return (
        <div>
            <AdminTabs />
            <h1>All requests</h1>
            <p className="page-lead">Monitor activity and resolve disputes.</p>

            <div className="chip-row">
                {FILTERS.map((f) => (
                    <button
                        key={f.key}
                        type="button"
                        className={filter === f.key ? 'chip active' : 'chip'}
                        onClick={() => setFilter(f.key)}
                    >
                        {f.label}
                    </button>
                ))}
            </div>

            {error && <p style={{ color: 'red' }}>{error}</p>}
            {loading && <p className="meta">Loading...</p>}
            {!loading && requests.length === 0 && !error && <p className="meta">Nothing here.</p>}

            <ul>
                {requests.map((r) => (
                    <li key={r._id}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap' }}>
                            <strong>{r.provider?.businessName || 'Deleted provider'}</strong>
                            <span>
                                <StatusPill status={r.status} />{' '}
                                {r.customerConfirmation !== 'pending' && <StatusPill status={r.customerConfirmation} />}
                            </span>
                        </div>
                        <p className="meta" style={{ marginBottom: '0.4rem' }}>
                            {new Date(r.createdAt).toLocaleString()} · {r.location}
                        </p>
                        <p style={{ margin: '0 0 0.5rem' }}>{r.description}</p>

                        <p className="meta" style={{ margin: 0 }}>
                            Customer: {r.customer?.name} ({r.customer?.email}{r.customer?.phone ? `, ${r.customer.phone}` : ''})
                        </p>
                        <p className="meta" style={{ margin: '0 0 0.5rem' }}>
                            Provider: {r.provider?.user?.name} ({r.provider?.user?.email}{r.provider?.user?.phone ? `, ${r.provider.user.phone}` : ''})
                        </p>

                        {r.completionPhotoUrl && (
                            <img
                                src={`${r.completionPhotoUrl}`}
                                alt="Completion proof"
                                style={{ maxWidth: '200px', borderRadius: '10px', border: '1px solid var(--border)' }}
                            />
                        )}

                        {r.customerConfirmation === 'disputed' && (
                            <>
                                <p style={{ color: 'red', marginTop: '0.75rem' }}>
                                    Customer dispute: {r.disputeReason || 'no reason given'}
                                </p>
                                {r.provider?.status === 'approved' && (
                                    <button className="btn-danger" onClick={() => suspendProvider(r.provider)}>
                                        Suspend provider
                                    </button>
                                )}
                            </>
                        )}
                    </li>
                ))}
            </ul>
        </div>
    );
}

export default AdminRequests;