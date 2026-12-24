// ================= MAT.5.4.3 — Kitap Fuarı Standı =================
EP_TITLE = 'KİTAP FUARI STANDI';
function fairBg(t) { dayYard(t); g.fillStyle = '#7c3aed'; g.beginPath(); g.moveTo(300, 250); g.lineTo(980, 250); g.lineTo(940, 300); g.lineTo(340, 300); g.closePath(); g.fill(); txt('KİTAP FUARI', 640, 276, 34, '#ffffff', F.disp); for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#facc15' : '#ffffff'; g.beginPath(); g.moveTo(340 + i * 75, 300); g.lineTo(415 + i * 75, 300); g.lineTo(377 + i * 75, 330); g.fill(); } }
function books(x, y, n) { for (let i = 0; i < n; i++) { g.fillStyle = ['#ef4444', '#3b82f6', '#22c55e', '#f59e0b', '#a855f7'][i % 5]; g.fillRect(x + i * 18, y - 50 - (i % 3) * 6, 16, 50 + (i % 3) * 6); } }
const R36 = [[1, 36, 74], [2, 18, 40], [3, 12, 30], [4, 9, 26], [6, 6, 24]];
S.s1 = { d: SG.d.s1, sfx: [[0, 'jen-okul-full', 1.6], [12, 'sy-fon-yayin', .3], [at(SG.s1, 1), 'sy-kalem', .5], [at(SG.s1, 2), 'sy-kahkaha', .4], [at(SG.s1, 3), 'sy-vurgu', .5]],
  draw(t) { if (t < 12) return JEN2(t); const s = SG.s1; fairBg(t);
    if (t > at(s, 1)) { const k = k01(t, at(s, 1) + .5, at(s, 1) + 3); g.fillStyle = 'rgba(253,230,138,.6)'; g.fillRect(440, 450, 360, 200); g.strokeStyle = '#e11d48'; g.lineWidth = 8; g.setLineDash([24, 12]); g.beginPath(); const P = [[440, 450], [800, 450], [800, 650], [440, 650], [440, 450]]; g.moveTo(440, 450); let L = 1120 * k; for (let i = 1; i < 5; i++) { const d = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); if (L >= d) { g.lineTo(...P[i]); L -= d; } else { g.lineTo(P[i - 1][0] + (P[i][0] - P[i - 1][0]) * L / d, P[i - 1][1] + (P[i][1] - P[i - 1][1]) * L / d); break; } } g.stroke(); g.setLineDash([]); txt('ALAN = 36 m²', 620, 550, 40, '#7c2d12', F.disp); txt('ŞERİT = ?', 620, 420, 30, '#e11d48', F.disp, 'center', k); }
    else books(470, 600, 16);
    if (t > at(s, 2) && t < at(s, 3)) txt('ALAN AYNI → ŞERİT AYNI?', 640, 200, 40, '#ffffff', F.disp, 'center', eOut(k01(t, at(s, 2), at(s, 2) + .4)), { stroke: '#0e0c18', sw: 8 });
    konusan(t, t < at(s, 1) ? 'E' : 'O'); son(t); } };
S.s2 = { d: SG.d.s2, sfx: [[0, 'chalk', .5], [at(SG.s2, 1), 'chalk', .5], [en(SG.s2, 1), 'tick', .5], [at(SG.s2, 2), 'chalk', .5], [at(SG.s2, 3), 'chalk', .5], [en(SG.s2, 4), 'tick', .5], [at(SG.s2, 5), 'sy-vurgu', .6]],
  draw(t) { const s = SG.s2; tahta(t, 'ALANI 36 m² OLAN STANTLAR'); const sc = 13;
    const show = [at(s, 0), at(s, 1), at(s, 2) + 3, at(s, 3), at(s, 3) + 2.5]; const perShow = [at(s, 0) + 2, at(s, 2), at(s, 2) + 3.5, at(s, 3) + 1, at(s, 3) + 3];
    let y = 100; R36.forEach(([a, b, p], i) => { const k = eOut(k01(t, show[i], show[i] + .5)); if (k <= 0) { y += a * sc + 34; return; } g.globalAlpha = k; const hi = t > at(s, 5) && i === 4;
      g.fillStyle = hi ? 'rgba(250,204,21,.55)' : 'rgba(56,189,248,.35)'; g.fillRect(300, y, b * sc, a * sc); g.strokeStyle = hi ? '#facc15' : '#ffffff'; g.lineWidth = hi ? 5 : 3; g.strokeRect(300, y, b * sc, a * sc);
      txt(`${a} × ${b}`, 290, y + a * sc / 2, 24, '#fde68a', F.disp, 'right'); if (t > perShow[i]) txt(`Ç = ${p} m`, 300 + b * sc + 24, y + a * sc / 2, 26, hi ? '#facc15' : '#86efac', F.disp, 'left'); g.globalAlpha = 1; y += a * sc + 34; });
    qBan(t, s, 1, '2 × 18 dikdörtgeninin çevresi kaç metre?', 470); qBan(t, s, 4, 'Hangisinin çevresi en kısadır?', 560); tahtaKisi(t); son(t); } };
const R20 = [[1, 9, 9], [2, 8, 16], [3, 7, 21], [4, 6, 24], [5, 5, 25]];
S.s3 = { d: SG.d.s3, sfx: [[0, 'chalk', .5], [en(SG.s3, 1), 'tick', .5], [at(SG.s3, 2), 'ding', .6], [at(SG.s3, 3), 'chalk', .5], [en(SG.s3, 4), 'tick', .5], [at(SG.s3, 5), 'sy-vurgu', .6]],
  draw(t) { const s = SG.s3; tahta(t, 'ÇEVRESİ 20 m OLAN STANTLAR'); labelChip(t, .5, 640, 100, 'ŞERİT: 20 m', '#e11d48');
    if (t < at(s, 3)) { const sc = 34; dimRect(400, 220, 8 * sc, 2 * sc, null, null); txt('2 m', 380, 220 + sc, 28, '#7dd3fc', F.disp, 'right'); txt(t > at(s, 2) ? '8 m' : '? m', 400 + 4 * sc, 200, 28, '#fde68a', F.disp); if (t > at(s, 2)) bigEq('2 × 8 = 16 m²', 640, 420, k01(t, at(s, 2) + 1, at(s, 2) + 1.5), '#facc15', 50); qBan(t, s, 1, 'Kısa kenarı 2 m olanın alanı kaç m²?', 420); }
    else { const sc = 22; let x = 260; R20.forEach(([a, b, A], i) => { const k = eOut(k01(t, at(s, 3) + i * .3, at(s, 3) + i * .3 + .4)); g.globalAlpha = k; const hi = t > at(s, 5) && i === 4; g.fillStyle = hi ? 'rgba(250,204,21,.55)' : 'rgba(56,189,248,.35)'; g.fillRect(x, 520 - a * sc, b * sc, a * sc); g.strokeStyle = hi ? '#facc15' : '#ffffff'; g.lineWidth = 3; g.strokeRect(x, 520 - a * sc, b * sc, a * sc);
        txt(`${a} × ${b}`, x + b * sc / 2, 550, 22, '#fde68a', F.disp); if (t > at(s, 5) || (i === 4 && t > at(s, 3) + 2) || i === 1) txt(`${A} m²`, x + b * sc / 2, 590, 24, hi ? '#facc15' : '#86efac', F.disp); g.globalAlpha = 1; x += b * sc + 28; });
      qBan(t, s, 4, 'Alanı en büyük olan hangisidir?', 200); }
    tahtaKisi(t); son(t); } };
S.s4 = { d: SG.d.s4, sfx: [[0, 'sy-zafer', .6], [at(SG.s4, 1), 'sy-devam', 1.1]],
  draw(t) { const s = SG.s4; if (t >= at(s, 1)) return endCard(t, at(s, 1), 'Yeni Antrenman Sahası'); fairBg(t); g.fillStyle = 'rgba(253,230,138,.7)'; g.fillRect(510, 450, 220, 220); g.strokeStyle = '#e11d48'; g.lineWidth = 8; g.setLineDash([24, 12]); g.strokeRect(510, 450, 220, 220); g.setLineDash([]); books(520, 560, 11); books(520, 660, 11); dimLabel(510, 450, 730, 450, '6 m'); dimLabel(510, 450, 510, 670, '6 m'); confetti(t, .5, 620, 200, 100); konusan(t, 'O'); son(t); } };
