-- Nibiru uyarısı (owner, 2 Dec 2026): "sistem ona başarısız olduğu konularda uyarı verecek". Nibiru opens a fen study
-- itself when the last 30 days of deneme, föy and yazılı show the student struggling with an outcome (1–2 questions:
-- all wrong or blank; 3 or more: under 50%), or when the student missed the lesson that taught it. One study runs at
-- a time; the others wait in line. A reminder after 2 days; the teacher sees "başlamadı" after 7.
ALTER TABLE nibiru_outcome_loops ADD COLUMN origin TEXT NOT NULL DEFAULT 'STUDENT';   -- STUDENT | NIBIRU | MISSED_LESSON
ALTER TABLE nibiru_outcome_loops ADD COLUMN waiting INTEGER NOT NULL DEFAULT 0;       -- 1: in line behind the running fen study
ALTER TABLE nibiru_outcome_loops ADD COLUMN activated_at TEXT;                        -- when it became the running one
ALTER TABLE nibiru_outcome_loops ADD COLUMN started_at TEXT;                          -- when the student first opened it
ALTER TABLE nibiru_outcome_loops ADD COLUMN reminded_at TEXT;
-- staff only: what opened it (counts per source, or the missed lesson's date); never shown to the student
ALTER TABLE nibiru_outcome_loops ADD COLUMN trigger_json TEXT;

-- students whose evidence changed and are due a check (filled by the scheduled job; read when the student opens Evren)
CREATE TABLE IF NOT EXISTS nibiru_trigger_state (
  student_id TEXT PRIMARY KEY REFERENCES student_entities(id) ON DELETE CASCADE,
  due_at TEXT,
  checked_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_nibiru_trigger_due ON nibiru_trigger_state(due_at);
-- the scheduled job's watermark (one row)
CREATE TABLE IF NOT EXISTS nibiru_trigger_watermark (
  id INTEGER PRIMARY KEY CHECK(id = 1),
  since TEXT NOT NULL
);

-- struggling students on outcomes that have nothing to study with yet (no story, game or 5 approved questions):
-- no empty study is opened; the class's teacher sees one line per outcome instead
CREATE TABLE IF NOT EXISTS nibiru_content_gaps (
  institution_id TEXT NOT NULL REFERENCES institutions(id) ON DELETE CASCADE,
  season_id TEXT NOT NULL,
  class_id TEXT,
  outcome_id TEXT NOT NULL REFERENCES outcomes(id) ON DELETE CASCADE,
  student_id TEXT NOT NULL REFERENCES student_entities(id) ON DELETE CASCADE,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (outcome_id, student_id)
);
CREATE INDEX IF NOT EXISTS idx_nibiru_gaps_class ON nibiru_content_gaps(class_id, outcome_id);
