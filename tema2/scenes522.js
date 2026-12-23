// ================= MAT.5.2.2 — Kızlar Takımı Maçı (Şampiyonluk Yolu; owner, 23 Dec 2026: "ok") =================
EP_TITLE = 'KIZLAR TAKIMI MAÇI';
const GIRL = { style: 'tee', c1: '#a21caf', c2: '#86198f', bottom: 'pants', b: '#1f2937', shoe: '#f8fafc' };
const OUT0 = { zeynep: OUTFIT.zeynep, defne: OUTFIT.defne, elif: OUTFIT.elif };
const kit = (on) => { for (const k of ['zeynep', 'defne', 'elif']) OUTFIT[k] = on ? GIRL : OUT0[k]; };
function girlsBug(t, sc) { g.save(); g.fillStyle = 'rgba(6,10,30,.85)'; rr(28, 24, 330, 44, 10); g.fill(); g.fillStyle = '#e11d48'; rr(28, 24, 86, 44, 10); g.fill(); txt('CANLI', 71, 47, 20, '#fff', F.disp); txt('KIZLAR ' + sc + ' KARTALLAR', 236, 47, 20, '#fff', F.disp, 'center', 1, { ls: 1 }); g.restore(); }
function ruleCard(t, t0) { const k = eBack(k01(t, t0, t0 + .5)); if (k <= 0) return; g.save(); g.translate(640, 250); g.scale(k, k); g.fillStyle = '#0e0c18'; rr(-330, -90, 660, 180, 20); g.fill(); g.fillStyle = '#facc15'; rr(-318, -78, 636, 156, 14); g.fill();
  txt('TURNUVA KURALI', 0, -42, 34, '#0e0c18', F.disp, 'center', 1, { ls: 3 }); txt('GOL = 2 PUAN', -150, 26, 40, '#0e0c18', F.disp); txt('GALİBİYET = 3 PUAN', 150, 26, 40, '#b91c1c', F.disp); g.restore(); }
function bigScore(t, t0, a, b) { const k = eBack(k01(t, t0, t0 + .5)); if (k <= 0) return; g.save(); g.translate(640, 230); g.scale(k, k); g.fillStyle = '#05060c'; rr(-380, -90, 760, 180, 22); g.fill(); g.strokeStyle = '#facc15'; g.lineWidth = 6; g.stroke();
  txt('KIZLAR', -230, -30, 40, '#e879f9', F.disp); txt('KARTALLAR', 230, -30, 40, '#f87171', F.disp); txt(`${a}  -  ${b}`, 0, 30, 96, '#ffffff', F.disp, 'center', 1, { ls: 6 }); g.restore(); }
const ROW2 = [['elif', 130], ['defne', 260], ['mete', 390], ['ali', 520], ['kenan', 760], ['can', 890], ['zeynep', 1020], ['aras', 1150]];
function board(t, lines, o = {}) { classroom(t, { boardText: ' ' }); deskRow(t, ROW2.filter(([k]) => k !== o.who).map(([k, x]) => [k, x])); lines.forEach(([s, t0, col], i) => { const k = eOut(k01(t, t0, t0 + .4)); if (k > 0) txt(s, 640, 140 + i * 70, o.size || 56, col || '#f8fafc', F.disp, 'center', k, { ls: 2 }); }); }
function ladder(t, t0) { [['1', 'PARANTEZ  ( )', '#22d3ee'], ['2', 'ÇARPMA ×  BÖLME ÷', '#facc15'], ['3', 'TOPLAMA +  ÇIKARMA −', '#a3e635']].forEach(([n, s, col], i) => { const k = eBack(k01(t, t0 + i * 1.6, t0 + i * 1.6 + .4)); if (k <= 0) return;
  g.save(); g.translate(560, 150 + i * 80); g.scale(k, k); g.fillStyle = '#0e0c18'; rr(-300, -32, 600, 64, 16); g.fill(); g.fillStyle = col; rr(-292, -24, 64, 48, 12); g.fill(); txt(n, -260, 2, 34, '#0e0c18', F.disp); txt(s, 40, 2, 34, '#ffffff', F.disp); g.restore(); }); }
S.s1 = { d: 35, sfx: [[0, 'jen-futbol-full', 1.3], [12, 'crowd', .4], [12.2, 'whistle', .5], [19.4, 'sy-vurgu', .5], [26.6, 'sy-vurgu', .5], [29.4, 'pop']],
  draw(t) { if (t < 12) return JEN(t); const lt = t;
    if (lt < 19.0 || lt > 29.2) { pitchShot(t, 0, { blur: 4 }); kit(true);
      LITE = true; try { for (const [k, x] of [['elif', 180], ['defne', 310], ['zeynep', 440]]) student(k, x, 690, .5, { ...STAND, la: [.4, .3] }, { expr: 'happy', look: [.6, 0] }); } finally { LITE = false; }
      player('gk', 900, 680, .5, STAND, { dir: -1 }); player('kenan', 1020, 690, .52, STAND, { dir: -1, num: '9' }); player('aras', 1150, 695, .54, STAND, { dir: -1, num: '10' }); kit(false);
      if (lt < 19.0) { bust('ela', 640, 820, .9, { arms: 'mic', expr: 'happy' }); animeTitle('OKUL TURNUVASI', 640, 130, 56, '#facc15', k01(t, 12.4, 12.8), { pop: true }); }
      else { bust('ela', 640, 860, .8, { arms: 'mic', expr: 'happy' }); ruleCard(t, 29.6); } }
    else if (lt < 26.4) { pitchShot(t, 0, { blur: 6 }); focusLines(t, 640, 300, 'rgba(255,255,255,.15)', 1, 40); player('aras', 460, 820, 1.05, { ...STAND, la: [1.4, .2], ra: [-.3, .3] }, { num: '10', expr: 'happy', look: [.5, 0] }); player('kenan', 860, 830, 1.0, { ...STAND, la: [.2, .2], ra: [-.2, .2] }, { dir: -1, num: '9', expr: 'calm', look: [-.5, 0] });
      if (lt > 19.4) animeTitle('KOLAY MAÇ!', 640, 130, 56, '#f87171', k01(t, 19.5, 19.8), { pop: true }); }
    else { pitchShot(t, 0, { blur: 6 }); focusLines(t, 640, 360, 'rgba(255,255,255,.18)', 1, 50); kit(true); student('zeynep', 640, 840, .95, { ...STAND, la: [1.2, .8], ra: [-.2, .3] }, { expr: 'fierce', look: [0, 0] }); kit(false); }
    fade(1 - k01(t, 12, 12.3)); vignette(.2); caption('tv'); } };
S.s2 = { d: 21, sfx: [[0, 'crowd', .5], [.6, 'sy-top', .7], [1.8, 'sy-top', .7], [3.0, 'sy-top', .7], [4.2, 'sy-top', 1], [4.4, 'goal', .8], [4.5, 'cheer', .6], [9.2, 'sy-top', .7], [11.4, 'sy-top', 1], [11.6, 'goal', .8], [11.7, 'cheer', .6], [17, 'whistle', .7], [17.3, 'sy-zafer', .8], [17.4, 'sy-alkis', .8]],
  draw(t) { kit(true); const ph = t * 10;
    if (t < 4.2) { pitchShot(t, t * 480, { blur: 3 }); const who = t < 1.5 ? 'defne' : t < 2.9 ? 'zeynep' : 'elif';
      student('defne', who === 'defne' ? 560 : 300, 690, .62, RUN(ph), { expr: 'fierce', look: [1, 0] }); student('zeynep', who === 'zeynep' ? 640 : 860, 660, .56, RUN(ph + 1.5), { expr: 'fierce', look: [1, 0] }); student('elif', who === 'elif' ? 600 : 1050, 640, .5, RUN(ph + 3), { expr: 'fierce', look: [1, 0] });
      player('kenan', 1150 - t * 40, 620, .45, RUN(ph + 2, .6), { dir: -1, num: '9', look: [-.6, 0] });
      const bx = who === 'defne' ? 660 : who === 'zeynep' ? 740 : 700; ball(bx, 690, 22, t * 14, { shadowY: 12 }); turf(t, 640, 700, ph); speedLines(t, 'rgba(255,255,255,.3)', 24, 'h', .5); girlsBug(t, '0 - 0'); }
    else if (t < 5.4) { const hit = Math.max(0, Math.sin(k01(t, 4.2, 5.2) * Math.PI * 2) * (1 - k01(t, 4.2, 5.4))); netView(t, hit, 760, 260); animeTitle('GOL!', 640, 560, 110, '#facc15', k01(t, 4.3, 4.5), { pop: true, glow: '#f97316' }); }
    else if (t < 8.4) { pitchShot(t, 2000, { blur: 6 }); focusLines(t, 640, 300, 'rgba(255,255,255,.15)', 1, 40); player('aras', 640, 840, 1.1, { ...STAND, la: [1.9, 1.8], ra: [-1.9, 1.8] }, { num: '10', expr: 'shock', look: [0, -.2] }); animeTitle('NASIL?!', 640, 140, 60, '#f87171', k01(t, 5.6, 5.9), { pop: true }); }
    else if (t < 11.4) { pitchShot(t, 2400 + (t - 8.4) * 500, { blur: 3 }); student('zeynep', 600, 700, .68, RUN(ph), { expr: 'fierce', look: [1, 0] }); player('aras', 300, 660, .5, RUN(ph + 1, .6), { num: '10', look: [1, 0], expr: 'angry' }); ball(720, 700, 24, t * 16, { shadowY: 12 }); turf(t, 680, 710, ph); speedLines(t, 'rgba(255,255,255,.35)', 26, 'h', .6); girlsBug(t, '1 - 0'); if (t > 10.9) impactFrame(t, 11.2, .15); }
    else if (t < 12.6) { const hit = Math.max(0, Math.sin(k01(t, 11.4, 12.4) * Math.PI * 2) * (1 - k01(t, 11.4, 12.6))); netView(t, hit, 520, 220); animeTitle('GOL!', 640, 560, 110, '#facc15', k01(t, 11.5, 11.7), { pop: true, glow: '#f97316' }); }
    else if (t < 16.8) { pitchShot(t, 3000, { blur: 6 }); player('kenan', 480, 830, 1.0, { ...STAND, lean: .25, la: [.6, 1.4], ra: [-.6, 1.4] }, { num: '9', expr: 'calm', look: [.4, .2] }); player('aras', 860, 840, 1.0, { ...STAND, lean: .3, la: [.6, 1.4], ra: [-.6, 1.4] }, { dir: -1, num: '10', expr: 'calm', look: [-.4, .2] }); girlsBug(t, '3 - 1'); }
    else { pitchShot(t, 3200, { blur: 5 }); LITE = true; try { for (const [k, x] of [['elif', 360], ['zeynep', 640], ['defne', 920]]) student(k, x, 700 - Math.abs(Math.sin(t * 8 + x)) * 40, .6, { ...STAND, la: [2.2, .6], ra: [-2.2, .6] }, { expr: 'happy', air: true }); } finally { LITE = false; } bigScore(t, 17.1, 4, 1); confetti(t, 17.2, 640, 120, 160); }
    kit(false); fade(1 - k01(t, 0, .3)); vignette(.15); caption('tv'); } };
S.s3 = { d: 40.5, sfx: [[0, 'sy-fon-dusunme', .3], [.6, 'pop'], [5.6, 'sy-kalem', .4], [9.5, 'buzz', .6], [12.5, 'pop'], [14.1, 'pop'], [15.7, 'pop'], [20.5, 'ding', .6], [25.6, 'pop'], [32, 'pop']],
  draw(t) {
    if (t < 5.3) { board(t, [['3 + 2 × 4 = ?', .8, '#facc15']], { size: 84, who: 'aras' }); bust('kaan', 1080, 800, 1.0, { arms: 'thumb', expr: 'happy' }); }
    else if (t < 9.4) { board(t, [['3 + 2 × 4', 0], ['3 + 2 = 5', 5.8, '#fca5a5'], ['5 × 4 = 20 ?', 7.2, '#fca5a5']], { who: 'ali' }); student('ali', 1060, 705, .6, { ...STAND, la: [1.6, .2] }, { expr: 'happy', look: [-.6, -.2], dir: -1 }); }
    else if (t < 12.2) { board(t, [['3 + 2 × 4', 0], ['3 + 2 = 5', 0, '#fca5a5'], ['5 × 4 = 20', 0, '#fca5a5']], { who: 'mete' }); stampX(t, 9.6, 640, 240); student('mete', 200, 705, .6, { ...STAND, ra: [1.6, .2] }, { expr: 'shout', look: [.6, -.2] }); animeTitle('ÖNCE ÇARPMA!', 640, 560, 56, '#facc15', k01(t, 10, 10.3), { pop: true }); }
    else if (t < 19.3) { classroom(t, { boardText: ' ' }); deskRow(t, ROW2.map(([k, x]) => [k, x])); ladder(t, 12.5); bust('nibiru', 1080, 790, 1.0, { arms: 'point', look: [-.6, -.2], expr: 'happy' }); }
    else if (t < 25.3) { board(t, [['3 + 2 × 4', 0], ['= 3 + 8', 20.5, '#facc15'], ['= 11', 22.5, '#a3e635']], { size: 64, who: 'elif' }); student('elif', 200, 705, .6, { ...STAND, ra: [1.6, .2] }, { expr: talking() ? 'shout' : 'happy', look: [.6, -.2] }); if (t > 22.5) stamp(t, 22.7, 900, 330, 'DOĞRU!', '#16a34a'); }
    else if (t < 31.7) { board(t, [['(3 + 2) × 4 = ?', 26, '#22d3ee']], { size: 80, who: 'can' }); student('can', 1060, 705, .6, { ...STAND, la: [1.6, .2] }, { expr: 'calm', look: [-.6, -.2], dir: -1 }); if (t > 28.5) bannerQ(t, 28.6, 'Parantez varsa önce parantez!', 640, 470); }
    else { board(t, [['12 − 6 ÷ 2 = ?', 32.4, '#22d3ee']], { size: 80, who: 'defne' }); student('defne', 200, 705, .6, { ...STAND, ra: [1.6, .2] }, { expr: 'happy', look: [.6, -.2] }); if (t > 36) bannerQ(t, 36.2, 'Hangisi önce?', 640, 470); }
    fade(1 - k01(t, 0, .3)); vignette(.2); caption('tv'); } };
S.s4 = { d: 25.5, sfx: [[0, 'crowd', .3], [.6, 'sy-alkis', .5], [10.3, 'sy-fon-rakip', .5], [10.4, 'whoosh'], [14, 'whoosh'], [19.5, 'sy-devam', 1.2]],
  draw(t) {
    if (t < 10.2 || (t > 13.9 && t < 19.4)) { pitchShot(t, 3200, { blur: 5 }); kit(true); student('zeynep', 420, 700, .62, { ...STAND, ra: [1.4, .4] }, { expr: 'happy', look: [.6, 0] }); student('defne', 250, 700, .58, STAND, { expr: 'happy', look: [.6, 0] }); kit(false);
      player('aras', 760, 705, .64, { ...STAND, la: [1.4, .4] }, { dir: -1, num: '10', expr: 'calm', look: [-.6, 0] }); player('kenan', 960, 710, .62, STAND, { dir: -1, num: '9', expr: 'happy', look: [-.6, 0] });
      if (t < 10.2) { const k = eBack(k01(t, .8, 1.2)); g.save(); g.translate(590, 520); g.scale(k, k); txt('🤝', 0, 0, 60, '#fff', F.disp); g.restore(); } }
    else if (t < 13.9) { mertBg(t); bust('mert', 640, 790, 1.05, { arms: 'thumb', expr: 'happy' }); animeTitle('VAY VAY VAY!', 640, 130, 56, '#7dd3fc', k01(t, 10.6, 10.9), { pop: true }); }
    else { classroom(t, { dark: true, boardText: ' ' }); g.fillStyle = 'rgba(4,6,18,.7)'; g.fillRect(0, 0, W, H); const k2 = eBack(k01(t, 19.6, 20.1)); g.save(); g.translate(640, 300); g.scale(k2, k2); txt('DEVAM EDECEK…', 0, 0, 96, '#ffd166', F.disp, 'center', 1, { glow: '#ffb020', stroke: '#0e0c18', sw: 12, ls: 4 }); g.restore(); txt('Gelecek bölüm: Yerli Malı Haftası', 640, 420, 34, '#ffffff', F.heavy, 'center', eOut(k01(t, 20.3, 20.8))); fade(k01(t, 25, 25.5)); }
    fade(1 - k01(t, 0, .3)); vignette(.15); caption('tv'); } };
