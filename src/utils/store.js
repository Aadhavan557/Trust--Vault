import { createStore } from 'zustand/vanilla';

export const useStore = createStore((set) => ({
  documents: [], // Array of { id, source, data, ocrData, status, score }
  addDocument: (doc) => set((state) => ({ documents: [...state.documents, doc] })),
  updateDocument: (id, updates) => set((state) => ({
    documents: state.documents.map(d => d.id === id ? { ...d, ...updates } : d)
  })),
  clearDocuments: () => set({ documents: [] }),
}));
