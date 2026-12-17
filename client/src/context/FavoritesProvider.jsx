import { useCallback, useEffect, useMemo, useState } from 'react';
import api from '../api/axios';
import { useAuth } from './auth';
import { useToast } from './toast';
import { FavoritesContext } from './favorites';

export default function FavoritesProvider({ children }) {
  const { user } = useAuth();
  const toast = useToast();
  const canSave = user?.role === 'customer';
  const [ids, setIds] = useState([]);
  const [busyId, setBusyId] = useState(null);

  // Reset the list during render when the signed-in customer changes, so a new
  // account never inherits the previous one's hearts.
  const listKey = canSave ? user.id : null;
  const [loadedFor, setLoadedFor] = useState(listKey === null ? null : undefined);
  if (listKey !== loadedFor) {
    setLoadedFor(listKey);
    setIds([]);
  }

  // One request per session; every heart on the site reads the same list.
  useEffect(() => {
    if (!canSave) return undefined;
    let alive = true;
    api.get('/favorites')
      .then((res) => {
        if (alive) setIds((res.data.providerIds || []).map(String));
      })
      .catch(() => {
        /* the heart simply starts empty if this fails */
      });
    return () => {
      alive = false;
    };
  }, [canSave, user]);

  const isSaved = useCallback((providerId) => ids.includes(String(providerId)), [ids]);

  const toggle = useCallback(async (providerId) => {
    if (!canSave) return false;
    const key = String(providerId);
    const saved = ids.includes(key);

    setBusyId(key);
    // Optimistic: the heart flips instantly and rolls back if the API disagrees.
    setIds((prev) => (saved ? prev.filter((id) => id !== key) : [...prev, key]));

    try {
      if (saved) await api.delete(`/favorites/${key}`);
      else await api.post(`/favorites/${key}`);
      toast.success(saved ? 'Removed from saved providers.' : 'Saved to your list.');
      return !saved;
    } catch (err) {
      setIds((prev) => (saved ? [...prev, key] : prev.filter((id) => id !== key)));
      toast.error(err.response?.data?.message || 'Could not update your saved providers.');
      return saved;
    } finally {
      setBusyId(null);
    }
  }, [canSave, ids, toast]);

  const value = useMemo(
    () => ({ ids, isSaved, toggle, canSave, busyId }),
    [ids, isSaved, toggle, canSave, busyId]
  );

  return <FavoritesContext.Provider value={value}>{children}</FavoritesContext.Provider>;
}
