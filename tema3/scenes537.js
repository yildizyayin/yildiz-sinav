// ================= MAT.5.3.7 — Pergelle Üçgen =================
EP_TITLE = 'PERGELLE ÜÇGEN';
const U = 32; // 1 cm = 40 px on the drawing paper
function paper(t) { classroom(t, { boardText: ' ' }); g.fillStyle = '#fffbeb'; rr(150, 110, 900, 470, 14); g.fill(); g.strokeStyle = '#a16207'; g.lineWidth = 4; g.stroke(); g.strokeStyle = 'rgba(14,116,144,.12)'; g.lineWidth = 1; for (let x = 170; x < 1040; x += 20) { g.beginPath(); g.moveTo(x, 120); g.lineTo(x, 570); g.stroke(); } }
function circ(cx, cy, r, k, col) { if (k <= 0) return; g.strokeStyle = col; g.lineWidth = 4; g.beginPath(); g.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + k * Math.PI * 2); g.stroke(); }
function inter(ax, ay, bx, by, r1, r2) { const d = Math.hypot(bx - ax, by - ay), a = (r1 * r1 - r2 * r2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, r1 * r1 - a * a)); const mx = ax + a * (bx - ax) / d, my = ay + a * (by - ay) / d; return [[mx + h * (by - ay) / d, my - h * (bx - ax) / d], [mx - h * (by - ay) / d, my + h * (bx - ax) / d]]; }
function segLab(p, q, lab, col, k = 1, dx = 0) { if (k <= 0) return; chalk([p, q], k, { col, w: 6 }); if (k >= 1 && lab) { const mx = (p[0] + q[0]) / 2 + dx, my = (p[1] + q[1]) / 2 - Math.abs(dx) * .3 + (dx ? 0 : 26); g.fillStyle = '#ffffff'; rr(mx - 42, my - 18, 84, 36, 10); g.fill(); txt(lab, mx, my + 1, 24, col, F.disp); } }
const PA = [500, 400], PB = [500 + 6 * U, 400];
function construct(t, r, o = {}) { const R = r * U; pt(...PA, 'A', 1, '#dc2626'); pt(...PB, 'B', 1, '#2563eb'); circ(...PA, R, o.k1 ?? 1, '#dc2626'); circ(...PB, R, o.k2 ?? 1, '#2563eb'); const [C] = inter(...PA, ...PB, R, R); if ((o.kC ?? 1) > 0) pt(...C, 'C', o.kC ?? 1, '#16a34a'); return C; }
S.s1 = { d: 38.6, sfx: [[0, 'jen-okul-full', 1.6], [12, 'sy-fon-dusunme', .3], [18.2, 'pop'], [19, 'pop'], [24, 'sy-kalem', .5], [29, 'sy-kalem', .5], [34.8, 'ding', .6]],
  draw(t) { if (t < 12) return JEN2(t);
    if (t < 17.6) { classroom(t, { boardText: 'LOGO YARIŞMASI' }); pergel(640, 420, 120, -Math.PI / 4 + Math.sin(t) * .3, 1.3); ruler(640, 560, 520, 0, 1); kidG('leyla', 1180, .56); }
    else { paper(t); pt(...PA, 'A', eBack(k01(t, 18.2, 18.5)), '#dc2626'); pt(...PB, 'B', eBack(k01(t, 19, 19.3)), '#2563eb'); if (t > 19.6) { segLab(PA, PB, '6 cm', '#475569', k01(t, 20, 21)); }
      const a1 = k01(t, 24, 27), a2 = k01(t, 29, 32); circ(...PA, 6 * U, a1, '#dc2626'); circ(...PB, 6 * U, a2, '#2563eb'); if (a1 > 0 && a1 < 1) pergel(...PA, 6 * U, -Math.PI / 2 + a1 * Math.PI * 2, .9); if (a2 > 0 && a2 < 1) pergel(...PB, 6 * U, -Math.PI / 2 + a2 * Math.PI * 2, .9);
      if (t > 34.6) { const [C] = inter(...PA, ...PB, 6 * U, 6 * U); pt(...C, 'C', eBack(k01(t, 34.8, 35.2)), '#16a34a'); }
      kidG(at5(t, [[17.6, 'defne'], [23.4, 'elif'], [28.4, 'zeynep'], [34.2, 'mete']]), 1190, .5); }
    fade(1 - k01(t, 12, 12.3)); vignette(.15); caption('tv'); } };
S.s2 = { d: 22.4, sfx: [[0, 'sy-fon-dusunme', .3], [1, 'sy-kalem', .4], [2, 'sy-kalem', .4], [6.4, 'ding', .5], [11.4, 'pop'], [17.6, 'sy-vurgu', .5]],
  draw(t) { paper(t); const C = construct(t, 6); segLab(PA, PB, '6 cm', '#475569'); segLab(PA, C, t > 6.2 ? '6 cm' : '', '#dc2626', k01(t, 1, 2), -60); segLab(PB, C, t > 6.2 ? '6 cm' : '', '#2563eb', k01(t, 2, 3), 60);
    if (t > 11) { g.save(); g.globalAlpha = .5 + .5 * Math.sin(t * 6); chalk([PA, C], 1, { col: '#fde047', w: 10 }); g.restore(); txt('AC = yarıçap', 1170, 220, 30, '#dc2626', F.disp, 'center', eOut(k01(t, 11.4, 11.8))); txt('BC = yarıçap', 1170, 270, 30, '#2563eb', F.disp, 'center', eOut(k01(t, 12.4, 12.8))); }
    if (t > 17.6) bannerQ(t, 17.8, 'Üç kenarı eşit olan üçgene ne denir?', 640, 620);
    if (t < 6) bust('nibiru', 1150, 830, .75, { arms: 'point', look: [-.6, -.2], expr: 'happy' }); else kidG(at5(t, [[6, 'ali'], [10.8, 'leyla'], [17, 'can']]), 1190, .5);
    fade(1 - k01(t, 0, .3)); vignette(.15); caption('tv'); } };
S.s3 = { d: 10.9, sfx: [[0, 'sy-fon-dusunme', .3], [.6, 'ding', .6], [4, 'sy-kalem', .4], [5, 'sy-kalem', .4], [8, 'sy-vurgu', .5]],
  draw(t) { paper(t);
    if (t < 3.1) { const C = construct(t, 6); segLab(PA, PB, '6 cm', '#475569'); segLab(PA, C, '6 cm', '#dc2626', 1, -60); segLab(PB, C, '6 cm', '#2563eb', 1, 60); txt('EŞKENAR ÜÇGEN', 1150, 200, 34, '#16a34a', F.disp, 'center', eOut(k01(t, .7, 1.1))); kidG('kenan', 1190, .5); }
    else { const C = construct(t, 4, { k1: k01(t, 3.6, 4.8), k2: k01(t, 4.8, 6), kC: eBack(k01(t, 6.2, 6.6)) }); segLab(PA, PB, '6 cm', '#475569'); if (t > 6.8) { segLab(PA, C, '', '#dc2626', k01(t, 6.8, 7.4)); segLab(PB, C, '', '#2563eb', k01(t, 7.4, 8)); } txt('yarıçap = 4 cm', 1150, 200, 30, '#7c2d12', F.disp, 'center', eOut(k01(t, 3.6, 4))); if (t > 8.4) bannerQ(t, 8.5, 'Hangi kenarlar eşit?', 640, 620); kidG('aras', 1190, .5); }
    fade(1 - k01(t, 0, .3)); vignette(.15); caption('tv'); } };
S.s4 = { d: 28.2, sfx: [[0, 'sy-fon-yayin', .3], [.8, 'ding', .6], [6.4, 'pop'], [18, 'sy-alkis', .9], [18.1, 'firework', .4], [23.4, 'sy-devam', 1.2]],
  draw(t) {
    if (t < 12) { paper(t); const C = construct(t, 4); segLab(PA, PB, '6 cm', '#475569'); segLab(PA, C, '4 cm', '#dc2626', 1, -60); segLab(PB, C, '4 cm', '#2563eb', 1, 60); txt('İKİZKENAR ÜÇGEN', 1150, 200, 32, '#16a34a', F.disp, 'center', eOut(k01(t, 1, 1.4))); if (t > 6.2) txt('Yarıçaplar eşit → AC = BC', 1150, 260, 24, '#7c2d12', F.disp, 'center', eOut(k01(t, 6.4, 6.8)));
      if (t < 5.8) kidG('defne', 1190, .5); else bust('nibiru', 1150, 830, .75, { arms: 'point', look: [-.6, -.2], expr: 'happy' }); }
    else if (t < 23.2) { classroom(t, { boardText: ' ' }); const k = eBack(k01(t, 12.2, 12.8)); g.save(); g.translate(560, 330); g.scale(k, k); g.fillStyle = '#1e3a8a'; g.beginPath(); g.arc(0, 0, 190, 0, 7); g.fill(); g.fillStyle = '#facc15'; g.beginPath(); g.moveTo(0, -150); g.lineTo(130, 75); g.lineTo(-130, 75); g.closePath(); g.fill();
      g.fillStyle = '#dc2626'; g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r2 = i % 2 ? 22 : 52; g.lineTo(Math.cos(a) * r2, 20 + Math.sin(a) * r2); } g.fill(); txt('5-A', 0, 140, 34, '#ffffff', F.disp); g.restore();
      kidG(t < 17.6 ? 'ali' : 'leyla', 1150, .56); if (t > 17.8) confetti(t, 18, 640, 120, 140); }
    else endCard(t, 23.2, 'Çevre ve Alan');
    fade(1 - k01(t, 0, .3)); vignette(.15); caption('tv'); } };
