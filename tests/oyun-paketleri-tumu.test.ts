import { expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { evaluatedExam } from './helpers/exam-flow';
// @ts-expect-error plain ES module script
import { packFiles, packSql } from '../scripts/oyun-paketleri-sql.mjs';

/**
 * Bütün oyun paketleri (owner, 3 Dec 2026: "tüm oyunları tüm kazanımlara göre yap … sisteme kayıt et ve onayla"):
 * every statement the deploy step will run is valid SQL against the real schema, every pack carries the owner's
 * recorded approval, and no outcome code appears in two packs (one pack per outcome, no doubled games).
 */
const ROOT = new URL('../data/oyun-paketleri/', import.meta.url).pathname;

it('every deploy statement runs against the schema; one pack per outcome; all approved', async () => {
  const t = await evaluatedExam('direct', { outcomes: true });
  try {
    const owner = new Map<string, string>();
    let n = 0;
    for (const f of packFiles(ROOT)) {
      const pack = JSON.parse(readFileSync(f, 'utf8'));
      expect(pack.onay?.durum, f).toBe('APPROVED');
      for (const row of pack.etkinlikler) {
        const key = `${row.kazanim}@${row.sinif}`;
        if (owner.has(key)) expect(owner.get(key), `${key} iki pakette`).toBe(f);
        owner.set(key, f);
      }
      for (const s of packSql(pack, f)) { t.db.prepare(s).run(); n++; }
    }
    expect(n).toBeGreaterThan(1000);
  } finally { t.db.close(); }
}, 120000);
