// PLATES: ["lab"]
// MAT.6.3.3 · Profesör Nibiru: Katlanır Köprü (Şubat sonu) — köşegenleri birbirini ortalayan dörtgenler
function quadDiag(t, cx, cy, d1, d2, rot, opts = {}) { // köşegen uzunlukları d1,d2; aralarındaki açı rot
  const a = rot, p = [[cx + d1 / 2, cy], [cx + Math.cos(a) * d2 / 2, cy + Math.sin(a) * d2 / 2], [cx - d1 / 2, cy], [cx - Math.cos(a) * d2 / 2, cy - Math.sin(a) * d2 / 2]];
  g.save(); g.fillStyle = opts.fill || 'rgba(96,165,250,.3)'; g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fill(); g.strokeStyle = '#e0f2fe'; g.lineWidth = 5; g.stroke();
  g.strokeStyle = '#facc15'; g.lineWidth = 7; g.beginPath(); g.moveTo(...p[0]); g.lineTo(...p[2]); g.moveTo(...p[1]); g.lineTo(...p[3]); g.stroke();
  g.fillStyle = '#ef4444'; g.beginPath(); g.arc(cx, cy, 9, 0, 7); g.fill();
  for (const [x, y] of p) { g.fillStyle = '#94a3b8'; g.beginPath(); g.arc(x, y, 8, 0, 7); g.fill(); }
  if (opts.right) { g.save(); g.translate(cx, cy); g.rotate(0); g.strokeStyle = '#4ade80'; g.lineWidth = 3; g.strokeRect(0, 0, 18, 18); g.restore(); }
  g.restore(); }
function panelQ(t, cx = 800) { darkPanel(cx - 300, 60, 600, 300); }
mk('s1', { bg: ['lab', 1.03, 900, 330], lay: 'sol', cx: 800, title: ['ÇILGIN PROFESÖR NİBİRU', 'KATLANIR KÖPRÜ', 'Köşegenler ve dörtgenler'], sfx: [[4.8, 'sy-whoosh', .5]],
  pre: (t) => { if (t > 4.6) { panelQ(t); const s = .5 + .5 * Math.sin(t * 1.5); quadDiag(t, 800, 210, 380, 300, .6 + s * .7); } if (t < 4.1) nibiruCam(t); }, items: [{ s: 2, k: 'chip', text: 'KÖŞEGENLER BİRBİRİNİ ORTALIYOR', y: 400, col: '#fde68a', size: 24 }] });
mk('s2', { bg: ['lab', 1.03, 900, 330], lay: 'sol', cx: 800,
  pre: (t) => { panelQ(t); const s = .5 + .5 * Math.sin(t * 1.2); quadDiag(t, 800, 210, 300 + 100 * s, 260, .5 + s * .6); },
  items: [{ s: 0, k: 'chip', text: 'BİRBİRİNİ ORTALAYAN KÖŞEGENLER → PARALELKENAR', y: 400, col: '#bfdbfe', size: 20 }, { s: 2, k: 'q', text: 'BU DÖRTGEN HANGİSİ?', y: 400, opts: ['Paralelkenar', 'Yamuk', 'Hiçbiri'], oy: 460, osize: 24 }, { s: 3, k: 'a', text: 'PARALELKENAR', y: 400 }] });
mk('s3', { bg: ['lab', 1.03, 900, 330], lay: 'sol', cx: 800,
  pre: (t) => { panelQ(t); quadDiag(t, 800, 210, 320, 320, .75, { fill: 'rgba(74,222,128,.3)' }); },
  items: [{ s: 0, k: 'chip', text: 'ORTALAR + EŞİT UZUNLUK', y: 400, col: '#bbf7d0' }, { s: 1, k: 'q', text: 'HANGİ DÖRTGEN?', y: 400, opts: ['Dikdörtgen', 'Yamuk', 'Eşkenar dörtgen'], oy: 460, osize: 22 }, { s: 2, k: 'a', text: 'DİKDÖRTGEN', y: 400 }] });
mk('s4', { bg: ['lab', 1.03, 900, 330], lay: 'sol', cx: 800,
  pre: (t) => { panelQ(t); if (t < 8.6) quadDiag(t, 800, 210, 380, 220, Math.PI / 2, { right: true, fill: 'rgba(244,114,182,.3)' }); else quadDiag(t, 800, 210, 280, 280, Math.PI / 2, { right: true, fill: 'rgba(250,204,21,.3)' }); },
  items: [{ s: 0, k: 'chip', text: 'DİK → EŞKENAR DÖRTGEN · DİK + EŞİT → KARE', y: 400, col: '#fbcfe8', size: 22 }, { s: 1, k: 'q', text: 'DİK + EŞİT KÖŞEGEN?', y: 400, opts: ['Kare', 'Yamuk', 'Paralelkenar'], oy: 460 }, { s: 2, k: 'a', text: 'KARE', y: 400 }] });
mk('s5', { bg: ['lab', 1.03, 900, 330], lay: 'sol', cx: 800, last: true, sfx: [[14.5, 'sy-whoosh', .5], [17.7, 'sy-miyav', .8]],
  pre: (t) => { panelQ(t); quadDiag(t, 800, 210, 380, 220, Math.PI / 2, { right: true, fill: 'rgba(244,114,182,.3)' }); if (t > 17.5) kuantum(800, 600, .5, t, { jump: true }); },
  items: [{ s: 0, k: 'q', text: 'DİK AMA EŞİT DEĞİL?', y: 400, opts: ['Eşkenar dörtgen', 'Kare', 'Dikdörtgen'], oy: 460, osize: 24 }, { s: 1, k: 'a', text: 'EŞKENAR DÖRTGEN', y: 400 }, { s: 2, k: 'chip', text: 'KÖPRÜ HAZIR!', y: 400, col: '#ffd166' }] });
