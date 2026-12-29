// PLATES: ["donme_dolap"]
// MAT.6.4.6 · Yıl Sonu Şenliği: Dönme Dolap (Haziran sonu) — merkez açı ve yay
function ferris(t, cx, cy, R, hi = null, rot = true) { darkPanel(cx - R - 60, cy - R - 50, 2 * R + 120, 2 * R + 100, .55); const a0 = rot ? t * .25 : 0;
  g.save(); g.strokeStyle = '#e2e8f0'; g.lineWidth = 4; g.beginPath(); g.arc(cx, cy, R, 0, 7); g.stroke();
  if (hi) { g.fillStyle = 'rgba(250,204,21,.35)'; g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, R, a0 - Math.PI / 2, a0 - Math.PI / 2 + hi * Math.PI / 180); g.closePath(); g.fill(); g.strokeStyle = '#facc15'; g.lineWidth = 9; g.beginPath(); g.arc(cx, cy, R, a0 - Math.PI / 2, a0 - Math.PI / 2 + hi * Math.PI / 180); g.stroke(); }
  for (let i = 0; i < 12; i++) { const a = a0 - Math.PI / 2 + i * Math.PI / 6, x = cx + Math.cos(a) * R, y = cy + Math.sin(a) * R; g.strokeStyle = '#94a3b8'; g.lineWidth = 2; g.beginPath(); g.moveTo(cx, cy); g.lineTo(x, y); g.stroke();
    g.fillStyle = i === 0 ? '#ef4444' : ['#38bdf8', '#a78bfa', '#4ade80', '#fb923c'][i % 4]; rr(x - 12, y - 4, 24, 22, 5); g.fill(); }
  g.fillStyle = '#fde68a'; g.beginPath(); g.arc(cx, cy, 8, 0, 7); g.fill(); g.restore(); }
const SIDE = (t, lines) => { lines.forEach((s, i) => s && txt(s, 990, 130 + i * 60, i ? 26 : 30, i === lines.length - 1 && lines.length > 1 ? '#4ade80' : '#fde68a', F.disp)); };
mk('s1', { bg: ['donme_dolap', 1.03, 840, 300], lay: 'sinif', title: ['YIL SONU ŞENLİĞİ', 'DÖNME DOLAP', 'Merkez açı ve yay'], sfx: [[0.5, 'sy-zil', .3]], pre: (t) => { if (t > 4.6) ferris(t, 560, 220, 130); if (t < 4.1) nibiruCam(t); }, items: [] });
mk('s2', { bg: ['donme_dolap', 1.03, 840, 300], lay: 'sinif', pre: (t) => { ferris(t, 560, 220, 130, t > segT('s2', 2)[0] ? 30 : null); darkPanel(800, 80, 380, 220); SIDE(t, ['TAM TUR 360°', '12 EŞİT ARALIK', t > segT('s2', 2)[0] ? '360 ÷ 12 = 30°' : '']); },
  items: [{ s: 1, k: 'q', text: 'KOMŞU KABİNLER ARASI AÇI?', y: 430 }, { s: 2, k: 'a', text: '30°', y: 430 }] });
mk('s3', { bg: ['donme_dolap', 1.03, 840, 300], lay: 'sinif', pre: (t) => { const T1 = segT('s3', 1)[0], T3 = segT('s3', 3)[0]; ferris(t, 560, 220, 130, t < T1 ? 360 * k01(t, 1, 5) : (t < segT('s3', 2)[0] ? 180 : 90)); darkPanel(800, 80, 380, 220); SIDE(t, ['360° → 72 m', t > 5 ? '180° → 36 m' : '', t > T3 ? '90° → 18 m' : (t > segT('s3', 2)[0] ? '90° → ?' : '')]); },
  items: [{ s: 2, k: 'q', text: '90° KAÇ METRE YAY?', y: 430 }, { s: 3, k: 'a', text: '72 ÷ 4 = 18 m', y: 430 }] });
mk('s4', { bg: ['donme_dolap', 1.03, 840, 300], lay: 'sinif', pre: (t) => { ferris(t, 560, 220, 130, 30); darkPanel(800, 80, 380, 220); SIDE(t, ['AÇI × k → YAY × k', '30° = 360° ÷ 12', t > segT('s4', 2)[0] ? '72 ÷ 12 = 6 m' : '30° → ?']); },
  items: [{ s: 1, k: 'q', text: '30° KAÇ METRE YAY?', y: 430 }, { s: 2, k: 'a', text: '6 m', y: 430 }] });
mk('s5', { bg: ['donme_dolap', 1.03, 840, 300], lay: 'sinif', last: true, sfx: [[segT('s5', 2)[0], 't6-alkis', .5], [segT('s5', 2)[0] + .3, 'firework', .5], [segT('s5', 3)[0] + .2, 'sy-miyav', .8]],
  pre: (t) => { ferris(t, 560, 220, 130, t > segT('s5', 1)[0] ? 60 : 30); if (t > segT('s5', 2)[0]) { fireworks(t, segT('s5', 2)[0], 8); confetti(t, segT('s5', 2)[0], 640, 60, 160); } if (t > segT('s5', 3)[0]) kuantum(700, 610, .5, t, { jump: true }); },
  items: [{ s: 0, k: 'q', text: 'AÇI 2 KATI OLURSA YAY?', y: 430, opts: ['2 katı olur', 'Değişmez', 'Yarıya iner'], oy: 490 }, { s: 1, k: 'a', text: 'YAY DA 2 KATI!', y: 430 }, { s: 2, k: 'chip', text: 'İYİ TATİLLER 6-A!', y: 110, col: '#ffd166' }], cast: { cheer: ['kenan', 'aras', 'elif'] } });
