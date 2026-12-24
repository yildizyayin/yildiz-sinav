// ================= MAT.5.3.3 — Korner Açısı (Şampiyonluk Yolu) =================
EP_TITLE = 'KORNER AÇISI';
function boardBg(t) { classroom(t, { boardText: ' ' }); g.fillStyle = '#14532d'; rr(140, 90, 1000, 470, 16); g.fill(); g.strokeStyle = '#a16207'; g.lineWidth = 10; g.stroke(); }
S.s1 = { d: 43.4, sfx: [[0, 'jen-futbol-full', 1.3], [12, 'crowd', .35], [12.3, 'whistle', .5], [17.6, 'sy-top', .6], [22.8, 'unlock', .5], [27.6, 'pop'], [28.6, 'pop'], [34.4, 'sy-vurgu', .5], [37.6, 'buzz', .6]],
  draw(t) { if (t < 12) return JEN(t);
    if (t < 22.3) { pitchShot(t, 600, { blur: 4 }); g.save(); g.fillStyle = '#facc15'; g.fillRect(1180, 330, 6, 200); g.fillStyle = '#ef4444'; g.beginPath(); g.moveTo(1186, 330); g.lineTo(1240, 350); g.lineTo(1186, 370); g.fill(); g.restore();
      if (t < 17.2) bust('ela', 640, 820, .9, { arms: 'mic', expr: 'happy' }); else { player('aras', 900, 700, .9, { ...STAND, la: [1.2, .4] }, { num: '10', dir: -1, expr: 'happy', look: [-.4, 0] }); ball(1150, 690, 26, 0, { shadowY: 12 }); txt('KORNER', 640, 140, 54, '#facc15', F.disp, 'center', eOut(k01(t, 17.6, 18))); } }
    else { boardBg(t); const V = [460, 470]; angleRays(V[0], V[1], 50, 420, k01(t, 23, 24), '#f8fafc'); if (t > 27.4) iletki(V[0], V[1], 330 * eBack(k01(t, 27.5, 28)), { hi: t > 34.2 && t < 37.4 ? 'inner' : null });
      if (t > 34.2 && t < 37.4) { txt('130°?', 900, 200, 60, '#dc2626', F.disp, 'center', 1, { stroke: '#0e0c18', sw: 8 }); }
      if (t > 37.6) bannerQ(t, 37.7, 'Hangi sıradaki sayıyı okumalıyız?', 640, 610);
      const who = at5(t, [[22.3, 'kenan'], [27.0, 'mete'], [33.9, 'ali'], [37.2, 'elif']]); kidG(who, 1190, .5); }
    fade(1 - k01(t, 12, 12.3)); vignette(.15); caption('tv'); } };
S.s2 = { d: 22.4, sfx: [[0, 'sy-fon-dusunme', .3], [1, 'pop'], [6.4, 'ding', .6], [11.2, 'pop'], [17, 'sy-vurgu', .5]],
  draw(t) { boardBg(t); const V = [460, 470];
    if (t < 16.5) { angleRays(V[0], V[1], 50, 420, 1); iletki(V[0], V[1], 330, { hi: t > 1 ? 'outer' : null }); if (t > 6.2) { txt('50°', 900, 200, 72, '#16a34a', F.disp, 'center', eOut(k01(t, 6.3, 6.7)), { stroke: '#0e0c18', sw: 8 }); }
      if (t > 11) { txt('DAR AÇI  < 90°', 900, 300, 44, '#facc15', F.disp, 'center', eOut(k01(t, 11.2, 11.6))); }
      if (t < 6) bust('nibiru', 1110, 820, .85, { arms: 'point', look: [-.6, -.2], expr: 'happy' }); else kidG(t < 10.8 ? 'ali' : 'zeynep', 1190, .5); }
    else { angleRays(V[0], V[1], 120, 300, k01(t, 16.8, 17.6), '#f8fafc'); if (t > 17.6) txt('120°', 820, 230, 64, '#f8fafc', F.disp, 'center', 1, { stroke: '#0e0c18', sw: 8 }); bannerQ(t, 18.4, '120° hangi tür açıdır?', 640, 610); kidG('kenan', 1190, .5); }
    fade(1 - k01(t, 0, .3)); vignette(.15); caption('tv'); } };
S.s3 = { d: 16.8, sfx: [[0, 'sy-fon-dusunme', .3], [.8, 'ding', .6], [6, 'pop'], [7.4, 'pop'], [11.2, 'sy-vurgu', .5]],
  draw(t) { boardBg(t);
    if (t < 5.4) { angleRays(460, 470, 120, 300, 1); txt('GENİŞ AÇI', 820, 230, 56, '#facc15', F.disp, 'center', eOut(k01(t, .9, 1.3))); txt('90° < açı < 180°', 820, 300, 36, '#f8fafc', F.disp, 'center', eOut(k01(t, 1.6, 2))); kidG('can', 1190, .5); }
    else if (t < 10.6) { const k1 = k01(t, 6, 6.6), k2 = k01(t, 7.4, 8); angleRays(300, 470, 90, 220, k1); if (k1 >= 1) rightMark(300, 470, 30, 0); txt('DİK AÇI = 90°', 330, 200, 34, '#facc15', F.disp, 'left', k1); chalk([[700, 470], [1100, 470]], k2, { w: 6 }); txt('DOĞRU AÇI = 180°', 900, 420, 34, '#67e8f9', F.disp, 'center', k2); if (k2 >= 1) { g.strokeStyle = '#67e8f9'; g.lineWidth = 4; g.beginPath(); g.arc(900, 470, 50, Math.PI, 0); g.stroke(); } bust('nibiru', 1150, 830, .75, { arms: 'point', look: [-.6, -.2], expr: 'happy' }); }
    else { pitchShot(t, 1200, { blur: 3 }); g.fillStyle = '#ffffff'; g.fillRect(560, 160, 18, 420); g.fillRect(560, 160, 400, 18); g.fillStyle = '#e5e7eb'; g.fillRect(560, 570, 520, 8); txt('?', 610, 520, 64, '#facc15', F.disp, 'center', .5 + .5 * Math.sin(t * 6), { stroke: '#0e0c18', sw: 8 }); bannerQ(t, 11.4, 'Direk ile yer arasındaki açı kaç derece?', 640, 100); player('aras', 260, 700, .7, STAND, { num: '10', expr: 'happy', look: [.5, 0] }); }
    fade(1 - k01(t, 0, .3)); vignette(.15); caption('tv'); } };
S.s4 = { d: 20.7, sfx: [[0, 'crowd', .4], [.7, 'ding', .6], [4.2, 'sy-top', 1], [5.0, 'goal', .8], [5.1, 'cheer', .6], [8.3, 'sy-fon-rakip', .5], [15.8, 'sy-devam', 1.2]],
  draw(t) {
    if (t < 3.6) { pitchShot(t, 1200, { blur: 3 }); g.fillStyle = '#ffffff'; g.fillRect(560, 160, 18, 420); g.fillRect(560, 160, 400, 18); g.fillStyle = '#e5e7eb'; g.fillRect(560, 570, 520, 8); rightMark(578, 570, 40); txt('90°', 680, 500, 60, '#facc15', F.disp, 'center', eOut(k01(t, .8, 1.2)), { stroke: '#0e0c18', sw: 8 }); kidG('defne', 1190, .5); }
    else if (t < 5.0) { pitchShot(t, 1500 + (t - 3.6) * 400, { blur: 3 }); const q = k01(t, 4.2, 5); ball(lerp(300, 900, q), 640 - Math.sin(q * Math.PI) * 300 + q * 20, 24, t * 20, { shadowY: 14 }); player('aras', 250, 700, .8, RUN(t * 10), { num: '10', look: [1, 0] }); }
    else if (t < 8.2) { const hit = Math.max(0, Math.sin(k01(t, 5, 6) * Math.PI * 2) * (1 - k01(t, 5, 6.3))); netView(t, hit, 860, 200); animeTitle('GOL!', 640, 560, 110, '#facc15', k01(t, 5.1, 5.3), { pop: true, glow: '#f97316' }); }
    else if (t < 12.6) { mertBg(t); bust('mert', 640, 790, 1.05, { arms: 'thumb', expr: 'happy' }); animeTitle('VAY VAY VAY!', 640, 130, 56, '#7dd3fc', k01(t, 8.5, 8.8), { pop: true }); }
    else if (t < 15.6) { pitchShot(t, 1500, { blur: 6 }); player('kenan', 640, 830, 1.05, { ...STAND, ra: [2.2, .4] }, { num: '9', expr: 'happy', look: [0, 0] }); animeTitle('ÖLÇEN KAZANIR!', 640, 140, 56, '#facc15', k01(t, 13, 13.3), { pop: true }); }
    else endCard(t, 15.6, 'Kavşaktaki Açılar');
    fade(1 - k01(t, 0, .3)); vignette(.15); caption('tv'); } };
