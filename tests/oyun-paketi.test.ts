import { expect, it } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { evaluatedExam } from './helpers/exam-flow';
import { packToItems } from '../src/components/universe/ContentPack';
import { validateContent } from '../worker/lib/learning-universe/grading';
import { gamesFor } from '../worker/lib/learning-universe/review-bundle';

/**
 * Oyun paketleri (owner, 3 Dec 2026: "her kazanım için oyun üretimi"; kazanım bazında önizle, tek tıkla onayla).
 * Every pack in data/oyun-paketleri builds and passes the server's checks; the standard pack (2 eşleştirme, 2 sıralama,
 * 3 boşluk) opens at least four games and the final. The Super Admin decides one outcome's activities in one step.
 */
const ROOT = new URL('../data/oyun-paketleri/', import.meta.url).pathname;
const packs = (dir: string): string[] => readdirSync(dir).flatMap((f) => { const p = join(dir, f); return statSync(p).isDirectory() ? packs(p) : f.endsWith('.json') ? [p] : []; });

it('every pack builds and passes the server’s checks; a standard pack opens four games and the final', () => {
  const files = packs(ROOT);
  expect(files.length).toBeGreaterThan(0);
  for (const f of files) {
    const pack = JSON.parse(readFileSync(f, 'utf8'));
    expect(pack.hak, f).toBe('OWNED');
    const { items, errors } = packToItems(pack);
    expect(errors, f).toEqual([]);
    for (const i of items) expect(validateContent(i.contentKind, i.public, i.answer), `${f} #${i.row}`).toEqual([]);
    const byOutcome = new Map<string, Record<string, number>>();
    for (const i of items) { const c = byOutcome.get(i.outcomeCode) || {}; c[i.contentKind] = (c[i.contentKind] || 0) + 1; byOutcome.set(i.outcomeCode, c); }
    for (const [code, c] of byOutcome) {
      expect(c.PAIRS || 0, `${code} eşleştirme`).toBeGreaterThanOrEqual(2);
      expect(c.SEQUENCE || 0, `${code} sıralama`).toBeGreaterThanOrEqual(2);
      expect(c.CLOZE || 0, `${code} boşluk`).toBeGreaterThanOrEqual(3);
      expect(gamesFor(c)).toEqual(expect.arrayContaining(['Kavram Eşleştirme · Hafıza Kartları', 'Sırala', 'Boşluk Doldurma', 'Kazanım Finali']));
    }
  }
});

it('the Super Admin sees one outcome’s waiting activities with their keys and decides them in one step', async () => {
  const t = await evaluatedExam('direct', { outcomes: true });
  try {
    t.db.exec(`INSERT OR IGNORE INTO subjects(id,code,name,category) VALUES('sub_fen','FEN','Fen Bilimleri','NUMERIC');
      INSERT INTO outcomes(id,curriculum_version_id,subject_id,grade_level,code,topic,title,official,active) VALUES('o_fen1','cv8','sub_fen',8,'FB.8.9.1','Mevsimler','Mevsimlerin oluşumunu açıklar.',1,1);`);
    const pack = { hak: 'OWNED', etkinlikler: [
      { kazanim: 'FB.8.9.1', sinif: 8, tur: 'PAIRS', baslik: 'Kavramlar', ciftler: ['Eksen eğikliği = Mevsimlerin nedeni', 'Yaz = Işınlar dik', 'Kış = Işınlar eğik'] },
      { kazanim: 'FB.8.9.1', sinif: 8, tur: 'SEQUENCE', yonerge: 'Sırala.', sira: ['İlkbahar', 'Yaz', 'Sonbahar', 'Kış'] },
      { kazanim: 'FB.8.9.1', sinif: 8, tur: 'CLOZE', metin: 'Mevsimler eksen [eğikliği] nedeniyle oluşur.' },
      { kazanim: 'FB.8.9.1', sinif: 8, tur: 'CLOZE', metin: '21 Haziran’da Kuzey Yarım Küre’de [yaz] başlar.' },
    ] };
    const { items } = packToItems(pack);
    const sent = await t.request('/api/reporting/universe/contents/bulk', 'POST', { items }, 'admin');
    expect(sent.response.status, sent.text).toBe(201);

    expect((await t.request('/api/reporting/universe/bundles', 'GET', undefined, 'teacher')).response.status).toBe(403);
    const list = (await t.request('/api/reporting/universe/bundles?gradeLevel=8', 'GET', undefined, 'admin')).data.bundles;
    expect(list).toHaveLength(1);
    const b = list[0];
    expect(b.outcome).toMatchObject({ code: 'FB.8.9.1', gradeLevel: 8 });
    expect(b.items).toHaveLength(4);
    expect(b.items.find((i: any) => i.kind === 'CLOZE').answer.blanks.b1.accept).toBeTruthy();     // the key is shown to the reviewer
    expect(b.gamesNow).toEqual([]);
    expect(b.gamesAfter).toEqual(['Kavram Eşleştirme · Hafıza Kartları', 'Sırala', 'Boşluk Doldurma', 'Kazanım Finali']);

    // an activity with unclear rights cannot be approved: the whole step stops and names it
    const seq = b.items.find((i: any) => i.kind === 'SEQUENCE').id;
    t.db.prepare(`UPDATE lu_game_contents SET copyright_status='UNKNOWN' WHERE id=?`).run(seq);
    const stop = await t.request(`/api/reporting/universe/bundles/${b.outcome.id}/decide`, 'POST', { approve: b.items.map((i: any) => i.id) }, 'admin');
    expect(stop.response.status).toBe(409);
    expect(stop.data.error.details.problems.map((p: any) => p.id)).toEqual([seq]);
    expect(t.db.prepare(`SELECT count(*) n FROM lu_game_contents WHERE review_status='REVIEW'`).get()).toMatchObject({ n: 4 });

    // untick it: the rest approved, it rejected, in one step
    const done = await t.request(`/api/reporting/universe/bundles/${b.outcome.id}/decide`, 'POST', { approve: b.items.filter((i: any) => i.id !== seq).map((i: any) => i.id) }, 'admin');
    expect(done.response.status, done.text).toBe(200);
    expect(done.data).toMatchObject({ outcomeCode: 'FB.8.9.1', approved: 3, rejected: 1 });
    expect(t.db.prepare(`SELECT review_status s,count(*) n,max(reviewed_by) by_ FROM lu_game_contents GROUP BY review_status ORDER BY s`).all()).toEqual([{ s: 'APPROVED', n: 3, by_: 'admin' }, { s: 'REJECTED', n: 1, by_: 'admin' }]);
    expect((await t.request('/api/reporting/universe/bundles', 'GET', undefined, 'admin')).data.bundles).toEqual([]);
    expect((await t.request(`/api/reporting/universe/bundles/${b.outcome.id}/decide`, 'POST', { approve: [] }, 'admin')).response.status).toBe(404);
  } finally { t.db.close(); }
}, 60000);
