// ================= MAT.5.3.4 — Kavşaktaki Açılar =================
EP_TITLE = 'KAVŞAKTAKİ AÇILAR';
function crossing(cx, cy, deg, L, o = {}) { // two crossing lines through (cx,cy): one horizontal, one at deg
  const a = -deg * Math.PI / 180; chalk([[cx - L, cy], [cx + L, cy]], o.k1 ?? 1, { col: o.col || '#f8fafc', w: 7 }); chalk([[cx - Math.cos(a) * L, cy - Math.sin(a) * L], [cx + Math.cos(a) * L, cy + Math.sin(a) * L]], o.k2 ?? 1, { col: o.col || '#f8fafc', w: 7 });
  if (o.third) { const b = -(o.third) * Math.PI / 180; chalk([[cx - Math.cos(b) * L, cy - Math.sin(b) * L], [cx + Math.cos(b) * L, cy + Math.sin(b) * L]], o.k3 ?? 1, { col: '#67e8f9', w: 7 }); } }
function arcLab(cx, cy, a0, a1, r, lab, col, k = 1) { if (k <= 0) return; g.save(); g.globalAlpha = k; g.strokeStyle = col; g.lineWidth = 5; g.beginPath(); g.arc(cx, cy, r, a0, a1); g.stroke(); const m = (a0 + a1) / 2; txt(lab, cx + Math.cos(m) * (r + 40), cy + Math.sin(m) * (r + 40), 34, col, F.disp, 'center', 1, { stroke: '#0e0c18', sw: 6 }); g.restore(); }
function roadTop(t) { g.fillStyle = '#65a30d'; g.fillRect(0, 0, W, H); g.save(); g.translate(640, 380); g.fillStyle = '#4b5563'; g.fillRect(-W, -70, 2 * W, 140); g.rotate(-Math.PI / 3); g.fillRect(-W, -70, 2 * W, 140); g.restore();
  g.save(); g.translate(640, 380); g.strokeStyle = '#fde047'; g.lineWidth = 4; g.setLineDash([30, 24]); g.beginPath(); g.moveTo(-W, 0); g.lineTo(W, 0); g.stroke(); g.rotate(-Math.PI / 3); g.beginPath(); g.moveTo(-W, 0); g.lineTo(W, 0); g.stroke(); g.setLineDash([]); g.restore();
  g.fillStyle = '#f8fafc'; for (let i = 0; i < 7; i++) g.fillRect(300 + i * 34, 318, 20, 124); }
const CX = 560, CY = 340, A60 = -Math.PI / 3;
S.s1 = { d: 40.8, sfx: [[0, 'jen-okul-full', 1.6], [12, 'sy-fon-yayin', .3], [18.4, 'pop'], [24, 'pop'], [30, 'sy-kahkaha', .4], [36, 'sy-vurgu', .5]],
  draw(t) { if (t < 12) return JEN2(t);
    if (t < 17.9) { roadTop(t); kidG('leyla', 1180, .56); txt('TRAFİK HAFTASI', 640, 90, 54, '#ffffff', F.disp, 'center', 1, { stroke: '#0e0c18', sw: 8 }); }
    else { boardBg(t); crossing(CX, CY, 60, 230, { k1: k01(t, 18.4, 19), k2: k01(t, 19, 19.8) }); if (t > 20.5) [[A60, 0, '1'], [0, Math.PI + A60 + Math.PI, '2']].length;
      arcLab(CX, CY, A60, 0, 60, '60°', '#facc15', eOut(k01(t, 24, 24.4))); arcLab(CX, CY, Math.PI + A60, Math.PI, 60, t > 29.9 && t < 35.4 ? 'BÜYÜK?' : '?', '#f472b6', eOut(k01(t, 25.6, 26)));
      if (t > 25.6) txt('TERS AÇILAR', 980, 150, 40, '#f472b6', F.disp, 'center', eOut(k01(t, 26.2, 26.6)));
      if (t > 35.6) bannerQ(t, 35.7, '60° nin ters açısı kaç derece?', 640, 600);
      kidG(at5(t, [[17.9, 'mete'], [23.5, 'defne'], [29.7, 'ali'], [35.4, 'elif']]), 1190, .5); }
    fade(1 - k01(t, 12, 12.3)); vignette(.15); caption('tv'); } };
S.s2 = { d: 21.9, sfx: [[0, 'sy-fon-dusunme', .3], [1.2, 'ding', .6], [7.4, 'pop'], [13.4, 'pop'], [18, 'sy-vurgu', .5]],
  draw(t) { boardBg(t); crossing(CX, CY, 60, 230);
    arcLab(CX, CY, A60, 0, 60, '60°', '#facc15'); arcLab(CX, CY, Math.PI + A60, Math.PI, 60, t > 1.2 ? '60°' : '?', '#f472b6');
    if (t < 6.8) { txt('TERS AÇILAR EŞİTTİR', 980, 150, 38, '#f472b6', F.disp, 'center', eOut(k01(t, 1.4, 1.8))); bust('nibiru', 1110, 820, .85, { arms: 'point', look: [-.6, -.2], expr: 'happy' }); }
    else { arcLab(CX, CY, -Math.PI, A60, 80, t > 17.6 ? '?' : '', '#67e8f9', eOut(k01(t, 7.4, 7.8))); txt('60° + ? = 180°', 980, 150, 40, '#67e8f9', F.disp, 'center', eOut(k01(t, 8.2, 8.6))); if (t > 13) txt('KOMŞU BÜTÜNLER', 980, 220, 34, '#67e8f9', F.disp, 'center', eOut(k01(t, 13.4, 13.8)));
      if (t > 17.8) bannerQ(t, 17.9, 'Yanındaki açı kaç derece?', 640, 600); kidG(at5(t, [[6.8, 'can'], [12.9, 'zeynep'], [17.5, 'kenan']]), 1190, .5); }
    fade(1 - k01(t, 0, .3)); vignette(.15); caption('tv'); } };
S.s3 = { d: 17.6, sfx: [[0, 'sy-fon-dusunme', .3], [.8, 'ding', .6], [5.2, 'whoosh'], [11.6, 'pop'], [12.4, 'pop'], [13.6, 'sy-vurgu', .5]],
  draw(t) { boardBg(t);
    if (t < 4.6) { crossing(CX, CY, 60, 230); arcLab(CX, CY, A60, 0, 60, '60°', '#facc15'); arcLab(CX, CY, -Math.PI, A60, 80, '120°', '#67e8f9', eOut(k01(t, .8, 1.2))); txt('180 − 60 = 120', 980, 150, 40, '#67e8f9', F.disp, 'center', eOut(k01(t, 1.4, 1.8))); kidG('aras', 1190, .5); }
    else { const k3 = k01(t, 5.2, 6.2); crossing(CX, CY, 50, 230, { third: 120, k3 }); if (t > 11) { arcLab(CX, CY, -50 * Math.PI / 180, 0, 60, '50°', '#facc15', eOut(k01(t, 11.6, 12))); arcLab(CX, CY, -120 * Math.PI / 180, -50 * Math.PI / 180, 70, '70°', '#a3e635', eOut(k01(t, 12.4, 12.8))); arcLab(CX, CY, -Math.PI, -120 * Math.PI / 180, 80, '?', '#f472b6', eOut(k01(t, 13.2, 13.6))); bannerQ(t, 13.8, 'Üçüncü açı kaç derece?', 640, 600); }
      if (t > 6.4 && t < 11) txt('3 DOĞRU → 6 AÇI', 980, 150, 40, '#67e8f9', F.disp, 'center', eOut(k01(t, 6.6, 7))); kidG(t < 11 ? 'leyla' : 'defne', 1190, .5); }
    fade(1 - k01(t, 0, .3)); vignette(.15); caption('tv'); } };
S.s4 = { d: 22.5, sfx: [[0, 'sy-fon-yayin', .3], [.8, 'ding', .6], [11.6, 'whoosh'], [16.4, 'sy-devam', 1.2]],
  draw(t) { if (t < 6.8) { boardBg(t); crossing(CX, CY, 50, 230, { third: 120 }); arcLab(CX, CY, -50 * Math.PI / 180, 0, 60, '50°', '#facc15'); arcLab(CX, CY, -120 * Math.PI / 180, -50 * Math.PI / 180, 70, '70°', '#a3e635'); arcLab(CX, CY, -Math.PI, -120 * Math.PI / 180, 80, '60°', '#f472b6', eOut(k01(t, .8, 1.2))); txt('50 + 70 + 60 = 180', 980, 150, 38, '#f472b6', F.disp, 'center', eOut(k01(t, 1.6, 2))); kidG('elif', 1190, .5); }
    else if (t < 11.4) { classroom(t, { boardText: 'AÇILAR ÖLÇÜLÜR!' }); kidG('ali', 640, .6, { expr: 'calm' }); }
    else if (t < 16.3) { roadTop(t); student('leyla', 1000, 705, .56, { ...STAND, ra: [1.6, .3] }, { expr: 'happy', look: [-.6, 0], dir: -1 }); LITE = true; try { ['defne', 'ali', 'kenan'].forEach((k, i) => student(k, 330 + i * 80, 470, .34, RUN(t * 6 + i, .2), { expr: 'happy', look: [1, 0] })); } finally { LITE = false; } txt('SAĞA, SOLA BAK!', 640, 90, 50, '#ffffff', F.disp, 'center', 1, { stroke: '#0e0c18', sw: 8 }); }
    else endCard(t, 16.3, 'Çokgenler Evreni');
    fade(1 - k01(t, 0, .3)); vignette(.15); caption('tv'); } };
