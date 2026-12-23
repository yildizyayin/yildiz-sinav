-- Kadro: öğretmen silme (owner, 15 Dec 2026: "öğretmeni yanlış kayıt etmiş olabilirler pasif sil aktif düzenle gibi
-- olsun" — "hesap kalkar, geçmiş kalır"). A removed staff account leaves the lists and can no longer sign in; its
-- attendance, notes and homework stay attached to the same user id.
ALTER TABLE users ADD COLUMN removed_at TEXT;
