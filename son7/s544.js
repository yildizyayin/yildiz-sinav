// ================= MAT.5.4.4 — Yeni Antrenman Sahası (Şampiyonluk Yolu) =================
EP_TITLE = 'YENİ ANTRENMAN SAHASI';
function miniPitch(x, y, w, h, o = {}) { g.fillStyle = '#2a8a3e'; g.fillRect(x, y, w, h); for (let i = 0; i < 8; i++) if (i % 2) { g.fillStyle = '#33a149'; g.fillRect(x + i * w / 8, y, w / 8, h); }
  g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 4; g.strokeRect(x, y, w, h); g.beginPath(); g.moveTo(x + w / 2, y); g.lineTo(x + w / 2, y + h); g.stroke(); g.beginPath(); g.arc(x + w / 2, y + h / 2, h * .18, 0, 7); g.stroke(); g.strokeRect(x, y + h * .3, w * .1, h * .4); g.strokeRect(x + w * .9, y + h * .3, w * .1, h * .4); g.lineWidth = 7; g.beginPath(); g.moveTo(x, y + h * .42); g.lineTo(x - 10, y + h * .42); g.lineTo(x - 10, y + h * .58); g.lineTo(x, y + h * .58); g.moveTo(x + w, y + h * .42); g.lineTo(x + w + 10, y + h * .42); g.lineTo(x + w + 10, y + h * .58); g.lineTo(x + w, y + h * .58); g.stroke();
  if (o.dims) { dimLabel(x, y, x + w, y, '40 m'); dimLabel(x, y, x, y + h, '20 m'); } }
function runner(x, y, w, h, u, key = 'aras') { const P = 2 * (w + h); let d = (u % 1) * P, px, py; if (d < w) { px = x + d; py = y; } else if (d < w + h) { px = x + w; py = y + d - w; } else if (d < 2 * w + h) { px = x + w - (d - w - h); py = y + h; } else { px = x; py = y + h - (d - 2 * w - h); }
  g.fillStyle = key === 'aras' ? '#dc2626' : '#1e3a8a'; g.beginPath(); g.arc(px, py, 14, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 3; g.stroke(); txt(key === 'aras' ? '10' : '9', px, py + 1, 14, '#fff', F.disp); }
const PX0 = 340, PY0 = 200, PW0 = 600, PH0 = 300;
S.s1 = { d: SG.d.s1, sfx: [[0, 'jen-futbol-full', 1.3], [12, 'tribun-fon', .25], [at(SG.s1, 1), 'chalk', .5], [at(SG.s1, 2), 'whoosh']],
  draw(t) { if (t < 12) return JEN(t); const s = SG.s1;
    if (t < at(s, 1)) { const lt = t - 12, bob = Math.abs(Math.sin(t * 6.2)) * 10; camera(t, () => { pitchShot(t, 600 + lt * 40, { blur: 4 }); }, { zoom: 1.2 }); bust('kaan', 470, 930 + bob, 1.8, { arms: 'thumb', expr: 'happy' }); vlogFrame(t, lt); streamUI(t, { chat: [['@ece_k', 'Yeni saha!!', 13.5], ['@bulut10', 'Kartallar burada 🦅', 15.2], ['@simsek_mert', 'küçükmüş 😏', 16.8]] }); }
    else { tahta(t, "NİBİRU HOCA'NIN TAHTASI · YENİ SAHA"); miniPitch(PX0, PY0, PW0, PH0, { dims: true }); if (t < at(s, 2)) bust('ela', 1120, 810, .7, { arms: 'mic', look: [-.6, -.1], expr: 'happy' }); else bust('mert', 1120, 810, .72, { arms: 'point', expr: 'fierce' }); camK(t, 1); }
    son(t); } };
S.s2 = { d: SG.d.s2, sfx: [[0, 'whistle', .7], [en(SG.s2, 1), 'tick', .5], [at(SG.s2, 2), 'ding', .6], [en(SG.s2, 3), 'tick', .5], [at(SG.s2, 4), 'ding', .6]],
  draw(t) { const s = SG.s2; tahta(t, 'ISINMA KOŞUSU · SAHANIN ÇEVRESİ'); miniPitch(PX0, PY0, PW0, PH0, { dims: true });
    const run = t < at(s, 2) ? 0 : (t - at(s, 2)) * .12; if (t > at(s, 2)) { runner(PX0, PY0, PW0, PH0, run, 'aras'); runner(PX0, PY0, PW0, PH0, run - .05, 'kenan'); }
    if (t > at(s, 2)) bigEq('40 + 20 + 40 + 20 = 120 m', 640, 570, k01(t, at(s, 2) + .5, at(s, 2) + 1), '#facc15', 42);
    if (t > at(s, 4)) bigEq('3 × 120 = 360 m', 640, 630, k01(t, at(s, 4) + .5, at(s, 4) + 1), '#86efac', 42);
    qBan(t, s, 1, 'Sahanın çevresi kaç metredir?', 120); qBan(t, s, 3, '3 tur koşunca kaç metre koşulur?', 120); tahtaKisi(t); son(t); } };
S.s3 = { d: SG.d.s3, sfx: [[0, 'sy-fon-dusunme', .3], [en(SG.s3, 1), 'tick', .5], [at(SG.s3, 2), 'ding', .6], [at(SG.s3, 3), 'pop'], [en(SG.s3, 4), 'tick', .5], [at(SG.s3, 5), 'sy-zafer', .6]],
  draw(t) { const s = SG.s3; tahta(t, 'YENİ ÇİM · SAHANIN ALANI'); miniPitch(PX0, PY0, PW0, PH0, { dims: true });
    if (t > at(s, 5)) { const k = k01(t, at(s, 5), at(s, 5) + 3); unitGrid(PX0, PY0, 20, 10, 30, k, { cols: ['#4ade80', '#22c55e'], line: 'rgba(20,83,45,.6)' }); }
    if (t > at(s, 2)) bigEq('40 × 20 = 800 m²', 640, 570, k01(t, at(s, 2) + .5, at(s, 2) + 1), '#facc15', 42);
    if (t > at(s, 3)) { g.fillStyle = '#4ade80'; g.fillRect(1010, 300, 60, 60); g.strokeStyle = '#fff'; g.lineWidth = 3; g.strokeRect(1010, 300, 60, 60); txt('1 rulo', 1040, 280, 22, '#ffffff', F.heavy); txt('2 m × 2 m = 4 m²', 1040, 385, 20, '#fde68a', F.heavy); }
    if (t > at(s, 5)) bigEq('800 ÷ 4 = 200 rulo', 640, 630, k01(t, at(s, 5) + .5, at(s, 5) + 1), '#86efac', 42);
    qBan(t, s, 1, 'Sahanın alanı kaç m²dir?', 120); qBan(t, s, 4, 'Kaç rulo çim gerekir?', 120); tahtaKisi(t); son(t); } };
S.s4 = { d: SG.d.s4, sfx: [[0, 'sy-fon-yayin', .3], [at(SG.s4, 1), 'sy-zafer', .5], [at(SG.s4, 2), 'sy-devam', 1.1]],
  draw(t) { const s = SG.s4; if (t >= at(s, 2)) return endCard(t, at(s, 2), "Mert'in Vlogu");
    if (t < at(s, 1)) { mertBg(t); bust('mert', 640, 790, 1.0, { arms: 'point', expr: 'happy' }); }
    else { pitchShot(t, 900, { blur: 4 }); player('aras', 420, 720, .8, { ...STAND, la: [1.2, .4] }, { num: '10', expr: 'happy', look: [1, 0] }); player('mert', 860, 720, .8, { ...STAND, ra: [1.0, .4] }, { num: '8', dir: -1, expr: 'happy', look: [-1, 0] }); g.fillStyle = '#4ade80'; rr(560, 640, 160, 60, 20); g.fill(); g.strokeStyle = '#14532d'; g.lineWidth = 4; g.stroke(); }
    son(t); } };
