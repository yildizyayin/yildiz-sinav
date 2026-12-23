// ================= Yerli Malı Haftası: ürün çizimleri (ANUNEX'in kendi çizimleri) =================
function shine(x, y, rx, ry, a = .35) { g.save(); g.globalAlpha = a; g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(x, y, rx, ry, -.5, 0, 7); g.fill(); g.restore(); }
function cityTag(x, y, s, col = '#7c2d12') { g.save(); g.translate(x, y); g.font = `20px ${F.heavy}`; const w = g.measureText(s).width + 26; g.strokeStyle = '#a16207'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, -26); g.lineTo(0, -6); g.stroke();
  g.fillStyle = '#fef3c7'; g.beginPath(); g.moveTo(-w / 2, -6); g.lineTo(w / 2, -6); g.lineTo(w / 2, 26); g.lineTo(-w / 2, 26); g.closePath(); g.fill(); g.strokeStyle = '#92400e'; g.lineWidth = 3; g.stroke(); txt(s, 0, 10, 20, col, F.heavy); g.restore(); }
function kayisi(x, y, r, rot = 0) { g.save(); g.translate(x, y); g.rotate(rot);
  const gr = g.createRadialGradient(-r * .35, -r * .35, r * .1, 0, 0, r * 1.1); gr.addColorStop(0, '#fde68a'); gr.addColorStop(.45, '#fb923c'); gr.addColorStop(1, '#c2410c'); g.fillStyle = gr; g.beginPath(); g.ellipse(0, 0, r, r * .92, 0, 0, 7); g.fill();
  g.save(); g.globalAlpha = .45; g.fillStyle = '#dc2626'; g.beginPath(); g.ellipse(r * .35, -r * .2, r * .45, r * .38, .4, 0, 7); g.fill(); g.restore();
  g.strokeStyle = 'rgba(154,52,18,.7)'; g.lineWidth = r * .07; g.beginPath(); g.moveTo(-r * .05, -r * .9); g.quadraticCurveTo(-r * .45, 0, -r * .1, r * .88); g.stroke(); shine(-r * .4, -r * .4, r * .22, r * .12);
  g.fillStyle = '#65a30d'; g.beginPath(); g.ellipse(r * .25, -r * 1.0, r * .35, r * .14, -.5, 0, 7); g.fill(); g.strokeStyle = '#3f6212'; g.lineWidth = r * .06; g.beginPath(); g.moveTo(0, -r * .9); g.lineTo(r * .05, -r * 1.12); g.stroke(); g.restore(); }
function findik(x, y, r, rot = 0) { g.save(); g.translate(x, y); g.rotate(rot);
  const gr = g.createLinearGradient(-r, -r, r, r); gr.addColorStop(0, '#b45309'); gr.addColorStop(1, '#713f12'); g.fillStyle = gr; g.beginPath(); g.moveTo(0, -r * 1.15); g.bezierCurveTo(r * .95, -r * .8, r * 1.05, r * .55, 0, r * .75); g.bezierCurveTo(-r * 1.05, r * .55, -r * .95, -r * .8, 0, -r * 1.15); g.fill();
  g.strokeStyle = 'rgba(69,26,3,.35)'; g.lineWidth = r * .05; for (const k of [-.45, 0, .45]) { g.beginPath(); g.moveTo(k * r * .5, -r * .9); g.quadraticCurveTo(k * r * 1.1, 0, k * r * .6, r * .55); g.stroke(); }
  g.fillStyle = '#d6a76a'; g.beginPath(); g.ellipse(0, r * .62, r * .78, r * .3, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(146,64,14,.4)'; for (let i = -3; i <= 3; i++) { g.beginPath(); g.arc(i * r * .2, r * .62, r * .05, 0, 7); g.fill(); }
  shine(-r * .3, -r * .45, r * .16, r * .3, .3); g.restore(); }
function incir(x, y, r, half = false) { g.save(); g.translate(x, y);
  if (!half) { const gr = g.createRadialGradient(-r * .3, 0, r * .1, 0, r * .2, r * 1.1); gr.addColorStop(0, '#a855f7'); gr.addColorStop(.6, '#6b21a8'); gr.addColorStop(1, '#3b0764'); g.fillStyle = gr;
    g.beginPath(); g.moveTo(0, -r * 1.2); g.bezierCurveTo(r * .35, -r * .9, r * 1.05, -r * .1, r * .85, r * .55); g.bezierCurveTo(r * .6, r * 1.05, -r * .6, r * 1.05, -r * .85, r * .55); g.bezierCurveTo(-r * 1.05, -r * .1, -r * .35, -r * .9, 0, -r * 1.2); g.fill();
    g.fillStyle = '#4d7c0f'; g.beginPath(); g.ellipse(0, -r * 1.15, r * .16, r * .22, 0, 0, 7); g.fill(); shine(-r * .35, -r * .1, r * .14, r * .32, .25); }
  else { g.fillStyle = '#6b21a8'; g.beginPath(); g.moveTo(0, -r * 1.2); g.bezierCurveTo(r * .35, -r * .9, r * 1.05, -r * .1, r * .85, r * .55); g.bezierCurveTo(r * .6, r * 1.05, -r * .6, r * 1.05, -r * .85, r * .55); g.bezierCurveTo(-r * 1.05, -r * .1, -r * .35, -r * .9, 0, -r * 1.2); g.fill();
    g.fillStyle = '#fef3c7'; g.beginPath(); g.ellipse(0, r * .2, r * .72, r * .72, 0, 0, 7); g.fill(); const gr = g.createRadialGradient(0, r * .25, 0, 0, r * .25, r * .6); gr.addColorStop(0, '#f472b6'); gr.addColorStop(1, '#be185d'); g.fillStyle = gr; g.beginPath(); g.ellipse(0, r * .25, r * .58, r * .58, 0, 0, 7); g.fill();
    g.fillStyle = '#fde68a'; for (let i = 0; i < 28; i++) { const a = i * 2.4, d = (i % 7) / 7 * r * .5; g.beginPath(); g.arc(Math.cos(a) * d, r * .25 + Math.sin(a) * d, r * .035, 0, 7); g.fill(); } }
  g.restore(); }
function fistik(x, y, r, rot = 0) { g.save(); g.translate(x, y); g.rotate(rot);
  g.fillStyle = '#e7d3b0'; g.beginPath(); g.ellipse(-r * .18, 0, r * .55, r * .95, -.15, 0, 7); g.fill(); g.beginPath(); g.ellipse(r * .18, 0, r * .55, r * .95, .15, 0, 7); g.fill();
  g.strokeStyle = '#b8956a'; g.lineWidth = r * .06; g.stroke(); const gr = g.createLinearGradient(0, -r * .7, 0, r * .7); gr.addColorStop(0, '#a3e635'); gr.addColorStop(1, '#4d7c0f'); g.fillStyle = gr; g.beginPath(); g.ellipse(0, -r * .05, r * .26, r * .7, 0, 0, 7); g.fill();
  g.fillStyle = 'rgba(126,34,206,.55)'; g.beginPath(); g.ellipse(-r * .08, -r * .35, r * .1, r * .2, 0, 0, 7); g.fill(); g.restore(); }
function cayPaketi(x, y, s) { g.save(); g.translate(x, y); g.scale(s, s);
  g.fillStyle = '#14532d'; g.fillRect(-46, -70, 92, 140); g.fillStyle = '#166534'; g.fillRect(-46, -70, 92, 20); g.fillStyle = '#facc15'; g.fillRect(-46, 38, 92, 8);
  g.fillStyle = '#ffffff'; rr(-36, -40, 72, 64, 8); g.fill(); g.fillStyle = '#16a34a'; g.beginPath(); g.ellipse(0, -14, 12, 22, .5, 0, 7); g.fill(); g.strokeStyle = '#ffffff'; g.lineWidth = 2; g.beginPath(); g.moveTo(-8, 0); g.lineTo(8, -28); g.stroke();
  txt('RİZE', 0, 12, 15, '#14532d', F.disp); txt('ÇAYI', 0, 56, 14, '#fef9c3', F.disp); g.restore(); }
function cini(x, y, s) { g.save(); g.translate(x, y); g.scale(s, s);
  g.fillStyle = '#f8fafc'; rr(-80, -80, 160, 160, 6); g.fill(); g.strokeStyle = '#1d4ed8'; g.lineWidth = 12; g.strokeRect(-74, -74, 148, 148); g.strokeStyle = '#0ea5e9'; g.lineWidth = 3; g.strokeRect(-62, -62, 124, 124);
  for (const [cx, cy] of [[-62, -62], [62, -62], [-62, 62], [62, 62]]) { g.fillStyle = '#1d4ed8'; g.beginPath(); g.arc(cx, cy, 12, 0, 7); g.fill(); g.fillStyle = '#ef4444'; g.beginPath(); g.arc(cx, cy, 5, 0, 7); g.fill(); }
  g.strokeStyle = '#15803d'; g.lineWidth = 5; g.beginPath(); g.moveTo(0, 50); g.quadraticCurveTo(4, 10, 0, -10); g.stroke(); for (const sd of [-1, 1]) { g.fillStyle = '#16a34a'; g.beginPath(); g.ellipse(sd * 18, 25, 22, 8, sd * -.6, 0, 7); g.fill(); }
  g.fillStyle = '#dc2626'; g.beginPath(); g.moveTo(0, -48); g.bezierCurveTo(26, -44, 26, -14, 0, -8); g.bezierCurveTo(-26, -14, -26, -44, 0, -48); g.fill(); g.fillStyle = '#1d4ed8'; g.beginPath(); g.moveTo(0, -46); g.bezierCurveTo(10, -36, 10, -18, 0, -10); g.bezierCurveTo(-10, -18, -10, -36, 0, -46); g.fill();
  for (const sd of [-1, 1]) { g.fillStyle = '#0ea5e9'; g.beginPath(); g.arc(sd * 38, -30, 9, 0, 7); g.fill(); g.fillStyle = '#1d4ed8'; g.beginPath(); g.arc(sd * 38, -30, 4, 0, 7); g.fill(); } g.restore(); }
function motif(kind, x, y, s, col) { g.fillStyle = col; g.beginPath(); if (kind === 'tri') { g.moveTo(x, y - s); g.lineTo(x + s, y + s * .8); g.lineTo(x - s, y + s * .8); } else if (kind === 'sq') { const q = s * .78; g.moveTo(x - q, y - q); g.lineTo(x + q, y - q); g.lineTo(x + q, y + q); g.lineTo(x - q, y + q); } g.closePath(); g.fill(); }
function kilim(x, y, w, h, seq, o = {}) { g.save(); g.translate(x, y);
  g.strokeStyle = '#f5f5f4'; g.lineWidth = 3; for (let i = 0; i < w; i += 10) { g.beginPath(); g.moveTo(-w / 2 + i + 4, -h / 2); g.lineTo(-w / 2 + i + 2, -h / 2 - 18); g.moveTo(-w / 2 + i + 4, h / 2); g.lineTo(-w / 2 + i + 6, h / 2 + 18); g.stroke(); }
  g.fillStyle = '#b91c1c'; g.fillRect(-w / 2, -h / 2, w, h); g.fillStyle = '#1e3a8a'; g.fillRect(-w / 2, -h / 2, w, 22); g.fillRect(-w / 2, h / 2 - 22, w, 22);
  for (let i = 0; i < w / 22; i++) { motif('tri', -w / 2 + 11 + i * 22, -h / 2 + 12, 7, '#facc15'); motif('tri', -w / 2 + 11 + i * 22, h / 2 - 10, 7, '#facc15'); }
  const n = o.slots || seq.length, step = (w - 60) / Math.max(1, n), ms = o.ms || 30; seq.forEach((k, i) => { const cx = -w / 2 + 30 + i * step + step / 2; if (k === '?') { g.strokeStyle = '#fef3c7'; g.lineWidth = 5; g.setLineDash([10, 7]); g.strokeRect(cx - ms * 1.1, -ms * 1.15, ms * 2.2, ms * 2.3); g.setLineDash([]); txt('?', cx, 4, ms * 1.7, '#fef3c7', F.disp); return; }
    const kk = o.pop ? o.pop(i) : 1; if (kk <= 0) return; g.save(); g.translate(cx, 0); g.scale(kk, kk); motif(k, 0, 0, ms, k === 'tri' ? '#fef3c7' : '#facc15'); motif(k, 0, 0, ms * .47, '#1e3a8a'); g.restore(); if (o.hi === i) { g.strokeStyle = '#ffffff'; g.lineWidth = 4; g.strokeRect(cx - 36, -40, 72, 80); } });
  g.restore(); }
function bakir(x, y, s) { g.save(); g.translate(x, y); g.scale(s, s); // Gaziantep dövme bakır: güğüm (ibrik) ve cezve
  const cu = (x0, x1) => { const gr = g.createLinearGradient(x0, 0, x1, 0); gr.addColorStop(0, '#7c2d12'); gr.addColorStop(.35, '#ea580c'); gr.addColorStop(.55, '#fdba74'); gr.addColorStop(1, '#9a3412'); return gr; };
  // güğüm body
  g.fillStyle = cu(-70, 70); g.beginPath(); g.moveTo(-26, -120); g.lineTo(26, -120); g.quadraticCurveTo(30, -90, 50, -70); g.bezierCurveTo(90, -40, 88, 20, 52, 40); g.lineTo(-52, 40); g.bezierCurveTo(-88, 20, -90, -40, -50, -70); g.quadraticCurveTo(-30, -90, -26, -120); g.closePath(); g.fill();
  g.strokeStyle = '#7c2d12'; g.lineWidth = 3; g.stroke();
  // lid + knob
  g.fillStyle = cu(-32, 32); g.beginPath(); g.ellipse(0, -122, 32, 9, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(-22, -124); g.quadraticCurveTo(0, -150, 22, -124); g.fill(); g.fillStyle = '#9a3412'; g.beginPath(); g.arc(0, -150, 7, 0, 7); g.fill();
  // spout
  g.fillStyle = cu(40, 120); g.beginPath(); g.moveTo(58, -30); g.quadraticCurveTo(100, -60, 124, -112); g.lineTo(134, -108); g.quadraticCurveTo(112, -46, 66, -6); g.closePath(); g.fill(); g.strokeStyle = '#7c2d12'; g.lineWidth = 2; g.stroke();
  // handle
  g.strokeStyle = '#9a3412'; g.lineWidth = 10; g.lineCap = 'round'; g.beginPath(); g.moveTo(-28, -104); g.bezierCurveTo(-120, -110, -120, 0, -66, 8); g.stroke();
  // foot
  g.fillStyle = '#9a3412'; g.beginPath(); g.ellipse(0, 42, 54, 9, 0, 0, 7); g.fill();
  // engraved band (oyma) with small diamonds and dots
  g.fillStyle = '#fed7aa'; g.fillRect(-72, -26, 144, 22); g.fillStyle = '#9a3412'; for (let i = -64; i <= 64; i += 16) { g.beginPath(); g.moveTo(i, -24); g.lineTo(i + 6, -15); g.lineTo(i, -6); g.lineTo(i - 6, -15); g.closePath(); g.fill(); }
  // hammer marks (dövme)
  g.fillStyle = 'rgba(255,237,213,.35)'; for (let i = 0; i < 40; i++) { const a = i * 2.39, r2 = 18 + (i * 13) % 50; const px = Math.cos(a) * r2 * .9, py = 10 + Math.sin(a) * 22; if (py > -2) { g.beginPath(); g.ellipse(px, py, 4, 3, 0, 0, 7); g.fill(); } }
  for (let i = 0; i < 18; i++) { const px = -40 + (i % 6) * 16, py = -62 + Math.floor(i / 6) * 13; g.beginPath(); g.ellipse(px, py, 3.5, 2.5, 0, 0, 7); g.fill(); }
  g.save(); g.globalAlpha = .35; g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(-36, -40, 8, 34, .15, 0, 7); g.fill(); g.restore();
  // cezve beside it
  g.save(); g.translate(130, 26); g.fillStyle = cu(-30, 30); g.beginPath(); g.moveTo(-30, 14); g.lineTo(30, 14); g.lineTo(22, -40); g.quadraticCurveTo(26, -48, 32, -52); g.lineTo(-32, -52); g.quadraticCurveTo(-26, -48, -22, -40); g.closePath(); g.fill(); g.strokeStyle = '#7c2d12'; g.lineWidth = 2; g.stroke();
  g.fillStyle = '#fed7aa'; g.fillRect(-26, -22, 52, 10); g.strokeStyle = '#78350f'; g.lineWidth = 8; g.beginPath(); g.moveTo(28, -34); g.lineTo(80, -60); g.stroke(); g.restore();
  g.restore(); }
function otomobil(x, y, s, t = 0) { g.save(); g.translate(x, y); g.scale(s, s);
  g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.ellipse(0, 52, 190, 14, 0, 0, 7); g.fill();
  const body = g.createLinearGradient(0, -90, 0, 40); body.addColorStop(0, '#ffffff'); body.addColorStop(1, '#cbd5e1'); g.fillStyle = body; g.beginPath(); g.moveTo(-180, 30); g.lineTo(-180, -10); g.quadraticCurveTo(-170, -38, -130, -44); g.lineTo(-80, -92); g.quadraticCurveTo(-60, -104, -20, -104); g.lineTo(70, -104); g.quadraticCurveTo(100, -102, 118, -80); g.lineTo(150, -44); g.quadraticCurveTo(182, -38, 184, -4); g.lineTo(184, 30); g.closePath(); g.fill(); g.strokeStyle = '#334155'; g.lineWidth = 4; g.stroke();
  g.fillStyle = '#0f172a'; g.beginPath(); g.moveTo(-118, -46); g.lineTo(-74, -90); g.lineTo(-10, -90); g.lineTo(-10, -46); g.closePath(); g.fill(); g.beginPath(); g.moveTo(2, -46); g.lineTo(2, -90); g.lineTo(68, -90); g.quadraticCurveTo(92, -88, 106, -70); g.lineTo(126, -46); g.closePath(); g.fill();
  shine(-60, -72, 30, 6, .25); g.fillStyle = '#14b8a6'; g.fillRect(-180, -8, 364, 10); g.fillStyle = '#e2e8f0'; rr(150, -30, 30, 14, 6); g.fill(); g.fillStyle = '#fde68a'; rr(152, -28, 24, 10, 5); g.fill(); g.fillStyle = '#ef4444'; rr(-180, -30, 16, 12, 4); g.fill();
  for (const wx of [-110, 112]) { g.fillStyle = '#111827'; g.beginPath(); g.arc(wx, 32, 36, 0, 7); g.fill(); g.fillStyle = '#94a3b8'; g.beginPath(); g.arc(wx, 32, 18, 0, 7); g.fill(); g.save(); g.translate(wx, 32); g.rotate(t * 3); g.strokeStyle = '#475569'; g.lineWidth = 4; for (let i = 0; i < 5; i++) { g.rotate(1.2566); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 16); g.stroke(); } g.restore(); }
  // charging plug and cable
  g.strokeStyle = '#16a34a'; g.lineWidth = 6; g.beginPath(); g.moveTo(-150, -20); g.bezierCurveTo(-200, 0, -220, 40, -240, 60); g.stroke(); g.fillStyle = '#16a34a'; rr(-160, -30, 18, 20, 4); g.fill();
  g.fillStyle = '#facc15'; g.beginPath(); g.moveTo(-20, -30); g.lineTo(-34, 0); g.lineTo(-22, 0); g.lineTo(-30, 26); g.lineTo(-6, -8); g.lineTo(-18, -8); g.lineTo(-8, -30); g.closePath(); g.fill(); g.restore(); }
function uydu(x, y, s, t = 0) { g.save(); g.translate(x, y); g.scale(s, s); g.rotate(Math.sin(t * .8) * .06);
  for (const sd of [-1, 1]) { g.strokeStyle = '#94a3b8'; g.lineWidth = 5; g.beginPath(); g.moveTo(sd * 40, 0); g.lineTo(sd * 64, 0); g.stroke(); g.fillStyle = '#1e3a8a'; rr(sd > 0 ? 64 : -184, -34, 120, 68, 4); g.fill(); g.strokeStyle = '#60a5fa'; g.lineWidth = 2;
    for (let i = 1; i < 6; i++) { const px = (sd > 0 ? 64 : -184) + i * 20; g.beginPath(); g.moveTo(px, -34); g.lineTo(px, 34); g.stroke(); } g.beginPath(); g.moveTo(sd > 0 ? 64 : -184, 0); g.lineTo(sd > 0 ? 184 : -64, 0); g.stroke(); }
  const foil = g.createLinearGradient(-40, -50, 40, 50); foil.addColorStop(0, '#fde68a'); foil.addColorStop(.5, '#d97706'); foil.addColorStop(1, '#fbbf24'); g.fillStyle = foil; rr(-40, -50, 80, 100, 8); g.fill(); g.strokeStyle = 'rgba(146,64,14,.5)'; g.lineWidth = 2; for (let i = -30; i < 50; i += 18) { g.beginPath(); g.moveTo(-40, i); g.lineTo(40, i + 10); g.stroke(); }
  g.fillStyle = '#e2e8f0'; g.beginPath(); g.ellipse(0, -76, 34, 14, 0, 0, 7); g.fill(); g.strokeStyle = '#94a3b8'; g.lineWidth = 4; g.beginPath(); g.moveTo(0, -50); g.lineTo(0, -72); g.stroke(); g.fillStyle = '#64748b'; g.beginPath(); g.arc(0, -92, 6, 0, 7); g.fill();
  g.fillStyle = '#e30a17'; rr(-24, -14, 48, 32, 3); g.fill(); g.fillStyle = '#ffffff'; g.beginPath(); g.arc(-6, 2, 9, 0, 7); g.fill(); g.fillStyle = '#e30a17'; g.beginPath(); g.arc(-3.5, 2, 7.2, 0, 7); g.fill(); g.fillStyle = '#ffffff'; g.save(); g.translate(7, 2); g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr2 = i % 2 ? 2.2 : 5; g.lineTo(Math.cos(a) * rr2, Math.sin(a) * rr2); } g.fill(); g.restore(); g.restore(); }
function robotKit(x, y, s, t = 0) { g.save(); g.translate(x, y); g.scale(s, s);
  for (const wx of [-40, 40]) { g.fillStyle = '#111827'; g.beginPath(); g.arc(wx, 40, 18, 0, 7); g.fill(); g.fillStyle = '#6b7280'; g.beginPath(); g.arc(wx, 40, 7, 0, 7); g.fill(); }
  g.fillStyle = '#facc15'; rr(-60, -30, 120, 64, 12); g.fill(); g.strokeStyle = '#a16207'; g.lineWidth = 4; g.stroke(); g.fillStyle = '#0f172a'; rr(-40, -18, 80, 32, 8); g.fill();
  const blink = Math.sin(t * 2) > .95 ? .2 : 1; g.fillStyle = '#22d3ee'; g.beginPath(); g.ellipse(-16, -2, 8, 8 * blink, 0, 0, 7); g.ellipse(16, -2, 8, 8 * blink, 0, 0, 7); g.fill();
  g.strokeStyle = '#a16207'; g.lineWidth = 4; g.beginPath(); g.moveTo(0, -30); g.lineTo(0, -52); g.stroke(); g.fillStyle = '#ef4444'; g.beginPath(); g.arc(0, -56, 7, 0, 7); g.fill(); g.restore(); }
function standBanner(t, o = {}) { g.fillStyle = '#7c2d12'; g.fillRect(70, 52, 16, 260); g.fillRect(1194, 52, 16, 260); g.fillStyle = '#e30a17'; rr(90, 40, 1100, 86, 14); g.fill(); g.strokeStyle = '#ffffff'; g.lineWidth = 5; g.stroke();
  txt('YERLİ MALI HAFTASI', 560, 76, 46, '#ffffff', F.disp, 'center', 1, { ls: 4 }); txt('12–18 ARALIK', 1010, 80, 30, '#fde68a', F.disp, 'center', 1, { ls: 2 });
  g.fillStyle = '#ffffff'; g.beginPath(); g.arc(168, 83, 24, 0, 7); g.fill(); g.fillStyle = '#e30a17'; g.beginPath(); g.arc(174, 83, 19, 0, 7); g.fill(); g.fillStyle = '#ffffff'; g.save(); g.translate(200, 83); g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r2 = i % 2 ? 5 : 12; g.lineTo(Math.cos(a) * r2, Math.sin(a) * r2); } g.fill(); g.restore(); }
function cornerSign(x, y, s, col) { g.fillStyle = col; rr(x - 140, y - 26, 280, 52, 26); g.fill(); g.strokeStyle = '#0e0c18'; g.lineWidth = 4; g.stroke(); txt(s, x, y + 2, 28, '#ffffff', F.disp, 'center', 1, { ls: 3 }); }
function table(x, y, w) { g.fillStyle = '#92400e'; rr(x - w / 2, y, w, 26, 6); g.fill(); g.fillStyle = '#fef3c7'; g.fillRect(x - w / 2, y + 26, w, 70); g.strokeStyle = '#e30a17'; g.lineWidth = 6; for (let i = 0; i < w; i += 40) { g.beginPath(); g.moveTo(x - w / 2 + i, y + 26); g.lineTo(x - w / 2 + i + 20, y + 96); g.stroke(); } g.fillStyle = '#7c2d12'; g.fillRect(x - w / 2 + 10, y + 96, 14, 120); g.fillRect(x + w / 2 - 24, y + 96, 14, 120); }
function nutRow(x, y, n, step, r, o = {}) { const pat = ['k', 'f', 'f']; for (let i = 0; i < n; i++) { if (o.missing === i) { g.strokeStyle = '#ef4444'; g.lineWidth = 4; g.setLineDash([6, 5]); g.beginPath(); g.arc(x + i * step, y, r + 6, 0, 7); g.stroke(); g.setLineDash([]); txt('?', x + i * step, y + 4, r * 1.4, '#ef4444', F.disp); continue; }
  const kind = pat[i % 3]; const bob = o.pop && o.pop(i) ? -10 : 0; (kind === 'k' ? kayisi : findik)(x + i * step, y + bob, kind === 'k' ? r : r * .8, (i % 2 ? .1 : -.1)); if (o.num) txt(String(i + 1), x + i * step, y + r + 26, 20, '#0e0c18', F.heavy); } }
function teaStack(x, y, rows, s) { for (let r = 0; r < rows; r++) { const n = 3 * (r + 1), w = 46 * s * n; for (let i = 0; i < n; i++) cayPaketi(x - w / 2 + 23 * s + i * 46 * s, y - r * 0, s * .48); y -= 0; }
}
