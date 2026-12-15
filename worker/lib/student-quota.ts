import type { Env } from '../types';
import { one } from './db';

/**
 * Öğrenci lisans kotası (owner, 15 Dec 2026: "panelde lisansla belirtilen öğrenci sayısı örnek 500 kayıtlı 485 gibi
 * olmalı 501 yapamaz yada ek paket alması gerekli … 1 kurumun 20 yada 1500 yada 5000 öğrencisi olabilir").
 * Kullanılan = aktif sezonda aktif kaydı olan aktif öğrenci sayısı (sayaç değil, gerçek sayım). Limit 0 = sınırsız.
 */
export type StudentQuota = { limit: number; used: number; left: number | null; seasonId: string | null };

export async function studentQuota(env: Env, institutionId: string, seasonId?: string | null): Promise<StudentQuota> {
  const season = seasonId ? { id: seasonId } : await one<{ id: string }>(env.DB.prepare(`SELECT id FROM institution_seasons WHERE institution_id=? ORDER BY CASE status WHEN 'ACTIVE' THEN 0 ELSE 1 END,created_at DESC LIMIT 1`).bind(institutionId));
  if (!season) return { limit: 0, used: 0, left: null, seasonId: null };
  const lic = await one<{ licensed_student_limit: number }>(env.DB.prepare('SELECT licensed_student_limit FROM institution_license_state WHERE institution_id=? AND season_id=?').bind(institutionId, season.id));
  const used = await one<{ c: number }>(env.DB.prepare(`SELECT count(DISTINCT e.student_id) c FROM student_enrollments e JOIN student_entities s ON s.id=e.student_id WHERE e.institution_id=? AND e.season_id=? AND e.status='ACTIVE' AND s.status='ACTIVE'`).bind(institutionId, season.id));
  const limit = Number(lic?.licensed_student_limit || 0), n = Number(used?.c || 0);
  return { limit, used: n, left: limit > 0 ? Math.max(0, limit - n) : null, seasonId: season.id };
}

export const quotaMessage = (q: StudentQuota, adding: number) =>
  `Lisans ${q.limit} öğrenci; şu an ${q.used} kayıtlı${adding > 0 ? `, bu aktarımda ${adding} yeni öğrenci var` : ''}. ${q.left ? `En fazla ${q.left} öğrenci daha eklenebilir.` : 'Yeni öğrenci eklenemez.'} Daha fazlası için ek paket gerekir.`;
