// ================= MAT.5.6.2 — Yıl Sonu Pikniği =================
EP_TITLE = 'YIL SONU PİKNİĞİ';
function juice(x, y, s, kind) { g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = kind === 'e' ? '#16a34a' : '#f8fafc'; rr(-22, -60, 44, 70, 6); g.fill(); g.strokeStyle = '#0e0c18'; g.lineWidth = 3; g.stroke(); g.fillStyle = kind === 'e' ? '#dc2626' : '#38bdf8'; g.beginPath(); g.arc(0, -26, 12, 0, 7); g.fill(); g.fillStyle = '#e5e7eb'; g.fillRect(6, -76, 4, 18); txt(kind === 'e' ? 'ELMA' : 'AYRAN', 0, 0, 10, kind === 'e' ? '#ffffff' : '#0e0c18', F.heavy); g.restore(); }
function picnicBg(t) { const sky = g.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, '#7dd3fc'); sky.addColorStop(1, '#e0f2fe'); g.fillStyle = sky; g.fillRect(0, 0, W, H); glowCircle(1100, 110, 120, '#fde047', .6); g.fillStyle = '#fde047'; g.beginPath(); g.arc(1100, 110, 50, 0, 7); g.fill();
  g.fillStyle = '#4ade80'; g.fillRect(0, 380, W, 340); for (const [x, s] of [[120, 1], [300, .8], [1000, .9]]) { g.fillStyle = '#78350f'; g.fillRect(x - 10 * s, 260, 20 * s, 140); g.fillStyle = '#16a34a'; g.beginPath(); g.arc(x, 240, 80 * s, 0, 7); g.fill(); }
  g.strokeStyle = '#a78b5a'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, 40); g.quadraticCurveTo(640, 110, W, 40); g.stroke(); for (let i = 0; i < 22; i++) { const u = i / 21, x = u * W, y = 40 + Math.sin(u * PI) * 35; g.fillStyle = ['#e11d48', '#ffd166', '#2fb37a', '#3b82f6'][i % 4]; g.beginPath(); g.moveTo(x - 12, y); g.lineTo(x + 12, y); g.lineTo(x, y + 26); g.fill(); }
  g.save(); g.translate(640, 560); g.transform(1, 0, -.4, .5, 0, 0); for (let r = 0; r < 6; r++) for (let c = 0; c < 8; c++) { g.fillStyle = (r + c) % 2 ? '#ef4444' : '#ffffff'; g.fillRect(-320 + c * 80, -180 + r * 60, 80, 60); } g.restore(); }
function basket(x, y, e, a) { g.fillStyle = '#b45309'; g.beginPath(); g.moveTo(x - 180, y - 40); g.lineTo(x + 180, y - 40); g.lineTo(x + 150, y + 70); g.lineTo(x - 150, y + 70); g.closePath(); g.fill(); g.strokeStyle = '#78350f'; g.lineWidth = 4; for (let i = -4; i <= 4; i++) { g.beginPath(); g.moveTo(x + i * 38, y - 40); g.lineTo(x + i * 33, y + 70); g.stroke(); }
  const items = [...Array(e).fill('e'), ...Array(a).fill('a')]; items.forEach((k, i) => juice(x - 160 + (i % 10) * 36, y - 44 - Math.floor(i / 10) * 40, .7, k)); }
S.s1 = { d: SG.d.s1, sfx: [[0, 'jen-okul-full', 1.6], [12, 'sy-fon-yayin', .3], [at(SG.s1, 1), 'pop'], [at(SG.s1, 2), 'sy-vurgu', .5]],
  draw(t) { if (t < 12) return JEN2(t); const s = SG.s1; picnicBg(t); basket(560, 560, 7, 3);
    if (t > at(s, 1)) { labelChip(t, at(s, 1) + .5, 460, 420, '7 ELMA SUYU', '#16a34a'); labelChip(t, at(s, 1) + 1, 700, 420, '3 AYRAN', '#38bdf8', '#0e0c18'); }
    konusan(t, 'O'); son(t); } };
S.s2 = { d: SG.d.s2, sfx: [[0, 'chalk', .5], [en(SG.s2, 1), 'tick', .5], [at(SG.s2, 2), 'ding', .6], [en(SG.s2, 3), 'tick', .5], [at(SG.s2, 4), 'ding', .6]],
  draw(t) { const s = SG.s2; tahta(t, "NİBİRU HOCA'NIN TAHTASI · SEPET");
    for (let i = 0; i < 7; i++) juice(360 + i * 70, 220, 1.1, 'e'); for (let i = 0; i < 3; i++) juice(360 + i * 70, 360, 1.1, 'a'); txt('7', 900, 200, 50, '#86efac', F.disp); txt('3', 900, 340, 50, '#7dd3fc', F.disp);
    if (t > at(s, 2)) { g.strokeStyle = '#facc15'; g.lineWidth = 5; rr(320, 130, 520, 110, 14); g.stroke(); txt('DAHA OLASI', 1000, 200, 28, '#facc15', F.disp, 'center', eOut(k01(t, at(s, 2) + .3, at(s, 2) + .7))); }
    if (t > at(s, 4)) probLine(320, 960, 520, [[.3, 'AYRAN', '#7dd3fc', k01(t, at(s, 4) + .5, at(s, 4) + .9)], [.7, 'ELMA SUYU', '#86efac', k01(t, at(s, 4) + 1, at(s, 4) + 1.4)]], eOut(k01(t, at(s, 4), at(s, 4) + .5)));
    qBan(t, s, 1, 'Bakmadan alınca hangisinin gelmesi daha olası?', 470); qBan(t, s, 3, 'Ayran almak az olası mı, çok olası mı?', 470); tahtaKisi(t); son(t); } };
S.s3 = { d: SG.d.s3, sfx: [[0, 'sy-fon-yayin', .3], [en(SG.s3, 1), 'tick', .5], [at(SG.s3, 2), 'ding', .6]],
  draw(t) { const s = SG.s3;
    if (t < at(s, 2)) { picnicBg(t); g.fillStyle = 'rgba(6,10,30,.88)'; rr(760, 150, 360, 200, 20); g.fill(); txt('HAVA DURUMU', 940, 190, 26, '#7dd3fc', F.disp); txt('☀', 860, 270, 70, '#fde047', F.disp); txt('BÜTÜN GÜN', 1010, 250, 22, '#ffffff', F.heavy); txt('GÜNEŞLİ', 1010, 290, 30, '#fde047', F.heavy); qBan(t, s, 1, 'Piknikte yağmur yağması az olası mı, çok olası mı?', 480); konusan(t, 'T'); }
    else { tahta(t, 'OLASILIK DOĞRUSU'); probLine(300, 980, 280, [[.08, 'YAĞMUR', '#93c5fd', k01(t, at(s, 2) + .4, at(s, 2) + .8)], [.3, 'AYRAN', '#7dd3fc', 1], [.7, 'ELMA SUYU', '#86efac', 1]]); if (t > at(s, 3)) { basket(640, 580, 7, 3); txt('+ AYRAN?', 900, 560, 34, '#facc15', F.disp); } tahtaKisi(t); }
    son(t); } };
S.s4 = { d: SG.d.s4, sfx: [[0, 'chalk', .5], [en(SG.s4, 0), 'tick', .5], [at(SG.s4, 1), 'pop'], [at(SG.s4, 1) + .4, 'pop'], [at(SG.s4, 1) + .8, 'pop'], [at(SG.s4, 2), 'sy-zafer', .7], [at(SG.s4, 3), 'cheer', .5]],
  draw(t) { const s = SG.s4;
    if (t < at(s, 2)) { tahta(t, "NİBİRU HOCA'NIN TAHTASI · SEPET"); const add = t > at(s, 1) ? Math.floor(k01(t, at(s, 1) + .3, at(s, 1) + 2) * 5) : 0; for (let i = 0; i < 7; i++) juice(330 + i * 62, 230, 1, 'e'); for (let i = 0; i < 3 + add; i++) juice(330 + i * 62, 380, 1, 'a');
      txt('7', 900, 210, 50, '#86efac', F.disp); txt(String(3 + add), 900, 360, 50, '#7dd3fc', F.disp); if (add >= 5) bigEq('8 > 7', 640, 520, k01(t, at(s, 1) + 2.2, at(s, 1) + 2.6), '#facc15', 60);
      qBan(t, s, 0, 'Hangi değişiklik ayranı daha olası yapar?', 520); tahtaKisi(t); }
    else { picnicBg(t); basket(560, 600, 7, 8); confetti(t, at(s, 2), 640, 150, 160); const k = eBack(k01(t, at(s, 3), at(s, 3) + .6)); if (k > 0) { g.save(); g.translate(640, 200); g.scale(k, k); txt('İYİ TATİLLER 5-A!', 0, 0, 80, '#ffffff', F.disp, 'center', 1, { stroke: '#e11d48', sw: 12 }); txt('EYLÜLDE GÖRÜŞÜRÜZ', 0, 80, 34, '#1e3a8a', F.disp); g.restore(); } konusan(t, t < at(s, 3) ? 'D' : 'O'); }
    son(t); } };
