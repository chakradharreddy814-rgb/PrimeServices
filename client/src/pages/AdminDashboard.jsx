import { useEffect, useState } from 'react';
import api from '../api/axios';
import AdminTabs from '../components/AdminTabs';
import { ConfirmDialog } from '../components/Modal';
import { ListSkeleton } from '../components/Skeletons';
import EmptyState from '../components/EmptyState';
import { initials } from '../utils/provider';
import { useToast } from '../context/toast';
import useDocumentTitle from '../hooks/useDocumentTitle';

function AdminDashboard() {
  useDocumentTitle('Provider approvals');

  const toast = useToast();
  const [providers, setProviders] = useState([]);
  const [statusFilter, setStatusFilter] = useState('pending');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [version, setVersion] = useState(0);
  const [busyId, setBusyId] = useState(null);
  const [suspendTarget, setSuspendTarget] = useState(null);
  const [suspending, setSuspending] = useState(false);

  useEffect(() => {
    let active = true;
    api.get('/admin/providers', { params: { status: statusFilter } })
      .then((res) => {
        if (!active) return;
        setProviders(res.data.providers);
        setError('');
      })
      .catch((err) => {
        if (active) setError(err.response?.data?.message || 'Failed to load providers');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [statusFilter, version]);

  const reload = () => {
    setLoading(true);
    setVersion((v) => v + 1);
  };

  const updateStatus = async (id, status) => {
    setBusyId(id);
    try {
      await api.put(`/admin/providers/${id}/status`, { status });
      const messages = {
        approved: 'Provider approved.',
        rejected: 'Provider rejected.',
        suspended: 'Provider suspended.',
        pending: 'Provider moved back to pending.'
      };
      toast.success(messages[status] || 'Provider updated.');
      reload();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Update failed');
    } finally {
      setBusyId(null);
    }
  };

  const confirmSuspend = async () => {
    setSuspending(true);
    await updateStatus(suspendTarget._id, 'suspended');
    setSuspending(false);
    setSuspendTarget(null);
  };

  const viewDocument = async (id) => {
    try {
      const res = await api.get(`/admin/providers/${id}/verification-doc`, { responseType: 'blob' });
      const url = URL.createObjectURL(res.data);
      window.open(url, '_blank');
    } catch (err) {
      let message = 'Could not load the verification document';
      if (err.response?.data instanceof Blob) {
        try {
          const text = await err.response.data.text();
          message = JSON.parse(text).message || message;
        } catch {
          // keep the default message
        }
      }
      toast.error(message);
    }
  };

  const emptyCopy = {
    pending: 'No applications are waiting for review.',
    approved: 'No approved providers yet.',
    rejected: 'No rejected applications.',
    suspended: 'No suspended providers.'
  };

  return (
    <div>
      <AdminTabs />
      <div className="page-header">
        <div>
          <h1>Provider approvals</h1>
          <p className="page-lead">Review applications before they appear in search.</p>
        </div>
        <label className="field field-inline">
          Show
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
            <option value="suspended">Suspended</option>
          </select>
        </label>
      </div>

      {error && <p className="alert alert-error" role="alert">{error}</p>}

      {loading && <ListSkeleton rows={3} />}

      {!loading && providers.length === 0 && !error && (
        <EmptyState
          icon="✓"
          title="Nothing here"
          actions={<button className="btn-link btn-secondary" onClick={reload}>Refresh</button>}
        >
          {emptyCopy[statusFilter]}
        </EmptyState>
      )}

      <ul>
        {providers.map((p) => (
          <li key={p._id} className="approval-row">
            {p.photoUrl ? (
              <img
                className="approval-avatar"
                src={p.photoUrl}
                alt={`${p.businessName} profile photo`}
              />
            ) : (
              <div className="approval-avatar approval-avatar-fallback" aria-hidden="true">
                {initials(p.businessName)}
              </div>
            )}

            <div className="approval-body">
              <div className="request-head">
                <strong>{p.businessName}</strong>
                <span className="badge badge-status">{p.status}</span>
              </div>
              <p className="meta">
                {p.user?.name} ({p.user?.email})
              </p>
              <p className="meta">
                {p.category?.name || 'No category'} · {p.location?.city || 'No city'}
              </p>

              <div className="approval-actions">
                {p.verificationDocUrl && (
                  <button className="btn-link btn-secondary" onClick={() => viewDocument(p._id)}>
                    View document
                  </button>
                )}

                {p.status === 'pending' && (
                  <>
                    <button onClick={() => updateStatus(p._id, 'approved')} disabled={busyId === p._id}>
                      {busyId === p._id ? 'Saving…' : 'Approve'}
                    </button>
                    <button
                      className="btn-danger"
                      onClick={() => updateStatus(p._id, 'rejected')}
                      disabled={busyId === p._id}
                    >
                      {busyId === p._id ? 'Saving…' : 'Reject'}
                    </button>
                  </>
                )}

                {p.status === 'approved' && (
                  <button className="btn-danger" onClick={() => setSuspendTarget(p)}>Suspend</button>
                )}

                {p.status === 'suspended' && (
                  <button onClick={() => updateStatus(p._id, 'approved')} disabled={busyId === p._id}>
                    {busyId === p._id ? 'Saving…' : 'Unsuspend'}
                  </button>
                )}

                {p.status === 'rejected' && (
                  <button onClick={() => updateStatus(p._id, 'approved')} disabled={busyId === p._id}>
                    {busyId === p._id ? 'Saving…' : 'Approve instead'}
                  </button>
                )}
              </div>
            </div>
          </li>
        ))}
      </ul>

      <ConfirmDialog
        open={suspendTarget !== null}
        title="Suspend this provider?"
        message={suspendTarget ? `${suspendTarget.businessName} will disappear from search until you unsuspend them.` : ''}
        confirmLabel="Suspend"
        cancelLabel="Keep active"
        busy={suspending}
        onCancel={() => setSuspendTarget(null)}
        onConfirm={confirmSuspend}
      />
    </div>
  );
}

export default AdminDashboard;
