import { expect, it } from 'vitest';
import { readFileSync } from 'node:fs';

/** Owner, 16 Dec 2026: "yeşil ASSIGNED yazısı çıkıyor bu gözükmemeli ya da başka bir şey yazmalı". */
it('homework cards show a Turkish status, never the raw code', async () => {
  const { statusChip } = await import('../src/pages/AssignmentsCenter');
  const future = new Date(Date.now() + 864e5).toISOString(), past = new Date(Date.now() - 864e5).toISOString();
  expect(statusChip({ status: 'ASSIGNED', recipient_status: 'ASSIGNED', due_at: future }, true).label).toBe('Yapılacak');
  expect(statusChip({ status: 'ASSIGNED', recipient_status: 'STARTED', due_at: future }, true).label).toBe('Devam ediyor');
  expect(statusChip({ status: 'ASSIGNED', recipient_status: 'COMPLETED', due_at: past }, true).label).toBe('Gönderildi');
  expect(statusChip({ status: 'ASSIGNED', recipient_status: 'ASSIGNED', due_at: past }, true).label).toBe('Süresi geçti');
  expect(statusChip({ status: 'ASSIGNED', due_at: future }, false).label).toBe('Açık');
  expect(statusChip({ status: 'CLOSED' }, false).label).toBe('Kapandı');
  const src = readFileSync(new URL('../src/pages/AssignmentsCenter.tsx', import.meta.url), 'utf8');
  expect(src).not.toContain('>{a.status}</span>');
});

it('the student sees Cevap Anahtarları only when a key is shared', () => {
  const nav = readFileSync(new URL('../src/components/Layout.tsx', import.meta.url), 'utf8');
  expect(nav).toContain("{ to: '/cevap-anahtarlari', label: 'Cevap Anahtarları', icon: KeyRound, feature:'ANSWER_KEY_SHARED' }");
  expect(nav).toContain("if(user?.role!=='STUDENT')return;void api<any>('/api/answer-keys')");
});
