-- Öğretmenin rehbere bildirimi (owner, 1 Dec 2026): "rehbere bildir kısmı daha öğretmenmiş gibi olmalı".
-- A teacher's notice stays a guidance message (one inbox for the counsellor) with a topic, priority and request.
-- The teacher sees only its stage and the counsellor's short reply; the counsellor's own notes stay hidden.
ALTER TABLE guidance_messages ADD COLUMN referral_topic TEXT CHECK(referral_topic IS NULL OR referral_topic IN ('ATTENDANCE','ACADEMIC','BEHAVIOR','PEER','FAMILY','HEALTH','OTHER'));
ALTER TABLE guidance_messages ADD COLUMN priority TEXT CHECK(priority IS NULL OR priority IN ('NORMAL','HIGH','URGENT'));
ALTER TABLE guidance_messages ADD COLUMN request_kind TEXT CHECK(request_kind IS NULL OR request_kind IN ('MEET_STUDENT','MEET_PARENT','CLASS_ACTIVITY','ADVICE','INFO'));
ALTER TABLE guidance_messages ADD COLUMN feedback TEXT;
ALTER TABLE guidance_messages ADD COLUMN feedback_at TEXT;
ALTER TABLE guidance_messages ADD COLUMN met_at TEXT;
CREATE INDEX IF NOT EXISTS idx_guidance_messages_sender ON guidance_messages(sender_user_id, created_at DESC);
