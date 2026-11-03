import { useEffect, useState } from 'react';
import api from '../api/axios';
import AdminTabs from '../components/AdminTabs';

function AdminCategories() {
  const [categories, setCategories] = useState([]);
  const [name, setName] = useState('');
  const [error, setError] = useState('');

  const loadCategories = () => {
    api.get('/categories').then((res) => setCategories(res.data.categories));
  };

  useEffect(() => {
    loadCategories();
  }, []);

  const slugify = (text) => text.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

  const addCategory = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await api.post('/categories', { name, slug: slugify(name) });
      setName('');
      loadCategories();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to add category');
    }
  };

  const deleteCategory = async (cat) => {
    if (!window.confirm(`Delete "${cat.name}"? This cannot be undone.`)) return;
    setError('');
    try {
      await api.delete(`/categories/${cat._id}`);
      loadCategories();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete category');
    }
  };

  return (
    <div>
      <AdminTabs />
      <h1>Categories</h1>
      <p className="page-lead">{categories.length} categories available to customers and providers.</p>
      {error && <p style={{ color: 'red' }}>{error}</p>}

      <form className="inline-form" onSubmit={addCategory}>
        <input placeholder="New category name" value={name} onChange={(e) => setName(e.target.value)} required />
        <button type="submit">Add Category</button>
      </form>

      <ul>
        {categories.map((cat) => (
          <li key={cat._id} className="row">
            <span style={{ fontWeight: 500 }}>{cat.name}</span>
            <button className="btn-danger" onClick={() => deleteCategory(cat)}>Delete</button>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default AdminCategories;