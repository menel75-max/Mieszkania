// Położenie ofert domów i działek: współrzędne z ogłoszenia albo nazwa miejscowości
// rozpoznana w słowniku miejscowości z OpenStreetMap (src/gazetteer.json, ~25 km wokół obszarów).
import { readFileSync } from 'node:fs';
import { haversineMeters } from './normalize.js';

const GAZ = JSON.parse(readFileSync(new URL('./gazetteer.json', import.meta.url), 'utf8'));
export const fold = (s) => String(s || '').toLowerCase().replace(/ł/g, 'l').normalize('NFD').replace(/[̀-ͯ]/g, '')
  .replace(/[^a-z0-9]+/g, ' ').trim();
const BY_NAME = new Map();
for (const [name, lat, lng] of GAZ) {
  const k = fold(name);
  if (!BY_NAME.has(k)) BY_NAME.set(k, []);
  BY_NAME.get(k).push({ name, lat, lng });
}
const NAMES = [...BY_NAME.keys()].sort((a, b) => b.length - a.length);
const NOISE = /^(mieszkanie|mieszkania|dom|domy|dzialka|dzialki|grunt|grunty|gm|gmina|pow|powiat|ul|al|woj|wojewodztwo|lubelskie|okolice)\s+/;

export const km = (a, b) => haversineMeters(a.lat, a.lng, b.lat, b.lng) / 1000;
const nearest = (cands, center) => cands.reduce((best, c) => (!best || km(c, center) < km(best, center) ? c : best), null);

/** Rozpoznaje miejscowość z tekstu typu „Radzyń Podlaski, Kocka", „dom Biała, gm. Radzyń", „wola-osowinska". */
export function resolveLocality(text, center) {
  if (!text) return null;
  const parts = String(text).replace(/-/g, ' ').split(/[,;|()/]/).map((p) => fold(p)).filter(Boolean);
  for (let p of parts) {
    for (let i = 0; i < 3 && NOISE.test(p); i++) p = p.replace(NOISE, '');
    if (BY_NAME.has(p)) return nearest(BY_NAME.get(p), center);
  }
  const all = ` ${parts.join(' ')} `;
  for (const n of NAMES) {
    if (n.length >= 4 && all.includes(` ${n} `)) return nearest(BY_NAME.get(n), center);
  }
  return null;
}

/**
 * Położenie oferty względem środka obszaru. Zwraca { dist, loc } albo null, gdy nie da się ustalić.
 * Współrzędne odległe o ponad 60 km uznajemy za błędne (np. środek województwa).
 */
export function locate(raw, center) {
  const lat = Number(raw.lat), lng = Number(raw.lng);
  const byName = resolveLocality(raw.locality, center);
  if (Number.isFinite(lat) && Number.isFinite(lng) && lat && lng) {
    const d = km({ lat, lng }, center);
    if (d < 60) return { dist: d, loc: byName?.name || raw.locality || null };
  }
  if (byName) return { dist: km(byName, center), loc: byName.name };
  return null;
}
