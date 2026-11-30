-- Destek grupları (owner, 30 Nov 2026: "kazanım desteğine ihtiyaç duyulan öğrenciler tespit edilebilir; bunlara ekstra
-- etüt, kurs, ders verilmesi ile ilgili bilgi sahibi olabilir"). An institution groups the students who need help with
-- an outcome into an etüt, a course or an extra lesson with a teacher and a time.
CREATE TABLE IF NOT EXISTS support_groups (
  id TEXT PRIMARY KEY,
  institution_id TEXT NOT NULL REFERENCES institutions(id),
  title TEXT NOT NULL,
  kind TEXT NOT NULL CHECK(kind IN ('ETUT','KURS','EK_DERS')),
  outcome_id TEXT REFERENCES outcomes(id),
  teacher_user_id TEXT REFERENCES users(id),
  schedule_text TEXT,
  status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK(status IN ('ACTIVE','CLOSED')),
  created_by TEXT NOT NULL REFERENCES users(id),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  closed_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_support_groups_institution ON support_groups(institution_id, status, created_at);
CREATE TABLE IF NOT EXISTS support_group_students (
  group_id TEXT NOT NULL REFERENCES support_groups(id) ON DELETE CASCADE,
  student_id TEXT NOT NULL REFERENCES student_entities(id),
  PRIMARY KEY (group_id, student_id)
);
