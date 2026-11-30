-- Baskı görseli (owner, 30 Nov 2026: "Pakette açık sürüm üretilsin"). A question's screen image may be dark (navy
-- panels); for black-and-white paper the package can carry a light version of the same figure. The printed booklet
-- uses it when present, the screen keeps the original. Same integrity as every package file: content-addressed,
-- verified against its SHA-256 before it is attached.
CREATE TABLE IF NOT EXISTS question_print_images (
  question_id TEXT PRIMARY KEY REFERENCES question_bank(id) ON DELETE CASCADE,
  r2_key TEXT NOT NULL,
  byte_sha256 TEXT NOT NULL,
  byte_size INTEGER NOT NULL,
  mime_type TEXT NOT NULL,
  created_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
