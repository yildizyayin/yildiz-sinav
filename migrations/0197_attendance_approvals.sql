-- Yoklama onayı (owner, 1 Dec 2026): "yoklama aldıktan sonra sistem onayına düşsün; kurum yöneticisi onay verirse
-- veliye bildirim gitsin". One approval row per attendance session, and which parent was told about which student, so
-- a corrected and re-approved attendance never tells a parent twice.
CREATE TABLE IF NOT EXISTS attendance_session_approvals (
  session_id TEXT PRIMARY KEY REFERENCES attendance_period_sessions(id) ON DELETE CASCADE,
  institution_id TEXT NOT NULL REFERENCES institutions(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'PENDING' CHECK(status IN ('PENDING','APPROVED','REJECTED')),
  submitted_by TEXT REFERENCES users(id),
  submitted_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  decided_by TEXT REFERENCES users(id),
  decided_at TEXT,
  note TEXT,
  notified_count INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_attendance_approvals_pending ON attendance_session_approvals(institution_id, status, submitted_at);
CREATE TABLE IF NOT EXISTS attendance_parent_notices (
  session_id TEXT NOT NULL REFERENCES attendance_period_sessions(id) ON DELETE CASCADE,
  student_id TEXT NOT NULL,
  status TEXT NOT NULL,
  notified_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (session_id, student_id, status)
);
