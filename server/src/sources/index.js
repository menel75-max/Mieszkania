import { otodom } from './otodom.js';
import { olx } from './olx.js';
import { adresowo } from './adresowo.js';
import { morizon, gratka } from './morizon.js';
import { nieruchomosciOnline } from './nol.js';
import { domiporta } from './domiporta.js';
import { mock } from './mock.js';

// Aby dodać nowy serwis: utwórz obiekt { name, label, fetchCity(city, opts) } i dopisz go tutaj.
export const SOURCES = Object.fromEntries(
  [otodom, olx, morizon, gratka, nieruchomosciOnline, domiporta, adresowo, mock].map((s) => [s.name, s]),
);

export const SOURCE_LABELS = Object.fromEntries(Object.values(SOURCES).map((s) => [s.name, s.label]));
