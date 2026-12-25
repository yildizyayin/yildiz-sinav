// ===================== 5-A'da Bir Gün · 2. sezon, 1. paket (bölüm 7–13) =====================
for (const k of Object.keys(S)) delete S[k];
WHO.G = ['Rehber', '#fde68a']; WHO.R = ['Dede', '#d6d3d1']; WHO.K = ['Kaan', '#86efac']; WHO.Z = ['Zeynep', '#c4b5fd'];
PAL.dede = { skin: '#e8bd98', skinD: '#c9987a', hair: '#e5e7eb', hairL: '#f9fafb', top: '#57534e', topD: '#44403c', eye: '#3b2414' };
OUTFIT.dede = { style: 'cardigan', c1: '#78716c', c2: '#e7e5e4', bottom: 'pants', b: '#44403c', shoe: '#1f2937' };
if (!STUDENTS.includes('dede')) STUDENTS.push('dede');
const LAUGH = (ts) => ts.map((x) => [x, 'sy-kahkaha', .9]);
const A = (s, i) => s[i][0], B = (s, i) => s[i][1];
const JENX = (t) => JEN3(t);
function qPause(t, s, i, text) { if (t > B(s, i) - .1 && t < B(s, i) + 2.3) bannerQ(t, B(s, i), text, 640, 120); }
function sandik(x, y, s = 1, open = 0) { g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = '#7c4a24'; rr(-130, -80, 260, 110, 10); g.fill(); g.strokeStyle = '#3f2410'; g.lineWidth = 5; g.stroke(); g.fillStyle = '#b07a45'; for (const yy of [-55, -10]) g.fillRect(-130, yy, 260, 8);
  g.save(); g.translate(0, -80); g.rotate(-open * 1.1); g.fillStyle = '#8b5a2e'; rr(-130, -40, 260, 40, 10); g.fill(); g.strokeStyle = '#3f2410'; g.stroke(); g.restore(); g.fillStyle = '#facc15'; rr(-14, -60, 28, 26, 4); g.fill(); g.restore(); }
function heybe(x, y, s = 1) { g.save(); g.translate(x, y); g.scale(s, s); for (const sx of [-1, 1]) { g.fillStyle = '#b91c1c'; rr(sx * 70 - 55, -40, 110, 120, 18); g.fill(); g.strokeStyle = '#facc15'; g.lineWidth = 6; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(sx * 70 - 50, -20 + i * 26); g.lineTo(sx * 70 + 50, -20 + i * 26); g.stroke(); } }
  g.fillStyle = '#7f1d1d'; g.fillRect(-20, -50, 40, 30); g.restore(); }
function fairy(x, y, s = 1) { g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = '#e7c9a0'; g.beginPath(); g.moveTo(-40, 0); g.quadraticCurveTo(-30, -160, 0, -190); g.quadraticCurveTo(30, -160, 40, 0); g.fill(); g.fillStyle = '#8b5a2e'; g.beginPath(); g.ellipse(0, -195, 46, 22, 0, 0, 7); g.fill(); g.restore(); }
function mindMap(t, t0, cx, cy) { const k = k01(t, t0, t0 + .5); if (k <= 0) return; g.save(); g.globalAlpha = k; g.fillStyle = '#fef9c3'; g.beginPath(); g.ellipse(cx, cy, 110, 44, 0, 0, 7); g.fill(); g.strokeStyle = '#0e0c18'; g.lineWidth = 3; g.stroke(); txt('PERİ BACALARI', cx, cy, 20, '#0e0c18', F.heavy);
  [['yanardağ külü', -200, -90, t0 + .8], ['rüzgâr', 210, -80, t0 + 1.6], ['yağmur', 200, 90, t0 + 2.4], ['aşınma', -190, 95, t0 + 3.2]].forEach(([s, dx, dy, a]) => { const kk = k01(t, a, a + .4); if (kk <= 0) return; g.globalAlpha = kk; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + dx * .7, cy + dy * .7); g.stroke(); g.fillStyle = '#dbeafe'; rr(cx + dx - 80, cy + dy - 20, 160, 40, 12); g.fill(); g.stroke(); txt(s, cx + dx, cy + dy, 18, '#0e0c18', F.heavy); }); g.restore(); }
function notePad(t, t0, x, y, items) { const k = eOut(k01(t, t0, t0 + .4)); if (k <= 0) return; g.save(); g.translate(x, y); g.scale(k, k); g.fillStyle = '#fffbeb'; rr(-150, -110, 300, 220, 8); g.fill(); g.strokeStyle = '#a16207'; g.lineWidth = 3; g.stroke(); for (let i = 0; i < 6; i++) { g.strokeStyle = 'rgba(59,130,246,.3)'; g.lineWidth = 1; g.beginPath(); g.moveTo(-130, -70 + i * 30); g.lineTo(130, -70 + i * 30); g.stroke(); }
  items.forEach(([s, a], i) => { if (t > a) txt('• ' + s, -125, -78 + i * 30, 19, '#1e3a8a', F.heavy, 'left'); }); g.restore(); }
function wbList(t, t0, x, y, rows, col = '#0e0c18') { rows.forEach(([s, a], i) => { if (t > (a ?? t0 + i * .5)) txt(s, x, y + i * 40, 24, col, F.heavy, 'left', k01(t, a ?? t0 + i * .5, (a ?? t0 + i * .5) + .3)); }); }
function soundIcon(t, t0, x, y, emoji, label, col) { const k = eBack(k01(t, t0, t0 + .35)); if (k <= 0) return; g.save(); g.translate(x, y); g.scale(k, k); g.fillStyle = col; rr(-70, -52, 140, 104, 16); g.fill(); g.strokeStyle = '#0e0c18'; g.lineWidth = 3; g.stroke(); txt(emoji, 0, -12, 40, '#fff', F.heavy); txt(label, 0, 32, 16, '#0e0c18', F.heavy); g.restore(); }
function walnutTree(x, y, s, grow = 1) { g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = '#6b4423'; g.fillRect(-10, -120 * grow, 20, 120 * grow); g.fillStyle = '#16a34a'; g.beginPath(); g.arc(0, -150 * grow, 80 * grow, 0, 7); g.fill(); g.fillStyle = '#15803d'; g.beginPath(); g.arc(-40 * grow, -130 * grow, 50 * grow, 0, 7); g.arc(45 * grow, -135 * grow, 55 * grow, 0, 7); g.fill(); g.restore(); }

if (EPNO === 7) { // ---------- Not Tutma Yarışı (T.D.5.2) ----------
  S.s1 = { d: SG.d.s1, sfx: [[0, 'sy-jenerik-sitkom', 1.5], [7.2, 'sy-sitkom', 1.3], [10.3, 'sy-fon-yayin', .3]].concat(LAUGH([B(SG.s1, 1) - .5])),
  draw(t) { if (t < 10) return JENX(t); const s = SG.s1; room5A(t, { board: 'DİNLERKEN NOT ALMA' }); deskRow(t, [['elif', 160], ['mete', 330], ['zeynep', 500], ['ali', 780], ['can', 950], ['defne', 1110]]);
    if (t < A(s, 1)) student('leyla', 640, 720, .6, { ...STAND, ra: [1.4, .3] }, { expr: 'happy' }); else if (t < A(s, 2)) { bubble(t, A(s, 1) + .4, 780, 300, '🧠 = 💻'); } else notePad(t, A(s, 2) + .3, 300, 330, [['önemli kelimeler', A(s, 2) + 1.5]]);
    fade(1 - k01(t, 10, 10.4)); vignette(.2); caption('tv'); } };
  S.s2 = { d: SG.d.s2, sfx: [[0, 'sy-fon-dusunme', .3], [0.3, 'sy-radyo', .6], [A(SG.s2, 3), 'sy-vurgu', .5]].concat(LAUGH([B(SG.s2, 3) - .3])),
  draw(t) { const s = SG.s2; if (t < A(s, 2)) { const sky = g.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, '#fdba74'); sky.addColorStop(1, '#fde68a'); g.fillStyle = sky; g.fillRect(0, 0, W, H); g.fillStyle = '#d6b48a'; g.fillRect(0, 560, W, 160);
      for (const [x, sc] of [[180, 1], [360, 1.3], [560, .9], [900, 1.2], [1120, 1]]) fairy(x, 600, sc); g.fillStyle = 'rgba(6,10,30,.8)'; rr(40, 40, 380, 60, 14); g.fill(); txt('🎧 MÜZE REHBERİ KAYDI', 230, 70, 22, '#fde68a', F.heavy);
      if (t > A(s, 1)) { g.fillStyle = 'rgba(255,255,255,.92)'; rr(700, 90, 540, 300, 20); g.fill(); mindMap(t, A(s, 1) + .3, 970, 240); } }
    else { room5A(t, { board: 'PERİ BACALARI NASIL OLUŞTU?' }); deskRow(t, [['elif', 160], ['mete', 330], ['zeynep', 500], ['ali', 780], ['can', 950], ['defne', 1110]]);
      if (t < A(s, 3)) student('leyla', 640, 720, .6, { ...STAND, ra: [1.4, .3] }, { expr: 'happy', look: [1, 0] }); else if (t < A(s, 4)) { txt('⏳ ...', 780, 330, 60, '#0e0c18', F.heavy); laughCard(t, B(s, 3) - .3); }
      else notePad(t, A(s, 4), 320, 330, [['yanardağ külü', A(s, 4) + .5], ['rüzgâr + yağmur', A(s, 4) + 1.5], ['aşınma', A(s, 4) + 2.5]]); }
    fade(1 - k01(t, 0, .3)); vignette(.2); caption('tv'); } };
  S.s3 = { d: SG.d.s3, sfx: [[0, 'sy-fon-yayin', .3], [0.6, 'chalk'], [A(SG.s3, 2) + 2, 'sy-jenerik-sitkom', .6]].concat(LAUGH([B(SG.s3, 1) - .3])),
  draw(t) { const s = SG.s3; room5A(t, { board: 'DİNLERKEN NE YAPARIZ?' }); student('leyla', 640, 720, .6, { ...STAND, la: [1.3, .3] }, { expr: 'happy' });
    [['📝 anahtar kelimeleri yaz', 1], ['🕸 zihin haritası çiz', 2.4], ['❓ anlamadığını sonra sor', 3.8]].forEach(([s2, a], i) => labelChip(t, a, 640, 250 + i * 64, s2, ['#0ea5e9', '#7c3aed', '#16a34a'][i]));
    if (t > A(s, 1)) { student('ali', 1000, 720, .56, { ...STAND, la: [1.0, 1.2] }, { expr: 'happy', dir: -1 }); laughCard(t, B(s, 1) - .3); }
    sitkomEnd(t, A(s, 2) + 2.2); fade(1 - k01(t, 0, .3)); vignette(.2); caption('tv'); } };
}
if (EPNO === 8) { // ---------- Başlıktan Tahmin (T.D.5.3) ----------
  S.s1 = { d: SG.d.s1, sfx: [[0, 'sy-jenerik-sitkom', 1.5], [7.2, 'sy-sitkom', 1.3], [10.3, 'sy-radyo', .7]], draw(t) { if (t < 10) return JENX(t); const s = SG.s1; radioRoom(t);
    facecam('kaan', 300, 300, 120, { name: 'KAAN', ring: '#2fb37a', talk: talking('K') }); const k = eBack(k01(t, 12, 12.6)); if (k > 0) { g.save(); g.translate(860, 280); g.scale(k, k); g.fillStyle = '#fef3c7'; rr(-280, -90, 560, 180, 20); g.fill(); g.strokeStyle = '#0e0c18'; g.lineWidth = 5; g.stroke(); txt('KUANTUM VE', 0, -30, 40, '#7c2d12', F.disp); txt('KAYIP ANAHTAR', 0, 30, 46, '#b91c1c', F.disp); g.restore(); kuantum(1100, 430, .55, t); }
    if (t > A(s, 1)) student('leyla', 640, 740, .58, { ...STAND, ra: [1.4, .3] }, { expr: 'happy' }); fade(1 - k01(t, 10, 10.4)); vignette(.2); caption('tv'); } };
  S.s2 = { d: SG.d.s2, sfx: [[0, 'sy-fon-dusunme', .3], [A(SG.s2, 3), 'chalk'], [A(SG.s2, 4), 'sy-radyo', .6]].concat(LAUGH([B(SG.s2, 2) - .3])),
  draw(t) { const s = SG.s2; if (t < A(s, 4)) { room5A(t, { board: 'TAHMİNLERİMİZ' }); wbList(t, 0, 330, 200, [['Defne: kayıp anahtarı arayacak', A(s, 0) + 1], ['Can: dedektif hikâyesi', A(s, 1) + 1], ['Ali: anahtarı yutmuş!', A(s, 2) + 1]], '#f8fafc');
      const sp = t < A(s, 1) ? 'defne' : t < A(s, 2) ? 'can' : t < A(s, 3) ? 'ali' : 'leyla'; student(sp, 640, 740, .6, { ...STAND, ra: [1.4, .4] }, { expr: sp === 'ali' ? 'wow' : 'happy' }); if (t > A(s, 2) && t < A(s, 3)) laughCard(t, B(s, 2) - .3);
      if (t > A(s, 3)) [['📰 başlık', A(s, 3) + 1], ['🖼 görsel', A(s, 3) + 2], ['💬 ilk cümleler', A(s, 3) + 3], ['🎵 müzik', A(s, 3) + 4]].forEach(([s2, a], i) => labelChip(t, a, 260 + i * 250, 470, s2, '#0ea5e9')); }
    else { radioRoom(t); kuantum(640 + Math.sin(t * 2) * 200, 500, .9, t, { jump: true }); for (let i = 0; i < 6; i++) txt('🐾', 300 + i * 120, 620 - (i % 2) * 20, 30, '#fde68a', F.heavy, 'center', k01(t, A(s, 4) + i * .5, A(s, 4) + i * .5 + .3)); g.fillStyle = '#facc15'; g.save(); g.translate(1050, 300); g.rotate(t); txt('🔑', 0, 0, 60, '#facc15', F.heavy); g.restore(); }
    fade(1 - k01(t, 0, .3)); vignette(.2); caption('tv'); } };
  S.s3 = { d: SG.d.s3, sfx: [[0, 'sy-fon-yayin', .3], [A(SG.s3, 1), 'ding', .6], [A(SG.s3, 2), 'ding', .6]].concat(LAUGH([B(SG.s3, 3) - .3])),
  draw(t) { const s = SG.s3; room5A(t, { board: 'TAHMİNLERİMİZ' }); wbList(t, -5, 330, 200, [['Defne: kayıp anahtarı arayacak', -1], ['Can: dedektif hikâyesi', -1], ['Ali: anahtarı yutmuş!', -1]], '#f8fafc');
    if (t > A(s, 1)) txt('✔', 305, 200, 34, '#16a34a', F.heavy); if (t > A(s, 2)) txt('✔', 305, 240, 34, '#16a34a', F.heavy); if (t > A(s, 3)) txt('✘', 305, 280, 34, '#dc2626', F.heavy);
    const sp = t < A(s, 1) ? 'leyla' : t < A(s, 2) ? 'defne' : t < A(s, 3) ? 'can' : t < A(s, 4) ? 'ali' : 'leyla'; student(sp, 640, 740, .6, { ...STAND, ra: [1.4, .4] }, { expr: 'happy' }); if (t > A(s, 3) && t < A(s, 4)) laughCard(t, B(s, 3) - .3);
    sitkomEnd(t, B(s, 4) + .3); fade(1 - k01(t, 0, .3)); vignette(.2); caption('tv'); } };
}
if (EPNO === 9) { // ---------- Dedemin Sandığı (T.D.5.4) ----------
  S.s1 = { d: SG.d.s1, sfx: [[0, 'sy-jenerik-sitkom', 1.5], [7.2, 'sy-sitkom', 1.3], [10.3, 'sy-kapi', .7], [12, 'sy-fon-yayin', .3]], draw(t) { if (t < 10) return JENX(t); const s = SG.s1; room5A(t, { board: 'DEDEMİN SANDIĞI' });
    student('ali', 380, 720, .58, { ...STAND, ra: [1.3, .5] }, { expr: 'happy', look: [1, 0] }); student('dede', 760, 730, .64, { ...STAND, la: [1.0, .8] }, { expr: 'happy', dir: -1 }); sandik(1000, 540, .7, t > A(s, 1) ? k01(t, A(s, 1), A(s, 1) + 1) : 0); fade(1 - k01(t, 10, 10.4)); vignette(.2); caption('tv'); } };
  S.s2 = { d: SG.d.s2, sfx: [[0, 'sy-fon-dusunme', .3], [A(SG.s2, 4), 'sy-vurgu', .6]], draw(t) { const s = SG.s2;
    if (t < A(s, 2)) { const sky = g.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, '#93c5fd'); sky.addColorStop(1, '#dbeafe'); g.fillStyle = sky; g.fillRect(0, 0, W, H); g.fillStyle = '#65a30d'; g.beginPath(); g.moveTo(0, 520); g.quadraticCurveTo(400, 380, 800, 480); g.quadraticCurveTo(1100, 540, W, 460); g.lineTo(W, H); g.lineTo(0, H); g.fill();
      g.fillStyle = '#eab308'; g.fillRect(0, 580, W, 140); g.save(); g.globalAlpha = .9; txt('— eskiden, köyde —', 640, 60, 26, '#1e3a8a', F.heavy); g.restore(); for (let i = 0; i < 6; i++) student(['kid1', 'kid2', 'kid3', 'kid4', 'kid5', 'kid6'][i], 150 + i * 190, 700, .42, { ...STAND, la: [1.6, .8], lean: .3 }, { expr: 'happy' });
      if (t > A(s, 1)) heybe(1080, 300, .8); g.fillStyle = 'rgba(120,80,40,.15)'; g.fillRect(0, 0, W, H); }
    else { room5A(t, { board: 'İMECE = ?' }); student(t < A(s, 3) ? 'can' : t < A(s, 4) ? 'leyla' : 'elif', 640, 740, .6, { ...STAND, ra: [1.4, .4] }, { expr: t < A(s, 3) ? 'wow' : 'happy' });
      if (t > A(s, 3)) { g.fillStyle = 'rgba(255,255,255,.92)'; rr(240, 380, 800, 70, 12); g.fill(); txt('"...bütün köy toplanır, onun tarlasını İMECE ile biçerdik."', 640, 415, 20, '#0e0c18', F.heavy); g.fillStyle = 'rgba(250,204,21,.5)'; g.fillRect(268, 404, 320, 22); } }
    fade(1 - k01(t, 0, .3)); vignette(.2); caption('tv'); } };
  S.s3 = { d: SG.d.s3, sfx: [[0, 'sy-fon-yayin', .3], [A(SG.s3, 1), 'pop'], [B(SG.s3, 2), 'sy-alkis', .7]], draw(t) { const s = SG.s3; room5A(t, { board: 'TAHMİN ET, KONTROL ET' });
    student(t < A(s, 1) ? 'kenan' : t < A(s, 2) ? 'dede' : 'leyla', 520, 740, .6, { ...STAND, ra: [1.4, .4] }, { expr: 'happy' }); if (t > A(s, 1)) { sandik(1060, 540, .6, 1); heybe(1060, 380 - eOut(k01(t, A(s, 1), A(s, 1) + .8)) * 60, .6); }
    labelChip(t, .5, 900, 200, 'İMECE: birlikte, yardımlaşarak iş yapmak', '#16a34a'); if (t > A(s, 1)) labelChip(t, A(s, 1) + .5, 900, 270, 'HEYBE: iki gözlü omuz çantası', '#b91c1c');
    sitkomEnd(t, B(s, 2) + .4); fade(1 - k01(t, 0, .3)); vignette(.2); caption('tv'); } };
}
if (EPNO === 10) { // ---------- Okul Haberleri (T.D.5.5) ----------
  S.s1 = { d: SG.d.s1, sfx: [[0, 'sy-jenerik-sitkom', 1.5], [7.2, 'sy-sitkom', 1.3], [10.3, 'sy-radyo', .7]], draw(t) { if (t < 10) return JENX(t); const s = SG.s1; radioRoom(t);
    facecam('kaan', 360, 320, 130, { name: 'KAAN', ring: '#2fb37a', talk: talking('K') }); g.fillStyle = '#b91c1c'; rr(700, 110, 480, 70, 14); g.fill(); txt('ANUNEX OKUL HABERLERİ', 940, 145, 28, '#fff', F.disp);
    if (t > A(s, 1)) ['NE?', 'NEREDE?', 'NE ZAMAN?', 'NASIL?', 'NEDEN?', 'KİM?'].forEach((q, i) => labelChip(t, A(s, 1) + .4 + i * .4, 760 + (i % 2) * 260, 260 + Math.floor(i / 2) * 70, q, '#0ea5e9')); fade(1 - k01(t, 10, 10.4)); vignette(.2); caption('tv'); } };
  S.s2 = { d: SG.d.s2, sfx: [[0, 'sy-fon-yayin', .3]], draw(t) { const s = SG.s2; if (t < A(s, 2)) { radioRoom(t); facecam('kaan', 300, 300, 110, { name: 'KAAN', ring: '#2fb37a', talk: true });
      g.fillStyle = '#e0f2fe'; rr(560, 160, 640, 300, 20); g.fill(); g.strokeStyle = '#0e0c18'; g.lineWidth = 4; g.stroke(); txt('🏛 BİLİM MÜZESİ', 880, 230, 40, '#1e3a8a', F.disp); txt('🚌  CUMA · 09.00', 880, 300, 32, '#0e0c18', F.heavy); if (t > A(s, 1)) txt('🔬 deneyleri yakından görmek', 880, 370, 26, '#0e0c18', F.heavy); }
    else { room5A(t, { board: '5N 1K' }); const rows = [['KİM?', 'Beşinci sınıflar', A(s, 2) + .3], ['NE?', 'Müze gezisi', A(s, 2) + 1.3], ['NEREYE?', 'Bilim müzesi', A(s, 2) + 2.3], ['NE ZAMAN?', 'Cuma, 09.00', A(s, 3) + .5], ['NASIL?', 'Otobüsle', A(s, 3) + 1.8], ['NEDEN?', 'Deneyleri yakından görmek', A(s, 3) + 2.8]];
      rows.forEach(([q, a, at], i) => { if (t < at) return; txt(q, 360, 130 + i * 44, 24, '#b91c1c', F.disp, 'right'); txt(a, 380, 130 + i * 44, 24, '#0e0c18', F.heavy, 'left'); }); student(t < A(s, 3) ? 'zeynep' : 'defne', 1000, 740, .6, { ...STAND, ra: [1.4, .4] }, { expr: 'happy', dir: -1 }); }
    fade(1 - k01(t, 0, .3)); vignette(.2); caption('tv'); } };
  S.s3 = { d: SG.d.s3, sfx: [[0, 'sy-fon-yayin', .3]].concat(LAUGH([B(SG.s3, 1) - .3])), draw(t) { const s = SG.s3; room5A(t, { board: 'YÜZEY ANLAM' }); student('leyla', 520, 740, .6, { ...STAND, ra: [1.4, .4] }, { expr: 'happy' });
    labelChip(t, .6, 900, 220, 'açıkça söylenen bilgiler', '#0ea5e9'); if (t > A(s, 1)) { student('ali', 960, 740, .56, { ...STAND, la: [1.2, 1.2] }, { expr: 'wow', dir: -1 }); bubble(t, A(s, 1) + .3, 960, 330, '🍝 ?'); laughCard(t, B(s, 1) - .3); }
    sitkomEnd(t, B(s, 2) + .3); fade(1 - k01(t, 0, .3)); vignette(.2); caption('tv'); } };
}
if (EPNO === 11) { // ---------- Aynı Maç, İki Anlatım (T.D.5.8) ----------
  S.s1 = { d: SG.d.s1, sfx: [[0, 'sy-jenerik-sitkom', 1.5], [7.2, 'sy-sitkom', 1.3], [10.3, 'sy-fon-yayin', .3]], draw(t) { if (t < 10) return JENX(t); room5A(t, { board: 'KARŞILAŞTIRMA' }); student('leyla', 640, 740, .6, { ...STAND, ra: [1.4, .3] }, { expr: 'happy' }); student('aras', 300, 740, .56, STAND, { expr: 'happy', look: [1, 0] }); student('defne', 980, 740, .56, STAND, { expr: 'happy', dir: -1 }); fade(1 - k01(t, 10, 10.4)); vignette(.2); caption('tv'); } };
  S.s2 = { d: SG.d.s2, sfx: [[0, 'sy-fon-dusunme', .3], [B(SG.s2, 3), 'ding', .6]], draw(t) { const s = SG.s2;
    if (t < A(s, 2)) { const left = t < A(s, 1); g.fillStyle = left ? '#16a34a' : '#475569'; g.fillRect(0, 0, W, H); if (left) { pitchShot(t, 600, { blur: 3 }); player('aras', 640, 720, .8, RUN(t * 10), { num: '10', expr: 'happy', look: [1, 0] }); ball(760, 700, 26, t * 10, { shadowY: 10 }); }
      else { stadium(t, { jump: Math.abs(Math.sin(t * 6)) * 6 }); for (let i = 0; i < 60; i++) { g.strokeStyle = 'rgba(200,220,255,.6)'; g.lineWidth = 2; const x = (i * 97 + t * 400) % W, y = (i * 53 + t * 700) % H; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 6, y + 22); g.stroke(); } student('defne', 640, 760, .6, { ...STAND, la: [2.4, .3], ra: [2.4, .3] }, { expr: 'happy' }); }
      txt(left ? 'BULUT ANLATIYOR · SAHADAN' : 'DEFNE ANLATIYOR · TRİBÜNDEN', 640, 60, 30, '#fff', F.disp, 'center', 1, { stroke: '#0e0c18', sw: 8 }); }
    else { room5A(t, { board: 'BENZER · FARKLI' }); g.fillStyle = 'rgba(255,255,255,.92)'; rr(200, 190, 400, 230, 16); g.fill(); rr(680, 190, 400, 230, 16); g.fill(); txt('BULUT', 400, 220, 26, '#b91c1c', F.disp); txt('DEFNE', 880, 220, 26, '#7c3aed', F.disp);
      wbList(t, 0, 220, 260, [['• gol, Kenan\'ın pası', 0], ['• sahadan', 0], ['• 2–1', 0]], '#0e0c18'); wbList(t, 0, 700, 260, [['• yağmur, alkış', 0], ['• tribünden', 0], ['• 2–1', 0]], '#0e0c18');
      if (t > B(s, 3) - .2) { g.strokeStyle = '#16a34a'; g.lineWidth = 6; g.beginPath(); g.ellipse(270, 340, 70, 24, 0, 0, 7); g.ellipse(750, 340, 70, 24, 0, 0, 7); g.stroke(); txt('ORTAK', 640, 470, 30, '#16a34a', F.disp); }
      student(t < A(s, 3) ? 'leyla' : t < A(s, 4) ? 'elif' : t < A(s, 5) ? 'leyla' : 'can', 640, 760, .56, { ...STAND, ra: [1.4, .4] }, { expr: 'happy' }); }
    fade(1 - k01(t, 0, .3)); vignette(.2); caption('tv'); } };
  S.s3 = { d: SG.d.s3, sfx: [[0, 'sy-fon-yayin', .3]].concat(LAUGH([B(SG.s3, 1) - .3])), draw(t) { const s = SG.s3; room5A(t, { board: 'KARŞILAŞTIRMA' }); student('leyla', 520, 740, .6, { ...STAND, ra: [1.4, .4] }, { expr: 'happy' });
    labelChip(t, .6, 900, 200, '1. benzer yönler', '#16a34a'); labelChip(t, 1.6, 900, 270, '2. farklı yönler', '#b91c1c'); labelChip(t, 2.8, 900, 340, '3. anlatan nerede?', '#0ea5e9');
    if (t > A(s, 1)) { student('kenan', 960, 740, .56, { ...STAND, ra: [2.4, .3] }, { expr: 'happy', dir: -1 }); laughCard(t, B(s, 1) - .3); } sitkomEnd(t, B(s, 2) + .3); fade(1 - k01(t, 0, .3)); vignette(.2); caption('tv'); } };
}
if (EPNO === 12) { // ---------- Ses Avcıları (T.D.5.9) ----------
  const SND = [['🐦', 'kuş', 'D'], ['🔔', 'okul zili', 'A'], ['😂', 'gülüşme', 'I'], ['🌬', 'rüzgâr', 'D'], ['🖨', 'fotokopi', 'A'], ['📯', 'düdük', 'A']];
  S.s1 = { d: SG.d.s1, sfx: [[0, 'sy-jenerik-sitkom', 1.5], [7.2, 'sy-sitkom', 1.3], [10.3, 'sy-zil', .6], [11, 'sy-fon-yayin', .3]], draw(t) { if (t < 10) return JENX(t); courtyard(t); student('leyla', 400, 740, .6, { ...STAND, ra: [1.4, .3] }, { expr: 'happy' }); student('mete', 760, 740, .56, { ...STAND, la: [1.6, 1.4] }, { expr: 'happy', dir: -1 }); phone(t, 1040, 360, .7, { rec: 'KAYIT' }); fade(1 - k01(t, 10, 10.4)); vignette(.2); caption('tv'); } };
  S.s2 = { d: SG.d.s2, sfx: [[0, 'sy-fon-dusunme', .3], [1, 'pop'], [2.2, 'sy-zil', .5], [3.4, 'sy-kahkaha', .4], [A(SG.s2, 1) + .5, 'pop'], [A(SG.s2, 1) + 1.7, 'pop'], [A(SG.s2, 1) + 2.9, 'pop']], draw(t) { const s = SG.s2; room5A(t, { board: 'SESLERİ GRUPLA' });
    const grouped = t > A(s, 3); const pos = { D: [0, 0], I: [0, 0], A: [0, 0] }; const gx = { D: 330, I: 640, A: 950 };
    if (t > A(s, 2)) [['DOĞA', 'D', '#16a34a'], ['İNSAN', 'I', '#f97316'], ['ARAÇ GEREÇ', 'A', '#0ea5e9']].forEach(([n, k, c]) => { g.fillStyle = 'rgba(255,255,255,.85)'; rr(gx[k] - 140, 185, 280, 295, 16); g.fill(); g.strokeStyle = c; g.lineWidth = 6; g.stroke(); txt(n, gx[k], 210, 24, c, F.disp); });
    SND.forEach(([e, l, k], i) => { const t0 = i < 3 ? .8 + i * 1.2 : A(s, 1) + .5 + (i - 3) * 1.2; let x = 200 + i * 175, y = 540; const gt = k === 'A' ? A(s, 4) : A(s, 3); if (t > A(s, 2) && t > gt) { const idx = SND.filter((q, j) => q[2] === k && j < i).length; const kk = eOut(k01(t, gt + idx * .4, gt + idx * .4 + .5)); x = lerp(x, gx[k], kk); y = lerp(y, 270 + idx * 82, kk); }
      g.save(); g.translate(x, y); g.scale(.8, .8); g.translate(-x, -y); soundIcon(t, t0, x, y, e, l, '#fde68a'); g.restore(); });
    student(t < A(s, 1) ? 'mete' : t < A(s, 2) ? 'zeynep' : t < A(s, 3) ? 'leyla' : t < A(s, 4) ? 'defne' : 'ali', 1180, 760, .5, { ...STAND, ra: [1.4, .4] }, { expr: 'happy', dir: -1 }); fade(1 - k01(t, 0, .3)); vignette(.2); caption('tv'); } };
  S.s3 = { d: SG.d.s3, sfx: [[0, 'sy-fon-yayin', .3]].concat(LAUGH([B(SG.s3, 1) - .3, B(SG.s3, 2) - .5])), draw(t) { const s = SG.s3; room5A(t, { board: 'SINIFLANDIRMA' }); student('leyla', 520, 740, .6, { ...STAND, ra: [1.4, .4] }, { expr: 'happy' });
    labelChip(t, .6, 900, 220, 'ortak özelliğe göre grupla', '#7c3aed'); if (t > A(s, 1)) { student('ali', 960, 740, .56, { ...STAND, la: [.4, 1.6], ra: [.4, 1.6] }, { expr: 'wow', dir: -1 }); bubble(t, A(s, 1) + .3, 960, 330, 'GURUL 🥪'); laughCard(t, B(s, 1) - .3); }
    sitkomEnd(t, B(s, 2) + .3); fade(1 - k01(t, 0, .3)); vignette(.2); caption('tv'); } };
}
if (EPNO === 13) { // ---------- Ağaç Diken Dede (T.D.5.10) ----------
  S.s1 = { d: SG.d.s1, sfx: [[0, 'sy-jenerik-sitkom', 1.5], [7.2, 'sy-sitkom', 1.3], [10.3, 'sy-fon-yayin', .3]], draw(t) { if (t < 10) return JENX(t); room5A(t, { board: 'YORUMLAMA' }); deskRow(t, [['elif', 160], ['kenan', 330], ['zeynep', 500], ['ali', 780], ['defne', 950], ['can', 1110]]); student('leyla', 640, 720, .6, { ...STAND, ra: [1.4, .3] }, { expr: 'happy' }); fade(1 - k01(t, 10, 10.4)); vignette(.2); caption('tv'); } };
  S.s2 = { d: SG.d.s2, sfx: [[0, 'sy-fon-dusunme', .3], [B(SG.s2, 3), 'sy-vurgu', .5]], draw(t) { const s = SG.s2;
    if (t < A(s, 2)) { g.fillStyle = '#fef3c7'; g.fillRect(0, 0, W, H); g.fillStyle = '#e7d3a8'; for (let i = 0; i < 30; i++) g.fillRect(rnd(i) * W, rnd(i + 1) * H, 3, 3); g.fillStyle = '#84cc16'; g.fillRect(0, 560, W, 160);
      txt('— hikâye —', 640, 50, 26, '#7c2d12', F.heavy); student('dede', 480, 700, .6, { ...STAND, la: [1.8, 1.4] }, { expr: 'happy' }); walnutTree(660, 600, .6, .35); student('kid3', 860, 700, .56, { ...STAND, ra: [1.4, .5] }, { expr: 'wow', dir: -1, look: [-1, 0] });
      if (t > A(s, 1)) { g.save(); g.globalAlpha = k01(t, A(s, 1) + 1, A(s, 1) + 2.5) * .9; walnutTree(1080, 640, .9, 1); txt('yıllar sonra…', 1080, 300, 24, '#14532d', F.heavy); g.restore(); } }
    else { room5A(t, { board: 'DEDE NE ANLATMAK İSTİYOR?' }); deskRow(t, [['elif', 160], ['kenan', 330], ['zeynep', 500], ['ali', 780], ['defne', 950], ['can', 1110]]);
      student(t < A(s, 3) ? 'leyla' : t < A(s, 4) ? 'kenan' : 'defne', 640, 720, .6, { ...STAND, ra: [1.4, .4] }, { expr: 'happy' }); if (t > A(s, 3)) labelChip(t, A(s, 3) + .5, 640, 250, 'gelecek kuşaklar için çalışmak', '#16a34a'); if (t > A(s, 4)) labelChip(t, A(s, 4) + .5, 640, 320, 'gerekçe: "dedemin ağaçlarının meyvesini yedim"', '#0ea5e9'); }
    fade(1 - k01(t, 0, .3)); vignette(.2); caption('tv'); } };
  S.s3 = { d: SG.d.s3, sfx: [[0, 'sy-fon-yayin', .3], [B(SG.s3, 2) - 1, 'sy-alkis', .7]].concat(LAUGH([B(SG.s3, 1) - .3])), draw(t) { const s = SG.s3; if (t < A(s, 1)) { room5A(t, { board: 'YORUM = DÜŞÜNCE + İPUCU' }); student('leyla', 640, 740, .6, { ...STAND, ra: [1.4, .4] }, { expr: 'happy' }); }
    else { courtyard(t); student('ali', 520, 740, .58, { ...STAND, la: [1.8, 1.4] }, { expr: 'happy' }); walnutTree(700, 600, .5, .3); kuantum(860, 520, .6, t); if (t > A(s, 2)) student('leyla', 1080, 740, .58, STAND, { expr: 'happy', dir: -1 }); laughCard(t, B(s, 1) - .3); }
    sitkomEnd(t, B(s, 2) + .3); fade(1 - k01(t, 0, .3)); vignette(.2); caption('tv'); } };
}
