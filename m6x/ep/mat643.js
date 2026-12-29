// PLATES: ["bahce_sabah"]
// MAT.6.4.3 · Okul Bahçesinde Tarhlar (Mayıs sonu) — alan problemleri
function beds(t, n, ans) { darkPanel(330, 60, 620, 300, .6); for (let i = 0; i < 4; i++) { const x = 380 + i * 135, a = i < n ? 1 : .25; g.save(); g.globalAlpha = a; g.fillStyle = '#7c4a1e'; g.fillRect(x, 100, 110, 200); g.strokeStyle = '#a3e635'; g.lineWidth = 3; g.strokeRect(x, 100, 110, 200); for (let j = 0; j < 4; j++) { g.fillStyle = ['#f472b6', '#facc15', '#a78bfa', '#fb923c'][(i + j) % 4]; g.beginPath(); g.arc(x + 55, 130 + j * 48, 10, 0, 7); g.fill(); } g.restore(); }
  txt('4 m', 435, 88, 20, '#fde68a', F.heavy); txt('1 m', 435, 320, 20, '#fde68a', F.heavy); if (ans) txt(ans, 640, 340, 30, '#4ade80', F.disp); }
function triBed(t, b, h, par, ans) { darkPanel(380, 60, 520, 300, .6); g.save(); g.fillStyle = '#7c4a1e'; g.strokeStyle = '#a3e635'; g.lineWidth = 4; g.beginPath();
  if (par) { g.moveTo(500, 280); g.lineTo(560, 120); g.lineTo(840, 120); g.lineTo(780, 280); } else { g.moveTo(480, 280); g.lineTo(800, 280); g.lineTo(560, 120); } g.closePath(); g.fill(); g.stroke(); g.restore();
  txt(b, par ? 640 : 640, 305, 24, '#fde68a', F.heavy); txt(h, par ? 520 : 520, 200, 24, '#fde68a', F.heavy); if (ans) txt(ans, 640, 340, 28, '#4ade80', F.disp); }
mk('s1', { bg: ['bahce_sabah', 1.03], lay: 'saha', title: ['OKUL BAHÇESİ', 'ÇİÇEK TARHLARI', 'Alan problemleri'], pre: (t) => { if (t > 5) beds(t, 4); if (t < 4.4) nibiruCam(t); }, items: [] });
mk('s2', { bg: ['bahce_sabah', 1.03], lay: 'saha', pre: (t) => beds(t, t > segT('s2', 2)[0] ? 4 : 1, t > segT('s2', 2)[0] ? '4 × 4 = 16 m²' : (t > segT('s2', 1)[0] ? '4 × 1 = 4 m²' : '')),
  items: [{ s: 0, k: 'q', text: 'BİR TARH KAÇ m²?', y: 420 }, { s: 1, k: 'a', text: '4 m²', y: 420 }] });
mk('s3', { bg: ['bahce_sabah', 1.03], lay: 'saha', pre: (t) => beds(t, 4, t > segT('s3', 2)[0] ? '16 ÷ 2 = 8 PAKET' : '16 m² · 1 paket = 2 m²'),
  items: [{ s: 1, k: 'q', text: 'KAÇ PAKET TOHUM?', y: 420 }, { s: 2, k: 'a', text: '8 PAKET', y: 420 }] });
mk('s4', { bg: ['bahce_sabah', 1.03], lay: 'saha', pre: (t) => triBed(t, '3 m', '2 m', false, t > segT('s4', 2)[0] ? '3 × 2 ÷ 2 = 3 m²' : ''),
  items: [{ s: 1, k: 'q', text: 'ÜÇGEN TARH KAÇ m²?', y: 420 }, { s: 2, k: 'a', text: '3 m²', y: 420 }] });
mk('s5', { bg: ['bahce_sabah', 1.03], lay: 'saha', last: true, sfx: [[segT('s5', 3)[0] + .2, 'sy-miyav', .8]],
  pre: (t) => { triBed(t, '6 m', '2 m', true, t > segT('s5', 1)[0] ? '6 × 2 = 12 m²' : ''); if (t > segT('s5', 3)[0]) kuantum(640, 610, .5, t, { jump: true }); },
  items: [{ s: 0, k: 'q', text: 'PARALELKENAR TARH KAÇ m²?', y: 420 }, { s: 1, k: 'a', text: '12 m²', y: 420 }] });
