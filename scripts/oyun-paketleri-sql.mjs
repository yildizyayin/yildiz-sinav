#!/usr/bin/env node
/**
 * Oyun paketleri → veritabanı (owner, 3 Dec 2026: "tüm oyunları tüm kazanımlara göre yap … sisteme kayıt et ve onayla,
 * problemli bir durum olursa iptal ederiz"). Reads every pack in data/oyun-paketleri and prints idempotent SQL:
 *  - each activity is tied to every active, verified 2027-2028 outcome row with the pack's code and grade (Türkçe
 *    keeps the same code under several themes; each gets the game);
 *  - an activity already there for that outcome (in any state — a rejected one stays rejected) is never added again;
 *  - a pack's `onay` decides the state: { "durum": "APPROVED", ... } is the owner's recorded bulk approval, written as
 *    approved by the platform Super Admin; anything else is saved for review.
 * Plain text fields are built exactly as the Evren Merkezi pack screen builds them (tests compare the two).
 * Usage: node scripts/oyun-paketleri-sql.mjs [packs dir] > tmp/oyun-paketleri.sql
 *    or: node scripts/oyun-paketleri-sql.mjs --parca tmp/oyun-paketleri [packs dir]   (small files for the deploy)
 */
import { mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const YEAR = '2027-2028';
const lines = (s) => String(s ?? '').split('\n').map((x) => x.trim()).filter(Boolean);
const join_ = (v) => (Array.isArray(v) ? v.map((x) => String(x)).join('\n') : String(v ?? ''));
const accept = (s) => { const list = s.split('|').map((x) => x.trim()).filter(Boolean); const n = Number(String(list[0] || '').replace(',', '.')); return list.length === 1 && Number.isFinite(n) ? { numeric: { value: n }, accept: list } : { accept: list }; };

/** The same shapes as src/pages/UniverseCenter.tsx buildContent (PAIRS, SEQUENCE, CLOZE, STEPS). */
export function build(row) {
  const kind = String(row?.tur || '').toUpperCase();
  if (kind === 'PAIRS') {
    const rows = lines(join_(row.ciftler)).map((l) => l.split('=').map((x) => x.trim()));
    if (rows.some((r) => r.length !== 2 || !r[0] || !r[1])) return { error: 'Her satır "sol = sağ" biçiminde olmalı.' };
    return { kind, public: { left: rows.map((r, k) => ({ id: `l${k + 1}`, text: r[0] })), right: rows.map((r, k) => ({ id: `r${k + 1}`, text: r[1] })) }, answer: { pairs: rows.map((_, k) => [`l${k + 1}`, `r${k + 1}`]) } };
  }
  if (kind === 'SEQUENCE') { const it = lines(join_(row.sira)); return { kind, public: { prompt: String(row.yonerge || '') || null, items: it.map((t, k) => ({ id: `s${k + 1}`, text: t })) }, answer: { order: it.map((_, k) => `s${k + 1}`) } }; }
  if (kind === 'CLOZE') {
    const parts = String(row.metin || '').split(/\[([^\]]+)\]/);
    const blanks = [], rules = {}; let text = '';
    parts.forEach((p, k) => { if (k % 2 === 0) text += p; else { const id = `b${blanks.length + 1}`; blanks.push({ id }); rules[id] = accept(p); text += `[${id}]`; } });
    if (!blanks.length) return { error: 'Boşluk yok.' };
    return { kind, public: { text, blanks }, answer: { blanks: rules } };
  }
  if (kind === 'STEPS') {
    const rows = lines(join_(row.adimlar)).map((l) => l.split('=').map((x) => x.trim()));
    if (rows.some((r) => r.length !== 2 || !r[0] || !r[1])) return { error: 'Her adım "adım sorusu = cevap" biçiminde olmalı.' };
    return { kind, public: { problem: String(row.problem || ''), steps: rows.map((r, k) => ({ id: `t${k + 1}`, prompt: r[0] })) }, answer: { steps: Object.fromEntries(rows.map((r, k) => [`t${k + 1}`, accept(r[1])])) } };
  }
  return { error: `Tür "${row?.tur ?? ''}" desteklenmiyor.` };
}

export function packFiles(dir) {
  return readdirSync(dir).sort().flatMap((f) => { const p = join(dir, f); return statSync(p).isDirectory() ? packFiles(p) : f.endsWith('.json') ? [p] : []; });
}

const q = (v) => (v == null ? 'NULL' : `'${String(v).replace(/'/g, "''")}'`);

export function packSql(pack, file = '') {
  const approved = pack?.onay?.durum === 'APPROVED';
  if (pack?.hak !== 'OWNED') throw new Error(`${file}: paket hakkı OWNED olmalı.`);
  const out = [];
  (pack.etkinlikler || []).forEach((row, k) => {
    const b = build(row);
    if (b.error) throw new Error(`${file} #${k + 1}: ${b.error}`);
    const code = String(row.kazanim || '').trim(), grade = Number(row.sinif);
    if (!code || !Number.isInteger(grade)) throw new Error(`${file} #${k + 1}: kazanım kodu ve sınıf gerekli.`);
    const pub = JSON.stringify(b.public), ans = JSON.stringify(b.answer);
    out.push(`INSERT INTO lu_game_contents(id,content_kind,outcome_id,academic_year,grade_level,subject_id,title,public_json,answer_json,owner_type,copyright_status,review_status,reviewed_by,reviewed_at,created_by)
SELECT lower(hex(randomblob(16))),${q(b.kind)},o.id,cv.academic_year,o.grade_level,o.subject_id,${q(row.baslik || null)},${q(pub)},${q(ans)},'PLATFORM','OWNED',${approved ? `'APPROVED',(SELECT id FROM users WHERE role='SUPER_ADMIN' AND active=1 AND email IS NOT NULL ORDER BY created_at LIMIT 1),CURRENT_TIMESTAMP` : `'REVIEW',NULL,NULL`},NULL
FROM outcomes o JOIN curriculum_versions cv ON cv.id=o.curriculum_version_id
WHERE o.code=${q(code)} AND o.grade_level=${grade} AND o.active=1 AND cv.verified=1 AND cv.academic_year='${YEAR}'
AND NOT EXISTS(SELECT 1 FROM lu_game_contents c WHERE c.outcome_id=o.id AND c.content_kind=${q(b.kind)} AND c.public_json=${q(pub)});`);
  });
  return out;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const args = process.argv.slice(2);
  const at = args.indexOf('--parca');
  const outDir = at >= 0 ? args.splice(at, 2)[1] : null;
  const dir = args[0] || new URL('../data/oyun-paketleri/', import.meta.url).pathname;
  if (!outDir) {
    const sql = [];
    for (const f of packFiles(dir)) sql.push(`-- ${f.split('/data/')[1] || f}`, ...packSql(JSON.parse(readFileSync(f, 'utf8')), f));
    process.stdout.write(sql.join('\n') + '\n');
  } else {
    // One big file (11+ MB) made `wrangler d1 execute --file` finish the import and then fail while polling
    // ("Not currently importing anything", 3 Dec 2026). Small files of whole statements avoid that; the SQL is
    // idempotent, so a part can simply be run again.
    const MAX = 400_000;
    mkdirSync(outDir, { recursive: true });
    let part = [], size = 0, n = 0;
    const flush = () => { if (!part.length) return; n += 1; writeFileSync(join(outDir, `${String(n).padStart(3, '0')}.sql`), part.join('\n') + '\n'); part = []; size = 0; };
    for (const f of packFiles(dir)) {
      for (const st of packSql(JSON.parse(readFileSync(f, 'utf8')), f)) {
        const len = Buffer.byteLength(st);
        if (size && size + len > MAX) flush();
        part.push(st); size += len + 1;
      }
    }
    flush();
    process.stdout.write(`${n} parça yazıldı: ${outDir}\n`);
  }
}
