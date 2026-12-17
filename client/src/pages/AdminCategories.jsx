import { useEffect, useState } from 'react';
import api from '../api/axios';
import AdminTabs from '../components/AdminTabs';
import { ConfirmDialog } from '../components/Modal';
import { ListSkeleton } from '../components/Skeletons';
import EmptyState from '../components/EmptyState';
import { useToast } from '../context/toast';
import useDocumentTitle from '../hooks/useDocumentTitle';

function AdminCategories() {
  useDocumentTitle('Categories');

  const toast = useToast();
  const [categories, setCategories] = useState([]);
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadCategories = () => {
    api.get('/categories')
      .then((res) => setCategories(res.data.categories))
      .catch((err) => setError(err.response?.data?.message || 'Failed to load categories'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadCategories();
  }, []);

  const slugify = (text) => text.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

  const addCategory = async (e) => {
    e.preventDefault();
    if (adding) return;
    setError('');
    setAdding(true);
    try {
      await api.post('/categories', { name, slug: slugify(name) });
      toast.success(`"${name}" added.`);
      setName('');
      loadCategories();
    } catch (err) {
      const message = err.response?.data?.errors?.[0]?.msg || err.response?.data?.message || 'Failed to add category';
      setError(message);
      toast.error(message);
    } finally {
      setAdding(false);
    }
  };

  const deleteCategory = async () => {
    setDeleting(true);
    try {
      await api.delete(`/categories/${deleteTarget._id}`);
      toast.success(`"${deleteTarget.name}" deleted.`);
      setDeleteTarget(null);
      loadCategories();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete category');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div>
      <AdminTabs />
      <h1>Categories</h1>
      <p className="page-lead">
        {loading ? 'Loading categories…' : `${categories.length} categories available to customers and providers.`}
      </p>
      {error && <p className="alert alert-error" role="alert">{error}</p>}

      <form className="inline-form" onSubmit={addCategory}>
        <label className="sr-only" htmlFor="new-category">New category name</label>
        <input
          id="new-category"
          placeholder="New category name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
        />
        <button type="submit" disabled={adding}>{adding ? 'Adding…' : 'Add category'}</button>
      </form>

      {loading && <ListSkeleton rows={4} />}

      {!loading && categories.length === 0 && !error && (
        <EmptyState icon="▤" title="No categories yet">
          Add your first category above so providers can choose what they do.
        </EmptyState>
      )}

      <ul>
        {categories.map((cat) => (
          <li key={cat._id} className="row">
            <span className="row-title">{cat.name}</span>
            <div className="row-actions">
              <button className="btn-danger" onClick={() => setDeleteTarget(cat)}>Delete</button>
            </div>
          </li>
        ))}
      </ul>

      <ConfirmDialog
        open={deleteTarget !== null}
        title="Delete this category?"
        message={deleteTarget ? `"${deleteTarget.name}" will be removed from the list. Existing providers keep their category.` : ''}
        confirmLabel="Delete category"
        cancelLabel="Keep it"
        busy={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={deleteCategory}
      />
    </div>
  );
}

export default AdminCategories;
