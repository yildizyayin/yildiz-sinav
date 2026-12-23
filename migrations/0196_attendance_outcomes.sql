-- Kazanımlı ders yoklaması (owner, 1 Dec 2026): "yoklamada öğretmen kazanımı seçmeli; öğrenci bu dersin kazanımını
-- almış mı bilmemiz gerekli". The outcomes taught in a lesson (a PERIOD attendance session). With the attendance
-- records this tells, per student, whether they were in the lesson where an outcome was taught.
CREATE TABLE IF NOT EXISTS attendance_session_outcomes (
  session_id TEXT NOT NULL REFERENCES attendance_period_sessions(id) ON DELETE CASCADE,
  outcome_id TEXT NOT NULL REFERENCES outcomes(id) ON DELETE CASCADE,
  created_by TEXT REFERENCES users(id),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (session_id, outcome_id)
);
CREATE INDEX IF NOT EXISTS idx_attendance_session_outcomes_outcome ON attendance_session_outcomes(outcome_id);
CREATE INDEX IF NOT EXISTS idx_attendance_sessions_teacher_day ON attendance_period_sessions(created_by, session_type, attendance_date);
