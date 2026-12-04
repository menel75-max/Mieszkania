export const colors = {
  bg: '#F4F1EC',
  card: '#FFFFFF',
  text: '#1D1B18',
  muted: '#6F6A62',
  line: '#E3DED5',
  accent: '#1F5E4E',
  accentSoft: '#DCEAE5',
  warn: '#B5562C',
};

export const SORTS = [
  { key: 'newest', label: 'Najnowsze' },
  { key: 'price_asc', label: 'Cena ↑' },
  { key: 'price_desc', label: 'Cena ↓' },
  { key: 'ppm_asc', label: 'Cena/m² ↑' },
  { key: 'ppm_desc', label: 'Cena/m² ↓' },
  { key: 'area_desc', label: 'Metraż ↓' },
  { key: 'area_asc', label: 'Metraż ↑' },
];

const pln = new Intl.NumberFormat('pl-PL', { maximumFractionDigits: 0 });
export const formatPrice = (v) => (v == null ? '—' : `${pln.format(v)} zł`);
export const formatArea = (v) => (v == null ? '—' : `${String(v).replace('.', ',')} m²`);
export const formatFloor = (f) => (f == null ? null : f === 0 ? 'parter' : `${f} piętro`);
export const formatRooms = (r) => (r == null ? null : r === 1 ? '1 pokój' : r < 5 ? `${r} pokoje` : `${r} pokoi`);

export function timeAgo(iso) {
  if (!iso) return '';
  const days = Math.floor((Date.now() - new Date(iso).getTime()) / 86400e3);
  if (days <= 0) return 'dzisiaj';
  if (days === 1) return 'wczoraj';
  return `${days} dni temu`;
}

export const ROOM_OPTS = [
  { v: 1, label: '1' }, { v: 2, label: '2' }, { v: 3, label: '3' }, { v: 4, label: '4+' },
];
export const FLOOR_OPTS = [
  { v: 0, label: 'Parter' }, { v: 1, label: '1' }, { v: 2, label: '2' }, { v: 3, label: '3' },
  { v: 4, label: '4' }, { v: 5, label: '5+' },
];
export const DAYS_OPTS = [
  { v: null, label: 'Dowolnie' }, { v: 1, label: '24 h' }, { v: 3, label: '3 dni' }, { v: 7, label: '7 dni' }, { v: 30, label: '30 dni' },
];

export const EMPTY_FILTERS = { minPrice: '', maxPrice: '', rooms: [], floors: [], maxDays: null };

export const countFilters = (f) =>
  (f.minPrice || f.maxPrice ? 1 : 0) + (f.rooms.length ? 1 : 0) + (f.floors.length ? 1 : 0) + (f.maxDays ? 1 : 0);
