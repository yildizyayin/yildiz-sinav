-- Şifremi unuttum, e-posta ile (owner, 10 Dec 2026: "şimdilik eposta ile ücretsiz yapalım"). A one-time link, valid
-- 30 minutes, sent to the e-mail on the account; only its hash is kept. Students have no e-mail and use the school.
CREATE TABLE IF NOT EXISTS password_reset_tokens (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id),
  token_hash TEXT NOT NULL UNIQUE,
  expires_at TEXT NOT NULL,
  used_at TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_password_reset_user ON password_reset_tokens(user_id, created_at);
