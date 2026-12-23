-- Öğretmen atamaları (1 Dec 2026): vekil, süre, aktarma ve ayrılma geçmişi.
-- Existing rows keep working: every reader still trusts teacher_assignments.active.
ALTER TABLE teacher_assignments ADD COLUMN role_kind TEXT NOT NULL DEFAULT 'REGULAR' CHECK(role_kind IN ('REGULAR','SUBSTITUTE'));
ALTER TABLE teacher_assignments ADD COLUMN substitute_for_user_id TEXT REFERENCES users(id);
ALTER TABLE teacher_assignments ADD COLUMN starts_on TEXT;
ALTER TABLE teacher_assignments ADD COLUMN ends_on TEXT;
ALTER TABLE teacher_assignments ADD COLUMN lesson_limit INTEGER CHECK(lesson_limit IS NULL OR lesson_limit BETWEEN 1 AND 200);
ALTER TABLE teacher_assignments ADD COLUMN pending INTEGER NOT NULL DEFAULT 0 CHECK(pending IN (0,1));
ALTER TABLE teacher_assignments ADD COLUMN created_at TEXT;
ALTER TABLE teacher_assignments ADD COLUMN created_by TEXT REFERENCES users(id);
ALTER TABLE teacher_assignments ADD COLUMN ended_at TEXT;
ALTER TABLE teacher_assignments ADD COLUMN end_reason TEXT CHECK(end_reason IS NULL OR end_reason IN ('MANUAL','MOVED','LEFT','EXPIRED','LIMIT'));
CREATE INDEX IF NOT EXISTS idx_teacher_assignments_substitute ON teacher_assignments(role_kind, active, pending);
CREATE INDEX IF NOT EXISTS idx_teacher_assignments_slot ON teacher_assignments(class_id, subject_id, active);
