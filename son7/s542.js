// ================= MAT.5.4.2 — Mozaik Duvarı =================
EP_TITLE = 'MOZAİK DUVARI';
const MOZ = ['#ef4444', '#f59e0b', '#22c55e', '#3b82f6', '#a855f7', '#ec4899'];
function wallBg(t) { dayYard(t); g.fillStyle = '#e7d8c4'; rr(300, 300, 680, 360, 10); g.fill(); g.strokeStyle = '#a8a29e'; g.lineWidth = 4; g.stroke(); txt('GİRİŞ DUVARI', 640, 645, 26, '#ffffff', F.disp, 'center', 1, { stroke: '#0e0c18', sw: 6 }); }
S.s1 = { d: SG.d.s1, sfx: [[0, 'jen-okul-full', 1.6], [12, 'sy-fon-yayin', .3], [at(SG.s1, 1), 'pop', .5], [at(SG.s1, 1) + .6, 'pop', .5], [at(SG.s1, 1) + 1.2, 'pop', .5], [at(SG.s1, 2), 'sy-kahkaha', .4]],
  draw(t) { if (t < 12) return JEN2(t); const s = SG.s1; wallBg(t);
    if (t > at(s, 1)) unitGrid(340, 330, 10, 5, 60, Math.min(.16, k01(t, at(s, 1), en(s, 1) + 3) * .16), { cols: MOZ, num: true, line: 'rgba(120,113,108,.6)' }); else unitGrid(340, 330, 10, 5, 60, 0, { line: 'rgba(120,113,108,.4)' });
    if (t > at(s, 2)) labelChip(t, at(s, 2) + .5, 640, 200, '500 TANE OLSA?', '#e11d48');
    konusan(t, 'O'); son(t); } };
S.s2 = { d: SG.d.s2, sfx: [[0, 'sy-fon-dusunme', .3], [.6, 'pop'], [1.4, 'pop'], [2.2, 'pop'], [3.0, 'pop'], [en(SG.s2, 1), 'tick', .5], [at(SG.s2, 2), 'ding', .6], [at(SG.s2, 3), 'sy-vurgu', .5]],
  draw(t) { const s = SG.s2; tahta(t, "NİBİRU HOCA'NIN TAHTASI"); const x = 400, y = 150, c = 80;
    unitGrid(x, y, 6, 4, c, k01(t, .6, 4.2), { cols: MOZ }); txt('6 fayans', x + 240, y - 28, 28, '#fde68a', F.disp); txt('4 sıra', x - 70, y + 160, 28, '#7dd3fc', F.disp);
    if (t > at(s, 2)) bigEq('4 × 6 = 24 birim kare', 640, 505, k01(t, at(s, 2), at(s, 2) + .5), '#facc15', 44);
    if (t > at(s, 3)) { bigEq('ALAN = satır × sütun', 640, 565, k01(t, at(s, 3) + 1, at(s, 3) + 1.5), '#86efac', 40); g.fillStyle = '#38bdf8'; g.fillRect(960, 480, 50, 50); g.strokeStyle = '#fff'; g.lineWidth = 2; g.strokeRect(960, 480, 50, 50); txt('= 1 birim kare', 1000, 550, 20, '#ffffff', F.heavy); }
    qBan(t, s, 1, 'Bu dikdörtgen kaç birim kareden oluşur?', 530); tahtaKisi(t); son(t); } };
S.s3 = { d: SG.d.s3, sfx: [[0, 'chalk', .5], [en(SG.s3, 0), 'tick', .5], [at(SG.s3, 1), 'ding', .6], [at(SG.s3, 2), 'chalk', .5], [en(SG.s3, 3), 'tick', .5], [at(SG.s3, 4), 'sy-vurgu', .6]],
  draw(t) { const s = SG.s3; tahta(t, "NİBİRU HOCA'NIN TAHTASI");
    if (t < at(s, 2)) { const c = 56; unitGrid(440, 140, 7, 5, c, t > at(s, 1) ? k01(t, at(s, 1), at(s, 1) + 2) : 0, { cols: MOZ }); txt('7', 440 + 3.5 * c, 115, 32, '#fde68a', F.disp); txt('5', 410, 140 + 2.5 * c, 32, '#7dd3fc', F.disp); txt("METE'NİN PANOSU", 640, 470, 26, '#ffffff', F.heavy);
      if (t > at(s, 1)) bigEq('5 × 7 = 35 birim kare', 640, 520, k01(t, at(s, 1), at(s, 1) + .5), '#facc15', 44); qBan(t, s, 0, 'Mete\'nin panosunun alanı kaç birim kare?', 540); }
    else { const c = 44, fill = t > at(s, 4) ? k01(t, at(s, 4), at(s, 4) + 2) : 0; unitGrid(270, 170, 8, 3, c, fill, { col: '#38bdf8' }); unitGrid(740, 150, 6, 4, c, fill, { col: '#f59e0b' });
      txt('3 × 8', 270 + 4 * c, 140, 30, '#7dd3fc', F.disp); txt('CAN', 270 + 4 * c, 330, 24, '#ffffff', F.heavy); txt('4 × 6', 740 + 3 * c, 120, 30, '#fde68a', F.disp); txt('ALİ', 740 + 3 * c, 350, 24, '#ffffff', F.heavy);
      if (t > at(s, 4)) bigEq('24 = 24', 640, 470, k01(t, at(s, 4) + 1.5, at(s, 4) + 2), '#facc15', 64); qBan(t, s, 3, '3 × 8 ile 4 × 6 dikdörtgenlerinin alanları için hangisi doğru?', 560); }
    tahtaKisi(t); son(t); } };
S.s4 = { d: SG.d.s4, sfx: [[0, 'sy-fon-yayin', .3], [en(SG.s4, 1), 'tick', .5], [at(SG.s4, 2), 'pop'], [at(SG.s4, 2) + .3, 'pop'], [at(SG.s4, 2) + .6, 'pop'], [at(SG.s4, 2) + 1.4, 'sy-zafer', .6], [at(SG.s4, 3), 'sy-devam', 1.1]],
  draw(t) { const s = SG.s4; if (t >= at(s, 3)) return endCard(t, at(s, 3), 'Kitap Fuarı Standı');
    wallBg(t); const c = 110; unitGrid(475, 345, 3, 2, c, t > at(s, 2) ? k01(t, at(s, 2), at(s, 2) + 1.2) : 0, { cols: ['#ef4444', '#3b82f6', '#22c55e', '#f59e0b', '#a855f7', '#ec4899'], line: '#57534e' });
    dimLabel(475, 345, 475 + 3 * c, 345, '3 m'); dimLabel(475, 345, 475, 345 + 2 * c, '2 m'); txt('1 fayans = 1 m²', 640, 588, 26, '#0e0c18', F.heavy);
    if (t > at(s, 2)) bigEq('2 × 3 = 6', 640, 200, k01(t, at(s, 2) + 1, at(s, 2) + 1.5), '#facc15', 56);
    qBan(t, s, 1, 'Kaç tane 1 m²lik fayans gerekir?', 200); konusan(t, 'O'); son(t); } };
