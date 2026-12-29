// PLATES: ["soyunma","saha"]
// MAT.6.5.2 · Kartallar Yarışıyor 4: Mert'in Vlogu (Ocak sonu)
function phone(t, t0, fixed) { const k = eBack(k01(t, t0, t0 + .4)); if (k <= 0) return; g.save(); g.translate(640, 250); g.scale(k, k); g.fillStyle = '#0f172a'; rr(-230, -190, 460, 380, 34); g.fill(); g.fillStyle = '#fff'; rr(-210, -165, 420, 330, 18); g.fill();
  txt(fixed ? 'DOĞRU GRAFİK (eksen 0\'dan)' : 'MERT\'İN VLOGU 🔴', 0, -140, 20, fixed ? '#15803d' : '#dc2626', F.heavy);
  const base = fixed ? 0 : 15, sc = fixed ? 13 : 70; const bars = [['Şimşekler', 18, '#60a5fa'], ['Kartallar', 16, '#f97316']];
  g.strokeStyle = '#334155'; g.lineWidth = 3; g.beginPath(); g.moveTo(-150, -110); g.lineTo(-150, 120); g.lineTo(170, 120); g.stroke(); txt(String(base), -172, 120, 18, '#dc2626', F.heavy); txt(String(fixed ? 20 : 18), -172, -100, 18, '#475569', F.heavy);
  bars.forEach(([n, v, c], i) => { const h = Math.min(220, (v - base) * sc); g.fillStyle = c; rr(-100 + i * 140, 120 - h, 90, h, 6); g.fill(); txt(n, -55 + i * 140, 145, 18, '#1e293b', F.heavy); txt(String(v), -55 + i * 140, 105 - h, 22, '#0f172a', F.disp); }); g.restore(); }
mk('s1', { bg: ['soyunma'], lay: 'sinif', title: ['KARTALLAR YARIŞIYOR · 4', 'MERT\'İN VLOGU', 'Veri yorumlarını tartışalım'], sfx: [[5.4, 'alert', .5]],
  pre: (t) => { if (t > 5.2) phone(t, 5.3, false); if (t < 4.7) nibiruCam(t); }, items: [] });
mk('s2', { bg: ['soyunma'], lay: 'sinif', pre: (t) => { phone(t, 0, t > 20); if (t > .5 && t < 9) { g.save(); g.strokeStyle = '#ef4444'; g.lineWidth = 6; g.beginPath(); g.arc(640 - 172, 370, 26, 0, 7); g.stroke(); g.restore(); } },
  items: [{ s: 0, k: 'chip', text: 'EKSEN 15\'TEN BAŞLIYOR!', y: 470, col: '#fca5a5' }, { s: 1, k: 'chip', text: '18 – 16 = SADECE 2 GOL', y: 470, col: '#fde68a' }, { s: 2, k: 'q', text: 'GRAFİK NEDEN YANILTICI?', y: 470, opts: ['Eksen 0\'dan başlamıyor', 'Renkler farklı', 'Sütunlar dar'], oy: 540, osize: 22 }, { s: 3, k: 'a', text: 'EKSEN 0\'DAN BAŞLAMIYOR', y: 470 }] });
mk('s3', { bg: ['soyunma'], lay: 'sinif',
  items: [{ s: 0, k: 'chip', text: 'ŞİMŞEKLER: 18 GOL / 10 MAÇ', y: 100, col: '#bfdbfe' }, { s: 0, k: 'chip', text: 'KARTALLAR: 16 GOL / 8 MAÇ', y: 165, col: '#fed7aa', until: 16.7 }, { s: 1, k: 'chip', text: 'MAÇ BAŞINA GOL = GOL ÷ MAÇ', y: 240, col: '#fde68a', until: 16.7 }, { s: 2, k: 'q', text: 'KARTALLAR MAÇ BAŞINA KAÇ GOL?', y: 240 }, { s: 3, k: 'a', text: '16 ÷ 8 = 2   ·   18 ÷ 10 = 1,8', y: 240 }] });
mk('s4', { bg: ['soyunma'], lay: 'sinif', cast: { cheer: ['aras'] },
  items: [{ s: 0, k: 'q', text: 'HANGİ YORUM DAHA DOĞRU?', opts: ['Şimşekler açık ara golcü', 'Maç başına Kartallar daha golcü', 'Kimse gol atmadı'], osize: 20 }, { s: 1, k: 'a', text: 'MAÇ BAŞINA: KARTALLAR 2 > 1,8', y: 110 }] });
mk('s5', { bg: ['saha'], lay: 'saha', last: true, sfx: [[21.5, 'chant-kartallar', .6]],
  pre: (t) => { if (t > 8.6) phone(t, 8.8, true); },
  items: [{ s: 0, k: 'q', text: 'DİKEY EKSEN NEREDEN BAŞLAMALI?', opts: ['Sıfırdan', 'En küçük değerden', 'En büyük değerden'], osize: 22 }, { s: 1, k: 'a', text: 'SIFIRDAN! VERİ · EKSEN · YÖNTEM', y: 480, size: 26 }, { s: 2, k: 'chip', text: 'YORUM: "Ekseni 0\'dan başlat!"', y: 480, col: '#e0f2fe', size: 26 }], cast: { cheer: ['aras'] } });
