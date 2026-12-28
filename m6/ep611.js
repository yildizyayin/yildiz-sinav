// ===================== 6. sınıf matematik · MAT.6.1.1 Şenlik Sandalyeleri =====================
// Arka planlar ANUNEX'in Blender sahneleri (Poly Haven CC0 modeller/dokular); karakterler bizim kodla çizdiğimiz 6-A.
for (const k of Object.keys(S)) delete S[k];
WHO.O = ['Leyla Öğretmen', '#5eead4']; WHO.B = ['Bulut', '#ffd166']; WHO.M = ['Kenan', '#93c5fd']; WHO.N = ['Nibiru Hoca', '#4dd4e6'];
WHOKEY.leyla = 'O'; WHOKEY.aras = 'B'; WHOKEY.kenan = 'M'; WHOKEY.nibiru = 'N';
const IMG = {}; const NEED = ['genel_1x24', 'alcak_4x6', 'ust_5_end', ...['12', '23', '34', '45'].flatMap((p) => [...Array(10).keys()].map((k) => `ust_${p}_${String(k).padStart(2, '0')}`)), ...['k03', 'k06', 'k09', 'k12', 'b04', 'b08', 'b12', 'tum'].map((n) => 'pist_' + n)];
const platesReady = Promise.all(NEED.map((n) => new Promise((ok, no) => { const im = new Image(); im.onload = () => { IMG[n] = im; ok(); }; im.onerror = () => no(new Error('yok ' + n)); im.src = 'plates/' + n + '.jpg'; })));
function plate(n, z = 1, px = 0, py = 0) { const im = IMG[n]; const w = W * z, h = H * z; g.drawImage(im, (W - w) / 2 + px, (H - h) / 2 + py, w, h); }
// sandalye geçişi: t0'dan başlayıp dur saniyede a→b dizilişine akar
const LAYS = ['1', '2', '3', '4', '5'];
function ustAt(t, steps) { // steps: [[t0, 'ab']] sıralı; son durum adı döner
  let name = 'ust_12_00';
  for (const [t0, ab, dur = 1.1] of steps) { if (t < t0) break; const k = Math.min(1, (t - t0) / dur); if (k >= 1) { const nx = LAYS[LAYS.indexOf(ab[1]) ]; name = ab[1] === '5' ? 'ust_5_end' : `ust_${ab[1]}${String(+ab[1] + 1)}_00`; } else name = `ust_${ab}_${String(Math.min(9, Math.floor(k * 10))).padStart(2, '0')}`; }
  return name;
}
const PJ = PROJ; const P2 = (p) => [p[0] * W, (1 - p[1]) * H];
function chairPos(view, frame, i) { return P2(PJ[view][frame].chairs[i]); }
function panel(x, y, w, h, a = 1) { if (a <= 0) return; g.save(); g.globalAlpha = a; g.fillStyle = 'rgba(8,14,36,.82)'; rr(x, y, w, h, 18); g.fill(); g.strokeStyle = 'rgba(255,209,102,.8)'; g.lineWidth = 3; g.stroke(); g.restore(); }
function bigChip(t, t0, x, y, s, col, size = 40) { const k = eBack(k01(t, t0, t0 + .35)); if (k <= 0) return; g.save(); g.translate(x, y); g.scale(k, k); const w = tw(s, size, F.disp) + 50; g.fillStyle = 'rgba(0,0,0,.25)'; rr(-w / 2 + 4, -size * .8 + 6, w, size * 1.6, 16); g.fill(); g.fillStyle = col; rr(-w / 2, -size * .8, w, size * 1.6, 16); g.fill(); txt(s, 0, 2, size, '#0b1020', F.disp, 'center', 1, { ls: 2 }); g.restore(); }
function qCard(t, t0, s) { const k = eOut(k01(t, t0, t0 + .4)); if (k <= 0) return; g.save(); g.globalAlpha = k; g.translate(0, (1 - k) * -30); g.fillStyle = 'rgba(77,212,230,.95)'; rr(W / 2 - 120, 26, 240, 44, 22); g.fill(); txt('DÜŞÜN · CEVAPLA', W / 2, 48, 22, '#06202a', F.heavy); g.restore(); }
function nibiruCam(t) { facecam('nibiru', 1176, 120, 70, { name: 'NİBİRU', headset: true, talk: talking('N') }); }
function people(t, list) { // [key, x, scale, opts] — 6-A önde
  for (const [k, x, s, o = {}] of list) student(k, x, 724, s * 1.06, o.pose || STAND, { expr: o.expr, dir: o.dir, look: o.look });
}
function title(t) { // açılış
  const k = eOut(k01(t, .3, 1.1)), out = 1 - k01(t, 5.2, 5.9); if (out <= 0) return;
  g.save(); g.globalAlpha = out; g.fillStyle = 'rgba(6,10,30,.55)'; g.fillRect(0, 0, W, H);
  txt('ANUNEX TV', W / 2, 200 - (1 - k) * 30, 30, '#ffd166', F.heavy, 'center', k, { ls: 8 });
  txt('6. SINIF MATEMATİK', W / 2, 260, 26, '#ffffff', F.heavy, 'center', k01(t, .8, 1.3), { ls: 4 });
  animeTitle('ŞENLİK SANDALYELERİ', W / 2, 360, 76, '#ffd166', k01(t, 1.4, 1.8), { pop: true, rot: -.03 });
  txt('Çarpanlar ve Katlar', W / 2, 450, 30, '#e0f2fe', F.med, 'center', k01(t, 2.2, 2.7)); g.restore();
}
const PALE = (a) => { g.save(); g.globalAlpha = a; g.fillStyle = 'rgba(6,10,30,1)'; g.fillRect(0, 0, W, H); g.restore(); };

S.s1 = { d: SG.d.s1, sfx: [[0, 'jen-okul-full', .9], [1.5, 'sy-whoosh', .7], [22.6, 'pop'], [27.6, 'sy-kahkaha', .5]],
  draw(t) {
    if (t < 22.4) { const z = 1.06 + .1 * k01(t, 0, 22.4); plate('genel_1x24', z, -40 * k01(t, 0, 22.4), 10); }
    else { plate('ust_12_00', 1.02 + .02 * k01(t, 22.4, 31.9)); bigChip(t, 22.8, 640, 250, '1 SIRA × 24 SANDALYE', '#ffd166', 34); }
    title(t);
    if (t > 6 && t < 13) chip('Eylül · okulun ilk haftası', '#ffd166', win(t, 6.2, 12.8));
    if (t > 13.1 && t < 22.4) people(t, [['leyla', 230, .62, { pose: { ...STAND, ra: [1.3, .3] }, look: [1, 0] }]]);
    if (t > 13.3 && t < 22.4) bigChip(t, 15.5, 860, 160, '24 SANDALYE', '#ffd166', 46);
    if (t > 22.4) people(t, [['kenan', 170, .5, { pose: { ...STAND, ra: [2.4, .3] }, expr: t < 27 ? 'happy' : 'calm' }], ['aras', 1110, .5, { dir: -1, expr: t > 27 ? 'happy' : 'calm', pose: t > 27 ? { ...STAND, la: [1.9, 1.5], ra: [1.9, 1.5] } : STAND }]]);
    if (t > 27.3) txt('🔭', 1110, 300, 60, '#fff', F.heavy, 'center', k01(t, 27.3, 27.6));
    if (t > 6 && t < 13) nibiruCam(t);
    fade(1 - k01(t, 0, .4)); vignette(.25); caption('tv');
  } };

// s2: 1 sıra → 2×12 → 3×8 → 4×6
const S2STEPS = [[4.3, '12'], [7.1, '23'], [9.9, '34']];
S.s2 = { d: SG.d.s2, sfx: [[4.3, 'sy-whoosh', .6], [5.5, 'pop'], [7.1, 'sy-whoosh', .6], [8.3, 'pop'], [9.9, 'sy-whoosh', .6], [11.1, 'pop'], [14.5, 'chalk', .5], [26.1, 'sy-fon-dusunme', .3], [34.3, 'ding', .7]],
  draw(t) {
    const nm = ustAt(t, S2STEPS); plate(nm, 1.02);
    const lab = t > 11.1 ? '4 × 6 = 24' : t > 8.3 ? '3 × 8 = 24' : t > 5.5 ? '2 × 12 = 24' : '1 × 24 = 24';
    if (t < 13.7) bigChip(t, t > 11.1 ? 11.1 : t > 8.3 ? 8.3 : t > 5.5 ? 5.5 : .4, 640, 110, lab, '#ffd166', 44);
    // çarpanlar paneli
    if (t > 13.7 && t < 26) { panel(250, 40, 780, 150, k01(t, 13.7, 14.1)); txt('24\'ün ÇARPANLARI', 640, 78, 26, '#ffd166', F.heavy, 'center', k01(t, 13.8, 14.2), { ls: 3 });
      [1, 2, 3, 4, 6, 8, 12, 24].forEach((v, i) => { const k = eBack(k01(t, 15.6 + i * .55, 15.95 + i * .55)); if (k <= 0) return; g.save(); g.translate(330 + i * 88, 138); g.scale(k, k); g.fillStyle = '#ffd166'; g.beginPath(); g.arc(0, 0, 32, 0, 7); g.fill(); txt(String(v), 0, 2, 32, '#0b1020', F.disp); g.restore(); });
      if (t > 21.2) bigChip(t, 21.2, 640, 240, '24 ÷ çarpan → KALAN 0', '#5eead4', 30); }
    if (t > 26) { qCard(t, 26.1); bigChip(t, 26.6, 640, 150, '24 SANDALYE · 6 SIRA · HER SIRADA ?', '#4dd4e6', 34); }
    if (t > 34.2) bigChip(t, 34.4, 640, 250, '6 × 4 = 24', '#ffd166', 48);
    const who = window.CAP && window.CAP.who;
    people(t, [['leyla', 150, .5, { pose: { ...STAND, ra: [1.3, .3] }, look: [1, 0] }], ['kenan', 1010, .46, { dir: -1, pose: who === 'M' ? { ...STAND, la: [2.2, .3] } : STAND }], ['aras', 1170, .46, { dir: -1, pose: who === 'B' ? { ...STAND, la: [2.3, .4] } : STAND }]]);
    if (t > 26 && t < 32.2) nibiruCam(t);
    fade(1 - k01(t, 0, .3)); vignette(.2); caption('tv');
  } };

// s3: 4×6 → 5 sıra, 4 artan; çarpan çiftleri
S.s3 = { d: SG.d.s3, sfx: [[1.0, 'sy-whoosh', .6], [3.6, 'buzz', .5], [8.6, 'sy-fon-dusunme', .3], [20.8, 'chalk', .5]],
  draw(t) {
    const nm = t < 1 ? 'ust_45_00' : t < 2.2 ? `ust_45_0${Math.min(9, Math.floor((t - 1) / 1.2 * 10))}` : 'ust_5_end'; plate(nm, 1.02);
    if (t > 2.2 && t < 14) { const pts = [20, 21, 22, 23].map((i) => chairPos('ust', '5_end', i)); const cx = pts.reduce((a, p) => a + p[0], 0) / 4, cy = pts.reduce((a, p) => a + p[1], 0) / 4;
      const k = eBack(k01(t, 3.4, 3.8)); if (k > 0) { g.save(); g.strokeStyle = '#ef4444'; g.lineWidth = 7; g.setLineDash([14, 10]); g.beginPath(); g.ellipse(cx, cy + 10, 95 * k, 80 * k, 0, 0, 7); g.stroke(); g.restore(); bigChip(t, 3.8, cx, cy - 115, 'ARTAN: 4', '#ef4444', 32); }
      bigChip(t, 2.6, 520, 110, '5 × 4 = 20', '#ffd166', 44); }
    if (t > 8.6 && t < 14) { qCard(t, 8.6); }
    if (t > 14 && t < 20.4) bigChip(t, 14.4, 640, 110, '24 ÷ 5 → KALAN 4', '#ef4444', 44);
    if (t > 20.4) { panel(220, 40, 840, 210, k01(t, 20.4, 20.8)); txt('ÇARPANLAR ÇİFT ÇİFT GELİR', 640, 78, 26, '#ffd166', F.heavy, 'center', k01(t, 20.5, 20.9), { ls: 3 });
      [[1, 24], [2, 12], [3, 8], [4, 6]].forEach(([a, b], i) => { const k = eBack(k01(t, 21.4 + i * 1.1, 21.8 + i * 1.1)); if (k <= 0) return; g.save(); g.translate(330 + i * 207, 170); g.scale(k, k); g.fillStyle = '#ffd166'; rr(-85, -40, 170, 80, 16); g.fill(); txt(`${a} × ${b}`, 0, 2, 38, '#0b1020', F.disp); g.restore(); }); }
    const who = window.CAP && window.CAP.who;
    people(t, [['leyla', 150, .5, { pose: who === 'O' ? { ...STAND, ra: [1.3, .3] } : STAND, look: [1, 0] }], ['kenan', 1010, .46, { dir: -1, pose: who === 'M' ? { ...STAND, la: [2.2, .3] } : STAND }], ['aras', 1170, .46, { dir: -1, expr: t > 3.3 && t < 8 ? 'wow' : undefined, pose: who === 'B' ? { ...STAND, la: [2.3, .4], ra: [2.3, .4] } : STAND }]]);
    if (t > 8.6 && t < 11.8) nibiruCam(t);
    fade(1 - k01(t, 0, .3)); vignette(.2); caption('tv');
  } };

// s4: bayrak yarışı pisti — 3'ün ve 4'ün katları
const K = [[7.9, 'k03'], [8.5, 'k06'], [9.1, 'k09'], [9.7, 'k12'], [10.8, 'b04'], [11.8, 'b08'], [12.8, 'b12']];
S.s4 = { d: SG.d.s4, sfx: [[7.9, 'pop'], [8.5, 'pop'], [9.1, 'pop'], [9.7, 'pop'], [10.8, 'tick'], [11.8, 'tick'], [12.8, 'sparkle', .8], [16, 'chalk', .5], [23.5, 'sy-fon-dusunme', .3], [29.3, 'ding', .7]],
  draw(t) {
    let nm = 'pist_k03'; for (const [t0, n] of K) if (t >= t0) nm = 'pist_' + n; if (t >= 29.2) nm = 'pist_tum';
    plate(nm, 1.0);
    if (t < 7.6) { g.save(); g.globalAlpha = 1 - k01(t, 7.2, 7.6); plate('alcak_4x6', 1.04); g.restore(); bigChip(t, 1.2, 640, 110, 'KENAN: 3 ADIMDA BİR · BULUT: 4 ADIMDA BİR', '#ffd166', 28); }
    // adım numaraları
    if (t >= 7.6) { const st = PJ.pist.tum.steps; for (let s = 1; s <= 24; s++) { const [x, y] = P2(st[s]); const o3 = s % 3 === 0, o4 = s % 4 === 0;
        const shown3 = o3 && (t >= 29.2 || (s <= 12 && K.find(([t0, n]) => n === 'k' + String(s).padStart(2, '0') && t >= t0)));
        const shown4 = o4 && (t >= 29.2 || (s <= 12 && K.find(([t0, n]) => n === 'b' + String(s).padStart(2, '0') && t >= t0)));
        const col = shown3 && shown4 ? '#a855f7' : shown3 ? '#f97316' : shown4 ? '#3b82f6' : 'rgba(255,255,255,.75)';
        const hot = t >= 29.2 && s === 21;
        g.save(); g.fillStyle = col; g.beginPath(); g.arc(x, y + 34, hot ? 22 : 15, 0, 7); g.fill(); txt(String(s), x, y + 35, hot ? 22 : 16, shown3 || shown4 ? '#fff' : '#0b1020', F.heavy); g.restore(); } }
    if (t > 12.9 && t < 15.5) { const [x, y] = P2(PJ.pist.tum.steps[12]); bigChip(t, 12.9, x, y - 120, '12 İKİSİNDE DE!', '#a855f7', 30); }
    if (t > 15.9 && t < 23.4) { panel(200, 36, 880, 130, k01(t, 15.9, 16.3)); txt('3\'ÜN KATLARI', 640, 70, 24, '#f97316', F.heavy, 'center', k01(t, 16, 16.4), { ls: 3 });
      txt('3 · 6 · 9 · 12 · …', 640, 124, 46, '#ffffff', F.disp, 'center', k01(t, 16.6, 17.1), { ls: 4 });
      if (t > 19.4) bigChip(t, 19.6, 640, 220, 'KATLAR SONSUZ · ÇARPANLAR SINIRLI', '#5eead4', 28); }
    if (t > 23.4 && t < 29.2) { qCard(t, 23.5); bigChip(t, 24, 640, 150, 'KENAN\'IN 7. KONİSİ → KAÇINCI ADIM?', '#4dd4e6', 32); }
    if (t > 29.2) bigChip(t, 29.4, 640, 130, '7 × 3 = 21', '#f97316', 48);
    const who = window.CAP && window.CAP.who;
    people(t, [['leyla', 140, .44, { pose: who === 'O' ? { ...STAND, ra: [1.3, .3] } : STAND, look: [1, 0] }], ['kenan', 1030, .42, { dir: -1, pose: who === 'M' ? { ...STAND, la: [2.2, .3] } : STAND }], ['aras', 1180, .42, { dir: -1, expr: t > 12.8 && t < 15.4 ? 'wow' : undefined, pose: who === 'B' ? { ...STAND, la: [2.3, .4] } : STAND }]]);
    if (t > 23.4 && t < 27) nibiruCam(t);
    fade(1 - k01(t, 0, .3)); vignette(.2); caption('tv');
  } };

// s5: 36 sandalye düşünme sorusu ve kapanış
function miniGrid(x, y, r, c, extra, ok, k) { if (k <= 0) return; g.save(); g.translate(x, y); g.scale(k, k); g.fillStyle = 'rgba(8,14,36,.85)'; rr(-150, -120, 300, 250, 18); g.fill();
  const cs = Math.min(220 / c, 168 / (r + (extra ? 1.3 : 0))); for (let i = 0; i < r; i++) for (let j = 0; j < c; j++) { g.fillStyle = '#f1f5f9'; rr(-c * cs / 2 + j * cs + 2, -95 + i * cs + 2, cs - 4, cs - 4, 3); g.fill(); }
  for (let e = 0; e < extra; e++) { g.fillStyle = '#ef4444'; rr(-c * cs / 2 + e * cs + 2, -95 + r * cs + 8, cs - 4, cs - 4, 3); g.fill(); }
  txt(`${r} sıra × ${c}${extra ? ' + ' + extra : ''}`, 0, 92, 24, '#fff', F.heavy); txt(ok ? '✓' : '✗', 120, -95, 40, ok ? '#22c55e' : '#ef4444', F.heavy); g.restore(); }
S.s5 = { d: SG.d.s5, sfx: [[7.0, 'sy-fon-dusunme', .3], [12.9, 'pop'], [13.9, 'pop'], [14.9, 'buzz', .5], [20.0, 'sy-alkis', .8], [23.4, 'sy-miyav', .8], [24.2, 'sy-kahkaha', .5]],
  draw(t) {
    plate('alcak_4x6', 1.04 + .03 * k01(t, 0, 26.9));
    if (t < 12.6) bigChip(t, 1.0, 640, 110, '36 SANDALYE GELİRSE?', '#ffd166', 44);
    if (t > 7 && t < 12.6) qCard(t, 7);
    if (t > 12.6 && t < 20) { miniGrid(300, 300, 4, 9, 0, true, eBack(k01(t, 12.9, 13.3))); miniGrid(640, 300, 6, 6, 0, true, eBack(k01(t, 13.9, 14.3))); miniGrid(980, 300, 8, 4, 4, false, eBack(k01(t, 14.9, 15.3))); }
    if (t > 20) { confetti(t, 20, 640, 80, 140); }
    if (t > 23.3) { const [x, y] = chairPos('alcak', '4x6', 14); kuantum(x, y + 10, .42, t); }
    const who = window.CAP && window.CAP.who;
    people(t, [['leyla', 160, .5, { pose: t > 20 ? { ...STAND, la: [2.5, .3], ra: [2.5, .3] } : { ...STAND, ra: [1.3, .3] }, look: [1, 0] }], ['kenan', 1010, .46, { dir: -1, expr: t > 23.4 ? 'wow' : undefined, pose: who === 'M' ? { ...STAND, la: [2.2, .3] } : STAND }], ['aras', 1170, .46, { dir: -1, pose: who === 'B' ? { ...STAND, la: [2.3, .4] } : STAND }]]);
    if (t > 7 && t < 10.6) nibiruCam(t);
    fade(1 - k01(t, 0, .3)); fade(k01(t, 26.3, 26.9)); vignette(.2); caption('tv');
  } };
