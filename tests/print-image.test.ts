import { createHash } from 'node:crypto';
import { expect, it } from 'vitest';
import { evaluatedExam } from './helpers/exam-flow';
import { mediaKey } from '../worker/lib/content-package';
import app from '../worker/preview-policy-production-entry';
import { createSession } from '../worker/lib/auth';

/** Baskı görseli (owner, 30 Nov 2026): the package's light print version of a dark image — attached at import or later by re-selecting the package, hash-checked, and used by the printed booklet. Synthetic data only. */
const bytes = (s: string) => new TextEncoder().encode(s);
const sha = (b: Uint8Array) => createHash('sha256').update(b).digest('hex');
const IMG = bytes('dark-jpeg'), PRINT = bytes('light-png'), VID = bytes('mp4');
const m = (b: Uint8Array) => ({ sha256: sha(b), bytes: b.length });
const q = (extra: any = {}) => ({ id: 'FB511-01', outcome: 'FB.5.1.1', stem: 'Görseldeki tabloya göre hangisi doğrudur?', options: { A: 'bir', B: 'iki', C: 'üç', D: 'dört' }, answer: 'B', solution: 'Çünkü iki.', hint: 'İpucu', difficulty: 2, video: m(VID), image: { ...m(IMG), alt: 'Tablo' }, ...extra });
const body = (questions: any[]) => ({ package: 'fen-5', gradeLevel: 5, sourceLabel: 'ANUNEX · 5. Sınıf Fen', copyrightStatus: 'OWNED', outcome: { code: 'FB.5.1.1' }, questions });

async function setup() {
  const t = await evaluatedExam('direct');
  const store = new Map<string, { body: Uint8Array; meta: any }>();
  t.env.FILES = {
    head: async (k: string) => (store.has(k) ? { size: store.get(k)!.body.length, customMetadata: store.get(k)!.meta } : null),
    get: async (k: string) => (store.has(k) ? { size: store.get(k)!.body.length, arrayBuffer: async () => store.get(k)!.body.buffer } : null),
    put: async (k: string, b: ArrayBuffer, o: any) => { store.set(k, { body: new Uint8Array(b), meta: o?.customMetadata || {} }); },
  };
  t.db.exec(`INSERT INTO curriculum_versions(id,academic_year,grade_level,program_version,verified,program_code,authority) VALUES('cv5','2027-2028',5,'MAARIF-2027',1,'SCHOOL','MEB');
    INSERT INTO outcomes(id,curriculum_version_id,subject_id,grade_level,code,topic,title,official,active) VALUES('o511','cv5','sub_fen',5,'FB.5.1.1','Güneş','Güneş’in yapısı.',1,1);`);
  const cookie = (await createSession(t.env, 'admin', new Request('https://app.anunex.com'), false)).headers.get('Set-Cookie')!.split(';')[0];
  const up = (b: Uint8Array, type: string) => (app as any).fetch(new Request(`https://app.anunex.com/api/admin/content-package/media/${sha(b)}`, { method: 'PUT', headers: { Cookie: cookie, Origin: 'https://app.anunex.com', 'Content-Type': type }, body: b }), t.env, { waitUntil() {}, passThroughOnException() {} });
  return { ...t, up };
}

it('attaches the print version to an already imported question when the package is selected again', async () => {
  const t = await setup();
  await t.up(IMG, 'image/jpeg'); await t.up(VID, 'video/mp4');
  let r = await t.request('/api/admin/content-package/commit', 'POST', { ...body([q()]), confirm: true }, 'admin');
  expect(r.data.created, r.text).toBe(1);
  const qid = (t.db.prepare(`SELECT question_id FROM content_package_items WHERE external_id='FB511-01'`).get() as any).question_id;
  // the same package, now with "baski_gorseli": the preview asks only for that file
  r = await t.request('/api/admin/content-package/preview', 'POST', body([q({ printImage: m(PRINT) })]), 'admin');
  expect(r.data.summary).toMatchObject({ exists: 1, printUpdates: 1 });
  expect(r.data.need).toEqual([{ kind: 'PRINT', ...m(PRINT) }]);
  r = await t.request('/api/admin/content-package/commit', 'POST', { ...body([q({ printImage: m(PRINT) })]), confirm: true }, 'admin');
  expect(r.data.printed).toBe(0);                                                     // file not uploaded yet: nothing attached
  await t.up(PRINT, 'image/png');
  r = await t.request('/api/admin/content-package/commit', 'POST', { ...body([q({ printImage: m(PRINT) })]), confirm: true }, 'admin');
  expect(r.data.printed).toBe(1);
  expect(t.db.prepare(`SELECT r2_key,byte_sha256 FROM question_print_images WHERE question_id=?`).get(qid)).toEqual({ r2_key: mediaKey(sha(PRINT)), byte_sha256: sha(PRINT) });
  expect((await t.request('/api/admin/content-package/preview', 'POST', body([q({ printImage: m(PRINT) })]), 'admin')).data.summary.printUpdates).toBe(0);   // a re-run adds nothing
  // a print image needs a screen image
  const bad = await t.request('/api/admin/content-package/preview', 'POST', body([q({ id: 'FB511-02', image: null, printImage: m(PRINT) })]), 'admin');
  expect(bad.data.items[0].errors.join(' ')).toContain('yalnız görselli soruda');
});
