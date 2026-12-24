// ================= MAT.5.3.1 — Saha Çizgileri =================
EP_TITLE = 'SAHA ÇİZGİLERİ';
const PX = 240, PY = 210, PW = 800, PH = 380; // asphalt panel (plan view of the new pitch)
const wavy = Array.from({ length: 30 }, (_, i) => [PX + 80 + i * 22, PY + 90 + Math.sin(i * .9) * 26 + Math.sin(i * 2.3) * 9]);
S.s1 = { d: 36.6, sfx: [[0, 'jen-okul-full', 1.6], [12, 'sy-fon-yayin', .3], [19.4, 'sy-kalem', .5], [23.1, 'sy-kahkaha', .7], [26.8, 'pop'], [27.5, 'pop'], [29, 'whoosh'], [33.2, 'sy-vurgu', .5]],
  draw(t) { if (t < 12) return JEN2(t);
    if (t < 19) { dayYard(t); asphalt(PX, PY + 120, PW, PH - 120); txt('YENİ MİNİ SAHA', 640, 450, 46, 'rgba(255,255,255,.75)', F.disp); kidG('leyla', 1150, .58); ruler(500, 640, 360, -.05); }
    else { dayYard(t); asphalt(PX, PY, PW, PH); chalk(wavy, k01(t, 19.4, 22.2), { w: 9 });
      if (t > 22.8 && t < 26.3) animeTitle('YILAN GİBİ!', 640, 150, 60, '#f97316', k01(t, 22.9, 23.2), { pop: true });
      if (t > 26.3) { const A = [PX + 90, PY + 260], B = [PX + 710, PY + 260]; pt(...A, 'A', eBack(k01(t, 26.8, 27.1))); pt(...B, 'B', eBack(k01(t, 27.5, 27.8))); ropePegs(A[0], A[1] + 34, B[0], B[1] + 34, k01(t, 28.4, 29.4)); chalk([A, B], k01(t, 29.6, 31.4), { w: 9 }); }
      if (t > 33) bannerQ(t, 33.1, 'A ile B arasındaki çizgiye ne denir?', 640, 140);
      kidG(at5(t, [[19, 'aras'], [22.8, 'kenan'], [26.3, 'defne'], [32.8, 'elif']]), at5(t, [[19, 'aras'], [22.8, 'kenan']]) === 'aras' ? 110 : 1170, .5, at5(t, [[19, 'aras'], [22.8, 'x']]) === 'aras' ? { expr: 'happy' } : {}); }
    fade(1 - k01(t, 12, 12.3)); vignette(.15); caption('tv'); } };
S.s2 = { d: 27.3, sfx: [[0, 'sy-fon-dusunme', .3], [1, 'pop'], [7.4, 'unlock', .5], [8, 'whoosh'], [14, 'pop'], [16, 'pop'], [18, 'pop'], [21.8, 'sy-vurgu', .5]],
  draw(t) {
    if (t < 7.1) { classroom(t, { boardText: ' ' }); lineKind('seg', 380, 900, 150, k01(t, 1, 2.2), '#f8fafc', 'AB'); txt('DOĞRU PARÇASI', 640, 240, 48, '#facc15', F.disp, 'center', eOut(k01(t, 2.4, 2.8))); txt('başı ve sonu belli', 640, 300, 30, '#f8fafc', F.heavy, 'center', eOut(k01(t, 3.4, 3.8))); bust('nibiru', 1090, 800, .95, { arms: 'point', look: [-.6, -.2], expr: 'happy' }); }
    else if (t < 12.8) { const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#0f172a'); bg.addColorStop(1, '#1e293b'); g.fillStyle = bg; g.fillRect(0, 0, W, H); flashlight(300, 420, -.05, k01(t, 7.6, 8.6)); student('can', 170, 705, .56, { ...STAND, ra: [1.5, .2] }, { expr: 'happy', look: [.6, 0] }); if (t > 9) txt('…sonsuza kadar →', 900, 300, 40, '#fde68a', F.disp, 'center', eOut(k01(t, 9.2, 9.6))); }
    else if (t < 21.2) { classroom(t, { boardText: ' ' }); lineKind('seg', 300, 640, 130, k01(t, 13.6, 14.4), '#f8fafc', 'AB'); txt('DOĞRU PARÇASI', 720, 130, 32, '#f8fafc', F.disp, 'left', eOut(k01(t, 14, 14.4)));
      lineKind('ray', 300, 640, 215, k01(t, 15.6, 16.4), '#facc15', 'C'); txt('IŞIN', 720, 215, 32, '#facc15', F.disp, 'left', eOut(k01(t, 16, 16.4)));
      lineKind('line', 300, 640, 295, k01(t, 18.6, 19.4), '#67e8f9'); txt('DOĞRU', 720, 295, 32, '#67e8f9', F.disp, 'left', eOut(k01(t, 19, 19.4))); bust('nibiru', 1120, 820, .8, { arms: 'point', look: [-.6, -.2], expr: 'happy' }); }
    else { dayYard(t); asphalt(PX, PY, PW, PH); chalk([[PX + 90, PY + 60], [PX + 90, PY + 320]], 1, { w: 9 }); chalk([[PX + 90, PY + 320], [PX + 710, PY + 320]], 1, { w: 9 }); g.fillStyle = '#ffffff'; rr(PX + 60, PY + 140, 26, 100, 4); g.fill();
      txt('?', PX + 130, PY + 280, 50, '#facc15', F.disp, 'center', .5 + .5 * Math.sin(t * 6)); bannerQ(t, 22, 'Dik çizgiyi hangi araçla çizeriz?', 640, 140); kidG('mete', 1170, .5); }
    fade(1 - k01(t, 0, .3)); vignette(.15); caption('tv'); } };
S.s3 = { d: 23.8, sfx: [[0, 'sy-fon-yayin', .3], [.7, 'ding', .6], [4.6, 'unlock', .5], [11.8, 'pop'], [12.6, 'pop'], [13.4, 'pop'], [14.2, 'pop'], [17.6, 'sy-vurgu', .5]],
  draw(t) {
    if (t < 4.0) { dayYard(t); asphalt(PX, PY, PW, PH); chalk([[PX + 90, PY + 60], [PX + 90, PY + 320]], 1, { w: 9 }); chalk([[PX + 90, PY + 320], [PX + 710, PY + 320]], 1, { w: 9 }); gonye(PX + 90, PY + 320, .7 * eBack(k01(t, .6, 1.1))); if (t > 1.4) rightMark(PX + 90, PY + 320, 34); kidG('zeynep', 1170, .5); }
    else if (t < 11.3) { dayYard(t); tablet(600, 360, 1.15, () => { g.strokeStyle = '#0e7490'; g.lineWidth = 3; const k = k01(t, 4.8, 8); g.strokeRect(-170, -100, 340 * Math.min(1, k * 2), 200 * Math.max(0, Math.min(1, k * 2 - 1))); if (k >= 1) { g.beginPath(); g.moveTo(0, -100); g.lineTo(0, 100); g.stroke(); g.beginPath(); g.arc(0, 0, 36, 0, 7); g.stroke(); g.strokeRect(-170, -40, 40, 80); g.strokeRect(130, -40, 40, 80); } }); kidG('ali', 1170, .5, { la: [1.4, .5] }); }
    else if (t < 17.1) { dayYard(t); const tools = [['CETVEL', () => ruler(0, -10, 200, 0, .9)], ['GÖNYE', () => gonye(-70, 50, .55)], ['İP', () => ropePegs(-80, 20, 80, 20, 1)], ['TABLET', () => tablet(0, -10, .4)]];
      tools.forEach(([n, d], i) => toolCard(250 + i * 260, 330, n, d, eBack(k01(t, 11.8 + i * .8, 12.2 + i * .8)))); kidG('leyla', 1180, .5); }
    else { dayYard(t); asphalt(PX, PY, PW, PH); chalk([[PX + 60, PY + 70], [PX + 740, PY + 70]], 1, { w: 9 }); chalk([[PX + 60, PY + 310], [PX + 740, PY + 310]], 1, { w: 9 }); bannerQ(t, 17.6, 'Bu iki çizgi nasıl çizgilerdir?', 640, 140); kidG('elif', 1170, .5); }
    fade(1 - k01(t, 0, .3)); vignette(.15); caption('tv'); } };
S.s4 = { d: 21.4, sfx: [[0, 'sy-fon-yayin', .3], [.8, 'ding', .6], [5, 'sy-kalem', .4], [10.8, 'sy-fon-rakip', .5], [16, 'sy-devam', 1.2]],
  draw(t) {
    if (t < 4.2) { dayYard(t); asphalt(PX, PY, PW, PH); chalk([[PX + 60, PY + 70], [PX + 740, PY + 70]], 1, { w: 9 }); chalk([[PX + 60, PY + 310], [PX + 740, PY + 310]], 1, { w: 9 });
      [200, 400, 600].forEach((dx, i) => { const k = eOut(k01(t, .8 + i * .4, 1.2 + i * .4)); if (k <= 0) return; g.globalAlpha = k; g.strokeStyle = '#facc15'; g.lineWidth = 4; g.beginPath(); g.moveTo(PX + dx, PY + 80); g.lineTo(PX + dx, PY + 300); g.stroke(); arrowHead(PX + dx, PY + 300, Math.PI / 2, '#facc15', 14); arrowHead(PX + dx, PY + 80, -Math.PI / 2, '#facc15', 14); txt('4 m', PX + dx + 40, PY + 190, 26, '#facc15', F.disp); g.globalAlpha = 1; }); txt('PARALEL', 640, 150, 54, '#facc15', F.disp, 'center', eOut(k01(t, 2.4, 2.8))); kidG('defne', 1170, .5); }
    else if (t < 10.8) { dayYard(t); asphalt(PX, PY, PW, PH); chalk([[PX + 90, PY + 260], [PX + 710, PY + 260]], 1, { w: 9 }); ruler(PX + 400, PY + 200, 520, 0, 1); student('aras', 200, 705, .6, { ...STAND, la: [1.0, .6], ra: [.3, .4] }, { expr: 'calm', look: [.6, .1] }); }
    else if (t < 16) { mertBg(t); bust('mert', 640, 790, 1.05, { arms: 'thumb', expr: 'happy' }); animeTitle('DÜZ ÇİZGİ!', 640, 130, 56, '#7dd3fc', k01(t, 11.2, 11.5), { pop: true }); }
    else endCard(t, 16, 'Çizim Sergisi');
    fade(1 - k01(t, 0, .3)); vignette(.15); caption('tv'); } };
