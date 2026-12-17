import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios';
import StatusPill from '../components/StatusPill';
import RequestTimeline from '../components/RequestTimeline';
import PhoneNotice from '../components/PhoneNotice';
import EmptyState from '../components/EmptyState';
import { ListSkeleton } from '../components/Skeletons';
import { useToast } from '../context/toast';
import useDocumentTitle from '../hooks/useDocumentTitle';

function ProviderDashboard() {
  useDocumentTitle('Received requests');

  const toast = useToast();
  const [requests, setRequests] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [noProfile, setNoProfile] = useState(false);
  const [photoFiles, setPhotoFiles] = useState({});
  const [busyId, setBusyId] = useState(null);
  const [photoError, setPhotoError] = useState('');

  const loadRequests = () => {
    api.get('/requests/provider')
      .then((res) => setRequests(res.data.requests))
      .catch((err) => {
        if (err.response?.status === 404) {
          setNoProfile(true);
        } else {
          setError(err.response?.data?.message || 'Failed to load requests');
        }
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadRequests();
  }, []);

  const updateStatus = async (id, status) => {
    if (status === 'completed' && !photoFiles[id]) {
      setPhotoError('Attach a completion photo before marking this job complete.');
      return;
    }
    setPhotoError('');
    setBusyId(id);
    try {
      if (status === 'completed') {
        const formData = new FormData();
        formData.append('status', status);
        formData.append('completionPhoto', photoFiles[id]);
        await api.put(`/requests/${id}/status`, formData);
        toast.success('Job marked as completed.');
      } else {
        await api.put(`/requests/${id}/status`, { status });
        toast.success(status === 'accepted' ? 'Request accepted.' : 'Request declined.');
      }
      loadRequests();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Update failed');
    } finally {
      setBusyId(null);
    }
  };

  const handleFileChange = (id, file) => {
    setPhotoError('');
    setPhotoFiles({ ...photoFiles, [id]: file });
  };

  const phoneLine = (r) => {
    if (!['accepted', 'completed'].includes(r.status)) {
      return <span>Customer phone: shared after you accept</span>;
    }
    const phone = r.customer?.phone;
    return phone
      ? <span>Customer phone: <a href={`tel:${phone}`}>{phone}</a></span>
      : <span>Customer phone: not provided</span>;
  };

  if (noProfile) {
    return (
      <div>
        <h1>Received requests</h1>
        <EmptyState
          icon="✦"
          title="You do not have a provider profile yet"
          actions={<Link to="/become-provider" className="btn-link">Become a provider</Link>}
        >
          Create a profile and an admin will review it before customers can find you.
        </EmptyState>
      </div>
    );
  }

  return (
    <div>
      <header className="page-header">
        <div>
          <h1>Received requests</h1>
          <p className="page-lead">Requests customers have sent to you.</p>
        </div>
        <Link to="/edit-profile" className="btn-link btn-secondary">Edit profile</Link>
      </header>
      <PhoneNotice />

      {error && <p className="alert alert-error" role="alert">{error}</p>}
      {photoError && <p className="alert alert-error" role="alert">{photoError}</p>}

      {loading && <ListSkeleton rows={3} />}

      {!loading && requests.length === 0 && !error && (
        <EmptyState
          icon="✉"
          title="No requests yet"
          actions={<Link to="/edit-profile" className="btn-link">Polish your profile</Link>}
        >
          When a customer books you, the request will show up here.
        </EmptyState>
      )}

      <ul>
        {requests.map((r) => (
          <li key={r._id}>
            <div className="request-head">
              <strong>{r.customer?.name}</strong>
              <span className="request-pills">
                <StatusPill status={r.status} />
                {r.customerConfirmation !== 'pending' && <StatusPill status={r.customerConfirmation} />}
              </span>
            </div>
            <RequestTimeline status={r.status} confirmation={r.customerConfirmation} />
            <p className="meta request-line">{r.location}</p>
            <p className="request-line">{r.description}</p>
            {!['rejected', 'cancelled'].includes(r.status) && (
              <p className="meta request-line">{phoneLine(r)}</p>
            )}

            {r.customerConfirmation === 'disputed' && (
              <div className="dispute-notes">
                <p className="meta">
                  Customer disputed this job: {r.disputeReason || 'no reason given'}
                </p>
                {r.resolvedAt ? (
                  <div className="resolution-note">
                    <span className="pill pill-resolved">Resolved</span>
                    <p className="request-line">{r.resolutionNote}</p>
                    <p className="meta">
                      Resolved by an admin on {new Date(r.resolvedAt).toLocaleDateString()}
                    </p>
                  </div>
                ) : (
                  <p className="meta">An admin is reviewing this dispute.</p>
                )}
              </div>
            )}

            {r.status === 'pending' && (
              <div className="request-actions">
                <button
                  className="btn-success"
                  onClick={() => updateStatus(r._id, 'accepted')}
                  disabled={busyId === r._id}
                >
                  {busyId === r._id ? 'Saving…' : 'Accept'}
                </button>
                <button
                  className="btn-danger"
                  onClick={() => updateStatus(r._id, 'rejected')}
                  disabled={busyId === r._id}
                >
                  {busyId === r._id ? 'Saving…' : 'Decline'}
                </button>
              </div>
            )}

            {r.status === 'accepted' && (
              <div className="request-complete">
                <label className="field field-file">
                  Completion photo
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleFileChange(r._id, e.target.files[0])}
                  />
                </label>
                <button
                  onClick={() => updateStatus(r._id, 'completed')}
                  disabled={busyId === r._id}
                >
                  {busyId === r._id ? 'Saving…' : 'Mark completed'}
                </button>
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

export default ProviderDashboard;
