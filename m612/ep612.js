// ===================== 6. sınıf matematik · MAT.6.1.2 · 1236 Kitap (İlköğretim Haftası) =====================
for (const k of Object.keys(S)) delete S[k];
WHO.O = ['Leyla Öğretmen', '#5eead4']; WHO.B = ['Bulut', '#ffd166']; WHO.M = ['Kenan', '#93c5fd']; WHO.N = ['Nibiru Hoca', '#4dd4e6']; WHO.L = ['Elif', '#f9a8d4'];
WHOKEY.leyla = 'O'; WHOKEY.aras = 'B'; WHOKEY.kenan = 'M'; WHOKEY.nibiru = 'N'; WHOKEY.elif = 'L';
const IMG = {}; const NEED = ['masa', 'alcak', 'ust'];
const platesReady = Promise.all(NEED.map((n) => new Promise((ok, no) => { const im = new Image(); im.onload = () => { IMG[n] = im; ok(); }; im.onerror = () => no(new Error('yok ' + n)); im.src = 'plates/' + n + '.jpg'; })));
function plate(n, z = 1, px = 0, py = 0) { const im = IMG[n]; const w = W * z, h = H * z; g.drawImage(im, (W - w) / 2 + px, (H - h) / 2 + py, w, h); }
const P2 = (p) => [p[0] * W, (1 - p[1]) * H];
const who = () => window.CAP && window.CAP.who;
function bigChip(t, t0, x, y, s, col, size = 40) { const k = eBack(k01(t, t0, t0 + .35)); if (k <= 0) return; g.save(); g.translate(x, y); g.scale(k, k); const w = tw(s, size, F.disp) + 50; g.fillStyle = 'rgba(0,0,0,.25)'; rr(-w / 2 + 4, -size * .8 + 6, w, size * 1.6, 16); g.fill(); g.fillStyle = col; rr(-w / 2, -size * .8, w, size * 1.6, 16); g.fill(); txt(s, 0, 2, size, '#0b1020', F.disp, 'center', 1, { ls: 2 }); g.restore(); }
function qCard(t, t0) { const k = eOut(k01(t, t0, t0 + .4)); if (k <= 0) return; g.save(); g.globalAlpha = k; g.translate(0, (1 - k) * -30); g.fillStyle = 'rgba(77,212,230,.95)'; rr(W / 2 - 120, 22, 240, 44, 22); g.fill(); txt('DÜŞÜN · CEVAPLA', W / 2, 44, 22, '#06202a', F.heavy); g.restore(); }
function nibiruCam(t) { facecam('nibiru', 1176, 120, 70, { name: 'NİBİRU', headset: true, talk: talking('N') }); }
function people(list) { for (const [k, x, s, o = {}] of list) student(k, x, 724, s * 1.06, o.pose || STAND, { expr: o.expr, dir: o.dir, look: o.look }); }
const POINT = { ...STAND, ra: [1.3, .3] }, POINTL = { ...STAND, la: [2.2, .3] }, CHEER = { ...STAND, la: [2.6, .3], ra: [2.6, .3] };
function cast(t, o = {}) { const w = who();
  people([['leyla', 140, .48, { pose: w === 'O' ? POINT : STAND, look: [1, 0], expr: o.leyla }],
          ['elif', 900, .44, { dir: -1, pose: w === 'L' ? (o.elifCheer ? CHEER : POINTL) : STAND, expr: o.elif }],
          ['kenan', 1030, .44, { dir: -1, pose: w === 'M' ? POINTL : STAND, expr: o.kenan }],
          ['aras', 1170, .44, { dir: -1, pose: w === 'B' ? (o.bulutCheer ? CHEER : POINTL) : STAND, expr: o.bulut }]]); }
// kara tahta (desen avı) — tebeşir yazısı
function chalkboard(t, title, a = 1) { if (a <= 0) return; g.save(); g.globalAlpha = a;
  g.fillStyle = 'rgba(6,12,24,.55)'; g.fillRect(0, 0, W, H);
  g.fillStyle = '#8b5a2b'; rr(150, 40, 980, 470, 20); g.fill(); const bg = g.createLinearGradient(0, 60, 0, 490); bg.addColorStop(0, '#1f4d3a'); bg.addColorStop(1, '#16382b'); g.fillStyle = bg; rr(168, 58, 944, 434, 12); g.fill();
  g.globalAlpha = a * .06; for (let i = 0; i < 40; i++) { g.fillStyle = '#fff'; g.fillRect(180 + rnd(i) * 900, 70 + rnd(i + 7) * 400, 40 + rnd(i + 3) * 120, 2); } g.globalAlpha = a;
  txt(title, 640, 98, 34, '#fef9c3', F.heavy, 'center', 1, { ls: 2 }); g.restore(); }
function chalkNum(t, t0, x, y, s, hi = [], col = '#facc15', size = 46) { // s: metin; hi: vurgulanacak karakter indeksleri
  const k = eOut(k01(t, t0, t0 + .3)); if (k <= 0) return; g.save(); g.globalAlpha = k; g.font = `${size}px ${F.disp}`; const total = g.measureText(s).width; let cx = x - total / 2;
  for (let i = 0; i < s.length; i++) { const ch = s[i], w = g.measureText(ch).width; const on = hi.includes(i) && t > t0 + .5;
    if (on) { g.fillStyle = rgba(col, .25); g.beginPath(); g.arc(cx + w / 2, y, size * .55, 0, 7); g.fill(); }
    txt(ch, cx + w / 2, y, size, on ? col : '#f8fafc', F.disp); cx += w; } g.restore(); }
function verdict(t, t0, x, y, ok) { const k = eBack(k01(t, t0, t0 + .3)); if (k <= 0) return; g.save(); g.translate(x, y); g.scale(k, k); g.fillStyle = ok ? '#22c55e' : '#ef4444'; g.beginPath(); g.arc(0, 0, 26, 0, 7); g.fill(); txt(ok ? '✓' : '✗', 0, 2, 32, '#fff', F.heavy); g.restore(); }
function bookCounter(t, t0, x, y) { const k = eOut(k01(t, t0, t0 + 2.2)); if (k <= 0) return; const v = Math.round(1236 * k); g.save(); g.fillStyle = 'rgba(255,255,255,.92)'; rr(x - 170, y - 60, 340, 120, 22); g.fill(); g.strokeStyle = '#f59e0b'; g.lineWidth = 5; g.stroke(); txt('📚', x - 110, y, 54, '#000', F.heavy); txt(String(v), x + 40, y - 4, 64, '#b45309', F.disp); txt('KİTAP', x + 40, y + 40, 20, '#92400e', F.heavy); g.restore(); }
function title(t) { const k = eOut(k01(t, .3, 1.1)), out = 1 - k01(t, 5.2, 5.9); if (out <= 0) return;
  g.save(); g.globalAlpha = out; g.fillStyle = 'rgba(6,10,30,.55)'; g.fillRect(0, 0, W, H);
  txt('6. SINIF MATEMATİK', W / 2, 230, 26, '#ffffff', F.heavy, 'center', k, { ls: 4 });
  animeTitle('1236 KİTAP', W / 2, 330, 90, '#ffd166', k01(t, .9, 1.3), { pop: true, rot: -.03 });
  txt('Bölünebilme Kuralları', W / 2, 430, 32, '#e0f2fe', F.med, 'center', k01(t, 1.8, 2.3)); g.restore(); }
function zzz(x, y, t) { for (let i = 0; i < 3; i++) { const p = (t * .8 + i / 3) % 1; txt('z', x + p * 40, y - p * 60, 22 + p * 18, '#e0f2fe', F.disp, 'center', (1 - p) * 1.2, { stroke: '#0f172a', sw: 4 }); } }

S.s1 = { d: SG.d.s1, sfx: [[0, 'sy-whoosh', .6], [1.0, 'sparkle', .7], [12.4, 'page', .7], [13.0, 'tick', .4], [24.0, 'sy-vurgu', .6], [32.8, 'sparkle', .7]],
  draw(t) {
    if (t < 12) plate('alcak', 1.04 + .05 * k01(t, 0, 12));
    else if (t < 19.6) plate('masa', 1.02 + .04 * k01(t, 12, 19.6));
    else plate('ust', 1.02);
    title(t);
    if (t > 6 && t < 12) { chip('İlköğretim Haftası · 21–25 Eylül', '#ffd166', win(t, 6.2, 11.8)); nibiruCam(t); }
    if (t > 12 && t < 19.6) { bookCounter(t, 12.6, 640, 140); cast(t); }
    if (t > 19.6) { cast(t, { elif: t > 29.5 && t < 32.2 ? 'wow' : undefined });
      if (t < 23.4) bigChip(t, 20.2, 640, 120, '1236 ÷ 10 SINIF ?', '#ffd166', 40);
      else if (t < 32.4) animeTitle('BÖLMEDEN!', 640, 140, 70, '#f97316', k01(t, 24, 24.3), { pop: true });
      else { chalkNum(t, 32.7, 640, 160, '1236', [0, 1, 2, 3], '#4dd4e6', 110); txt('🔍', 640 + Math.sin(t * 2) * 150, 250, 70, '#fff', F.heavy); nibiruCam(t); } }
    fade(1 - k01(t, 0, .4)); vignette(.2); caption('tv');
  } };

S.s2 = { d: SG.d.s2, sfx: [[0.6, 'chalk', .5], [6.4, 'ding', .5], [9.3, 'chalk', .5], [14.1, 'ding', .5], [17.0, 'chalk', .5], [23.3, 'tick', .3], [30.3, 'buzz', .4], [33.0, 'ding', .6]],
  draw(t) {
    plate('ust', 1.06);
    const sec = t < 9.0 ? 10 : t < 16.7 ? 5 : t < 23.0 ? 2 : 0;
    if (sec) { chalkboard(t, sec === 10 ? '10\'UN KATLARI' : sec === 5 ? '5\'İN KATLARI' : '2\'NİN KATLARI');
      const t0 = sec === 10 ? .6 : sec === 5 ? 9.3 : 17.0; const list = sec === 10 ? [10, 20, 30, 40, 50, 60, 70, 80] : sec === 5 ? [5, 10, 15, 20, 25, 30, 35, 40] : [2, 4, 6, 8, 10, 12, 14, 16];
      list.forEach((v, i) => { const s = String(v); chalkNum(t, t0 + i * .3, 260 + (i % 4) * 250, 200 + Math.floor(i / 4) * 110, s, [s.length - 1], sec === 10 ? '#facc15' : sec === 5 ? '#fb923c' : '#4ade80', 56); });
      const rule = sec === 10 ? 'Son basamak 0' : sec === 5 ? 'Son basamak 0 ya da 5' : 'Son basamak 0, 2, 4, 6, 8';
      if (t > t0 + 4) { g.save(); g.fillStyle = 'rgba(254,249,195,.95)'; rr(390, 410, 500, 60, 14); g.fill(); g.restore(); txt(rule, 640, 440, 28, '#1f2937', F.heavy, 'center', k01(t, t0 + 4, t0 + 4.3)); } }
    else { chalkboard(t, '1236 KİTAP · 10 SINIF'); chalkNum(t, 23.1, 640, 250, '1236', t > 30.2 ? [3] : [], t > 30.2 ? '#ef4444' : '#facc15', 130);
      if (t < 30.2) { qCard(t, 23.2); txt('?', 830, 250, 90, '#4dd4e6', F.disp, 'center', k01(t, 23.5, 23.8)); }
      else { verdict(t, 31.1, 520, 400, false); txt('10\'a', 520, 450, 26, '#fef9c3', F.heavy, 'center', k01(t, 31.1, 31.4)); verdict(t, 33.0, 760, 400, true); txt('2\'ye', 760, 450, 26, '#fef9c3', F.heavy, 'center', k01(t, 33.0, 33.3)); } }
    cast(t, { bulutCheer: t > 32.5 }); if (who() === 'N') nibiruCam(t);
    fade(1 - k01(t, 0, .3)); caption('tv');
  } };

S.s3 = { d: SG.d.s3, sfx: [[0.6, 'chalk', .5], [3.0, 'pop'], [6.0, 'pop'], [8.9, 'ding', .5], [15.1, 'tick', .3], [21.2, 'ding', .6]],
  draw(t) {
    plate('ust', 1.06);
    if (t < 14.8) { chalkboard(t, t < 8.8 ? 'RAKAMLARI TOPLA: 3\'ÜN KATLARI' : '9\'UN KATLARI');
      const rows = t < 8.8 ? [['12', '1 + 2 = 3', .8], ['27', '2 + 7 = 9', 3.2], ['111', '1 + 1 + 1 = 3', 5.6]] : [['18', '1 + 8 = 9', 9.0], ['45', '4 + 5 = 9', 10.4], ['99', '9 + 9 = 18', 11.8]];
      rows.forEach(([n, s, t0], i) => { chalkNum(t, t0, 380, 190 + i * 100, n, [], '#fff', 54); txt('→', 520, 190 + i * 100, 44, '#fef9c3', F.disp, 'center', k01(t, t0 + .4, t0 + .7)); chalkNum(t, t0 + .7, 760, 190 + i * 100, s, [s.length - 1, s.length - 2].filter((j) => /\d/.test(s[j])), '#facc15', 50); }); }
    else { chalkboard(t, '1236'); chalkNum(t, 15.0, 640, 200, '1 + 2 + 3 + 6', [], '#fff', 70); txt('=', 640, 290, 60, '#fef9c3', F.disp, 'center', k01(t, 15.4, 15.7));
      if (t < 21.1) { qCard(t, 15.1); txt('?', 640, 380, 90, '#4dd4e6', F.disp, 'center', k01(t, 15.6, 15.9)); }
      else { chalkNum(t, 21.2, 640, 380, '12', [0, 1], '#facc15', 96); verdict(t, 23.5, 500, 450, true); txt('3\'e', 500, 490, 24, '#fef9c3', F.heavy, 'center', k01(t, 23.5, 23.8)); verdict(t, 25.0, 780, 450, false); txt('9\'a', 780, 490, 24, '#fef9c3', F.heavy, 'center', k01(t, 25, 25.3)); } }
    cast(t, { elif: t > 8.8 && t < 14.5 ? 'wow' : undefined }); if (who() === 'N') nibiruCam(t);
    fade(1 - k01(t, 0, .3)); caption('tv');
  } };

S.s4 = { d: SG.d.s4, sfx: [[0.6, 'page', .6], [5.9, 'chalk', .5], [13.2, 'tick', .3], [19.5, 'ding', .6]],
  draw(t) {
    if (t < 5.6) { plate('masa', 1.04); bigChip(t, .8, 640, 120, '4\'ERLİ PAKET', '#ffd166', 44); const bx = PROJ.masa.boxes; bx.forEach((p, i) => { const [x, y] = P2(p); txt('4', x, y - 40, 34, '#b45309', F.disp, 'center', k01(t, 1.5 + i * .2, 1.8 + i * .2), { stroke: '#fff', sw: 6 }); }); cast(t); }
    else { plate('ust', 1.06); chalkboard(t, 'SON İKİ BASAMAK');
      chalkNum(t, 6.0, 420, 200, '524', [1, 2], '#facc15', 64); txt('24 = 4 × 6', 820, 200, 40, '#fef9c3', F.heavy, 'center', k01(t, 7.2, 7.6)); verdict(t, 7.8, 1020, 200, true);
      chalkNum(t, 8.6, 420, 300, '1300', [2, 3], '#facc15', 64); txt('00 → 4\'e bölünür', 820, 300, 34, '#fef9c3', F.heavy, 'center', k01(t, 9.6, 10)); verdict(t, 10.2, 1020, 300, true);
      if (t > 12.9) { chalkNum(t, 13.0, 640, 392, '1236', t > 19.4 ? [2, 3] : [], '#facc15', 84);
        if (t < 19.4) { qCard(t, 13.1); ['5', '9', '4', '10'].forEach((s, i) => { g.save(); g.globalAlpha = k01(t, 13.5 + i * .15, 13.8 + i * .15); g.fillStyle = '#e0f2fe'; rr(300 + i * 180, 450, 140, 40, 12); g.fill(); g.restore(); txt(s, 370 + i * 180, 470, 26, '#0c4a6e', F.heavy, 'center', k01(t, 13.5 + i * .15, 13.8 + i * .15)); }); }
        else { bigChip(t, 19.6, 640, 462, '36 = 9 × 4  →  4\'E BÖLÜNÜR', '#4ade80', 24); } }
      cast(t, { elifCheer: t > 19.4 }); if (who() === 'N') nibiruCam(t); }
    fade(1 - k01(t, 0, .3)); caption('tv');
  } };

S.s5 = { d: SG.d.s5, sfx: [[0.6, 'chalk', .5], [4.9, 'tick', .3], [11.5, 'sparkle', .7], [18.2, 'sy-alkis', .7], [23.0, 'sy-miyav', .8]],
  draw(t) {
    if (t < 18) { plate('ust', 1.06); chalkboard(t, '6 = 2 × 3');
      chalkNum(t, .8, 640, 190, '1236', [], '#fff', 90);
      if (t < 11.3) { if (t > 4.7) { qCard(t, 4.8); txt('6\'ya bölünür mü?', 640, 300, 40, '#4dd4e6', F.heavy, 'center', k01(t, 5, 5.3)); } }
      else { const rows = [['2', true], ['3', true], ['4', true], ['5', false], ['6', true], ['9', false], ['10', false]];
        rows.forEach(([d, ok], i) => { const x = 270 + i * 123, y = 330; const k = eBack(k01(t, 11.6 + i * .35, 11.9 + i * .35)); if (k <= 0) return; g.save(); g.translate(x, y); g.scale(k, k); g.fillStyle = d === '6' ? 'rgba(250,204,21,.25)' : 'rgba(255,255,255,.08)'; rr(-52, -60, 104, 150, 14); g.fill(); txt(d, 0, -20, 46, '#fef9c3', F.disp); g.restore(); verdict(t, 11.8 + i * .35, x, y + 50, ok); });
        bigChip(t, 14.8, 640, 470, '2 ✓ + 3 ✓  →  6 ✓', '#facc15', 30); }
      cast(t, { elifCheer: t > 11.4, bulut: t < 4.5 ? 'happy' : undefined }); if (who() === 'N') nibiruCam(t); }
    else { plate('masa', 1.03 + .03 * k01(t, 18, 27.3)); bookCounter(t, 18.1, 640, 120);
      if (t > 18.2 && t < 22.8) confetti(t, 18.2, 640, 60, 120);
      cast(t, { kenan: t > 22.8 ? 'wow' : undefined });
      if (t > 22.6) { const x = 600, y = 540; g.fillStyle = '#c8a47a'; rr(x - 70, y - 30, 140, 70, 8); g.fill(); g.fillStyle = '#a07c52'; rr(x - 70, y - 30, 140, 14, 6); g.fill(); kuantum(x, y - 14, .5, t); zzz(x + 40, y - 90, t); } }
    fade(1 - k01(t, 0, .3)); fade(k01(t, 26.7, 27.3)); vignette(.18); caption('tv');
  } };
