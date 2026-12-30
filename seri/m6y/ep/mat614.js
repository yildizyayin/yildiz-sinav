// PLATES: ["saha","soyunma"]
// MAT.6.1.4 · Kartallar 1: Antrenman Takvimi — yeni kadro (Kaan, Ela; Bulut, Kenan; Mert)
function cal(t, t0, o = {}) { // 24 günlük takvim paneli; o.upTo: işaretlerin gösterileceği son gün; o.hide: ortak günleri gizle
  bigBoard(t, o.title || 'SAHA TAKVİMİ · 24 GÜN', k01(t, t0, t0 + .3), 24, 480);
  const x0 = 283, y0 = 160, cw = 65, chh = 112;
  txt('● Kartallar: 3 günde bir', 470, 122, 20, '#fb923c', F.heavy); txt('● Şimşekler: 4 günde bir', 810, 122, 20, '#60a5fa', F.heavy);
  for (let d = 1; d <= 24; d++) { const i = (d - 1) % 12, j = Math.floor((d - 1) / 12), x = x0 + i * cw, y = y0 + j * chh, a = k01(t, t0 + .2 + d * .03, t0 + .5 + d * .03);
    g.save(); g.globalAlpha = a; g.fillStyle = 'rgba(255,255,255,.08)'; rr(x - 28, y - 10, 56, 96, 8); g.fill(); g.restore();
    txt(String(d), x, y + 12, 22, '#f8fafc', F.disp, 'center', a);
    const k3 = d % 3 === 0 && d <= (o.upTo ?? 24) && t > t0 + (o.t3 ?? .8) + d * .08, k4 = d % 4 === 0 && d <= (o.upTo ?? 24) && t > t0 + (o.t4 ?? 2.4) + d * .08;
    const both = d % 12 === 0;
    if (both && o.hide) continue;
    if (k3) { g.save(); g.fillStyle = '#fb923c'; g.beginPath(); g.arc(x - 12, y + 52, 10, 0, 7); g.fill(); g.restore(); }
    if (k4) { g.save(); g.fillStyle = '#60a5fa'; g.beginPath(); g.arc(x + 12, y + 52, 10, 0, 7); g.fill(); g.restore(); }
    if (both && k3 && k4 && o.ring) { g.save(); g.strokeStyle = '#facc15'; g.lineWidth = 5; g.beginPath(); g.arc(x, y + 34, 36, 0, 7); g.stroke(); g.restore(); } } }
function cones(t, t0) { // 18 turuncu, 24 mavi huni
  darkPanel(170, 120, 940, 300, .55);
  for (let i = 0; i < 42; i++) { const orange = i < 18, j = orange ? i : i - 18, x = 230 + (j % 12) * 72, y = (orange ? 190 : 320) + Math.floor(j / 12) * 50, a = k01(t, t0 + i * .03, t0 + .2 + i * .03);
    g.save(); g.globalAlpha = a; g.fillStyle = orange ? '#f97316' : '#3b82f6'; g.beginPath(); g.moveTo(x - 16, y + 22); g.lineTo(x + 16, y + 22); g.lineTo(x, y - 18); g.closePath(); g.fill(); g.fillStyle = '#fff'; g.fillRect(x - 8, y, 16, 5); g.restore(); }
  txt('18', 1070, 215, 40, '#fb923c', F.disp, 'center', k01(t, t0 + .6, t0 + .9)); txt('24', 1070, 345, 40, '#60a5fa', F.disp, 'center', k01(t, t0 + 1.4, t0 + 1.7)); }
const SAHA = (t) => crew([['ela', 130, .58, { look: [1, 0] }], ['kenan', 470, .6, { look: [1, 0] }], ['aras', 590, .58, { look: [1, 0] }], ['mert', 820, .6, { dir: -1, look: [-1, 0] }], ['kaan', 1150, .6, { dir: -1, look: [-1, 0] }]]);
const ODA = (t) => crew([['kenan', 90, .6, { look: [1, -.3] }], ['ali', 200, .58, { look: [1, -.3] }], ['mert', 1080, .6, { dir: -1, look: [-1, -.3] }], ['kaan', 1195, .58, { dir: -1, look: [-1, -.3] }]]);
mk('s1', { bg: ['saha', 1.02, 640, 400], lay: SAHA, title: ['KARTALLAR · 1', 'ANTRENMAN TAKVİMİ', 'Ortak kat ve ortak bölen'], sfx: [[0, 'whistle', .5]],
  items: [{ s: 1, k: 'chip', text: '“Saha bugün bizim!”', col: '#93c5fd', y: 120 }, { s: 2, k: 'chip', text: 'BUGÜN KARTALLAR GÜNÜ', col: '#fdba74', y: 120 }], post: overlays });
mk('s2', { bg: ['soyunma', 1.02, 726, 300], lay: ODA, post: overlays,
  items: [{ s: [0, 99], k: 'fn', fn: (t) => cal(t, SG.s2[0][0], { upTo: 11, hide: true, t3: .3, t4: SG.s2[1][0] - SG.s2[0][0] + .2, title: 'İLK ORTAK GÜN HANGİSİ?' }), until: SG.s2[4][0] - .1 },
          { s: 3, k: 'q', opts: ['12. gün', '7. gün', '24. gün'], oy: 440 },
          { s: [SG.s2[4][0], 99], k: 'fn', fn: (t) => cal(t, SG.s2[4][0] - .6, { upTo: 12, ring: true, t3: 0, t4: 0, title: '3 VE 4’ÜN EN KÜÇÜK ORTAK KATI: 12' }) }] });
mk('s3', { bg: ['saha', 1.08, 640, 520], lay: (t) => crew([['aras', 160, .6, { look: [1, -.3] }], ['ela', 300, .58, { look: [1, -.3] }], ['mete', 1120, .6, { dir: -1, look: [-1, -.3] }]]), post: overlays,
  items: [{ s: [0, 99], k: 'fn', fn: (t, t0) => cones(t, t0) }, { s: 2, k: 'q', opts: ['6', '3', '2'], oy: 470 }, { s: 3, k: 'a', text: '18 VE 24’ÜN ORTAK BÖLENLERİNİN EN BÜYÜĞÜ: 6', y: 470, size: 26 }] });
mk('s4', { bg: ['soyunma', 1.02, 726, 300], lay: (t) => crew([['kenan', 90, .6, { look: [1, -.3] }], ['elif', 200, .56, { look: [1, -.3] }], ['kaan', 1195, .58, { dir: -1, look: [-1, -.3] }]]), post: overlays,
  items: [{ s: [0, 99], k: 'fn', fn: (t) => cal(t, 0, { hide: true, t3: .3, t4: 1.2, title: '24 GÜNLÜK PLAN' }), until: SG.s4[3][0] - .1 },
          { s: 2, k: 'q', opts: ['2 kez', '6 kez', '8 kez'], oy: 440 },
          { s: [SG.s4[3][0], 99], k: 'fn', fn: (t) => cal(t, SG.s4[3][0] - .6, { ring: true, t3: 0, t4: 0, title: 'ORTAK GÜNLER: 12 VE 24' }) }] });
// s5: soru, sonra karışık maç: Bulut iki çalım ve gol
function match(t, t0) { const k = k01(t, t0, t0 + 5.2), bx = 220 + 820 * k;
  const juke = Math.sin(k * Math.PI * 4) * 18;
  kid('kenan', Math.max(120, bx - 260), .54, { look: [1, 0] });
  kid('mert', 700 + (k > .45 ? -160 * k01(t, t0 + 2.3, t0 + 3.2) : 0), .56, { dir: -1, look: [-1, 0], pose: k > .45 ? THINK : STAND });
  kid('aras', bx, .58, { look: [1, 0], pose: t > t0 + 5.2 ? CHEER : STAND, expr: 'happy', y: 712 - Math.abs(Math.sin(k * 40)) * 6 });
  const shot = k01(t, t0 + 4.6, t0 + 5.2), ballX = bx + 55 + juke + 300 * shot, ballY = 650 - 230 * shot;
  g.save(); g.fillStyle = '#fff'; g.strokeStyle = '#111'; g.lineWidth = 3; g.beginPath(); g.arc(ballX, ballY, 18 - 8 * shot, 0, 7); g.fill(); g.stroke(); g.restore();
  if (t > t0 + 1.2 && t < t0 + 2.2) chip2(t, t0 + 1.2, 640, 120, 'ÇALIM!', '#fde68a', 34);
  if (t > t0 + 2.6 && t < t0 + 3.6) chip2(t, t0 + 2.6, 640, 120, 'BİR ÇALIM DAHA!', '#fde68a', 34);
  if (t > t0 + 5.2) { flash(t, t0 + 5.2); animeTitle('GOL!', 640, 250, 120, '#ffd166', k01(t, t0 + 5.2, t0 + 5.6), { pop: true, rot: -.04 }); } }
mk('s5', { bg: ['saha', 1.02, 640, 400], last: true, post: overlays, sfx: [[SG.s5[3][0], 'whistle', .5], [SG.s5[3][0] + 5.2, 'chant-kartallar', .6]],
  lay: (t) => { if (t < SG.s5[3][0]) crew([['ela', 130, .58], ['ali', 330, .6], ['kenan', 470, .6], ['mert', 820, .6, { dir: -1, look: [-1, 0] }], ['kaan', 1150, .6, { dir: -1, look: [-1, 0] }]]);
    else if (t < SG.s5[4][0]) match(t, SG.s5[3][0]); else crew([['aras', 500, .6, { expr: 'happy' }], ['mert', 800, .6, { dir: -1, look: [-1, 0] }], ['kaan', 1150, .6, { dir: -1 }]]); },
  items: [{ s: 1, k: 'q', opts: ['36. gün', '28. gün', '48. gün'], oy: 140 }, { s: 2, k: 'a', text: '12 + 12 + 12 = 36. GÜN', y: 140 }] });
