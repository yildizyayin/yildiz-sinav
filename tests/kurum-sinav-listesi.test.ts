import { expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { createSession } from '../worker/lib/auth';
import { evaluatedExam } from './helpers/exam-flow';
import { managerExamAction } from '../src/pages/ExamCenterHub';

/**
 * Kurumun sınav listesi (owner, 15 Dec 2026: "görüntüle seçeneğine tıklıyorsun yetkiniz yok diyor … kurum orada
 * görüntüle kısmını görmemeli, uygula tarzı bir şey çıksın ya da değerlendirilen sınavları görsün" — karar: merkezin
 * sınavları + Uygula / Sonuçlar). Synthetic data only.
 */
it('a centre exam shows Uygula before the school applies it and Sonuçlar after; a draft is not offered', () => {
  expect(managerExamAction({ status: 'ACTIVE', participant_count: 0 })).toBe('APPLY');
  expect(managerExamAction({ status: 'CLOSED', participant_count: 0 })).toBe('APPLY');
  expect(managerExamAction({ status: 'ACTIVE', participant_count: 12 })).toBe('RESULTS');
  expect(managerExamAction({ status: 'DRAFT', participant_count: 0 })).toBe('PREPARING');
  const ui = readFileSync(new URL('../src/pages/ExamCenterHub.tsx', import.meta.url), 'utf8');
  expect(ui).toContain('isCentralForManager(r)?<ManagerExamActions r={r}/>');
  expect(ui).toContain('to={`/exams/${id}/evaluate`}'); expect(ui).toContain('to={`/reports?examId=${id}`}');
});

it('the manager’s catalog lists the centre exam with this school’s own participant count', async () => {
  const t = await evaluatedExam('direct');
  try {
    t.db.exec(`INSERT INTO users(id,role,display_name,password_hash,password_salt,active,institution_id) VALUES('mgr','INSTITUTION_MANAGER','M','u','u',1,'school')`);
    const cookie = (await createSession(t.env, 'mgr', new Request('https://app.anunex.com'), false)).headers.get('Set-Cookie')!.split(';')[0];
    const app = (await import('../worker/preview-policy-production-entry')).default as any;
    const res = await app.fetch(new Request('https://app.anunex.com/api/platform/exam-center/catalog', { headers: { Cookie: cookie, Origin: 'https://app.anunex.com' } }), t.env, { waitUntil() {}, passThroughOnException() {} });
    const data = await res.json() as any;
    expect(res.status, JSON.stringify(data)).toBe(200);
    const row = data.exams.find((e: any) => e.id === t.examId);
    expect(row).toBeTruthy();
    expect(row.scope).toBe('CENTRAL');
    expect(Number(row.participant_count)).toBeGreaterThan(0);
    expect(managerExamAction(row)).toBe('RESULTS');
  } finally { t.db.close(); }
}, 60000);
