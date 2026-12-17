import { useEffect, useState } from 'react';
import api from '../api/axios';
import StatusPill from '../components/StatusPill';
import RequestTimeline from '../components/RequestTimeline';
import AdminTabs from '../components/AdminTabs';
import { ConfirmDialog, Modal } from '../components/Modal';
import { TableSkeleton } from '../components/Skeletons';
import EmptyState from '../components/EmptyState';
import { useToast } from '../context/toast';
import useDocumentTitle from '../hooks/useDocumentTitle';

const FILTERS = [
    { key: 'disputed', label: 'Disputed' },
    { key: 'resolved', label: 'Resolved disputes' },
    { key: 'pending', label: 'Pending' },
    { key: 'accepted', label: 'Accepted' },
    { key: 'completed', label: 'Completed' },
    { key: 'cancelled', label: 'Cancelled' },
    { key: '', label: 'All' }
];

const NO_PHONE = 'No phone added';

// Minute precision keeps the column narrow.
function formatWhen(value) {
    return new Date(value).toLocaleString(undefined, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

function AdminRequests() {
    useDocumentTitle('All requests');

    const toast = useToast();
    const [filter, setFilter] = useState('disputed');
    const [requests, setRequests] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [version, setVersion] = useState(0);
    const [suspendTarget, setSuspendTarget] = useState(null);
    const [suspending, setSuspending] = useState(false);
    const [resolveTarget, setResolveTarget] = useState(null);
    const [resolutionNote, setResolutionNote] = useState('');
    const [resolveError, setResolveError] = useState('');
    const [resolving, setResolving] = useState(false);

    useEffect(() => {
        let cancelled = false;
        api.get('/admin/requests', { params: { filter: filter || undefined } })
            .then((res) => {
                if (!cancelled) setRequests(res.data.requests);
            })
            .catch((err) => {
                if (!cancelled) setError(err.response?.data?.message || 'Failed to load requests');
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });
        return () => {
            cancelled = true;
        };
    }, [filter, version]);

    const showFilter = (key) => {
        setError('');
        setLoading(true);
        setFilter(key);
    };

    const openResolve = (request) => {
        setResolveTarget(request);
        setResolutionNote('');
        setResolveError('');
    };

    const resolveDispute = async () => {
        if (resolutionNote.trim().length < 5) {
            setResolveError('Write a short note so both sides know what was decided.');
            return;
        }
        setResolving(true);
        setResolveError('');
        try {
            await api.put(`/admin/requests/${resolveTarget._id}/resolve`, {
                resolutionNote: resolutionNote.trim()
            });
            toast.success('Dispute resolved. The customer and provider were notified.');
            setResolveTarget(null);
            setResolutionNote('');
            setLoading(true);
            setVersion((v) => v + 1);
        } catch (err) {
            setResolveError(
                err.response?.data?.errors?.[0]?.msg ||
                err.response?.data?.message ||
                'Could not resolve this dispute'
            );
        } finally {
            setResolving(false);
        }
    };

    const suspendProvider = async () => {
        setSuspending(true);
        try {
            await api.put(`/admin/providers/${suspendTarget._id}/status`, { status: 'suspended' });
            toast.success(`${suspendTarget.businessName} suspended.`);
            setError('');
            setLoading(true);
            setVersion((v) => v + 1);
            setSuspendTarget(null);
        } catch (err) {
            toast.error(err.response?.data?.message || 'Could not suspend provider');
        } finally {
            setSuspending(false);
        }
    };

    return (
        <div className="admin-requests">
            <AdminTabs />
            <h1>All requests</h1>
            <p className="page-lead">Monitor activity and resolve disputes.</p>

            <div className="chip-row">
                {FILTERS.map((f) => (
                    <button
                        key={f.key}
                        type="button"
                        className={filter === f.key ? 'chip active' : 'chip'}
                        onClick={() => showFilter(f.key)}
                    >
                        {f.label}
                    </button>
                ))}
            </div>

            {error && <p className="alert alert-error" role="alert">{error}</p>}
            {loading && <TableSkeleton rows={5} columns={5} />}
            {!loading && requests.length === 0 && !error && (
                <EmptyState
                    icon="▤"
                    title="Nothing here"
                    actions={<button type="button" className="btn-link btn-secondary" onClick={() => showFilter('')}>Show all requests</button>}
                >
                    No requests match this filter yet.
                </EmptyState>
            )}

            {!loading && requests.length > 0 && (
                <>
                    <div className="table-wrap">
                        <table className="admin-table">
                            <thead>
                                <tr>
                                    <th scope="col">Provider</th>
                                    <th scope="col">Customer</th>
                                    <th scope="col">Request</th>
                                    <th scope="col">Status</th>
                                    <th scope="col">Created</th>
                                </tr>
                            </thead>
                            <tbody>
                                {requests.map((r) => (
                                    <tr key={r._id}>
                                        <td>
                                            <strong>{r.provider?.businessName || 'Deleted provider'}</strong>
                                            <span className="cell-sub">{r.provider?.user?.name || '—'}</span>
                                            <span className="cell-sub">{r.provider?.user?.phone || NO_PHONE}</span>
                                        </td>
                                        <td>
                                            <strong>{r.customer?.name || 'Deleted customer'}</strong>
                                            <span className="cell-sub">{r.customer?.email || '—'}</span>
                                            <span className="cell-sub">{r.customer?.phone || NO_PHONE}</span>
                                        </td>
                                        <td className="cell-request">
                                            <span className="cell-sub">{r.location}</span>
                                            <span>{r.description}</span>
                                            {r.completionPhotoUrl && (
                                                <img className="proof-thumb" src={r.completionPhotoUrl} alt="Completion proof" />
                                            )}
                                        </td>
                                        <td>
                                            <div className="cell-pills">
                                                <StatusPill status={r.status} />
                                                {r.customerConfirmation !== 'pending' && (
                                                    <StatusPill status={r.customerConfirmation} />
                                                )}
                                            </div>
                                            <RequestTimeline
                                                status={r.status}
                                                confirmation={r.customerConfirmation}
                                                compact
                                            />
                                            {r.customerConfirmation === 'disputed' && (
                                                <>
                                                    <p className="cell-dispute">
                                                        {r.disputeReason || 'No reason given'}
                                                    </p>
                                                    {r.resolvedAt ? (
                                                        <div className="cell-resolution">
                                                            <span className="pill pill-resolved">Resolved</span>
                                                            <span className="cell-sub">{r.resolutionNote}</span>
                                                            <span className="cell-sub">{formatWhen(r.resolvedAt)}</span>
                                                        </div>
                                                    ) : (
                                                        <button
                                                            type="button"
                                                            className="btn-success btn-sm"
                                                            onClick={() => openResolve(r)}
                                                        >
                                                            Resolve dispute
                                                        </button>
                                                    )}
                                                    {r.provider?.status === 'approved' && (
                                                        <button
                                                            type="button"
                                                            className="btn-danger btn-sm"
                                                            onClick={() => setSuspendTarget(r.provider)}
                                                        >
                                                            Suspend provider
                                                        </button>
                                                    )}
                                                </>
                                            )}
                                        </td>
                                        <td className="cell-when">{formatWhen(r.createdAt)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    <ul className="request-cards">
                        {requests.map((r) => (
                            <li key={r._id}>
                                <div className="request-card-head">
                                    <strong>{r.provider?.businessName || 'Deleted provider'}</strong>
                                    <span className="cell-pills">
                                        <StatusPill status={r.status} />
                                        {r.customerConfirmation !== 'pending' && (
                                            <StatusPill status={r.customerConfirmation} />
                                        )}
                                    </span>
                                </div>

                                <RequestTimeline status={r.status} confirmation={r.customerConfirmation} />
                                <p className="request-card-when">{formatWhen(r.createdAt)}</p>
                                <p className="request-card-desc">{r.description}</p>

                                <dl className="request-card-fields">
                                    <div>
                                        <dt>Location</dt>
                                        <dd>{r.location}</dd>
                                    </div>
                                    <div>
                                        <dt>Customer</dt>
                                        <dd>{r.customer?.name || 'Deleted customer'}</dd>
                                        <dd className="cell-sub">{r.customer?.email || '—'}</dd>
                                        <dd className="cell-sub">{r.customer?.phone || NO_PHONE}</dd>
                                    </div>
                                    <div>
                                        <dt>Provider</dt>
                                        <dd>{r.provider?.user?.name || '—'}</dd>
                                        <dd className="cell-sub">{r.provider?.user?.phone || NO_PHONE}</dd>
                                    </div>
                                </dl>

                                {r.completionPhotoUrl && (
                                    <img className="proof-thumb" src={r.completionPhotoUrl} alt="Completion proof" />
                                )}

                                {r.customerConfirmation === 'disputed' && (
                                    <>
                                        <p className="cell-dispute">{r.disputeReason || 'No reason given'}</p>
                                        {r.resolvedAt ? (
                                            <div className="cell-resolution">
                                                <span className="pill pill-resolved">Resolved</span>
                                                <p className="request-line">{r.resolutionNote}</p>
                                                <p className="meta">{formatWhen(r.resolvedAt)}</p>
                                            </div>
                                        ) : (
                                            <button
                                                type="button"
                                                className="btn-success"
                                                onClick={() => openResolve(r)}
                                            >
                                                Resolve dispute
                                            </button>
                                        )}
                                        {r.provider?.status === 'approved' && (
                                            <button
                                                type="button"
                                                className="btn-danger"
                                                onClick={() => setSuspendTarget(r.provider)}
                                            >
                                                Suspend provider
                                            </button>
                                        )}
                                    </>
                                )}
                            </li>
                        ))}
                    </ul>
                </>
            )}

            <Modal
                open={resolveTarget !== null}
                title="Resolve this dispute"
                description={
                    resolveTarget
                        ? `${resolveTarget.provider?.businessName || 'Provider'} · ${resolveTarget.customer?.name || 'Customer'} — ${resolveTarget.disputeReason || 'no reason given'}`
                        : ''
                }
                onClose={() => {
                    if (!resolving) setResolveTarget(null);
                }}
                footer={
                    <>
                        <button
                            type="button"
                            className="btn-link btn-secondary"
                            onClick={() => setResolveTarget(null)}
                            disabled={resolving}
                        >
                            Cancel
                        </button>
                        <button type="button" onClick={resolveDispute} disabled={resolving}>
                            {resolving ? 'Saving…' : 'Mark resolved'}
                        </button>
                    </>
                }
            >
                {resolveError && <p className="alert alert-error" role="alert">{resolveError}</p>}
                <label className="field">
                    Resolution note <span className="optional">(both sides see this)</span>
                    <textarea
                        data-autofocus
                        rows={4}
                        maxLength={1000}
                        value={resolutionNote}
                        onChange={(event) => {
                            setResolutionNote(event.target.value);
                            if (resolveError) setResolveError('');
                        }}
                        placeholder="e.g. Provider returned and fixed the leak; customer confirmed it is done."
                    />
                </label>
            </Modal>

            <ConfirmDialog
                open={suspendTarget !== null}
                title="Suspend this provider?"
                message={suspendTarget ? `${suspendTarget.businessName} will disappear from the public list until you unsuspend them.` : ''}
                confirmLabel="Suspend"
                cancelLabel="Keep active"
                busy={suspending}
                onCancel={() => setSuspendTarget(null)}
                onConfirm={suspendProvider}
            />
        </div>
    );
}

export default AdminRequests;
