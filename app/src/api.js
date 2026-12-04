import Constants from 'expo-constants';

// Adres backendu: zmienna EXPO_PUBLIC_API_URL lub "extra.apiUrl" w app.json.
const API_URL = process.env.EXPO_PUBLIC_API_URL || Constants.expoConfig?.extra?.apiUrl || 'http://localhost:3000';

async function get(path) {
  const res = await fetch(`${API_URL}${path}`);
  if (!res.ok) throw new Error(`Błąd serwera (${res.status})`);
  return res.json();
}

export const fetchCities = () => get('/api/cities');

export function fetchListings({ city, sort, filters = {}, page = 1, limit = 20 }) {
  // Ręczne składanie zapytania — URLSearchParams w React Native ma niepełną implementację.
  const params = { city, sort, page, limit };
  const q = { set: (k, v) => { params[k] = v; } };
  const digits = (v) => String(v || '').replace(/\D/g, '');
  if (digits(filters.minPrice)) q.set('minPrice', digits(filters.minPrice));
  if (digits(filters.maxPrice)) q.set('maxPrice', digits(filters.maxPrice));
  if (filters.rooms?.length) q.set('rooms', filters.rooms.join(','));
  if (filters.floors?.length) q.set('floors', filters.floors.join(','));
  if (filters.maxDays) q.set('maxDays', String(filters.maxDays));
  const qs = Object.entries(params).map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&');
  return get(`/api/listings?${qs}`);
}

export const fetchListing = (id) => get(`/api/listings/${encodeURIComponent(id)}`);
