import { expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { evaluatedExam } from './helpers/exam-flow';
import { packToItems } from '../src/components/universe/ContentPack';
import { validateContent } from '../worker/lib/learning-universe/grading';
// @ts-expect-error plain ES module script
import { build, packFiles, packSql } from '../scripts/oyun-paketleri-sql.mjs';

/**
 * Oyun paketleri → veritabanı (owner, 3 Dec 2026: "tüm oyunları … sisteme kayıt et ve onayla, problemli bir durum olursa
 * iptal ederiz"). The deploy script builds every activity exactly like the Evren Merkezi pack screen, ties it to each
 * matching 2027-2028 outcome row, writes the owner's recorded approval, and never adds an activity twice — a rejected
 * one stays rejected. Synthetic data only.
 */
const ROOT = new URL('../data/oyun-paketleri/', import.meta.url).pathname;

it('builds every pack’s activities exactly like the pack screen, and each passes the server’s checks', () => {
  for (const f of packFiles(ROOT)) {
    const pack = JSON.parse(readFileSync(f, 'utf8'));
    const screen = packToItems(pack);
    expect(screen.errors, f).toEqual([]);
    pack.etkinlikler.forEach((row: any, k: number) => {
      const b = build(row);
      expect(b.error, `${f} #${k + 1}`).toBeUndefined();
      expect({ public: b.public, answer: b.answer }, `${f} #${k + 1}`).toEqual({ public: screen.items[k].public, answer: screen.items[k].answer });
      expect(validateContent(b.kind, b.public, b.answer), `${f} #${k + 1}`).toEqual([]);
    });
  }
});

it('ties activities to every matching outcome row, writes the recorded approval, and never adds twice', async () => {
  const t = await evaluatedExam('direct', { outcomes: true });
  try {
    t.db.exec(`INSERT OR IGNORE INTO subjects(id,code,name,category) VALUES('sub_tur5','TUR_SENTETIK','Türkçe (sentetik)','VERBAL');
      INSERT INTO curriculum_versions(id,academic_year,grade_level,program_version,verified,program_code,authority) VALUES('cv28','2027-2028',5,'MAARIF-2027',1,'SCHOOL','MEB'),('cv28b','2027-2028',6,'MAARIF-2027',1,'SCHOOL','MEB');
      INSERT INTO outcomes(id,curriculum_version_id,subject_id,grade_level,code,topic,title,official,active) VALUES
        ('o_t1','cv28','sub_tur5',5,'T.Y.5.16','Tema 1','Yazım ve noktalama kurallarını uygulayabilme',1,1),
        ('o_t2','cv28','sub_tur5',5,'T.Y.5.16','Tema 2','Yazım ve noktalama kurallarını uygulayabilme',1,1),
        ('o_t3','cv28b','sub_tur5',6,'T.Y.5.16','Tema 1','Başka sınıf',1,1);`);
    const pack = { hak: 'OWNED', onay: { durum: 'APPROVED' }, etkinlikler: [
      { kazanim: 'T.Y.5.16', sinif: 5, tur: 'CLOZE', baslik: 'Büyük harf', metin: 'Özel isimler [büyük] harfle başlar.' },
      { kazanim: 'T.Y.5.16', sinif: 5, tur: 'PAIRS', ciftler: ['Nokta = Cümle sonu', 'Soru işareti = Soru cümlesi sonu'] },
      { kazanim: 'YOK.5.1', sinif: 5, tur: 'SEQUENCE', yonerge: 'Sırala', sira: ['a', 'b', 'c'] },
    ] };
    const run = () => { for (const s of packSql(pack)) t.db.prepare(s).run(); };
    t.db.exec(`UPDATE users SET email='admin@example.invalid' WHERE id='admin'`);
    run();
    const rows = t.db.prepare(`SELECT outcome_id o,content_kind k,review_status s,reviewed_by r,academic_year y,grade_level g,subject_id sub FROM lu_game_contents ORDER BY o,k`).all();
    const one = (o: string, k: string) => ({ o, k, s: 'APPROVED', r: 'admin', y: '2027-2028', g: 5, sub: 'sub_tur5' });
    expect(rows).toEqual([one('o_t1', 'CLOZE'), one('o_t1', 'PAIRS'), one('o_t2', 'CLOZE'), one('o_t2', 'PAIRS')]);
    // run again: nothing new; a rejected one is not brought back
    t.db.exec(`UPDATE lu_game_contents SET review_status='REJECTED' WHERE outcome_id='o_t1' AND content_kind='CLOZE'`);
    run();
    expect(t.db.prepare(`SELECT count(*) n FROM lu_game_contents`).get()).toMatchObject({ n: 4 });
    expect(t.db.prepare(`SELECT review_status s FROM lu_game_contents WHERE outcome_id='o_t1' AND content_kind='CLOZE'`).get()).toEqual({ s: 'REJECTED' });
    // without the owner's approval in the pack, activities wait for review
    const waiting = { ...pack, onay: undefined, etkinlikler: [{ kazanim: 'T.Y.5.16', sinif: 5, tur: 'CLOZE', metin: 'Cümle [nokta] ile biter.' }] };
    for (const s of packSql(waiting)) t.db.prepare(s).run();
    expect(t.db.prepare(`SELECT review_status s,reviewed_by r FROM lu_game_contents WHERE public_json LIKE '%biter%' ORDER BY outcome_id`).all()).toEqual([{ s: 'REVIEW', r: null }, { s: 'REVIEW', r: null }]);
    expect(() => packSql({ ...pack, hak: 'UNKNOWN' })).toThrow(/OWNED/);
  } finally { t.db.close(); }
}, 60000);
