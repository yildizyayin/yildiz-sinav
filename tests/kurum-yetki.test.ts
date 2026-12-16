import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { evaluatedExam } from './helpers/exam-flow';
import { createSession } from '../worker/lib/auth';
import app from '../worker/preview-policy-production-entry';

/** Faz 1 (owner, 30 Nov 2026): the institution manager runs the school, not the platform. Synthetic data only. */
const PLATFORM_ONLY = ['optical-design', 'optical-prepare', 'calibration', 'camera-test', 'nibiru-admin', 'bulk-operations', 'evren-merkezi', 'enterprise', 'kazanim-videolari', 'evren-gorevleri']; // Dejavu: the institution's own since 16 Dec 2026

describe('Kurum yöneticisi yetki sınırı', () => {
  it('platform pages are neither on the manager menu nor open to the manager by address', () => {
    const app = readFileSync('src/App.tsx', 'utf8');
    for (const path of PLATFORM_ONLY) {
      const gate = app.match(new RegExp(`path="${path}" element=\\{<RoleGate allowed=\\{\\[([^\\]]*)\\]`));
      expect(gate, path).toBeTruthy();
      expect(gate![1], path).not.toContain('INSTITUTION_MANAGER');
    }
    const layout = readFileSync('src/components/Layout.tsx', 'utf8');
    const grouped = layout.slice(layout.indexOf("  INSTITUTION_MANAGER: [\n    { label:'GENEL'"), layout.indexOf('const nav:'));
    const flat = layout.slice(layout.indexOf("  INSTITUTION_MANAGER: [\n    { to: '/'"), layout.indexOf('  TEACHER: ['));
    for (const menu of [grouped, flat]) {
      expect(menu.length).toBeGreaterThan(100);
      for (const path of PLATFORM_ONLY) expect(menu, path).not.toContain(`'/${path}'`);
      expect(menu).not.toContain("'/content-center'");
      expect(menu).toContain("'/soru-havuzu'");
    }
  });

  it('Nibiru administration answers the manager with 403, the super admin still gets it', async () => {
    const t = await evaluatedExam('direct');
    t.db.exec(`INSERT INTO users(id,role,display_name,password_hash,password_salt,active,institution_id) VALUES('mgr','INSTITUTION_MANAGER','M','u','u',1,'school')`);
    const cookie = (await createSession(t.env, 'mgr', new Request('https://app.anunex.com'), false)).headers.get('Set-Cookie')!.split(';')[0];
    for (const path of ['/api/nibiru/settings', '/api/nibiru/users', '/api/nibiru/audit']) {
      const res = await (app as any).fetch(new Request(`https://app.anunex.com${path}`, { headers: { Cookie: cookie, Origin: 'https://app.anunex.com' } }), t.env, { waitUntil() {} });
      expect(res.status, path).toBe(403);
    }
    expect((await t.request('/api/nibiru/audit', 'GET', undefined, 'admin')).response.status).not.toBe(403);
  });
});
