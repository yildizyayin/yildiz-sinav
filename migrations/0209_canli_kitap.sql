-- Canlı Kitap (owner, 9 Dec 2026: "canlı kitapta dokunma hissiyatı önemli … orijinal çeviriyormuş gibi olmalı sayfa
-- sesi de gelmesi gerekli … doğru ise doğru sesi yanlış ise yanlış sesi"; giriş: "Önizleme + öğretmen ödevi").
-- A book is our own illustrated pages; a page may hold a task (tap the right place, pick an answer, or explore).
-- The answer key stays on the server. Staff preview; the platform editor approves; a teacher gives a book to a class
-- as homework and the class's students get a notification with its link. A finished book becomes Öğrenme Evreni
-- evidence of the outcome once (first tries count). No new card on the student panel.
CREATE TABLE IF NOT EXISTS live_books (
  id TEXT PRIMARY KEY,
  outcome_id TEXT NOT NULL REFERENCES outcomes(id),
  grade_level INTEGER NOT NULL,
  title TEXT NOT NULL,
  summary TEXT,
  book_json TEXT NOT NULL,
  rights TEXT NOT NULL CHECK(rights IN ('OWNED','LICENSED')),
  status TEXT NOT NULL DEFAULT 'REVIEW' CHECK(status IN ('REVIEW','APPROVED','RETIRED')),
  approved_by TEXT REFERENCES users(id),
  approved_at TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_live_books_status ON live_books(status, grade_level);

CREATE TABLE IF NOT EXISTS live_book_runs (
  id TEXT PRIMARY KEY,
  book_id TEXT NOT NULL REFERENCES live_books(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  student_id TEXT,
  institution_id TEXT,
  answers_json TEXT NOT NULL DEFAULT '{}',
  status TEXT NOT NULL DEFAULT 'PLAYING' CHECK(status IN ('PLAYING','FINISHED')),
  lu_session_id TEXT,
  started_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  finished_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_live_book_runs_book ON live_book_runs(book_id, status, started_at);
CREATE INDEX IF NOT EXISTS idx_live_book_runs_user ON live_book_runs(user_id, started_at);

CREATE TABLE IF NOT EXISTS live_book_assignments (
  id TEXT PRIMARY KEY,
  institution_id TEXT NOT NULL REFERENCES institutions(id) ON DELETE CASCADE,
  class_id TEXT NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
  book_id TEXT NOT NULL REFERENCES live_books(id) ON DELETE CASCADE,
  assigned_by TEXT NOT NULL REFERENCES users(id),
  due_date TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_live_book_assign_class ON live_book_assignments(class_id, book_id);
