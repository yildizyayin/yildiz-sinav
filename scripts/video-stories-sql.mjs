#!/usr/bin/env node
/**
 * Videolu Hikâye → veritabanı (owner, 7 Dec 2026: "video hikayeleri bitirmem gerekiyor … sen direkt canlıya al onay
 * beklemeden"). Reads every story in data/video-stories (not the *-voice.json voice scripts) and prints idempotent SQL:
 *  - the story is tied to the active, verified outcome with its code and grade in the given program year;
 *  - a new story is added; an existing one gets the new graph, title and summary but keeps its state
 *    (an editor's later RETIRED or REVIEW is never undone);
 *  - a story's `onay` decides the state of a new row: { "durum": "APPROVED", ... } is the owner's recorded approval,
 *    written as approved by the platform Super Admin; anything else waits for the editor (REVIEW);
 *  - the story's link to that outcome for the year is written as CONFIRMED (the outcome it was made for).
 * Usage: node scripts/video-stories-sql.mjs [stories dir] > tmp/video-stories.sql
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { styleOf } from './content-styles.mjs';

const YEAR = '2027-2028';
const q = (v) => (v === null || v === undefined ? 'NULL' : `'${String(v).replace(/'/g, "''")}'`);

export function storyFiles(dir) {
  return readdirSync(dir).filter((f) => f.endsWith('.json') && !f.endsWith('-voice.json')).sort().map((f) => join(dir, f));
}

export function storySql(story, file = 'story') {
  for (const k of ['id', 'outcomeCode', 'gradeLevel', 'title', 'graph']) if (story?.[k] === undefined || story?.[k] === '') throw new Error(`${file}: ${k} gerekli.`);
  if (!['OWNED', 'LICENSED'].includes(story.rights)) throw new Error(`${file}: videoların hakkı bizde olmalı (rights).`);
  const grade = Number(story.gradeLevel);
  const approved = story.onay?.durum === 'APPROVED';
  const graph = JSON.stringify({ ...story.graph, note: story.note ?? null });
  const style = styleOf(story, 'SINIF_MACERASI', file);
  const outcome = `FROM outcomes o JOIN curriculum_versions cv ON cv.id=o.curriculum_version_id
WHERE o.code=${q(story.outcomeCode)} AND o.grade_level=${grade} AND o.active=1 AND cv.verified=1 AND cv.academic_year='${YEAR}'`;
  return [
    `INSERT INTO video_stories(id,outcome_id,grade_level,title,summary,graph_json,rights,style,status,approved_by,approved_at)
SELECT ${q(story.id)},o.id,o.grade_level,${q(story.title)},${q(story.summary ?? null)},${q(graph)},${q(story.rights)},${q(style)},${approved ? `'APPROVED',(SELECT id FROM users WHERE role='SUPER_ADMIN' AND active=1 AND email IS NOT NULL ORDER BY created_at LIMIT 1),CURRENT_TIMESTAMP` : `'REVIEW',NULL,NULL`}
${outcome}
ORDER BY o.id LIMIT 1
ON CONFLICT(id) DO UPDATE SET title=excluded.title,summary=excluded.summary,graph_json=excluded.graph_json,style=excluded.style,updated_at=CURRENT_TIMESTAMP;`,
    `INSERT OR IGNORE INTO video_story_outcomes(story_id,academic_year,outcome_id,grade_level,relation,status,decided_at)
SELECT v.id,cv.academic_year,o.id,o.grade_level,'SAME','CONFIRMED',CURRENT_TIMESTAMP
FROM video_stories v JOIN outcomes o ON o.id=v.outcome_id JOIN curriculum_versions cv ON cv.id=o.curriculum_version_id
WHERE v.id=${q(story.id)} AND cv.academic_year='${YEAR}';`,
  ];
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const dir = process.argv[2] || new URL('../data/video-stories/', import.meta.url).pathname;
  const sql = [];
  for (const f of storyFiles(dir)) sql.push(`-- ${f.split('/data/')[1] || f}`, ...storySql(JSON.parse(readFileSync(f, 'utf8')), f));
  process.stdout.write(sql.join('\n') + '\n');
}
