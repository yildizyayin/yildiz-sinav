/**
 * Tek kişilik giriş kartı (owner, 30 Nov 2026): after a password reset or a new account the manager prints a small card
 * for the student or parent. The temporary password exists only on this card and must be changed at the first sign-in.
 */
const esc = (s: unknown) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
export function accessCardHtml(c: { institution?: string | null; name: string; role?: string; username: string; password: string }) {
  return `<!doctype html><html lang="tr"><head><meta charset="utf-8"><title>Giriş kartı</title><style>
body{font-family:system-ui,sans-serif;margin:24px;color:#1b2230}.card{width:340px;border:2px dashed #0e5e6f;border-radius:14px;padding:18px 20px}
h1{font-size:15px;margin:0 0 2px;color:#0e5e6f}h2{font-size:19px;margin:0 0 12px}dl{margin:0;display:grid;grid-template-columns:auto 1fr;gap:6px 12px;font-size:15px}
dt{color:#5d6675}dd{margin:0;font-weight:700;font-family:ui-monospace,monospace;font-size:16px}p{font-size:12px;color:#5d6675;margin:12px 0 0;line-height:1.45}
@media print{body{margin:0}}</style></head><body><div class="card"><h1>${esc(c.institution || 'ANUNEX')}</h1><h2>${esc(c.name)}${c.role === 'PARENT' ? ' (veli)' : ''}</h2>
<dl><dt>Adres</dt><dd>app.anunex.com</dd><dt>Kullanıcı adı</dt><dd>${esc(c.username)}</dd><dt>Geçici şifre</dt><dd>${esc(c.password)}</dd></dl>
<p>İlk girişte yeni şifrenizi belirleyin. Şifrenizi unutursanız okul yönetiminden yeni geçici şifre isteyin.</p></div>
<script>window.onload=()=>{window.print()}</script></body></html>`;
}
export function printAccessCard(c: Parameters<typeof accessCardHtml>[0]) {
  const w = window.open('', '_blank', 'width=480,height=420');
  if (!w) return false;
  w.document.open(); w.document.write(accessCardHtml(c)); w.document.close();
  return true;
}

/** Many cards on A4 pages (two per row), e.g. after opening parent accounts from the school's list. */
export function accessCardsHtml(list: Array<{ institution?: string | null; name: string; role?: string; username: string; password: string; note?: string }>) {
  const one = (c: typeof list[number]) => `<div class="card"><h1>${esc(c.institution || 'ANUNEX')}</h1><h2>${esc(c.name)}${c.role === 'PARENT' ? ' (veli)' : ''}</h2>${c.note ? `<p class="n">${esc(c.note)}</p>` : ''}<dl><dt>Adres</dt><dd>app.anunex.com</dd><dt>Kullanıcı adı</dt><dd>${esc(c.username)}</dd><dt>Geçici şifre</dt><dd>${esc(c.password)}</dd></dl><p>İlk girişte yeni şifrenizi belirleyin.</p></div>`;
  return `<!doctype html><html lang="tr"><head><meta charset="utf-8"><title>Giriş kartları</title><style>
body{font-family:system-ui,sans-serif;margin:12mm;color:#1b2230}.grid{display:grid;grid-template-columns:1fr 1fr;gap:6mm}
.card{border:2px dashed #3346d3;border-radius:12px;padding:12px 14px;break-inside:avoid}h1{font-size:12px;margin:0;color:#3346d3}h2{font-size:16px;margin:2px 0 8px}
dl{margin:0;display:grid;grid-template-columns:auto 1fr;gap:3px 10px;font-size:13px}dt{color:#5d6675}dd{margin:0;font-weight:700;font-family:ui-monospace,monospace}
p{font-size:11px;color:#5d6675;margin:8px 0 0}p.n{margin:-4px 0 8px;color:#1b2230}</style></head><body><div class="grid">${list.map(one).join('')}</div>
<script>window.onload=()=>{window.print()}</script></body></html>`;
}
export function printAccessCards(list: Parameters<typeof accessCardsHtml>[0]) {
  const w = window.open('', '_blank');
  if (!w) return false;
  w.document.open(); w.document.write(accessCardsHtml(list)); w.document.close();
  return true;
}
