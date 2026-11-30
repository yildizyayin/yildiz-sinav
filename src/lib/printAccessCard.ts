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
