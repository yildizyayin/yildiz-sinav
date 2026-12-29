// PLATES: ["fuar"]
// MAT.6.2.3 · Teknoloji Fuarı: Adım Robotu (Nisan sonu) — cebirsel ifadeler ve algoritma
function robot(x, y, t, s = 1) { g.save(); g.translate(x, y + Math.sin(t * 6) * 3); g.scale(s, s); g.fillStyle = '#cbd5e1'; rr(-40, -90, 80, 70, 14); g.fill(); g.fillStyle = '#0ea5e9'; g.beginPath(); g.arc(-16, -58, 9, 0, 7); g.arc(16, -58, 9, 0, 7); g.fill();
  g.fillStyle = '#94a3b8'; rr(-50, -18, 100, 80, 12); g.fill(); g.fillStyle = '#334155'; g.beginPath(); g.arc(-28, 66, 14, 0, 7); g.arc(28, 66, 14, 0, 7); g.fill(); g.strokeStyle = '#f59e0b'; g.lineWidth = 4; g.beginPath(); g.moveTo(0, -90); g.lineTo(0, -112); g.stroke(); g.fillStyle = '#f59e0b'; g.beginPath(); g.arc(0, -116, 6, 0, 7); g.fill(); g.restore(); }
function track(t, n, done) { darkPanel(220, 60, 840, 300); for (let i = 0; i <= 40; i++) { const x = 260 + i * 19; g.fillStyle = i % 5 ? '#475569' : '#fde68a'; g.fillRect(x, 300, 3, i % 5 ? 12 : 22); }
  const p = Math.min(1, Math.max(0, done)); robot(260 + 19 * n * p, 250, t, .7); }
function flow(t, lines, hi) { darkPanel(380, 60, 520, 330); lines.forEach((s, i) => { g.save(); g.fillStyle = i === hi ? '#0ea5e9' : 'rgba(30,41,59,.9)'; rr(430, 85 + i * 72, 420, 56, 12); g.fill(); g.restore(); txt(s, 640, 114 + i * 72, 26, '#fff', F.heavy); if (i) txt('↓', 640, 77 + i * 72, 18, '#94a3b8', F.heavy); }); }
mk('s1', { bg: ['fuar', 1.02], lay: 'sinif', title: ['TEKNOLOJİ FUARI', 'ADIM ROBOTU', 'Cebirsel ifadeler'], pre: (t) => { if (t > 4.5) { if (t < segT('s1', 2)[0]) track(t, 10, (t - 4.5) / 4); else flow(t, ['BAŞLA', 'komut × 5', 'adımı yaz'], Math.floor(t * 1.5) % 3); } if (t < 4) nibiruCam(t); }, items: [] });
mk('s2', { bg: ['fuar', 1.02], lay: 'sinif', pre: (t) => track(t, 40, t > segT('s2', 2)[0] ? (t - segT('s2', 2)[0]) / 2 : 0),
  items: [{ s: 0, k: 'chip', text: 'ADIM = 5 · n', y: 420, col: '#bae6fd', size: 34 }, { s: 1, k: 'q', text: 'n = 8 İSE KAÇ ADIM?', y: 420 }, { s: 2, k: 'a', text: '5 × 8 = 40', y: 420 }] });
mk('s3', { bg: ['fuar', 1.02], lay: 'sinif', pre: (t) => { darkPanel(330, 70, 620, 260); txt('5n + 3', 640, 160, 64, '#fde68a', F.disp); txt(t > segT('s3', 2)[0] ? '5 × 4 + 3 = 23' : 'n = 4 → ?', 640, 260, 40, t > segT('s3', 2)[0] ? '#4ade80' : '#4dd4e6', F.disp); },
  items: [{ s: 1, k: 'q', text: 'n = 4 İÇİN DEĞERİ?', y: 420 }, { s: 2, k: 'a', text: '23', y: 420 }] });
mk('s4', { bg: ['fuar', 1.02], lay: 'sinif', pre: (t) => { const a = t > segT('s4', 2)[0]; flow(t, ['GİRİŞ: 6', '× 2 → ' + (a ? '12' : '?'), '+ 7 → ' + (a ? '19' : '?'), 'ÇIKIŞ'], a ? 3 : Math.floor(t) % 4); },
  items: [{ s: 1, k: 'q', text: 'ÇIKIŞ KAÇ?', y: 430 }, { s: 2, k: 'a', text: '6 × 2 + 7 = 19', y: 430 }] });
mk('s5', { bg: ['fuar', 1.02], lay: 'sinif', last: true, sfx: [[segT('s5', 3)[0] + .3, 'sy-miyav', .7]],
  pre: (t) => { robot(640 + Math.sin(t) * 200, 330, t, .9); if (t > segT('s5', 3)[0]) kuantum(640 + Math.sin(t - .6) * 200 - 120, 600, .45, t, { jump: true }); },
  items: [{ s: 0, k: 'q', text: 'BİR SAYININ 3 KATININ 4 FAZLASI?', y: 110, opts: ['3n + 4', '4n + 3', '3 + 4n'], oy: 180 }, { s: 1, k: 'a', text: '3n + 4', y: 110 }] });
