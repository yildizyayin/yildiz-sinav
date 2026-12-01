-- Etüt takvimi (owner, priority "raporlar": etüt grupları takvimlerde). A support group gets a weekly day and time,
-- shows in the calendars of its teacher, the manager and its students, and its teacher takes a short attendance.
ALTER TABLE support_groups ADD COLUMN weekday INTEGER CHECK(weekday IS NULL OR weekday BETWEEN 1 AND 7);
ALTER TABLE support_groups ADD COLUMN start_time TEXT CHECK(start_time IS NULL OR (length(start_time)=5 AND substr(start_time,3,1)=':'));
ALTER TABLE support_groups ADD COLUMN duration_minutes INTEGER CHECK(duration_minutes IS NULL OR duration_minutes BETWEEN 15 AND 240);
ALTER TABLE support_groups ADD COLUMN starts_on TEXT;
ALTER TABLE support_groups ADD COLUMN ends_on TEXT;
ALTER TABLE support_groups ADD COLUMN place TEXT;
CREATE TABLE IF NOT EXISTS support_group_attendance (
  group_id TEXT NOT NULL REFERENCES support_groups(id) ON DELETE CASCADE,
  session_date TEXT NOT NULL,
  student_id TEXT NOT NULL REFERENCES student_entities(id),
  present INTEGER NOT NULL CHECK(present IN (0,1)),
  recorded_by TEXT NOT NULL REFERENCES users(id),
  recorded_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (group_id, session_date, student_id)
);
