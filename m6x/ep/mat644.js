// PLATES: ["lab"]
// MAT.6.4.4 · Profesör Nibiru: Pi Makinesi (Haziran başı) — çember, çap, π
function wheel(t, x, y, r, lab, rot = true) { g.save(); g.translate(x, y); g.rotate(rot ? t * 1.2 : 0); g.strokeStyle = '#e2e8f0'; g.lineWidth = 8; g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke(); g.lineWidth = 3; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(i * 1.047) * r, Math.sin(i * 1.047) * r); g.stroke(); } g.restore();
  g.save(); g.strokeStyle = '#facc15'; g.lineWidth = 4; g.beginPath(); g.moveTo(x - r, y); g.lineTo(x + r, y); g.stroke(); g.restore(); if (lab) txt(lab, x, y + r + 26, 22, '#fde68a', F.heavy); }
function piPanel(t, rows, hi) { darkPanel(470, 60, 640, 330); rows.forEach((r, i) => txt(r, 790, 110 + i * 52, i === hi ? 30 : 26, i === hi ? '#4ade80' : '#e2e8f0', F.disp)); }
mk('s1', { bg: ['lab', 1.03, 900, 330], lay: 'sol', cx: 790, title: ['ÇILGIN PROFESÖR NİBİRU', 'Pİ MAKİNESİ', 'Çember, çap ve π'], sfx: [[4.6, 'sy-whoosh', .5]],
  pre: (t) => { if (t > 4.4) { darkPanel(470, 60, 640, 330); wheel(t, 680, 210, 80, 'çap 10 cm'); if (t > segT('s1', 2)[0]) txt('çevre 31,4 cm', 940, 210, 30, '#fde68a', F.disp); } if (t < 3.9) nibiruCam(t); }, items: [] });
mk('s2', { bg: ['lab', 1.03, 900, 330], lay: 'sol', cx: 790, pre: (t) => piPanel(t, ['31,4 ÷ 10 = 3,14', t > segT('s2', 1)[0] ? '62,8 ÷ 20 = 3,14' : '', t > segT('s2', 3)[0] ? 'ÇEVRE ÷ ÇAP ≈ 3,14 = π' : ''], 2),
  items: [{ s: 2, k: 'q', text: 'ÇEVRE ÷ ÇAP YAKLAŞIK KAÇ?', y: 440, opts: ['3,14', '2', '10'], oy: 500 }, { s: 3, k: 'a', text: 'π ≈ 3,14', y: 440 }] });
mk('s3', { bg: ['lab', 1.03, 900, 330], lay: 'sol', cx: 790, pre: (t) => { darkPanel(470, 60, 640, 330); wheel(t, 640, 220, 90, 'çap 2 cm'); txt('Ç = π × çap', 930, 160, 32, '#fde68a', F.disp); if (t > segT('s3', 2)[0]) txt('2 × 3,14 = 6,28 cm', 930, 260, 26, '#4ade80', F.disp); },
  items: [{ s: 1, k: 'q', text: 'ÇEMBERİN UZUNLUĞU KAÇ cm?', y: 440 }, { s: 2, k: 'a', text: '6,28 cm', y: 440 }] });
mk('s4', { bg: ['lab', 1.03, 900, 330], lay: 'sol', cx: 790, pre: (t) => { darkPanel(470, 60, 640, 330); wheel(t, 790, 220, 110, '', false); g.save(); g.strokeStyle = '#f472b6'; g.lineWidth = 6; g.beginPath(); g.moveTo(790, 220); g.lineTo(790, 110); g.stroke(); g.restore(); txt('r = 5 cm', 870, 160, 24, '#f9a8d4', F.heavy); txt(t > segT('s4', 2)[0] ? 'çap = 10 cm' : 'çap = ?', 790, 365, 28, t > segT('s4', 2)[0] ? '#4ade80' : '#4dd4e6', F.disp); },
  items: [{ s: 1, k: 'q', text: 'ÇAP KAÇ cm?', y: 440 }, { s: 2, k: 'a', text: '5 × 2 = 10 cm', y: 440 }] });
mk('s5', { bg: ['lab', 1.03, 900, 330], lay: 'sol', cx: 790, last: true, sfx: [[segT('s5', 3)[0] + .2, 'sy-miyav', .8]],
  pre: (t) => { darkPanel(470, 60, 640, 330); wheel(t, 620, 220, 60, 'çap 1'); wheel(t, 860, 220, 120, 'çap 2'); if (t > segT('s5', 3)[0]) kuantum(860, 250, .3, t, { jump: true }); },
  items: [{ s: 0, k: 'q', text: 'HANGİSİ DOĞRU?', y: 440, opts: ['Çap büyüdükçe uzunluk aynı oranda büyür', 'Çap büyüse de uzunluk değişmez'], oy: 500, osize: 22 }, { s: 1, k: 'a', text: 'AYNI ORANDA BÜYÜR', y: 440 }] });
