import { test } from 'node:test';
import assert from 'node:assert/strict';

process.env.DB_PATH = ':memory:';
const { cityBySlug, AREAS } = await import('../src/config.js');
const { ingestCity } = await import('../src/ingest.js');
const { exportStatic } = await import('../src/export.js');
const { mkdtempSync, readFileSync } = await import('node:fs');
const { tmpdir } = await import('node:os');
const { join } = await import('node:path');

test('Domy i działki: tylko w promieniu, z odległością, łączenie duplikatów', async () => {
  for (const a of AREAS) await ingestCity(cityBySlug(a.slug), { sources: ['mock'], log: () => {} });
  const dir = mkdtempSync(join(tmpdir(), 'exp-'));
  exportStatic(dir);
  const cities = JSON.parse(readFileSync(join(dir, 'cities.json'), 'utf8'));
  for (const a of AREAS) {
    const c = cities.find((x) => x.slug === a.slug);
    assert.ok(c, a.slug);
    assert.equal(c.kind, a.kind);
    const { items } = JSON.parse(readFileSync(join(dir, `${a.slug}.json`), 'utf8'));
    assert.ok(items.length > 10, `${a.slug}: ${items.length}`);
    assert.ok(items.every((i) => i.km != null && i.km <= 10.5), `${a.slug} poza promieniem`);
    assert.ok(items.every((i) => i.k === a.kind && i.loc));
    assert.ok(items.some((i) => i.src.length > 1), `${a.slug}: brak połączonych duplikatów`);
    if (a.kind === 'dom') assert.ok(items.some((i) => i.pl > 0 && i.r > 0));
    if (a.kind === 'dzialka') assert.ok(items.every((i) => i.r == null && i.a >= 500));
  }
});
