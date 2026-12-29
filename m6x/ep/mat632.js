// PLATES: ["sehir","kutuphane"]
// MAT.6.3.2 · Dedektifler: Paralel Sokaklar Gizemi (Şubat ortası)
// şehir planı üstüne yollar: iki paralel cadde (yatay) + iki kesen sokak
function roads(t, t0, para = false, ang = null) { const k = k01(t, t0, t0 + .8); g.save(); g.globalAlpha = .9;
  glowLine(200, 170, 1180, 170, '#f97316', 10, k); glowLine(200, 370, 1180, 370, '#f97316', 10, k);
  const L1 = [[520, 90], [600, 450]], L2 = para ? [[860, 90], [940, 450]] : [[1010, 90], [900, 450]];
  glowLine(L1[0][0], L1[0][1], L1[1][0], L1[1][1], '#22d3ee', 9, k01(t, t0 + .5, t0 + 1.1)); glowLine(L2[0][0], L2[0][1], L2[1][0], L2[1][1], '#22d3ee', 9, k01(t, t0 + .5, t0 + 1.1));
  const ix = (L, y) => L[0][0] + (L[1][0] - L[0][0]) * (y - L[0][1]) / (L[1][1] - L[0][1]);
  const Q = [[ix(L1, 170), 170], [ix(L2, 170), 170], [ix(L2, 370), 370], [ix(L1, 370), 370]];
  if (t > t0 + 1.2) { g.fillStyle = para ? 'rgba(74,222,128,.28)' : 'rgba(250,204,21,.28)'; g.beginPath(); Q.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fill(); }
  if (ang) for (const [i, lab, col] of ang) { const [x, y] = Q[i]; g.fillStyle = col; g.beginPath(); g.arc(x, y, 30, 0, 7); g.fill(); txt(lab, x, y + 1, 18, '#0b1020', F.heavy); }
  g.restore(); return Q; }
function pawPrints(t) { for (let i = 0; i < 6; i++) { const a = k01(t, 6 + i * .5, 6.3 + i * .5); if (a <= 0) continue; txt('🐾', 640 + i * 40, 300 - i * 12, 24, '#000', F.heavy, 'center', a); } }
mk('s1', { bg: ['sehir', 1.02], lay: 'sol', cx: 800, title: ['6. SINIF MATEMATİK', 'PARALEL SOKAKLAR GİZEMİ', 'Dedektifler iş başında'],
  pre: (t) => { if (t > 5.4) roads(t, 5.5); pawPrints(t); if (t < 4.9) nibiruCam(t); }, items: [{ s: 2, k: 'chip', text: 'KUANTUM BU DÖRTGENİN İÇİNDE!', y: 470, col: '#ffd166', size: 24 }] });
mk('s2', { bg: ['sehir', 1.02], lay: 'sol', cx: 800,
  pre: (t) => roads(t, 0, t < 9.6),
  items: [{ s: 0, k: 'chip', text: 'KESENLER DE PARALEL → PARALELKENAR', y: 470, col: '#bbf7d0', size: 22 }, { s: 1, k: 'chip', text: 'SOKAKLAR YAKLAŞIYOR!', y: 470, col: '#fde68a' }, { s: 2, k: 'chip', text: 'TEK ÇİFT PARALEL KENAR → YAMUK', y: 470, col: '#fde68a', size: 24 }, { s: 3, k: 'q', text: 'TEK ÇİFT PARALEL KENARLI DÖRTGEN?', y: 470, opts: ['Yamuk', 'Kare', 'Paralelkenar'], oy: 410, size: 24 }, { s: 4, k: 'a', text: 'YAMUK!', y: 470 }] });
mk('s3', { bg: ['sehir', 1.02], lay: 'sol', cx: 800,
  pre: (t) => roads(t, 0, false, [[0, '60°', '#facc15'], [3, t > 14.7 ? '120°' : '?', '#f472b6']]),
  items: [{ s: 0, k: 'chip', text: 'AYNI YAN KENARDAKİ AÇILAR: 180°', y: 470, col: '#fde68a', size: 24 }, { s: 1, k: 'q', text: 'DİĞER AÇI KAÇ DERECE?', y: 470 }, { s: 2, k: 'a', text: '180° − 60° = 120°', y: 470 }] });
function screenFrame(t) { g.save(); g.strokeStyle = '#0f172a'; g.lineWidth = 22; rr(80, 90, 1120, 520, 24); g.stroke(); g.fillStyle = '#0f172a'; rr(560, 610, 160, 30, 8); g.fill(); txt('ÇİZİM PROGRAMI', 200, 112, 16, '#e2e8f0', F.heavy); g.restore(); }
mk('s4', { bg: ['sehir', 1.02], lay: 'sol', cx: 800,
  pre: (t) => { roads(t, 0, t > 1.5, t > 7 ? [[0, '110°', '#4ade80'], [2, '110°', '#4ade80'], [1, '70°', '#93c5fd'], [3, '70°', '#93c5fd']] : null); },
  items: [{ s: 1, k: 'chip', text: 'KARŞILIKLI AÇILAR VE KENARLAR EŞİT', y: 470, col: '#bbf7d0', size: 22 }, { s: 2, k: 'q', text: 'PARALELKENARDA KARŞILIKLI AÇILAR?', y: 470, opts: ['Eşittir', 'Toplamı 90°', 'Biri diğerinin 2 katı'], oy: 410, size: 24, osize: 22 }, { s: 3, k: 'a', text: 'EŞİTTİR!', y: 470 }] });
mk('s5', { bg: (t) => { if (t < 12.8) plateOnly('sehir', 1.03); else plateOnly('kutuphane', 1.03); }, lay: 'sol', cx: 800, last: true, sfx: [[12.9, 'sy-miyav', .8], [13.2, 'sparkle', .6]],
  pre: (t) => { if (t < 12.8) roads(t, 0, true, [[0, '70°', '#93c5fd'], [1, t > 7.9 ? '110°' : '?', '#4ade80']]); else { kuantum(700, 600, .55, t); zzz(740, 520, t); } },
  items: [{ s: 0, k: 'q', text: 'KOMŞU AÇI KAÇ DERECE?', y: 470 }, { s: 1, k: 'a', text: '180° − 70° = 110°', y: 470 }, { s: 2, k: 'chip', text: 'KUANTUM BULUNDU!', y: 110, col: '#ffd166' }], cast: { cheer: ['kenan', 'aras'] } });
