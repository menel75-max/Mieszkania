// Miasta obsługiwane przez agregator. `voiv` to slug województwa w formacie Otodom.
export const CITIES = [
  { slug: 'warszawa', name: 'Warszawa', voiv: 'mazowieckie' },
  { slug: 'krakow', name: 'Kraków', voiv: 'malopolskie' },
  { slug: 'wroclaw', name: 'Wrocław', voiv: 'dolnoslaskie' },
  { slug: 'poznan', name: 'Poznań', voiv: 'wielkopolskie' },
  { slug: 'gdansk', name: 'Gdańsk', voiv: 'pomorskie' },
  { slug: 'gdynia', name: 'Gdynia', voiv: 'pomorskie' },
  { slug: 'sopot', name: 'Sopot', voiv: 'pomorskie' },
  { slug: 'lodz', name: 'Łódź', voiv: 'lodzkie' },
  { slug: 'katowice', name: 'Katowice', voiv: 'slaskie' },
  { slug: 'lublin', name: 'Lublin', voiv: 'lubelskie' },
  { slug: 'szczecin', name: 'Szczecin', voiv: 'zachodniopomorskie' },
  { slug: 'bydgoszcz', name: 'Bydgoszcz', voiv: 'kujawsko--pomorskie' },
  { slug: 'torun', name: 'Toruń', voiv: 'kujawsko--pomorskie' },
  { slug: 'bialystok', name: 'Białystok', voiv: 'podlaskie' },
  { slug: 'rzeszow', name: 'Rzeszów', voiv: 'podkarpackie' },
  { slug: 'olsztyn', name: 'Olsztyn', voiv: 'warminsko--mazurskie' },
  { slug: 'kielce', name: 'Kielce', voiv: 'swietokrzyskie' },
  { slug: 'opole', name: 'Opole', voiv: 'opolskie' },
  { slug: 'zielona-gora', name: 'Zielona Góra', voiv: 'lubuskie' },
  { slug: 'gorzow-wielkopolski', name: 'Gorzów Wielkopolski', voiv: 'lubuskie' },
  // Mniejsze miasta: serwisy używają innych adresów niż dla dużych miast.
  {
    slug: 'miedzyrzec-podlaski', name: 'Międzyrzec Podlaski', voiv: 'lubelskie',
    otodomPath: 'lubelskie/bialski/gmina-miejska--miedzyrzec-podlaski/miedzyrzec-podlaski',
    adresowo: 'miedzyrzec-podlaski-g',
  },
  {
    slug: 'radzyn-podlaski', name: 'Radzyń Podlaski', voiv: 'lubelskie',
    otodomPath: 'lubelskie/radzynski/gmina-miejska--radzyn-podlaski/radzyn-podlaski',
    adresowo: 'radzyn-podlaski-t',
  },
];

export const cityBySlug = (slug) => CITIES.find((c) => c.slug === slug);

export const CONFIG = {
  port: Number(process.env.PORT || 3000),
  dbPath: process.env.DB_PATH || 'data/mieszkania.db',
  // Lista źródeł oddzielona przecinkami; "mock" = dane testowe bez sieci.
  sources: (process.argv.includes('--mock') ? 'mock' : process.env.SOURCES || 'otodom,olx,morizon,gratka,nieruchomosci-online,domiporta,adresowo,gethome,lento,sprzedawacz,sprzedajemy')
    .split(',').map((s) => s.trim()).filter(Boolean),
  maxPages: Number(process.env.MAX_PAGES || 5),
  // Minimalny odstęp między zapytaniami do jednego hosta (ms) — szanujmy serwisy.
  minDelayMs: Number(process.env.MIN_DELAY_MS || 2000),
  // Co ile minut automatycznie odświeżać oferty (0 = wyłączone).
  refreshMinutes: Number(process.env.REFRESH_MINUTES || 180),
  adminToken: process.env.ADMIN_TOKEN || '',
  // Oferta niewidziana przy N kolejnych importach jest oznaczana jako nieaktywna.
  staleAfterHours: Number(process.env.STALE_AFTER_HOURS || 72),
};
