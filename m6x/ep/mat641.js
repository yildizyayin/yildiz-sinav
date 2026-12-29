// PLATES: ["piknik"]
// MAT.6.4.1 · Göl Kenarında Piknik (Mayıs başı) — uzunluk ve alan ölçü birimleri
function blanket(t, ans, cx = 760, cy = 230) { darkPanel(cx - 300, 60, 600, 320, .6); const w = 360, h = 240; g.save(); g.translate(cx - w / 2, cy - h / 2 + 10);
  for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) { g.fillStyle = (i + j) % 2 ? '#ef4444' : '#fef2f2'; g.fillRect(i * 60, j * 60, 60, 60); }
  if (ans) { g.strokeStyle = '#1e3a8a'; g.lineWidth = 3; for (let i = 1; i < 3; i++) { g.beginPath(); g.moveTo(i * 120, 0); g.lineTo(i * 120, h); g.stroke(); } g.beginPath(); g.moveTo(0, 120); g.lineTo(w, 120); g.stroke(); }
  g.restore(); txt('3 m', cx, cy - h / 2 - 8, 28, '#fde68a', F.disp); txt('2 m', cx + w / 2 + 40, cy + 10, 28, '#fde68a', F.disp); if (ans) txt('6 m²', cx, cy + 10, 56, '#1e3a8a', F.disp); }
function sq(t, ans) { darkPanel(380, 60, 600, 320); g.save(); g.strokeStyle = '#fde68a'; g.lineWidth = 4; g.strokeRect(560, 100, 240, 240); g.restore();
  txt('1 m = 100 cm', 680, 82, 22, '#fde68a', F.heavy); txt(ans ? '10 000 cm²' : '1 m² = ? cm²', 680, 220, 40, ans ? '#4ade80' : '#4dd4e6', F.disp); txt('100 × 100', 680, 300, 26, '#e2e8f0', F.heavy); }
mk('s1', { bg: ['piknik', 1.03], lay: 'sol', cx: 760, title: ['6-A PİKNİKTE', 'ÖRTÜNÜN SIRRI', 'Uzunluk ve alan ölçüleri'], pre: (t) => { if (t > 4.5) blanket(t, false); if (t < 4) nibiruCam(t); }, items: [] });
mk('s2', { bg: ['piknik', 1.03], lay: 'sol', cx: 760, pre: (t) => blanket(t, t > segT('s2', 2)[0]),
  items: [{ s: 0, k: 'chip', text: 'ALAN = KENAR × KENAR', y: 430, col: '#fde68a' }, { s: 1, k: 'q', text: 'ÖRTÜNÜN ALANI KAÇ m²?', y: 430 }, { s: 2, k: 'a', text: '2 × 3 = 6 m²', y: 430 }] });
mk('s3', { bg: ['piknik', 1.03], lay: 'sol', cx: 760, pre: (t) => sq(t, t > segT('s3', 2)[0]),
  items: [{ s: 1, k: 'q', text: '1 m² KAÇ cm²?', y: 430 }, { s: 2, k: 'a', text: '10 000 cm²', y: 430 }] });
mk('s4', { bg: ['piknik', 1.06, 700, 300], lay: 'sol', cx: 760, pre: (t) => { darkPanel(460, 60, 600, 260); txt('1 km = 1000 m', 760, 140, 40, '#fde68a', F.disp); txt(t > segT('s4', 2)[0] ? '3 km = 3000 m' : '3 km = ? m', 760, 240, 44, t > segT('s4', 2)[0] ? '#4ade80' : '#4dd4e6', F.disp); },
  items: [{ s: 1, k: 'q', text: '3 km KAÇ METRE?', y: 430 }, { s: 2, k: 'a', text: '3000 m', y: 430 }] });
mk('s5', { bg: ['piknik', 1.03], lay: 'sol', cx: 760, last: true, sfx: [[segT('s5', 3)[0] + .2, 'sy-miyav', .7]],
  pre: (t) => { blanket(t, true); if (t > segT('s5', 3)[0]) { kuantum(760, 250, .45, t); zzz(800, 190, t, '#1e3a8a'); } },
  items: [{ s: 0, k: 'q', text: 'HANGİSİ 1 m²?', y: 430, opts: ['10 000 cm²', '100 cm²', '1000 cm²'], oy: 490 }, { s: 1, k: 'a', text: '1 m² = 10 000 cm²', y: 430 }] });
