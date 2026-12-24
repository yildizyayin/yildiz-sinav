// ================= MAT.5.3.6 — Çokgen Dedektifleri =================
EP_TITLE = 'ÇOKGEN DEDEKTİFLERİ';
function poly(cx, cy, n, r, fill, stroke = '#0e0c18', rot = -Math.PI / 2) { g.beginPath(); for (let i = 0; i < n; i++) { const a = rot + i / n * Math.PI * 2; i ? g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r) : g.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } g.closePath(); if (fill) { g.fillStyle = fill; g.fill(); } g.strokeStyle = stroke; g.lineWidth = 6; g.stroke(); }
function durLevha(x, y, s) { g.fillStyle = '#6b7280'; g.fillRect(x - 8 * s, y, 16 * s, 300 * s); poly(x, y, 8, 110 * s, '#dc2626', '#ffffff', -Math.PI / 8); poly(x, y, 8, 98 * s, null, '#ffffff', -Math.PI / 8); txt('DUR', x, y + 4, 64 * s, '#ffffff', F.disp); }
function countMarks(cx, cy, n, r, k, rot = -Math.PI / 2, what = 'köşe', off = 34) { for (let i = 0; i < n; i++) { if (k * n <= i) break; const a = what === 'köşe' ? rot + i / n * Math.PI * 2 : rot + (i + .5) / n * Math.PI * 2, rr2 = what === 'köşe' ? r : r * Math.cos(Math.PI / n);
  const x = cx + Math.cos(a) * (rr2 + off), y = cy + Math.sin(a) * (rr2 + off); g.fillStyle = what === 'köşe' ? '#facc15' : '#22d3ee'; g.beginPath(); g.arc(x, y, 18, 0, 7); g.fill(); txt(String(i + 1), x, y + 2, 20, '#0e0c18', F.disp); } }
function magnifier(x, y, s) { g.save(); g.translate(x, y); g.scale(s, s); g.strokeStyle = '#78350f'; g.lineWidth = 18; g.beginPath(); g.moveTo(50, 50); g.lineTo(110, 110); g.stroke(); g.strokeStyle = '#1f2937'; g.lineWidth = 10; g.fillStyle = 'rgba(186,230,253,.35)'; g.beginPath(); g.arc(0, 0, 70, 0, 7); g.fill(); g.stroke(); g.restore(); }
function honey(cx, cy, r) { for (const [dx, dy] of [[0, 0], [1.5, .866], [1.5, -.866], [-1.5, .866], [-1.5, -.866], [0, 1.732], [0, -1.732]]) poly(cx + dx * r, cy + dy * r, 6, r, '#fbbf24', '#92400e', 0); }
S.s1 = { d: 41.6, sfx: [[0, 'jen-okul-full', 1.6], [12, 'sy-fon-yayin', .3], [13, 'whoosh'], [20.2, 'pop'], [25, 'tick'], [25.4, 'tick'], [25.8, 'tick'], [26.2, 'tick'], [26.6, 'tick'], [27, 'tick'], [27.4, 'tick'], [27.8, 'tick'], [36.2, 'sy-vurgu', .5]],
  draw(t) { if (t < 12) return JEN2(t);
    if (t < 19.6) { dayYard(t); magnifier(640, 330, 1.6 * eBack(k01(t, 13, 13.5))); txt('ÇOKGEN DEDEKTİFLERİ', 640, 110, 54, '#1e3a8a', F.disp, 'center', 1, { stroke: '#ffffff', sw: 8 }); kidG('leyla', 1180, .56); }
    else { dayYard(t); durLevha(520, 300, 1.2 * eBack(k01(t, 20.2, 20.6))); if (t > 24.8) { countMarks(520, 300, 8, 132, k01(t, 25, 28), -Math.PI / 8, 'kenar'); }
      if (t > 28.2) { g.fillStyle = 'rgba(255,255,255,.92)'; rr(780, 200, 330, 130, 16); g.fill(); txt('8 KENAR', 945, 240, 36, '#0891b2', F.disp); txt('8 KÖŞE', 945, 292, 36, '#ca8a04', F.disp, 'center', eOut(k01(t, 28.6, 29))); }
      if (t > 29.9 && t < 35.6) animeTitle('KÖŞELER DAHA ÇOK?', 640, 90, 44, '#f97316', k01(t, 30, 30.3), { pop: true });
      if (t > 36) bannerQ(t, 36.1, 'Kenar sayısı ile köşe sayısı nasıl?', 640, 610);
      kidG(at5(t, [[19.6, 'can'], [24.4, 'mete'], [29.7, 'ali'], [35.6, 'elif']]), 1190, .5); }
    fade(1 - k01(t, 12, 12.3)); vignette(.15); caption('tv'); } };
S.s2 = { d: 27.4, sfx: [[0, 'sy-fon-dusunme', .3], [1, 'ding', .6], [7, 'pop'], [13, 'pop'], [18, 'ding', .5], [23.6, 'sy-vurgu', .5]],
  draw(t) {
    if (t < 6.4) { classroom(t, { boardText: ' ' }); txt('KENAR = KÖŞE = İÇ AÇI', 640, 150, 50, '#facc15', F.disp, 'center', eOut(k01(t, 1, 1.4))); [[3, 300], [4, 480], [5, 660], [6, 840]].forEach(([n, x], i) => poly(x, 290, n, 60, ['#f87171', '#60a5fa', '#4ade80', '#fbbf24'][i], '#ffffff', n === 4 ? -Math.PI / 4 : -Math.PI / 2)); bust('nibiru', 1110, 820, .85, { arms: 'point', look: [-.6, -.2], expr: 'happy' }); }
    else if (t < 17.3) { const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#fef3c7'); bg.addColorStop(1, '#fde68a'); g.fillStyle = bg; g.fillRect(0, 0, W, H); honey(520, 340, 80); poly(520, 340, 6, 80, '#f97316', '#7c2d12', 0); if (t > 7.4) countMarks(520, 340, 6, 80, k01(t, 7.6, 9.4), 0, 'köşe', 0);
      if (t > 12.6) { g.fillStyle = 'rgba(255,255,255,.92)'; rr(820, 200, 380, 170, 16); g.fill(); txt('6 eşit kenar', 1010, 245, 34, '#92400e', F.disp, 'center', eOut(k01(t, 13, 13.4))); txt('6 eşit açı', 1010, 305, 34, '#92400e', F.disp, 'center', eOut(k01(t, 14, 14.4))); }
      kidG(t < 12.6 ? 'zeynep' : 'defne', 1190, .5); }
    else { classroom(t, { boardText: ' ' }); if (t < 23.1) { txt('DÜZGÜN ÇOKGEN', 640, 150, 50, '#4ade80', F.disp, 'center', eOut(k01(t, 18, 18.4))); [[3, 330], [4, 520], [6, 720], [8, 920]].forEach(([n, x]) => poly(x, 300, n, 70, '#86efac', '#ffffff', n === 4 ? -Math.PI / 4 : n === 8 ? -Math.PI / 8 : -Math.PI / 2)); bust('nibiru', 1150, 830, .75, { arms: 'point', look: [-.6, -.2], expr: 'happy' }); }
      else { g.fillStyle = '#7c2d12'; rr(500, 120, 260, 460, 8); g.fill(); g.fillStyle = '#92400e'; rr(520, 140, 220, 420, 6); g.fill(); g.fillStyle = '#facc15'; g.beginPath(); g.arc(710, 360, 12, 0, 7); g.fill(); txt('SINIF KAPISI', 630, 96, 36, '#ffffff', F.disp, 'center', 1, { stroke: '#0e0c18', sw: 7 }); bannerQ(t, 23.5, 'Kapı düzgün çokgen midir?', 640, 620); kidG('kenan', 1190, .5); } }
    fade(1 - k01(t, 0, .3)); vignette(.15); caption('tv'); } };
S.s3 = { d: 19.8, sfx: [[0, 'sy-fon-dusunme', .3], [.8, 'buzz', .4], [6, 'pop'], [12.9, 'ding', .6], [15.8, 'sy-vurgu', .5]],
  draw(t) { classroom(t, { boardText: ' ' });
    if (t < 5.5) { g.fillStyle = '#92400e'; rr(380, 140, 220, 400, 6); g.fill(); txt('120 cm', 490, 580, 30, '#1e3a8a', F.disp); txt('220 cm', 650, 340, 30, '#1e3a8a', F.disp); txt('EŞİT DEĞİL', 900, 200, 44, '#dc2626', F.disp, 'center', eOut(k01(t, 1, 1.4))); txt('düzgün değil', 900, 260, 34, '#dc2626', F.heavy, 'center', eOut(k01(t, 1.6, 2))); kidG('aras', 1190, .5); }
    else if (t < 15.4) { poly(560, 330, 5, 120, '#a78bfa', '#ffffff'); txt('BEŞGEN', 560, 170, 44, '#f8fafc', F.disp, 'center', eOut(k01(t, 6, 6.4))); if (t > 12.6) { countMarks(560, 330, 5, 120, k01(t, 12.8, 14), -Math.PI / 2, 'köşe'); txt('5 KÖŞE', 900, 330, 50, '#facc15', F.disp, 'center', eOut(k01(t, 13, 13.4))); } kidG(t < 12.6 ? 'leyla' : 'elif', 1190, .5); }
    else { poly(560, 330, 12, 140, '#67e8f9', '#ffffff'); txt('12 KÖŞE', 560, 150, 44, '#f8fafc', F.disp, 'center', eOut(k01(t, 15.8, 16.2))); bannerQ(t, 16, 'Kaç kenarı vardır?', 640, 600); kidG('mete', 1190, .5); }
    fade(1 - k01(t, 0, .3)); vignette(.15); caption('tv'); } };
S.s4 = { d: 15.8, sfx: [[0, 'sy-fon-yayin', .3], [.8, 'ding', .6], [5.2, 'sy-miyav'], [5.5, 'sy-kahkaha', .5], [11.2, 'sy-devam', 1.2]],
  draw(t) { if (t < 4.8) { classroom(t, { boardText: '12 KENAR = 12 KÖŞE' }); kidG('ali', 640, .6); }
    else if (t < 10.9) { const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#fef3c7'); bg.addColorStop(1, '#fcd34d'); g.fillStyle = bg; g.fillRect(0, 0, W, H); poly(640, 560, 6, 120, '#60a5fa', '#1e3a8a', 0); g.fillStyle = '#b45309'; g.beginPath(); g.ellipse(640, 552, 80, 30, 0, 0, 7); g.fill(); kuantum(560, 520, .9, t, {}); magnifier(1000, 260, .9); kidG('aras', 140, .5); animeTitle('ÇOKGEN DEDEKTİFİ KUANTUM!', 640, 120, 44, '#f97316', k01(t, 5.4, 5.7), { pop: true }); }
    else endCard(t, 10.9, 'Pergelle Üçgen');
    fade(1 - k01(t, 0, .3)); vignette(.15); caption('tv'); } };
