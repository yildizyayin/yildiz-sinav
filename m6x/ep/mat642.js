// PLATES: ["calisma_odasi"]
// MAT.6.4.2 · Evde Ders: Makas ve Kâğıt (Mayıs ortası) — paralelkenar ve üçgen alanı. Yalnız Bulut ve Nibiru.
function paper(t, mode, k = 0, cx = 820, cy = 230, lab = {}) { // mode: 'par' | 'cut' | 'rect' | 'tri'
  darkPanel(cx - 300, 60, 600, 330, .55); const b = 300, h = 180, s = 80, x0 = cx - (b + s) / 2, y0 = cy - h / 2;
  g.save(); g.lineWidth = 4; g.strokeStyle = '#1e3a8a';
  if (mode === 'par' || mode === 'cut') { g.fillStyle = '#fef9c3'; g.beginPath(); g.moveTo(x0 + s, y0); g.lineTo(x0 + s + b, y0); g.lineTo(x0 + b, y0 + h); g.lineTo(x0, y0 + h); g.closePath(); g.fill(); g.stroke();
    g.setLineDash([8, 6]); g.beginPath(); g.moveTo(x0 + s, y0); g.lineTo(x0 + s, y0 + h); g.stroke(); g.setLineDash([]);
    if (mode === 'cut') { g.fillStyle = '#fde68a'; const dx = b * k; g.beginPath(); g.moveTo(x0 + s + dx, y0); g.lineTo(x0 + s + dx, y0 + h); g.lineTo(x0 + dx, y0 + h); g.closePath(); g.fill(); g.stroke(); } }
  if (mode === 'rect') { g.fillStyle = '#fef9c3'; g.fillRect(x0 + s, y0, b, h); g.strokeRect(x0 + s, y0, b, h); }
  if (mode === 'tri') { g.fillStyle = '#fef9c3'; g.beginPath(); g.moveTo(x0 + s, y0); g.lineTo(x0 + s + b, y0); g.lineTo(x0 + b, y0 + h); g.lineTo(x0, y0 + h); g.closePath(); g.fill(); g.stroke(); g.fillStyle = 'rgba(244,114,182,.55)'; g.beginPath(); g.moveTo(x0 + s, y0); g.lineTo(x0 + b, y0 + h); g.lineTo(x0, y0 + h); g.closePath(); g.fill(); g.strokeStyle = '#be185d'; g.beginPath(); g.moveTo(x0 + s, y0); g.lineTo(x0 + b, y0 + h); g.stroke(); }
  g.restore(); if (lab.b) txt(lab.b, cx, y0 + h + 26, 26, '#fde68a', F.disp); if (lab.h) txt(lab.h, x0 + s - 34, cy, 26, '#fde68a', F.disp); if (lab.c) txt(lab.c, cx, 378, 30, lab.cc || '#fff', F.disp); }
function bulut(t) { kid('aras', 260, .7, { pose: who() === 'B' ? UPR : STAND, look: [1, -.3] }); }
mk('s1', { bg: ['calisma_odasi', 1.03], lay: 'none', cx: 820, title: ['EVDE DERS', 'MAKAS VE KÂĞIT', 'Paralelkenar ve üçgenin alanı'], post: (t) => { bulut(t); if (t < 3.9 || who() === 'N') nibiruCam(t); }, pre: (t) => { if (t > 9) paper(t, 'par'); }, items: [] });
mk('s2', { bg: ['calisma_odasi', 1.03], lay: 'none', cx: 820, post: (t) => { bulut(t); nibiruIfTalking(t); }, sfx: [[2.5, 'slice', .6], [4.5, 'sy-whoosh', .4]],
  pre: (t) => { const T = segT('s2', 3)[0]; if (t < 3) paper(t, 'par'); else if (t < 7.6) paper(t, 'cut', k01(t, 4, 6.5)); else paper(t, 'rect', 0, 820, 230, { b: '6 cm', h: '4 cm', c: t > T ? '6 × 4 = 24 cm²' : (t > 13 ? 'ALAN = ?' : 'TABAN × YÜKSEKLİK'), cc: t > T ? '#4ade80' : '#fff' }); },
  items: [{ s: 2, k: 'q', text: 'ALANI KAÇ cm²?', y: 450 }, { s: 3, k: 'a', text: '24 cm²', y: 450 }] });
mk('s3', { bg: ['calisma_odasi', 1.03], lay: 'none', cx: 820, post: (t) => { bulut(t); nibiruIfTalking(t); }, sfx: [[1.5, 'slice', .6]],
  pre: (t) => paper(t, 'tri', 0, 820, 230, { c: t > segT('s3', 2)[0] ? 'ÜÇGEN = (TABAN × YÜKSEKLİK) ÷ 2' : '', cc: '#4ade80' }),
  items: [{ s: 1, k: 'q', text: 'ÜÇGEN, PARALELKENARIN NESİ?', y: 450, opts: ['Yarısı', 'İki katı', 'Dörtte biri'], oy: 510 }, { s: 2, k: 'a', text: 'YARISI', y: 450 }] });
mk('s4', { bg: ['calisma_odasi', 1.03], lay: 'none', cx: 820, post: (t) => { bulut(t); nibiruIfTalking(t); },
  pre: (t) => paper(t, 'tri', 0, 820, 230, { b: '10 cm', h: '6 cm', c: t > segT('s4', 1)[0] ? '10 × 6 ÷ 2 = 30 cm²' : '', cc: '#4ade80' }),
  items: [{ s: 0, k: 'q', text: 'ÜÇGENİN ALANI KAÇ cm²?', y: 450 }, { s: 1, k: 'a', text: '30 cm²', y: 450 }, { s: 2, k: 'chip', text: 'FORMÜLLERİ KENDİN BULDUN!', y: 450, col: '#ffd166' }] });
mk('s5', { bg: ['calisma_odasi', 1.03], lay: 'none', cx: 820, last: true, post: (t) => { bulut(t); nibiruIfTalking(t); if (t > segT('s5', 2)[0]) kuantum(560 + (t - segT('s5', 2)[0]) * 60, 640, .45, t, { jump: true }); }, sfx: [[segT('s5', 2)[0] + .1, 'sy-miyav', .8], [segT('s5', 2)[0] + .4, 'page', .5]],
  pre: (t) => paper(t, 'par', 0, 820, 230, { b: '8 cm', h: '5 cm', c: t > segT('s5', 1)[0] ? '8 × 5 = 40 cm²' : '', cc: '#4ade80' }),
  items: [{ s: 0, k: 'q', text: 'PARALELKENARIN ALANI?', y: 450 }, { s: 1, k: 'a', text: '40 cm²', y: 450 }] });
