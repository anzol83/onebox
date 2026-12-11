import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { brand } from '../config/brand';

export type Theme = 'light' | 'dark' | 'system';
const MAX_RECENT = 10;

interface PreferencesState {
  theme: Theme;
  favorites: string[];
  recent: string[];
  setTheme: (t: Theme) => void;
  toggleFavorite: (id: string) => void;
  isFavorite: (id: string) => boolean;
  recordVisit: (id: string) => void;
  clearRecent: () => void;
}

/** User preferences persisted in localStorage. No account or server involved. */
export const usePreferences = create<PreferencesState>()(
  persist(
    (set, get) => ({
      theme: 'system',
      favorites: [],
      recent: [],
      setTheme: (theme) => set({ theme }),
      toggleFavorite: (id) =>
        set((s) => ({
          favorites: s.favorites.includes(id) ? s.favorites.filter((f) => f !== id) : [id, ...s.favorites],
        })),
      isFavorite: (id) => get().favorites.includes(id),
      recordVisit: (id) => set((s) => ({ recent: [id, ...s.recent.filter((r) => r !== id)].slice(0, MAX_RECENT) })),
      clearRecent: () => set({ recent: [] }),
    }),
    {
      name: brand.storageKey,
      version: 1,
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({ theme: s.theme, favorites: s.favorites, recent: s.recent }),
    },
  ),
);
