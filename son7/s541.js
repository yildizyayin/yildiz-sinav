// ================= MAT.5.4.1 — Okul Bahçesi Çiti =================
EP_TITLE = 'OKUL BAHÇESİ ÇİTİ';
S.s1 = { d: SG.d.s1, sfx: [[0, 'jen-okul-full', 1.6], [12, 'sy-fon-yayin', .3], [at(SG.s1, 1), 'sy-kahkaha', .4], [at(SG.s1, 3), 'sy-kalem', .5]],
  draw(t) { if (t < 12) return JEN2(t); const s = SG.s1; dayYard(t);
    if (t < at(s, 2)) { g.fillStyle = '#7c4a24'; rr(420, 420, 400, 180, 10); g.fill(); txt('SEBZE BAHÇESİ', 620, 510, 40, 'rgba(255,255,255,.75)', F.disp);
      if (t > at(s, 1)) { g.save(); g.translate(260, 600); g.fillStyle = '#d6a15c'; g.beginPath(); g.ellipse(0, 0, 70, 70, 0, 0, 7); g.fill(); g.strokeStyle = '#92400e'; g.lineWidth = 6; for (let r = 20; r < 70; r += 14) { g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke(); } g.restore(); labelChip(t, at(s, 1) + .3, 260, 490, 'ÇİT: 24 m', '#facc15', '#0e0c18'); } }
    else { gardenPlan(420, 410, 400, 190, t > at(s, 3) ? k01(t, at(s, 3) + .5, en(s, 3)) : 0); dimLabel(420, 410, 820, 410, '? m'); dimLabel(420, 410, 420, 600, '? m');
      if (t > at(s, 3) + .5) txt('ÇEVRE = 24 m', 620, 350, 44, '#facc15', F.disp, 'center', eOut(k01(t, at(s, 3) + .8, at(s, 3) + 1.2)), { stroke: '#0e0c18', sw: 8 }); }
    konusan(t, 'O'); son(t); } };
S.s2 = { d: SG.d.s2, sfx: [[0, 'sy-fon-dusunme', .3], [.5, 'chalk', .5], [en(SG.s2, 1), 'tick', .5], [at(SG.s2, 2), 'ding', .6], [en(SG.s2, 3), 'tick', .5], [at(SG.s2, 4), 'ding', .6]],
  draw(t) { const s = SG.s2; tahta(t, "NİBİRU HOCA'NIN TAHTASI"); const x = 420, y = 140, w = 440, h = 200;
    dimRect(x, y, w, h, null, null, { fill: 'rgba(124,74,36,.6)' }); txt('uzun', x + w / 2, y - 30, 28, '#fde68a', F.disp); txt('uzun', x + w / 2, y + h + 32, 28, '#fde68a', F.disp); txt('kısa', x - 50, y + h / 2, 28, '#7dd3fc', F.disp); txt('kısa', x + w + 50, y + h / 2, 28, '#7dd3fc', F.disp);
    const hk = k01(t, at(s, 0) + 2, at(s, 0) + 3); if (hk > 0) { g.strokeStyle = '#facc15'; g.lineWidth = 12; g.beginPath(); g.moveTo(x, y + h); g.lineTo(x, y); g.lineTo(x + w * hk, y); g.stroke(); }
    if (t > at(s, 2)) bigEq('24 ÷ 2 = 12', 640, 455, k01(t, at(s, 2), at(s, 2) + .5), '#facc15');
    if (t > at(s, 3)) { txt('kısa = 4 m', 640, 520, 34, '#7dd3fc', F.disp, 'center', eOut(k01(t, at(s, 3), at(s, 3) + .4))); }
    if (t > at(s, 4)) { g.fillStyle = 'rgba(10,42,25,.92)'; g.fillRect(250, 425, 780, 180); bigEq('12 − 4 = 8', 640, 470, k01(t, at(s, 4), at(s, 4) + .5), '#facc15', 44); bigEq('4 + 8 + 4 + 8 = 24', 640, 545, k01(t, at(s, 4) + 2, at(s, 4) + 2.5), '#86efac', 44); }
    qBan(t, s, 1, 'Bir kısa + bir uzun kenar kaç metre?', 470); qBan(t, s, 3, 'Kısa kenar 4 m ise uzun kenar kaç metre?', 575); tahtaKisi(t); son(t); } };
S.s3 = { d: SG.d.s3, sfx: [[0, 'chalk', .5], [at(SG.s3, 1), 'chalk', .5], [en(SG.s3, 2), 'tick', .5], [at(SG.s3, 3), 'sy-vurgu', .5]],
  draw(t) { const s = SG.s3; tahta(t, 'ÇEVRESİ 24 m OLAN BAHÇELER'); const rows = [[1, 11], [2, 10], [3, 9], [4, 8], [5, 7], [6, 6]];
    const k = t < at(s, 1) ? k01(t, at(s, 0) + 1, en(s, 0)) * .5 : .5 + k01(t, at(s, 1), en(s, 1)) * .5; chalkTable(300, 110, ['kısa', 'uzun', 'toplam'], rows.map(([a, b]) => [a + ' m', b + ' m', '12']), k, { cw: 120, rh: 66 });
    rows.forEach(([a, b], i) => { const a2 = clamp(k * 6 - i); if (a2 <= 0) return; const sc = 9; g.globalAlpha = a2; g.fillStyle = 'rgba(124,74,36,.8)'; g.fillRect(720, 128 + i * 66, b * sc, a * sc * .8 + 6); g.strokeStyle = '#d6a15c'; g.lineWidth = 3; g.strokeRect(720, 128 + i * 66, b * sc, a * sc * .8 + 6); g.globalAlpha = 1; });
    if (t > at(s, 3)) { g.strokeStyle = '#facc15'; g.lineWidth = 5; rr(290, 120, 380, 400, 14); g.stroke(); txt('6 BAHÇE', 980, 540, 48, '#facc15', F.disp, 'center', eOut(k01(t, at(s, 3) + .3, at(s, 3) + .7)), { stroke: '#0e0c18', sw: 8 }); }
    qBan(t, s, 2, 'Kenarları doğal sayı olan kaç farklı bahçe var?', 580); tahtaKisi(t); son(t); } };
S.s4 = { d: SG.d.s4, sfx: [[0, 'sy-fon-yayin', .3], [en(SG.s4, 1), 'tick', .5], [at(SG.s4, 2), 'sy-kalem', .5], [at(SG.s4, 3), 'sy-zafer', .6], [at(SG.s4, 4), 'sy-devam', 1.1]],
  draw(t) { const s = SG.s4; if (t >= at(s, 4)) return endCard(t, at(s, 4), 'Mozaik Duvarı');
    dayYard(t); txt('UZUN KENAR = 2 × KISA KENAR', 640, 120, 40, '#ffffff', F.disp, 'center', eOut(k01(t, .5, 1)), { stroke: '#0e0c18', sw: 8 });
    if (t < at(s, 2)) { g.fillStyle = 'rgba(124,74,36,.5)'; rr(440, 410, 400, 190, 10); g.fill(); txt('?', 640, 505, 90, '#facc15', F.disp, 'center', .5 + .5 * Math.sin(t * 5), { stroke: '#0e0c18', sw: 8 }); }
    else { gardenPlan(440, 410, 400, 190, k01(t, at(s, 2), at(s, 2) + 2.5), { plants: t > at(s, 3) }); dimLabel(440, 410, 840, 410, '8 m'); dimLabel(440, 410, 440, 600, '4 m'); if (t > at(s, 3)) confetti(t, at(s, 3), 640, 200, 120); }
    qBan(t, s, 1, 'Kısa kenar kaç metre olmalı?', 220); konusan(t, 'O'); son(t); } };
