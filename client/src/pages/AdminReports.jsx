import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios';
import AdminTabs from '../components/AdminTabs';
import EmptyState from '../components/EmptyState';
import StatusPill from '../components/StatusPill';
import { ConfirmDialog } from '../components/Modal';
import { ListSkeleton } from '../components/Skeletons';
import { useToast } from '../context/toast';
import useDocumentTitle from '../hooks/useDocumentTitle';

const FILTERS = [
  { key: 'open', label: 'Open' },
  { key: 'resolved', label: 'Resolved' },
  { key: '', label: 'All' }
];

const REASON_LABELS = {
  'fake-profile': 'Fake or misleading profile',
  unprofessional: 'Unprofessional behaviour',
  'no-show': 'Did not show up',
  other: 'Something else'
};

function formatWhen(value) {
  return new Date(value).toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

function AdminReports() {
  useDocumentTitle('Reports');

  const toast = useToast();
  const [reports, setReports] = useState([]);
  const [filter, setFilter] = useState('open');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [resolveTarget, setResolveTarget] = useState(null);
  const [resolving, setResolving] = useState(false);
  const [version, setVersion] = useState(0);

  const load = () => {
    setLoading(true);
    setVersion((v) => v + 1);
  };

  useEffect(() => {
    let alive = true;
    api.get('/admin/reports')
      .then((res) => {
        if (!alive) return;
        setReports(res.data.reports || []);
        setError('');
      })
      .catch((err) => {
        if (alive) setError(err.response?.data?.message || 'Could not load reports');
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [version]);

  const resolve = async () => {
    setResolving(true);
    try {
      await api.put(`/admin/reports/${resolveTarget._id}/resolve`);
      toast.success('Report marked as resolved.');
      setResolveTarget(null);
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not resolve that report');
    } finally {
      setResolving(false);
    }
  };

  const visible = reports.filter((r) => !filter || r.status === filter);
  const openCount = reports.filter((r) => r.status === 'open').length;

  return (
    <div>
      <AdminTabs />
      <h1>Reports</h1>
      <p className="page-lead">
        Customer complaints about providers. {openCount > 0 ? `${openCount} still open.` : 'Nothing open right now.'}
      </p>

      <div className="chip-row">
        {FILTERS.map((f) => (
          <button
            key={f.key}
            type="button"
            className={filter === f.key ? 'chip active' : 'chip'}
            aria-pressed={filter === f.key}
            onClick={() => setFilter(f.key)}
          >
            {f.label}
          </button>
        ))}
      </div>

      {error && <p className="alert alert-error" role="alert">{error}</p>}
      {loading && <ListSkeleton rows={3} />}

      {!loading && !error && visible.length === 0 && (
        <EmptyState
          icon="⚑"
          title={filter === 'open' ? 'No open reports' : 'Nothing to show'}
          actions={<button type="button" className="btn-link btn-secondary" onClick={load}>Refresh</button>}
        >
          Reports from customers appear here as soon as they are sent.
        </EmptyState>
      )}

      <ul className="report-list">
        {visible.map((report) => (
          <li key={report._id} className="report-row">
            <div className="request-head">
              <strong>
                {report.provider ? (
                  <Link to={`/providers/${report.provider._id}`}>{report.provider.businessName}</Link>
                ) : 'Deleted provider'}
              </strong>
              <span className="cell-pills">
                <StatusPill status={report.status} />
              </span>
            </div>

            <p className="request-line">
              <strong>{REASON_LABELS[report.reason] || report.reason}</strong>
              {report.note ? ` — ${report.note}` : ''}
            </p>

            <p className="meta">
              Reported by {report.reporter?.name || 'a deleted customer'}
              {report.reporter?.email ? ` (${report.reporter.email})` : ''} · {formatWhen(report.createdAt)}
            </p>

            {report.status === 'resolved' && report.resolvedAt && (
              <p className="meta">Resolved {formatWhen(report.resolvedAt)}</p>
            )}

            {report.status === 'open' && (
              <div className="request-actions">
                <button type="button" className="btn-success" onClick={() => setResolveTarget(report)}>
                  Mark resolved
                </button>
              </div>
            )}
          </li>
        ))}
      </ul>

      <ConfirmDialog
        open={resolveTarget !== null}
        title="Mark this report resolved?"
        message={resolveTarget
          ? `${resolveTarget.provider?.businessName || 'This provider'} — ${REASON_LABELS[resolveTarget.reason] || resolveTarget.reason}. The customer is notified that their report was reviewed.`
          : ''}
        confirmLabel="Mark resolved"
        cancelLabel="Keep open"
        tone="primary"
        busy={resolving}
        onCancel={() => setResolveTarget(null)}
        onConfirm={resolve}
      />
    </div>
  );
}

export default AdminReports;
