import { createContext, useContext } from 'react';

// Safe defaults keep components usable outside the provider (guest previews,
// tests) — nothing renders a heart unless the user can actually save.
export const FavoritesContext = createContext({
  ids: [],
  isSaved: () => false,
  toggle: async () => false,
  canSave: false,
  busyId: null
});

export function useFavorites() {
  return useContext(FavoritesContext);
}
