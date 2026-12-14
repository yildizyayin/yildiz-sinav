#!/usr/bin/env node
/**
 * Canlı Kitap → veritabanı (owner, 9 Dec 2026). Reads every book in data/canli-kitap and prints idempotent SQL:
 *  - the book is tied to the active, verified outcome with its code and grade in the given program year;
 *  - a new book is added; an existing one gets the new pages, title and summary but keeps its state
 *    (an editor's approval or later RETIRED is never undone);
 *  - a book's `onay` decides the state of a new row: { "durum": "APPROVED", ... } is the owner's recorded approval;
 *    anything else waits for the platform editor (REVIEW), who previews and approves it in ANUNEX.
 * Usage: node scripts/live-books-sql.mjs [books dir] > tmp/live-books.sql
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { styleOf } from './content-styles.mjs';

const YEAR = '2027-2028';
const q = (v) => (v === null || v === undefined ? 'NULL' : `'${String(v).replace(/'/g, "''")}'`);

export function bookFiles(dir) {
  return readdirSync(dir).filter((f) => f.endsWith('.json')).sort().map((f) => join(dir, f));
}

export function bookSql(book, file = 'book') {
  for (const k of ['id', 'outcomeCode', 'gradeLevel', 'title', 'book']) if (book?.[k] === undefined || book?.[k] === '') throw new Error(`${file}: ${k} gerekli.`);
  if (!['OWNED', 'LICENSED'].includes(book.rights)) throw new Error(`${file}: çizimlerin hakkı bizde olmalı (rights).`);
  const grade = Number(book.gradeLevel);
  const approved = book.onay?.durum === 'APPROVED';
  const style = styleOf(book, book.book?.lab ? 'KESIF_LAB' : 'CANLI_KITAP', file);
  return `INSERT INTO live_books(id,outcome_id,grade_level,title,summary,book_json,rights,style,status,approved_by,approved_at)
SELECT ${q(book.id)},o.id,o.grade_level,${q(book.title)},${q(book.summary ?? null)},${q(JSON.stringify(book.book))},${q(book.rights)},${q(style)},${approved ? `'APPROVED',(SELECT id FROM users WHERE role='SUPER_ADMIN' AND active=1 AND email IS NOT NULL ORDER BY created_at LIMIT 1),CURRENT_TIMESTAMP` : `'REVIEW',NULL,NULL`}
FROM outcomes o JOIN curriculum_versions cv ON cv.id=o.curriculum_version_id
WHERE o.code=${q(book.outcomeCode)} AND o.grade_level=${grade} AND o.active=1 AND cv.verified=1 AND cv.academic_year='${YEAR}'
ORDER BY o.id LIMIT 1
ON CONFLICT(id) DO UPDATE SET title=excluded.title,summary=excluded.summary,book_json=excluded.book_json,style=excluded.style,updated_at=CURRENT_TIMESTAMP;`;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const dir = process.argv[2] || new URL('../data/canli-kitap/', import.meta.url).pathname;
  const sql = [];
  for (const f of bookFiles(dir)) sql.push(`-- ${f.split('/data/')[1] || f}`, bookSql(JSON.parse(readFileSync(f, 'utf8')), f));
  process.stdout.write(sql.join('\n') + '\n');
}
