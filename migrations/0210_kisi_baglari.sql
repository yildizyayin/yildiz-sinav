-- Tek kişi, çok kurum (owner, 10 Dec 2026: "a okulu, a dershanesi, a özel ders öğretmeni … öğretmen 3 ayrı kurumda ders
-- verebilir; veli de; öğretmen hem derse girip hem öğrenci olabilir"). Each institution role stays its own account, so
-- who-sees-what does not change; accounts of the same person are tied together: one phone, one password, a switcher.
-- An institution that adds a phone already registered elsewhere only sends an invitation; nothing is tied until the
-- owner of that phone accepts it after signing in (a mistyped phone must never hand a stranger a teacher account).
CREATE TABLE IF NOT EXISTS person_links (
  user_id TEXT PRIMARY KEY REFERENCES users(id),
  person_id TEXT NOT NULL,
  linked_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  last_used_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_person_links_person ON person_links(person_id);

CREATE TABLE IF NOT EXISTS person_link_invites (
  id TEXT PRIMARY KEY,
  new_user_id TEXT NOT NULL REFERENCES users(id),
  owner_user_id TEXT NOT NULL REFERENCES users(id),
  institution_id TEXT NOT NULL REFERENCES institutions(id),
  role TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING','ACCEPTED','DECLINED','CANCELLED')),
  created_by TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  decided_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_person_invites_owner ON person_link_invites(owner_user_id, status);
CREATE UNIQUE INDEX IF NOT EXISTS idx_person_invites_new ON person_link_invites(new_user_id);
