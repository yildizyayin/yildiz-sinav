// ===================== 6. sınıf matematik · MAT.6.1.3 · Kulüp Seçimi =====================
// Arka planlar: sahibin ChatGPT ile ürettiği sınıf ve koridor (yazısız); yazılar ve sayılar bizim.
for (const k of Object.keys(S)) delete S[k];
WHO.O = ['Leyla Öğretmen', '#5eead4']; WHO.B = ['Bulut', '#ffd166']; WHO.M = ['Kenan', '#93c5fd']; WHO.N = ['Nibiru Hoca', '#4dd4e6']; WHO.L = ['Elif', '#f9a8d4'];
WHOKEY.leyla = 'O'; WHOKEY.aras = 'B'; WHOKEY.kenan = 'M'; WHOKEY.nibiru = 'N'; WHOKEY.elif = 'L';
const IMG = {}; const platesReady = Promise.all(['sinif', 'koridor'].map((n) => new Promise((ok, no) => { const im = new Image(); im.onload = () => { IMG[n] = im; ok(); }; im.onerror = () => no(new Error(n)); im.src = 'plates/' + n + '.jpg'; })));
// kamera: hafif yaklaşma (odak noktası etrafında)
let CAM = { z: 1, fx: 640, fy: 360 };
function plate(n, z = 1, fx = 640, fy = 360) { CAM = { z, fx, fy }; g.save(); g.translate(fx, fy); g.scale(z, z); g.translate(-fx, -fy); g.drawImage(IMG[n], 0, 0, W, H); }
function endPlate() { g.restore(); }
const who = () => window.CAP && window.CAP.who;
const BOARD = { x: 592, y: 146, w: 486, h: 191 }, BX = BOARD.x + BOARD.w / 2;
// pano kâğıtlarının merkezleri (1280×720 karede)
const NOTE = { bilim: [790, 226, 70], satranc: [883, 188, 74], muzik: [983, 178, 78], ana: [895, 292, 120], spor: [1027, 268, 74], resim: [787, 313, 58], uyku: [789, 390, 60] };
function noteText(key, name, num, a = 1, hi = 0) { if (a <= 0) return; const [x, y, w] = NOTE[key]; g.save(); g.globalAlpha = a;
  if (hi > 0) { g.strokeStyle = `rgba(239,68,68,${hi})`; g.lineWidth = 4; g.beginPath(); g.ellipse(x, y, w * .72, w * .78, 0, 0, 7); g.stroke(); }
  txt(name, x, y - 14, Math.min(15, w * .2), '#1e293b', F.heavy, 'center', 1, { ls: 1 }); if (num !== '') txt(String(num), x, y + 14, 28, '#b91c1c', F.disp); g.restore(); }
function shadowUnder(x, y, w) { g.save(); g.fillStyle = 'rgba(60,30,10,.22)'; g.beginPath(); g.ellipse(x, y, w, w * .18, 0, 0, 7); g.fill(); g.restore(); }
function kid(k, x, s, o = {}) { const tk = talking(WHOKEY[k]), T = window.TNOW || 0; shadowUnder(x, 712, 54 * s / .6); student(k, x, 712 - (tk ? Math.abs(Math.sin(T * 7.5)) * 3 : 0), s, o.pose || STAND, { expr: o.expr || (tk ? 'happy' : undefined), dir: o.dir, look: o.look, talk: tk, headTilt: tk ? Math.sin(T * 2.3) * .05 : 0 }); }
const POINT = { ...STAND, ra: [1.3, .3] }, POINTL = { ...STAND, la: [2.2, .3] }, CHEER = { ...STAND, la: [2.6, .3], ra: [2.6, .3] }, THINK = { ...STAND, ra: [2.5, 2.2] };
function castSinif(t, o = {}) { const w = who();
  kid('leyla', 240, .66, { pose: w === 'O' ? POINT : STAND, look: [1, -.2] });
  kid('elif', 820, .6, { dir: -1, pose: w === 'L' ? (o.elifCheer ? CHEER : POINTL) : STAND, expr: o.elif, look: [-.3, -.5] });
  kid('kenan', 960, .6, { dir: -1, pose: w === 'M' ? POINTL : STAND, expr: o.kenan, look: [-.3, -.5] });
  kid('aras', 1100, .6, { dir: -1, pose: w === 'B' ? (o.bulut === 'think' ? THINK : POINTL) : STAND, expr: o.bulutE, look: [-.3, -.5] }); }
function castKoridor(t, o = {}) { const w = who();
  kid('kenan', 150, .6, { pose: w === 'M' ? { ...STAND, ra: [2.3, .4] } : STAND, look: [1, -.4], expr: o.kenan });
  kid('aras', 290, .6, { pose: w === 'B' ? { ...STAND, ra: [2.3, .4] } : STAND, look: [1, -.4], expr: o.bulutE });
  kid('elif', 430, .6, { pose: w === 'L' ? { ...STAND, ra: [2.3, .4] } : STAND, look: [1, -.4], expr: o.elif });
  kid('leyla', 1190, .66, { dir: -1, pose: w === 'O' ? { ...STAND, la: [2.2, .3] } : STAND, look: [-1, -.2] }); }
function nibiruCam(t) { facecam('nibiru', 1176, 120, 70, { name: 'NİBİRU', headset: true, talk: talking('N') }); }
function qCard(t, t0) { const k = eOut(k01(t, t0, t0 + .4)); if (k <= 0) return; g.save(); g.globalAlpha = k; g.fillStyle = 'rgba(77,212,230,.95)'; rr(W / 2 - 120, 22, 240, 44, 22); g.fill(); txt('DÜŞÜN · CEVAPLA', W / 2, 44, 22, '#06202a', F.heavy); g.restore(); }
function chip2(t, t0, x, y, s, col, size = 30) { const k = eBack(k01(t, t0, t0 + .35)); if (k <= 0) return; g.save(); g.translate(x, y); g.scale(k, k); const w = tw(s, size, F.disp) + 40; g.fillStyle = 'rgba(0,0,0,.25)'; rr(-w / 2 + 3, -size * .8 + 5, w, size * 1.6, 14); g.fill(); g.fillStyle = col; rr(-w / 2, -size * .8, w, size * 1.6, 14); g.fill(); txt(s, 0, 2, size, '#0b1020', F.disp); g.restore(); }
// tahtaya tebeşir
const CH = (s, x, y, size, col = '#f8fafc', a = 1) => txt(s, x, y, size, col, F.disp, 'center', a);
function chalkLine(x1, y1, x2, y2, k) { if (k <= 0) return; g.save(); g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 3.5; g.lineCap = 'round'; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x1 + (x2 - x1) * k, y1 + (y2 - y1) * k); g.stroke(); g.restore(); }
function dotGroups(cx, cy, groups, per, extra, a) { // tahtada nokta grupları; artan kırmızı
  if (a <= 0) return; g.save(); g.globalAlpha = a; const gw = per * 11 + 10, total = groups * gw + (extra ? 26 : 0); let x = cx - total / 2;
  for (let i = 0; i < groups; i++) { g.strokeStyle = 'rgba(253,224,71,.8)'; g.lineWidth = 2; rr(x, cy - 12, gw - 6, 24, 8); g.stroke(); for (let j = 0; j < per; j++) { g.fillStyle = '#fff'; g.beginPath(); g.arc(x + 8 + j * 11, cy, 4, 0, 7); g.fill(); } x += gw; }
  for (let e = 0; e < extra; e++) { g.fillStyle = '#ef4444'; g.beginPath(); g.arc(x + 10, cy, 6, 0, 7); g.fill(); } g.restore(); }

S.s1 = { d: SG.d.s1, sfx: [[0, 'sy-whoosh', .5], [4.8, 'pop', .6], [5.6, 'pop', .6], [10.2, 'ding', .4]],
  draw(t) {
    plate('koridor', 1 + .06 * k01(t, 0, 18), 900, 300);
    noteText('ana', 'KULÜPLER', '', k01(t, .3, .8));
    noteText('bilim', 'BİLİM', 12, k01(t, 4.8, 5.1), t > 4.8 && t < 9.6 ? .8 : 0); noteText('satranc', 'SATRANÇ', 13, k01(t, 5.6, 5.9), t > 5.6 && t < 9.6 ? .8 : 0);
    noteText('muzik', 'MÜZİK', 9, k01(t, 6.2, 6.5)); noteText('resim', 'RESİM', 15, k01(t, 6.5, 6.8)); noteText('spor', 'SPOR', 11, k01(t, 6.8, 7.1));
    endPlate(); castKoridor(t);
    if (t > 10.1) { chip2(t, 10.6, 640, 90, 'EŞİT TAKIMLAR', '#ffd166', 28); chip2(t, 12.4, 640, 150, 'EN AZ 2 TAKIM · TAKIMDA EN AZ 2 KİŞİ', '#fde68a', 22); }
    if (t < 4.2) { nibiruCam(t); chip('Eylülün son haftası · Kulüpler kuruluyor', '#ffd166', win(t, .4, 4.2)); }
    fade(1 - k01(t, 0, .4)); vignette(.15); caption('tv');
  } };

S.s2 = { d: SG.d.s2, sfx: [[0.7, 'chalk', .5], [2.4, 'pop', .4], [3.9, 'pop', .4], [5.4, 'pop', .4], [6.9, 'pop', .4], [9.0, 'ding', .5], [16.0, 'chalk', .5], [18.4, 'buzz', .3], [21.0, 'buzz', .3], [23.4, 'buzz', .3], [24.6, 'sparkle', .6], [28.5, 'ding', .5], [35.5, 'tick', .3], [40.2, 'ding', .6]],
  draw(t) {
    plate('sinif', 1.02 + .03 * Math.sin(t * .1), 836, 240);
    const bx = BX, y0 = BOARD.y;
    if (t < 15.4) { CH('12 KİŞİ', bx, y0 + 26, 30, '#fde047');
      [['2 × 6', 6, 2], ['3 × 4', 4, 3], ['4 × 3', 3, 4], ['6 × 2', 2, 6]].forEach(([s, gN, per], i) => { const a = k01(t, 1.2 + i * 1.5, 1.6 + i * 1.5); CH(s, BOARD.x + 70, y0 + 66 + i * 36, 22, '#fff', a); dotGroups(bx + 60, y0 + 66 + i * 36, gN, per, 0, a); });
      if (t > 8.4) { g.save(); g.globalAlpha = k01(t, 8.5, 8.9); g.fillStyle = 'rgba(15,40,30,.85)'; rr(BOARD.x + 30, y0 + 40, BOARD.w - 60, 140, 12); g.fill(); g.restore();
        CH('12\'nin bölenleri', bx, y0 + 70, 24, '#fde047', k01(t, 8.6, 9)); CH('1 · 2 · 3 · 4 · 6 · 12', bx, y0 + 110, 34, '#fff', k01(t, 9.2, 9.6)); CH('BİLEŞİK SAYI', bx, y0 + 156, 30, '#4ade80', k01(t, 11.5, 11.9)); } }
    else if (t < 35.2) { CH('13 KİŞİ', bx, y0 + 26, 30, '#fde047');
      if (t < 24.3) { [[6, 2, 1, 16.4, 'İkişer'], [4, 3, 1, 19.0, 'Üçer'], [3, 4, 1, 21.4, 'Dörder']].forEach(([gN, per, ex, t0, s], i) => { const a = k01(t, t0, t0 + .4); CH(s, BOARD.x + 60, y0 + 70 + i * 40, 20, '#fff', a); dotGroups(bx + 50, y0 + 70 + i * 40, gN, per, ex, a); if (t > t0 + 1) CH('+1 artıyor', BOARD.x + BOARD.w - 70, y0 + 70 + i * 40, 18, '#fca5a5', k01(t, t0 + 1, t0 + 1.3)); }); }
      else { CH('13\'ün bölenleri', bx, y0 + 70, 24, '#fde047', k01(t, 24.4, 24.8)); CH('1 · 13', bx, y0 + 112, 44, '#fff', k01(t, 24.7, 25.1)); if (t > 28.1) CH('ASAL SAYI: tam 2 böleni var', bx, y0 + 160, 26, '#4ade80', k01(t, 28.4, 28.8)); } }
    else { CH('13', bx, y0 + 60, 70, '#fff');
      if (t < 39.9) { CH('ASAL MI?', bx, y0 + 140, 34, '#4dd4e6', k01(t, 35.5, 35.8)); }
      else { CH('1 · 13 → ASAL ✓', bx, y0 + 140, 34, '#4ade80', k01(t, 40.1, 40.4)); } }
    endPlate();
    if (t > 35.2 && t < 39.9) qCard(t, 35.4);
    if (t > 11.4 && t < 15.3) chip2(t, 11.6, 400, 100, 'BİLEŞİK', '#4ade80', 30);
    if (t > 28.1 && t < 35) chip2(t, 28.3, 400, 100, 'ASAL', '#facc15', 34);
    castSinif(t, { bulut: t > 15.7 && t < 24 ? 'think' : '', elifCheer: t > 40, elif: t > 24.4 && t < 27.6 ? 'wow' : undefined });
    if (who() === 'N') nibiruCam(t);
    fade(1 - k01(t, 0, .3)); vignette(.15); caption('tv');
  } };

S.s3 = { d: SG.d.s3, sfx: [[0.8, 'pop', .5], [2.4, 'pop', .5], [4.0, 'pop', .5], [7.0, 'tick', .3], [12.2, 'ding', .6]],
  draw(t) {
    plate('koridor', 1.05 + .04 * k01(t, 0, 18.6), 900, 260);
    noteText('ana', 'KULÜPLER', ''); noteText('bilim', 'BİLİM', 12, .5); noteText('satranc', 'SATRANÇ', 13, .5);
    noteText('muzik', 'MÜZİK', 9, 1, t > .8 && t < 2.4 ? .9 : 0); noteText('resim', 'RESİM', 15, 1, (t > 2.4 && t < 4) || t > 12.1 ? .9 : 0); noteText('spor', 'SPOR', 11, 1, t > 4 && t < 6 ? .9 : 0);
    endPlate();
    if (t > 6.8 && t < 12) { qCard(t, 6.9); ['11', '13', '15'].forEach((s, i) => chip2(t, 7.2 + i * .15, 470 + i * 170, 120, s, '#e0f2fe', 34)); }
    if (t > 12.1) { chip2(t, 12.4, 640, 110, '15 = 3 × 5  →  BİLEŞİK', '#4ade80', 28); }
    castKoridor(t, { kenan: t > 12 ? 'happy' : undefined }); if (who() === 'N') nibiruCam(t);
    fade(1 - k01(t, 0, .3)); vignette(.15); caption('tv');
  } };

S.s4 = { d: SG.d.s4, sfx: [[0.7, 'chalk', .5], [7.0, 'chalk', .4], [8.6, 'chalk', .4], [10.4, 'chalk', .4], [11.6, 'sparkle', .6], [13.4, 'tick', .3], [18.8, 'ding', .6]],
  draw(t) {
    plate('sinif', 1.03 + .05 * k01(t, 0, 23.8), 836, 240);
    const bx = BX, top = BOARD.y + 24, showTree = t < 13.2 || t > 18.5;
    CH('ÇARPAN AĞACI', BOARD.x + 90, top - 2, 18, '#fde047', k01(t, .6, 1));
    if (showTree) { const T = t > 18.5 ? 20 : t; const L1 = top + 58, L2 = top + 116;
      CH('12', bx, top + 8, 38, '#fff', k01(T, 1.0, 1.4));
      chalkLine(bx, top + 28, bx - 70, L1 - 18, k01(T, 7.0, 7.5)); chalkLine(bx, top + 28, bx + 70, L1 - 18, k01(T, 7.0, 7.5));
      CH('2', bx - 80, L1, 34, T > 11.6 ? '#fde047' : '#fff', k01(T, 7.5, 7.8)); CH('6', bx + 78, L1, 34, '#fff', k01(T, 7.5, 7.8));
      chalkLine(bx + 78, L1 + 18, bx + 30, L2 - 18, k01(T, 9.0, 9.5)); chalkLine(bx + 78, L1 + 18, bx + 126, L2 - 18, k01(T, 9.0, 9.5));
      CH('2', bx + 24, L2, 34, T > 11.6 ? '#fde047' : '#fff', k01(T, 9.5, 9.8)); CH('3', bx + 132, L2, 34, T > 11.6 ? '#fde047' : '#fff', k01(T, 9.5, 9.8));
      if (T > 11.6) for (const [x, y] of [[bx - 80, L1], [bx + 24, L2], [bx + 132, L2]]) { g.save(); g.strokeStyle = '#fde047'; g.lineWidth = 3; g.beginPath(); g.arc(x, y, 22, 0, 7 * k01(T, 11.6, 12.1)); g.stroke(); g.restore(); }
      if (t > 18.5) CH('12 = 2 × 2 × 3', bx - 120, top + 150, 26, '#fde047', k01(t, 19.4, 19.8)); }
    else { CH('12 = ? × ? × ?', bx, top + 80, 40, '#4dd4e6', k01(t, 13.3, 13.6)); }
    endPlate();
    if (t > 13.2 && t < 18.4) qCard(t, 13.3);
    if (t > 11.6 && t < 13.2) chip2(t, 11.8, 400, 100, 'DALLAR ASALDA BİTER', '#fde047', 24);
    castSinif(t, { elifCheer: false }); if (who() === 'N') nibiruCam(t);
    fade(1 - k01(t, 0, .3)); vignette(.15); caption('tv');
  } };

S.s5 = { d: SG.d.s5, sfx: [[0.6, 'pop', .6], [1.6, 'sy-miyav', .8], [9.2, 'tick', .3], [13.8, 'ding', .5], [21.2, 'sy-miyav', .7]],
  draw(t) {
    plate('koridor', 1.04 + .04 * k01(t, 0, 25.3), 780, 330);
    noteText('ana', 'KULÜPLER', ''); noteText('bilim', 'BİLİM', 12, .6); noteText('satranc', 'SATRANÇ', 13, .6); noteText('muzik', 'MÜZİK', 9, .6); noteText('resim', 'RESİM', 15, .6); noteText('spor', 'SPOR', 11, .6);
    const ua = eBack(k01(t, .6, 1.0)); if (ua > 0) { const [x, y] = NOTE.uyku; g.save(); g.translate(x, y); g.scale(ua, ua); g.translate(-x, -y); noteText('uyku', 'UYKU', 1, 1, t > 9 && t < 13.6 ? .9 : 0); txt('🐾', x, y + 36, 14, '#000', F.heavy); g.restore(); }
    endPlate();
    kuantum(640, 592, .5, t); if (t > 20.8) { for (let i = 0; i < 3; i++) { const p = (t * .8 + i / 3) % 1; txt('z', 670 + p * 40, 520 - p * 60, 20 + p * 16, '#334155', F.disp, 'center', (1 - p)); } }
    if (t > 9 && t < 13.6) { qCard(t, 9.1); chip2(t, 9.4, 640, 120, '1 → ASAL DEĞİL. NEDEN?', '#e0f2fe', 26); }
    if (t > 13.7 && t < 21) { chip2(t, 14.0, 640, 100, '1\'İN BÖLENİ: SADECE 1', '#fde68a', 26); chip2(t, 16.5, 640, 160, 'ASAL: TAM 2 FARKLI BÖLEN', '#4ade80', 24); }
    castKoridor(t, { kenan: t > 21 ? 'happy' : undefined, bulutE: t > 6.3 && t < 8.6 ? 'think' : undefined });
    if (who() === 'N') nibiruCam(t);
    fade(1 - k01(t, 0, .3)); fade(k01(t, 24.7, 25.3)); vignette(.15); caption('tv');
  } };
