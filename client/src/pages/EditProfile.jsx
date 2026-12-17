import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { useToast } from '../context/toast';
import useDocumentTitle from '../hooks/useDocumentTitle';

const MAX_GALLERY = 6;
const MIN_GALLERY = 3;

function EditProfile() {
  useDocumentTitle('Provider profile');

  const navigate = useNavigate();
  const toast = useToast();
  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState(null);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [gallery, setGallery] = useState([]);
  const [galleryFile, setGalleryFile] = useState(null);
  const [galleryError, setGalleryError] = useState('');
  const [uploading, setUploading] = useState(false);
  const [removingId, setRemovingId] = useState(null);
  // Bumping this remounts the file input so the chosen file is cleared.
  const [fileKey, setFileKey] = useState(0);

  useEffect(() => {
    Promise.all([api.get('/providers/me'), api.get('/categories')])
      .then(([meRes, catRes]) => {
        const p = meRes.data.provider;
        setCategories(catRes.data.categories);
        setForm({
          businessName: p.businessName || '',
          category: p.category?._id || p.category || '',
          city: p.location?.city || '',
          address: p.location?.address || '',
          experienceYears: p.experienceYears ?? '',
          description: p.description || '',
          priceFrom: p.priceFrom ?? '',
          acceptingRequests: p.acceptingRequests !== false
        });
        setGallery(p.gallery || []);
      })
      .catch((err) => {
        if (err.response?.status === 404) navigate('/become-provider');
        else setError(err.response?.data?.message || 'Could not load your profile');
      });
  }, [navigate]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm({ ...form, [name]: type === 'checkbox' ? checked : value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (saving) return;
    setError('');
    setSaving(true);
    try {
      await api.put('/providers/me', {
        businessName: form.businessName,
        category: form.category,
        location: { city: form.city, address: form.address },
        experienceYears: form.experienceYears === '' ? undefined : Number(form.experienceYears),
        description: form.description,
        priceFrom: form.priceFrom === '' ? undefined : Number(form.priceFrom),
        acceptingRequests: form.acceptingRequests
      });
      toast.success('Profile updated.');
    } catch (err) {
      const message = err.response?.data?.errors?.[0]?.msg || err.response?.data?.message || 'Could not save changes';
      setError(message);
      toast.error(message);
    } finally {
      setSaving(false);
    }
  };


  const uploadPhoto = async (event) => {
    event.preventDefault();
    if (uploading) return undefined;
    if (!galleryFile) {
      setGalleryError('Choose an image to upload first.');
      return undefined;
    }
    setGalleryError('');
    setUploading(true);
    try {
      const data = new FormData();
      data.append('photo', galleryFile);
      const res = await api.post('/providers/me/gallery', data);
      setGallery(res.data.gallery || []);
      setGalleryFile(null);
      setFileKey((key) => key + 1);
      toast.success('Work photo added.');
    } catch (err) {
      const message = err.response?.data?.message || 'Could not upload that photo';
      setGalleryError(message);
      toast.error(message);
    } finally {
      setUploading(false);
    }
    return undefined;
  };

  const removePhoto = async (photoId) => {
    setGalleryError('');
    setRemovingId(photoId);
    try {
      const res = await api.delete(`/providers/me/gallery/${photoId}`);
      setGallery(res.data.gallery || []);
      toast.success('Photo removed.');
    } catch (err) {
      const message = err.response?.data?.message || 'Could not remove that photo';
      setGalleryError(message);
      toast.error(message);
    } finally {
      setRemovingId(null);
    }
  };

  if (!form) {
    return error ? (
      <div>
        <h1>Provider profile</h1>
        <p className="alert alert-error" role="alert">{error}</p>
      </div>
    ) : (
      <p className="meta">Loading profile…</p>
    );
  }

  return (
    <div>
      <h1>Provider profile</h1>
      <p className="page-lead">Keep your details up to date so customers can trust you.</p>
      {error && <p className="alert alert-error" role="alert">{error}</p>}

      <form onSubmit={handleSubmit}>
        <label className="field">
          Business name
          <input name="businessName" value={form.businessName} onChange={handleChange} required />
        </label>

        <label className="field">
          Category
          <select name="category" value={form.category} onChange={handleChange} required>
            <option value="">Select category</option>
            {categories.map((c) => (
              <option key={c._id} value={c._id}>{c.name}</option>
            ))}
          </select>
        </label>

        <label className="field">
          City
          <input name="city" value={form.city} onChange={handleChange} required />
        </label>

        <label className="field">
          Address / service area <span className="optional">(optional)</span>
          <input name="address" value={form.address} onChange={handleChange} />
        </label>

        <div className="field-row">
          <label className="field">
            Years of experience
            <input name="experienceYears" type="number" min="0" value={form.experienceYears} onChange={handleChange} />
          </label>
          <label className="field">
            Starting price (₹)
            <input name="priceFrom" type="number" min="0" placeholder="e.g. 300" value={form.priceFrom} onChange={handleChange} />
          </label>
        </div>

        <label className="field">
          About your services
          <textarea name="description" value={form.description} onChange={handleChange} />
        </label>

        <label className="checkbox-field">
          <input type="checkbox" name="acceptingRequests" checked={form.acceptingRequests} onChange={handleChange} />
          I&apos;m currently accepting new requests
        </label>

        <div className="form-actions">
          <button type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save changes'}</button>
        </div>
      </form>

      <section className="gallery-editor">
        <h2>Past work photos</h2>
        <p className="page-lead">
          Add 3 to 6 photos of finished jobs. Customers see them on your public profile.
        </p>

        {galleryError && <p className="alert alert-error" role="alert">{galleryError}</p>}

        {gallery.length > 0 && (
          <ul className="gallery-grid gallery-edit">
            {gallery.map((photo, index) => (
              <li key={photo._id}>
                <img
                  src={photo.url}
                  alt={`Work photo ${index + 1} for your profile`}
                />
                <button
                  type="button"
                  className="gallery-remove"
                  onClick={() => removePhoto(photo._id)}
                  disabled={removingId === photo._id}
                  aria-label={`Remove work photo ${index + 1}`}
                >
                  {removingId === photo._id ? '…' : '×'}
                </button>
              </li>
            ))}
          </ul>
        )}

        <p className="meta">
          {gallery.length} of {MAX_GALLERY} photos
          {gallery.length < MIN_GALLERY && ` · add ${MIN_GALLERY - gallery.length} more to reach the recommended ${MIN_GALLERY}`}
        </p>

        {gallery.length < MAX_GALLERY ? (
          <form className="gallery-form" onSubmit={uploadPhoto}>
            <label className="field field-file">
              Add a work photo <span className="optional">(image, max 10 MB)</span>
              <input
                key={fileKey}
                type="file"
                accept="image/*"
                onChange={(e) => {
                  setGalleryFile(e.target.files[0] || null);
                  setGalleryError('');
                }}
              />
            </label>
            <div className="form-actions">
              <button type="submit" disabled={uploading || !galleryFile}>
                {uploading ? 'Uploading…' : 'Upload photo'}
              </button>
            </div>
          </form>
        ) : (
          <p className="alert alert-info">
            You have the maximum of {MAX_GALLERY} photos. Remove one to add another.
          </p>
        )}
      </section>
    </div>
  );
}

export default EditProfile;
