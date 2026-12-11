import { create } from 'zustand';

interface SearchState {
  open: boolean;
  initialQuery: string;
  openSearch: (q?: string) => void;
  closeSearch: () => void;
}

export const useSearchDialog = create<SearchState>((set) => ({
  open: false,
  initialQuery: '',
  openSearch: (q = '') => set({ open: true, initialQuery: q }),
  closeSearch: () => set({ open: false, initialQuery: '' }),
}));
