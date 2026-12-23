// ================= MAT.5.2.3 — Yerli Malı Haftası (owner, 23 Dec 2026: "görselleri çok iyi çizmen gerekli") =================
EP_TITLE = 'YERLİ MALI HAFTASI';
const at3 = (t, list) => { let w = null; for (const [t0, k] of list) if (t >= t0) w = k; return w; };
function hall(t) { const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#fff7ed'); bg.addColorStop(1, '#fde68a'); g.fillStyle = bg; g.fillRect(0, 0, W, H); g.fillStyle = '#e7c9a0'; g.fillRect(0, 600, W, 120); g.fillStyle = 'rgba(146,64,14,.15)'; for (let x = 0; x < W; x += 80) g.fillRect(x, 600, 3, 120);
  for (let i = 0; i < 18; i++) { const x = 40 + i * 70, y = 150 + Math.sin(i) * 6; g.fillStyle = i % 2 ? '#e30a17' : '#ffffff'; g.beginPath(); g.moveTo(x - 18, 140); g.lineTo(x + 18, 140); g.lineTo(x, y + 20); g.fill(); } }
function kid(key, x, o = {}) { student(key, x, 705, o.s || .56, { ...STAND, la: o.la || (talking() ? [1.3, .5] : [.3, .4]), ra: o.ra || [.3, .4] }, { expr: o.expr || (talking() ? 'shout' : 'happy'), look: [x < 640 ? .6 : -.6, -.1], dir: x < 640 ? 1 : -1 }); }
function wideStand(t) { hall(t); standBanner(t); cornerSign(250, 200, 'TOPRAKTAN', '#16a34a'); cornerSign(640, 200, 'EL EMEĞİNDEN', '#b91c1c'); cornerSign(1030, 200, 'TEKNOLOJİDEN', '#2563eb');
  table(250, 380, 330); table(640, 380, 330); table(1030, 380, 330);
  kayisi(120, 340, 32); findik(175, 346, 26); findik(220, 346, 26); incir(275, 338, 30); fistik(330, 346, 24); cayPaketi(385, 318, .62);
  cini(530, 318, .46); bakir(655, 352, .52); g.save(); g.translate(760, 322); g.scale(.36, .36); kilim(0, 0, 300, 180, ['tri', 'sq', 'sq', 'tri']); g.restore();
  otomobil(955, 340, .4, t); uydu(1105, 285, .36, t); robotKit(1130, 350, .42, t); }
function closeTable(t, title, col) { hall(t); cornerSign(640, 70, title, col); table(640, 470, 1100); }
const ROWX = 130, STEP = 100;
function legend(t) { g.fillStyle = 'rgba(255,255,255,.92)'; rr(40, 110, 330, 130, 16); g.fill(); g.strokeStyle = '#92400e'; g.lineWidth = 3; g.stroke(); kayisi(90, 150, 24); txt('Malatya kayısısı', 230, 152, 26, '#7c2d12', F.heavy); findik(90, 205, 20); txt('Giresun fındığı', 225, 207, 26, '#7c2d12', F.heavy); }
S.s1 = { d: 44.8, sfx: [[0, 'jen-okul-full', 1.6], [12, 'sy-fon-dusunme', .35], [20.2, 'pop'], [21, 'pop'], [21.8, 'pop'], [22.6, 'pop'], [23.4, 'pop'], [24.2, 'pop'], [29.8, 'whoosh'], [30, 'sy-kahkaha', .5], [33.8, 'ding', .6], [40.3, 'sy-vurgu', .6]],
  draw(t) { if (t < 12) return JEN2(t);
    if (t < 19.5) { wideStand(t); kid('leyla', 1180, { s: .58 }); }
    else if (t < 29.5) { closeTable(t, 'TOPRAKTAN', '#16a34a'); const n = Math.min(9, Math.floor((t - 20) / .8) + 1); nutRow(ROWX, 430, n, STEP, 42); legend(t); kid('defne', 1195, { s: .52 }); }
    else if (t < 33.5) { closeTable(t, 'TOPRAKTAN', '#16a34a'); for (let i = 0; i < 9; i++) { const j = Math.sin(t * 9 + i * 3) * 10; (i * 7 % 3 ? findik : kayisi)(ROWX + i * STEP + Math.sin(i * 5) * 30, 430 + Math.cos(i * 7) * 30 + j, i * 7 % 3 ? 34 : 42, i); } animeTitle('KARIŞIK!', 640, 180, 60, '#f97316', k01(t, 29.8, 30.1), { pop: true }); kid('ali', 1150); }
    else { closeTable(t, 'TOPRAKTAN', '#16a34a'); const q = t > 39.9; nutRow(ROWX, 430, q ? 10 : 9, STEP, 42, { num: true, missing: q ? 9 : -1 }); legend(t);
      if (t > 34.6 && !q) for (let gI = 0; gI < 3; gI++) { const k = eOut(k01(t, 35 + gI * .8, 35.4 + gI * .8)); if (k <= 0) continue; g.strokeStyle = ['#16a34a', '#2563eb', '#a21caf'][gI]; g.lineWidth = 6; g.globalAlpha = k; rr(ROWX - 46 + gI * 3 * STEP, 380, 3 * STEP - 8, 100, 18); g.stroke(); g.globalAlpha = 1; txt('KURAL', ROWX + STEP + gI * 3 * STEP, 360, 22, ['#16a34a', '#2563eb', '#a21caf'][gI], F.disp, 'center', k); }
      kid(t < 39.9 ? 'elif' : 'mete', 1195, { s: .52 }); if (q) bannerQ(t, 40.4, '10. sırada hangi ürün var?', 640, 220); }
    fade(1 - k01(t, 12, 12.3)); vignette(.15); caption('tv'); } };
function tea(t, rows, o = {}) { const x0 = 560, w = 560; g.fillStyle = '#92400e'; g.fillRect(x0 - w / 2 - 16, 190, 16, 420); g.fillRect(x0 + w / 2, 190, 16, 420);
  for (let r = 0; r < 3; r++) { const y = 290 + r * 120; g.fillStyle = '#b45309'; g.fillRect(x0 - w / 2 - 16, y + 40, w + 32, 14); const n = 3 * (r + 1); const k = eBack(k01(t, (o.t0 || 0) + r * 1.4, (o.t0 || 0) + r * 1.4 + .4)); if (k <= 0) continue;
    g.save(); g.translate(x0, y); g.scale(k, k); for (let i = 0; i < n; i++) cayPaketi((i - (n - 1) / 2) * 56, 0, .55); g.restore(); txt(`${r + 1}. kat: ${n} paket`, 1000, y + 4, 34, '#14532d', F.disp, 'left', k);
    if (o.plus && r > 0) txt('+3', 1240, y - 56, 36, '#dc2626', F.disp, 'center', eOut(k01(t, o.plus, o.plus + .4))); } }
S.s2 = { d: 37.4, sfx: [[0, 'sy-fon-dusunme', .3], [1, 'ding', .5], [6.5, 'pop'], [9.2, 'pop'], [10.6, 'pop'], [12, 'pop'], [17.6, 'sy-vurgu', .5], [20.3, 'sy-vurgu', .5], [26.6, 'sy-miyav'], [26.9, 'whoosh'], [27.3, 'sy-kahkaha', .6], [30.2, 'sy-vurgu', .5]],
  draw(t) {
    if (t < 8.5) { closeTable(t, 'TOPRAKTAN', '#16a34a'); nutRow(ROWX, 430, t > 6.4 ? 10 : 9, STEP, 42, { num: true }); for (let gI = 0; gI < 3; gI++) { g.strokeStyle = ['#16a34a', '#2563eb', '#a21caf'][gI]; g.lineWidth = 6; rr(ROWX - 46 + gI * 3 * STEP, 380, 3 * STEP - 8, 100, 18); g.stroke(); }
      if (t > 6.4) { g.strokeStyle = '#facc15'; g.lineWidth = 8; g.beginPath(); g.arc(ROWX + 9 * STEP, 430, 48 + Math.sin(t * 8) * 3, 0, 7); g.stroke(); animeTitle('KAYISI!', ROWX + 9 * STEP - 60, 300, 44, '#ea580c', k01(t, 6.5, 6.8), { pop: true }); } kid('defne', 1195, { s: .5 }); }
    else if (t < 24.0) { hall(t); cornerSign(640, 70, 'RİZE ÇAYI KATLARI', '#14532d'); const rows = t < 20.0 ? 3 : 3; tea(t, rows, { t0: 9.2, plus: 17.6 }); cityTag(150, 240, 'RİZE ÇAYI');
      if (t > 20.0) { g.save(); g.globalAlpha = eOut(k01(t, 20.1, 20.5)); g.fillStyle = '#ffffff'; rr(990, 610, 270, 80, 16); g.fill(); g.strokeStyle = '#0e0c18'; g.lineWidth = 4; g.stroke(); txt('6. kat: ?', 1125, 652, 40, '#14532d', F.disp); g.restore(); bannerQ(t, 20.4, '6. katta kaç paket olur?', 640, 150); }
      kid(at3(t, [[8, 'zeynep'], [17.3, 'aras'], [20.1, 'kenan']]), 130, { s: .52 }); }
    else if (t < 29.8) { closeTable(t, 'TOPRAKTAN', '#16a34a'); txt('6. kat: 18 paket', 640, 220, 48, '#14532d', F.disp, 'center', eOut(k01(t, 24.2, 24.6))); const gone = t > 26.6; nutRow(ROWX, 430, 7, STEP, 42, { missing: gone ? 4 : -1 });
      if (t > 26.3 && t < 28.2) { const q = k01(t, 26.3, 28.2); const cx = lerp(ROWX + 4 * STEP, 1300, q), cy = 430 - Math.sin(q * Math.PI) * 160; kuantum(cx, cy + 60, .85, t, { jump: true }); findik(cx + 58, cy - 10, 26); } kid('can', 1195, { s: .52 }); }
    else { closeTable(t, 'TOPRAKTAN', '#16a34a'); nutRow(ROWX, 430, 7, STEP, 42, { missing: 4, num: true }); legend(t); kid('elif', 1195, { s: .52 }); bannerQ(t, 30.4, 'Boşluğa hangi ürün gelmeli?', 640, 230); }
    fade(1 - k01(t, 0, .3)); vignette(.15); caption('tv'); } };
const KSEQ = ['tri', 'sq', 'sq', 'tri', 'sq', 'sq', 'tri'];
S.s3 = { d: 26.2, sfx: [[0, 'sy-fon-dusunme', .3], [1, 'whoosh'], [8.4, 'pop'], [9.2, 'pop'], [10, 'pop'], [10.8, 'pop'], [11.6, 'pop'], [12.4, 'pop'], [22.8, 'sy-vurgu', .6]],
  draw(t) {
    if (t < 7.6) { closeTable(t, 'EL EMEĞİNDEN', '#b91c1c'); cini(250, 360, 1.3); cityTag(250, 500, 'KÜTAHYA ÇİNİSİ'); kilim(640, 360, 300, 200, ['tri', 'sq', 'tri'], { ms: 34 }); cityTag(640, 500, 'EL DOKUMASI KİLİM'); bakir(1000, 420, 1.25); cityTag(1000, 500, 'GAZİANTEP BAKIRI'); kid('leyla', 1190, { s: .5 }); }
    else if (t < 14.1) { hall(t); cornerSign(640, 70, 'KİLİM MOTİFLERİ', '#b91c1c'); const n = Math.min(6, Math.floor((t - 8.2) / .8) + 1); kilim(640, 340, 1100, 300, KSEQ.slice(0, n), { slots: 8, ms: 48 }); txt('üçgen · kare · kare · üçgen · kare · kare', 640, 520, 30, '#7f1d1d', F.disp, 'center', eOut(k01(t, 12.8, 13.2))); kid('defne', 130, { s: .5 }); }
    else if (t < 22.6) { hall(t); cornerSign(640, 70, 'SANATTA ÖRÜNTÜ', '#7c3aed'); kilim(470, 300, 820, 260, KSEQ.slice(0, 6), { slots: 6, ms: 42 }); for (let i = 0; i < 5; i++) cini(170 + i * 150, 540, .55); bust('nibiru', 1110, 790, 1.0, { arms: 'point', look: [-.6, -.2], expr: 'happy' }); }
    else { hall(t); cornerSign(640, 70, 'KİLİM MOTİFLERİ', '#b91c1c'); kilim(640, 340, 1100, 300, [...KSEQ, '?'], { slots: 8, ms: 48 }); kid('mete', 130, { s: .5 }); bannerQ(t, 23, 'Sıradaki motif hangisi?', 640, 560); }
    fade(1 - k01(t, 0, .3)); vignette(.15); caption('tv'); } };
S.s4 = { d: 27.2, sfx: [[0, 'sy-fon-yayin', .3], [.5, 'whoosh'], [8, 'unlock', .6], [11.8, 'sy-vurgu', .5], [17.6, 'sy-alkis', .9], [17.7, 'firework', .4], [21.4, 'sy-devam', 1.2]],
  draw(t) {
    if (t < 11.6) { closeTable(t, 'TEKNOLOJİDEN', '#2563eb'); otomobil(450, 450, .95, t); cityTag(450, 540, 'YERLİ ÜRETİM ELEKTRİKLİ OTOMOBİL'); uydu(980, 300, .9, t); cityTag(980, 420, 'YERLİ UYDU');
      if (t > 7.8) { robotKit(980 + Math.sin(t * 2) * 60, 520, 1.0, t); } kid(t < 7.8 ? 'kenan' : 'defne', t < 7.8 ? 1190 : 130, { s: .5 }); }
    else if (t < 21.4) { wideStand(t); if (t < 17.4) { kid('ali', 640, { s: .6 }); g.save(); const k = eBack(k01(t, 12, 12.5)); g.translate(640, 250); g.scale(k, k); g.fillStyle = '#16a34a'; rr(-190, -40, 380, 80, 20); g.fill(); g.strokeStyle = '#0e0c18'; g.lineWidth = 5; g.stroke(); txt('İSRAF YOK!', 0, 2, 46, '#ffffff', F.disp, 'center', 1, { ls: 3 }); g.restore(); }
      else { LITE = true; try { [['elif', 90], ['defne', 230], ['mete', 370], ['ali', 510], ['kenan', 770], ['can', 910], ['zeynep', 1050], ['aras', 1190]].forEach(([k, x], i) => student(k, x, 715, .44, { ...STAND, la: [2.0, .5], ra: [.3, .4] }, { expr: 'happy', look: [0, -.2], dir: i % 2 ? -1 : 1 })); } finally { LITE = false; } kid('leyla', 640, { s: .58 }); confetti(t, 17.6, 640, 120, 140); } }
    else { classroom(t, { dark: true, boardText: ' ' }); g.fillStyle = 'rgba(4,6,18,.7)'; g.fillRect(0, 0, W, H); const k2 = eBack(k01(t, 21.6, 22.1)); g.save(); g.translate(640, 300); g.scale(k2, k2); txt('DEVAM EDECEK…', 0, 0, 96, '#ffd166', F.disp, 'center', 1, { glow: '#ffb020', stroke: '#0e0c18', sw: 12, ls: 4 }); g.restore(); txt('Gelecek bölüm: Robot Yarışması', 640, 420, 34, '#ffffff', F.heavy, 'center', eOut(k01(t, 22.3, 22.8))); fade(k01(t, 26.7, 27.2)); }
    fade(1 - k01(t, 0, .3)); vignette(.15); caption('tv'); } };
