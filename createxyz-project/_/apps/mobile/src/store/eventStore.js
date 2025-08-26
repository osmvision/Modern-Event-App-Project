import { create } from 'zustand';

const useEventStore = create((set, get) => ({
  // État
  events: [],
  favorites: [],
  categories: [
    { id: 'all', name: 'Tous', icon: '🎯' },
    { id: 'Musique', name: 'Musique', icon: '🎵' },
    { id: 'Sport', name: 'Sport', icon: '⚽' },
    { id: 'Art', name: 'Art', icon: '🎨' },
    { id: 'Théâtre', name: 'Théâtre', icon: '🎭' },
    { id: 'Gastronomie', name: 'Gastronomie', icon: '🍽️' },
    { id: 'Culture', name: 'Culture', icon: '📚' },
  ],
  selectedCategory: 'all',
  userLocation: null,
  searchQuery: '',
  loading: false,
  error: null,

  // Actions
  setEvents: (events) => set({ events }),
  
  setFavorites: (favorites) => set({ favorites }),
  
  setSelectedCategory: (category) => set({ selectedCategory: category }),
  
  setUserLocation: (location) => set({ userLocation: location }),
  
  setSearchQuery: (query) => set({ searchQuery: query }),
  
  setLoading: (loading) => set({ loading }),
  
  setError: (error) => set({ error }),

  // Ajouter un événement aux favoris localement
  addToFavorites: (eventId) => set((state) => {
    const isAlreadyFavorite = state.favorites.some(fav => fav.id === eventId);
    if (!isAlreadyFavorite) {
      const event = state.events.find(e => e.id === eventId);
      if (event) {
        return { favorites: [...state.favorites, event] };
      }
    }
    return state;
  }),

  // Retirer un événement des favoris localement
  removeFromFavorites: (eventId) => set((state) => ({
    favorites: state.favorites.filter(fav => fav.id !== eventId)
  })),

  // Vérifier si un événement est en favoris
  isFavorite: (eventId) => {
    const state = get();
    return state.favorites.some(fav => fav.id === eventId);
  },

  // Obtenir les événements filtrés
  getFilteredEvents: () => {
    const state = get();
    let filtered = state.events;

    // Filtrer par catégorie
    if (state.selectedCategory !== 'all') {
      filtered = filtered.filter(event => event.category === state.selectedCategory);
    }

    // Filtrer par recherche
    if (state.searchQuery.trim()) {
      const query = state.searchQuery.toLowerCase();
      filtered = filtered.filter(event => 
        event.title.toLowerCase().includes(query) ||
        event.description?.toLowerCase().includes(query) ||
        event.location.toLowerCase().includes(query)
      );
    }

    return filtered;
  },

  // Réinitialiser les filtres
  resetFilters: () => set({
    selectedCategory: 'all',
    searchQuery: ''
  }),

  // Calculer la distance entre deux points (formule haversine)
  calculateDistance: (lat1, lon1, lat2, lon2) => {
    const R = 6371; // Rayon de la Terre en km
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = 
      Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
      Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
  }
}));

export default useEventStore;