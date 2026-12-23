-- Hikâyeli çalışma ödevi ve "Öğretmenimden iste" (owner, 2 Dec 2026): "yetersiz olduklarını düşünürse öğretmen ödev
-- diye verebilir". The teacher gives a class (or chosen students) the full study of an outcome with an approved story —
-- story → mini game → 5-question test — with a due date. A homework study goes ahead of Nibiru's; its results go to
-- the teacher's follow-up list and one summary on the due date (not to the guidance teacher). A student may ask for a
-- story study; the teacher approves it with one tap.
CREATE TABLE IF NOT EXISTS nibiru_story_assignments (
  id TEXT PRIMARY KEY,
  institution_id TEXT NOT NULL REFERENCES institutions(id) ON DELETE CASCADE,
  season_id TEXT NOT NULL,
  class_id TEXT NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
  story_id TEXT NOT NULL REFERENCES video_stories(id) ON DELETE CASCADE,
  outcome_id TEXT NOT NULL REFERENCES outcomes(id) ON DELETE CASCADE,
  assigned_by TEXT NOT NULL REFERENCES users(id),
  due_date TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  digest_sent_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_nibiru_assign_teacher ON nibiru_story_assignments(assigned_by, created_at);
CREATE INDEX IF NOT EXISTS idx_nibiru_assign_due ON nibiru_story_assignments(due_date, digest_sent_at);

ALTER TABLE nibiru_outcome_loops ADD COLUMN assignment_id TEXT REFERENCES nibiru_story_assignments(id) ON DELETE SET NULL;
ALTER TABLE nibiru_outcome_loops ADD COLUMN assigned_by TEXT REFERENCES users(id) ON DELETE SET NULL;
ALTER TABLE nibiru_outcome_loops ADD COLUMN due_at TEXT;

CREATE TABLE IF NOT EXISTS nibiru_story_requests (
  id TEXT PRIMARY KEY,
  student_id TEXT NOT NULL REFERENCES student_entities(id) ON DELETE CASCADE,
  institution_id TEXT NOT NULL REFERENCES institutions(id) ON DELETE CASCADE,
  season_id TEXT NOT NULL,
  class_id TEXT,
  story_id TEXT NOT NULL REFERENCES video_stories(id) ON DELETE CASCADE,
  outcome_id TEXT NOT NULL REFERENCES outcomes(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'PENDING' CHECK(status IN ('PENDING','APPROVED','DECLINED')),
  decided_by TEXT REFERENCES users(id),
  decided_at TEXT,
  loop_id TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_nibiru_request_pending ON nibiru_story_requests(student_id, story_id) WHERE status='PENDING';
CREATE INDEX IF NOT EXISTS idx_nibiru_request_class ON nibiru_story_requests(class_id, status);
