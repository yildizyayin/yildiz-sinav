// PLATES: ["soyunma","stadyum","saha"]
// MAT.6.1.7 · Kartallar Yarışıyor 3: Derbi Biletleri (Aralık başı)
function ticket(t, t0, price, strike) { const k = eBack(k01(t, t0, t0 + .4)); if (k <= 0) return; g.save(); g.translate(640, 300); g.scale(k, k); g.rotate(-.04); g.fillStyle = '#fff7ed'; rr(-210, -90, 420, 180, 18); g.fill(); g.strokeStyle = '#f97316'; g.lineWidth = 6; g.setLineDash([12, 8]); g.strokeRect(-190, -70, 380, 140); g.setLineDash([]);
  txt('DERBİ BİLETİ', 0, -40, 26, '#9a3412', F.heavy); txt('KARTALLAR – ŞİMŞEKLER', 0, -8, 20, '#7c2d12', F.heavy); txt(price + ' ₺', 0, 42, 48, strike ? '#9ca3af' : '#b45309', F.disp);
  if (strike) { g.strokeStyle = '#ef4444'; g.lineWidth = 6; g.beginPath(); g.moveTo(-70, 42); g.lineTo(70, 42); g.stroke(); } g.restore(); }
mk('s1', { bg: ['soyunma'], lay: 'sinif', title: ['KARTALLAR YARIŞIYOR · 3', 'DERBİ BİLETLERİ', 'Kesir, ondalık ve yüzde'], sfx: [[0.3, 'chant-kartallar', .5]],
  pre: (t) => { if (t > 6) ticket(t, 6.2, 120); if (t < 5.4) nibiruCam(t); },
  items: [{ s: 1, k: 'chip', text: '%25 İNDİRİM', y: 110, col: '#fca5a5', until: 99 }, { s: 3, k: 'chip', text: '%25 = 25/100 = 1/4', y: 170, col: '#fde68a', until: 99 }] });
mk('s2', { bg: ['soyunma'], lay: 'sinif',
  pre: (t) => { ticket(t, 0, 120, t > 5); },
  items: [{ s: 0, k: 'chip', text: '120 ÷ 4 = 30 ₺ İNDİRİM', y: 110 }, { s: 1, k: 'chip', text: '120 − 30 = ?', y: 470, col: '#fde68a' }, { s: 2, k: 'q', text: 'İNDİRİMLİ BİLET KAÇ ₺?', y: 470 }, { s: 3, k: 'a', text: '90 ₺  (120\'nin %75\'i)', y: 470 }] });
function shotBar(t, t0) { const a = k01(t, t0, t0 + .4); if (a <= 0) return; g.save(); g.globalAlpha = a; g.fillStyle = 'rgba(8,14,36,.85)'; rr(300, 180, 680, 150, 18); g.fill(); for (let i = 0; i < 40; i++) { const x = 330 + (i % 20) * 31, y = 210 + Math.floor(i / 20) * 50; const gol = i < 14; g.fillStyle = gol ? '#22c55e' : 'rgba(255,255,255,.25)'; g.beginPath(); g.arc(x + 12, y + 12, 12, 0, 7); g.fill(); } g.restore(); }
mk('s3', { bg: ['stadyum', 1.02], lay: 'saha', sfx: [[0.3, 't6-stad', .8]],
  pre: (t) => shotBar(t, .5),
  items: [{ s: 0, k: 'chip', text: '40 ŞUT · 14 GOL', y: 110 }, { s: 1, k: 'q', text: 'ŞUTLARIN YÜZDE KAÇI GOL?', y: 110 }, { s: 2, k: 'a', text: '14/40 = 35/100 = %35', y: 110 }] });
mk('s4', { bg: ['soyunma'], lay: 'sinif',
  items: [{ s: 0, k: 'chip', text: 'OTOBÜS: 240 ₺', y: 100 }, { s: 0, k: 'chip', text: 'KENAN 1/5 · BULUT 0,25', y: 165, col: '#fde68a', until: 12.2 }, { s: 1, k: 'q', text: 'İKİSİ TOPLAM KAÇ ₺ ÖDEDİ?', y: 165 }, { s: 2, k: 'a', text: '48 + 60 = 108 ₺', y: 165 }] });
mk('s5', { bg: ['saha'], lay: 'saha', last: true, sfx: [[11.7, 'chant-kartallar', .6], [15.6, 'sy-miyav', .7]],
  pre: (t) => { if (t > 15.4) kuantum(640, 600, .5, t); },
  items: [{ s: 0, k: 'q', text: 'HANGİSİ %50\'YE EŞİT DEĞİL?', opts: ['1/2', '0,5', '5/100'] }, { s: 1, k: 'a', text: '5/100 = %5  ≠  %50', y: 110 }, { s: 2, k: 'chip', text: 'DERBİYE HAZIRIZ!', y: 110, col: '#ffd166' }] , cast: { cheer: ['aras'] } });
