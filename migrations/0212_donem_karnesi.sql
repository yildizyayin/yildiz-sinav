-- Dönem karnesi (owner, 14 Dec 2026: ortaokul ve lise; dijital ekran + PDF; kazanım gelişimi, deneme özeti, ödev ve
-- çalışmalar, öğretmen ve rehber notu; dönem sonu + istendiğinde). The karne itself is read from the records that
-- already exist; only the teachers' notes and the school's early publication are new.
CREATE TABLE IF NOT EXISTS term_report_notes (
  id TEXT PRIMARY KEY,
  student_id TEXT NOT NULL REFERENCES student_entities(id),
  institution_id TEXT NOT NULL REFERENCES institutions(id),
  academic_year TEXT NOT NULL,
  term INTEGER NOT NULL CHECK (term IN (1,2)),
  author_id TEXT NOT NULL REFERENCES users(id),
  author_role TEXT NOT NULL CHECK (author_role IN ('TEACHER','GUIDANCE_TEACHER','INSTITUTION_MANAGER')),
  subject_id TEXT,
  body TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (student_id, academic_year, term, author_id)
);
CREATE INDEX IF NOT EXISTS idx_term_notes_student ON term_report_notes(student_id, academic_year, term);

CREATE TABLE IF NOT EXISTS term_report_publications (
  institution_id TEXT NOT NULL REFERENCES institutions(id),
  academic_year TEXT NOT NULL,
  term INTEGER NOT NULL CHECK (term IN (1,2)),
  published_by TEXT NOT NULL REFERENCES users(id),
  published_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (institution_id, academic_year, term)
);
