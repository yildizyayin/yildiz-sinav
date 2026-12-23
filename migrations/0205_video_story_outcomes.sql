-- Videolu Hikâye ↔ kazanım, eğitim yılına göre (owner, 1 Dec 2026: "müfredat değişirse … 5'in birinci kazanımı 5'in
-- 7'nci kazanımı olursa ya da 7. sınıf kazanımı olursa … bu videolara uydurabilir miyiz"). A story is a piece of topic
-- content; which outcome (and so which grade) it serves is kept per academic year. A new program gets suggested links
-- that the editor confirms; nothing reaches students unconfirmed. Older years keep their links (history is not rewritten).
CREATE TABLE IF NOT EXISTS video_story_outcomes (
  story_id TEXT NOT NULL REFERENCES video_stories(id) ON DELETE CASCADE,
  academic_year TEXT NOT NULL,
  outcome_id TEXT NOT NULL REFERENCES outcomes(id) ON DELETE CASCADE,
  grade_level INTEGER NOT NULL CHECK(grade_level BETWEEN 1 AND 12),
  relation TEXT NOT NULL DEFAULT 'SAME' CHECK(relation IN ('SAME','EQUIVALENT','PARTIAL')),
  status TEXT NOT NULL DEFAULT 'SUGGESTED' CHECK(status IN ('SUGGESTED','CONFIRMED','REJECTED')),
  score REAL,
  decided_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  decided_at TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (story_id, academic_year, outcome_id)
);
CREATE INDEX IF NOT EXISTS idx_vso_year_grade ON video_story_outcomes(academic_year, grade_level, status);

-- the stories made so far serve the outcome they were made for, in that outcome's own program year
INSERT OR IGNORE INTO video_story_outcomes(story_id,academic_year,outcome_id,grade_level,relation,status,decided_at)
SELECT v.id, cv.academic_year, v.outcome_id, v.grade_level, 'SAME', 'CONFIRMED', CURRENT_TIMESTAMP
FROM video_stories v JOIN outcomes o ON o.id=v.outcome_id JOIN curriculum_versions cv ON cv.id=o.curriculum_version_id;
