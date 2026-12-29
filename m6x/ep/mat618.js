// PLATES: ["orman"]
// MAT.6.1.8 · Define Avı (Aralık ortası) — uzunluk ölçme birimleri
function treasureMap(t, t0, lines) { const k = eBack(k01(t, t0, t0 + .4)); if (k <= 0) return; g.save(); g.translate(640, 240); g.scale(k, k); g.rotate(-.03); g.fillStyle = '#fde68a'; rr(-260, -120, 520, 240, 14); g.fill(); g.strokeStyle = '#92400e'; g.lineWidth = 5; g.stroke();
  g.setLineDash([10, 10]); g.strokeStyle = '#b45309'; g.lineWidth = 4; g.beginPath(); g.moveTo(-220, 80); g.quadraticCurveTo(-40, -60, 160, 40); g.stroke(); g.setLineDash([]); txt('✕', 190, 40, 46, '#dc2626', F.heavy);
  lines.forEach((s, i) => txt(s, -10, -70 + i * 40, 30, '#7c2d12', F.disp)); g.restore(); }
function units(t, t0) { const a = k01(t, t0, t0 + .4); if (a <= 0) return; g.save(); g.globalAlpha = a; g.fillStyle = 'rgba(8,14,36,.85)'; rr(200, 60, 880, 200, 18); g.fill(); const U = ['mm', 'cm', 'dm', 'm', 'km'];
  U.forEach((u, i) => { const x = 280 + i * 180; g.fillStyle = '#1e3a8a'; rr(x - 50, 120, 100, 60, 12); g.fill(); txt(u, x, 150, 32, '#fff', F.disp); if (i < 4) txt(i < 3 ? '×10' : '×1000', x + 90, 105, 20, '#fde047', F.heavy, 'center', k01(t, t0 + .6 + i * .4, t0 + .9 + i * .4)); }); g.restore(); }
mk('s1', { bg: ['orman', 1.03, 900, 400], lay: 'sol', title: ['6. SINIF MATEMATİK', 'DEFİNE AVI', 'Uzunluk ölçme birimleri'], sfx: [[5.5, 'page', .7]],
  pre: (t) => { if (t > 5.3) treasureMap(t, 5.4, ['Köprüden sonra', '2000 m yürü']); if (t < 4.7) nibiruCam(t); },
  items: [{ s: 3, k: 'chip', text: '1000 m = 1 km', y: 420, col: '#fde68a' }] });
mk('s2', { bg: ['orman', 1.06, 900, 400], lay: 'sol',
  pre: (t) => { if (t < 9.8) treasureMap(t, 0, ['Köprüden sonra', '2000 m yürü']); else units(t, 9.9); },
  items: [{ s: 0, k: 'q', text: '2000 m = ? km', y: 430 }, { s: 1, k: 'a', text: '2000 m = 2 km', y: 430 }] });
mk('s3', { bg: ['orman', 1.1, 300, 420], lay: 'sol', sfx: [[0.6, 'page', .6]],
  pre: (t) => treasureMap(t, .5, ['Büyük ağacın dibinden', '150 cm kaz']),
  items: [{ s: 1, k: 'q', text: '150 cm = ? m', y: 430, opts: ['15 m', '1,5 m', '0,15 m'], oy: 500 }, { s: 2, k: 'a', text: '150 cm = 1,5 m', y: 430 }] });
function chest(t, x, y, open) { g.save(); g.translate(x, y); g.fillStyle = '#92400e'; rr(-70, -40, 140, 70, 8); g.fill(); g.fillStyle = '#facc15'; g.fillRect(-70, -12, 140, 8); g.fillStyle = '#78350f'; if (!open) { rr(-74, -70, 148, 34, 14); g.fill(); } else { g.save(); g.translate(0, -40); g.rotate(-.9); rr(-74, -34, 148, 34, 14); g.fill(); g.restore(); g.fillStyle = '#60a5fa'; rr(-50, -52, 26, 34, 3); g.fill(); g.fillStyle = '#f472b6'; rr(-18, -56, 26, 38, 3); g.fill(); g.fillStyle = '#4ade80'; rr(14, -50, 26, 32, 3); g.fill(); } g.restore(); }
mk('s4', { bg: ['orman', 1.08, 640, 450], lay: 'sol', sfx: [[0.6, 'thump', .6]],
  pre: (t) => chest(t, 640, 520, false),
  items: [{ s: 0, k: 'chip', text: 'SANDIK 600 mm · ÇANTA 50 cm', y: 110, col: '#ffd166', until: 13.6 }, { s: 1, k: 'q', text: '600 mm = ? cm', y: 180 }, { s: 2, k: 'a', text: '600 mm = 60 cm > 50 cm → SIĞMAZ', y: 110, size: 26 }] });
mk('s5', { bg: ['orman', 1.05, 640, 450], lay: 'sol', last: true, sfx: [[10.9, 'unlock', .7], [11.1, 'sparkle', .7], [15.0, 'sy-miyav', .8]],
  pre: (t) => { chest(t, 640, 520, t > 10.8); if (t > 14.8) kuantum(640, 470, .4, t); },
  items: [{ s: 0, k: 'q', text: 'HANGİSİ EN UZUN?', opts: ['1,2 km', '900 m', '1500 dm'] }, { s: 1, k: 'a', text: '1,2 km = 1200 m  (1500 dm = 150 m)', y: 110, size: 26 }, { s: 2, k: 'chip', text: 'DEFİNE: HİKÂYE KİTAPLARI!', y: 110, col: '#ffd166' }], cast: { cheer: ['aras', 'elif'] } });
