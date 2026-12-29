// ===== 6. sınıf matematik ortak sahne kiti (ANUNEX) =====
for (const k of Object.keys(S)) delete S[k];
WHO.O = ['Leyla Öğretmen', '#5eead4']; WHO.B = ['Bulut', '#ffd166']; WHO.M = ['Kenan', '#93c5fd']; WHO.N = ['Nibiru Hoca', '#4dd4e6']; WHO.L = ['Elif', '#f9a8d4'];
WHOKEY.leyla = 'O'; WHOKEY.aras = 'B'; WHOKEY.kenan = 'M'; WHOKEY.nibiru = 'N'; WHOKEY.elif = 'L';
const IMG = {};
const platesReady = Promise.all((window.PLATES || []).map((n) => new Promise((ok, no) => { const im = new Image(); im.onload = () => { IMG[n] = im; ok(); }; im.onerror = () => no(new Error('yok ' + n)); im.src = 'plates/' + n + '.jpg'; })));
function plate(n, z = 1, fx = 640, fy = 360) { g.save(); g.translate(fx, fy); g.scale(z, z); g.translate(-fx, -fy); g.drawImage(IMG[n], 0, 0, W, H); }
function endPlate() { g.restore(); }
function plateOnly(n, z = 1, fx = 640, fy = 360) { plate(n, z, fx, fy); endPlate(); }
const who = () => window.CAP && window.CAP.who;
const BOARD = { x: 592, y: 146, w: 486, h: 191 }, BX = BOARD.x + BOARD.w / 2;
const NOTE = { bilim: [790, 226, 70], satranc: [883, 188, 74], muzik: [983, 178, 78], ana: [895, 292, 120], spor: [1027, 268, 74], resim: [787, 313, 58], uyku: [789, 390, 60], n8: [866, 401, 60], n9: [946, 403, 64], n10: [1026, 389, 70] };
function noteText(key, name, num, a = 1, hi = 0, numSize = 28) { if (a <= 0) return; const [x, y, w] = NOTE[key]; g.save(); g.globalAlpha = a;
  if (hi > 0) { g.strokeStyle = `rgba(239,68,68,${hi})`; g.lineWidth = 4; g.beginPath(); g.ellipse(x, y, w * .72, w * .78, 0, 0, 7); g.stroke(); }
  if (name) txt(name, x, num !== '' ? y - 14 : y, Math.min(15, w * 1.2 / (name.length * .62)), '#1e293b', F.heavy, 'center', 1, { ls: 1 }); if (num !== '') txt(String(num), x, name ? y + 14 : y, numSize, '#b91c1c', F.disp); g.restore(); }
function shadowUnder(x, y, w) { g.save(); g.fillStyle = 'rgba(40,20,10,.22)'; g.beginPath(); g.ellipse(x, y, w, w * .18, 0, 0, 7); g.fill(); g.restore(); }
function kid(k, x, s, o = {}) { // konuşan karakter: ağız oynar, kollar ve baş hafif hareket eder
  const y = o.y || 712, talk = talking(WHOKEY[k]), T = window.TNOW || 0; shadowUnder(x, y, 54 * s / .6);
  const bob = talk ? Math.abs(Math.sin(T * 7.5)) * 3 : Math.sin(T * 1.6 + x) * 1.2;
  student(k, x, y - bob, s, o.pose || STAND, { expr: o.expr || (talk ? 'happy' : undefined), dir: o.dir, look: o.look, air: o.air, talk, headTilt: talk ? Math.sin(T * 2.3) * .05 : 0 }); }
const POINT = { ...STAND, ra: [1.3, .3] }, POINTL = { ...STAND, la: [2.2, .3] }, CHEER = { ...STAND, la: [2.6, .3], ra: [2.6, .3] }, THINK = { ...STAND, ra: [2.5, 2.2] }, UPR = { ...STAND, ra: [2.3, .4] };
// standart dizilişler: 'sinif' (öğretmen solda, çocuklar sağda), 'sol' (çocuklar solda, öğretmen sağda), 'saha'
function cast(t, lay = 'sinif', o = {}) { const w = who(); const E = o.expr || {};
  const p = (k, L) => w === WHOKEY[k] ? (o.cheer && o.cheer.includes(k) ? CHEER : L) : (o.pose && o.pose[k]) || STAND;
  if (lay === 'sinif') { kid('leyla', 240, .66, { pose: p('leyla', POINT), look: [1, -.2], expr: E.leyla });
    kid('elif', 820, .6, { dir: -1, pose: p('elif', POINTL), expr: E.elif, look: [-.3, -.5] }); kid('kenan', 960, .6, { dir: -1, pose: p('kenan', POINTL), expr: E.kenan, look: [-.3, -.5] }); kid('aras', 1100, .6, { dir: -1, pose: p('aras', POINTL), expr: E.aras, look: [-.3, -.5] }); }
  else if (lay === 'sol') { kid('kenan', 150, .6, { pose: p('kenan', UPR), look: [1, -.4], expr: E.kenan }); kid('aras', 290, .6, { pose: p('aras', UPR), look: [1, -.4], expr: E.aras }); kid('elif', 430, .6, { pose: p('elif', UPR), look: [1, -.4], expr: E.elif });
    if (!o.noLeyla) kid('leyla', 1190, .66, { dir: -1, pose: p('leyla', POINTL), look: [-1, -.2], expr: E.leyla }); }
  else if (lay === 'saha') { kid('leyla', 150, .5, { pose: p('leyla', POINT), look: [1, 0], expr: E.leyla }); kid('elif', 900, .46, { dir: -1, pose: p('elif', POINTL), expr: E.elif }); kid('kenan', 1030, .46, { dir: -1, pose: p('kenan', POINTL), expr: E.kenan }); kid('aras', 1170, .46, { dir: -1, pose: p('aras', POINTL), expr: E.aras, air: o.jump }); }
}
function nibiruCam(t) { facecam('nibiru', 1176, 120, 70, { name: 'NİBİRU', headset: true, talk: talking('N') }); }
function nibiruIfTalking(t) { if (who() === 'N') nibiruCam(t); }
function qCard(t, t0) { const k = eOut(k01(t, t0, t0 + .4)); if (k <= 0) return; g.save(); g.globalAlpha = k; g.fillStyle = 'rgba(77,212,230,.95)'; rr(W / 2 - 120, 22, 240, 44, 22); g.fill(); txt('DÜŞÜN · CEVAPLA', W / 2, 44, 22, '#06202a', F.heavy); g.restore(); }
function chip2(t, t0, x, y, s, col, size = 30) { const k = eBack(k01(t, t0, t0 + .35)); if (k <= 0) return; g.save(); g.translate(x, y); g.scale(k, k); const w = tw(s, size, F.disp) + 40; g.fillStyle = 'rgba(0,0,0,.25)'; rr(-w / 2 + 3, -size * .8 + 5, w, size * 1.6, 14); g.fill(); g.fillStyle = col; rr(-w / 2, -size * .8, w, size * 1.6, 14); g.fill(); txt(s, 0, 2, size, '#0b1020', F.disp); g.restore(); }
function optionsAt(t, t0, list, y, col, size, cx) { const n = list.length, gap = Math.min(300, (cx === 640 ? 860 : 680) / n); list.forEach((s, i) => chip2(t, t0 + i * .15, cx + (i - (n - 1) / 2) * gap, y, s, col, size)); }
function options(t, t0, list, y = 120, col = '#e0f2fe', size = 28) { const n = list.length, gap = Math.min(300, 1000 / n); list.forEach((s, i) => chip2(t, t0 + i * .15, 640 + (i - (n - 1) / 2) * gap, y, s, col, size)); }
const CH = (s, x, y, size, col = '#f8fafc', a = 1) => txt(s, x, y, size, col, F.disp, 'center', a);
function chalkLine(x1, y1, x2, y2, k, col = 'rgba(255,255,255,.85)') { if (k <= 0) return; g.save(); g.strokeStyle = col; g.lineWidth = 3.5; g.lineCap = 'round'; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x1 + (x2 - x1) * k, y1 + (y2 - y1) * k); g.stroke(); g.restore(); }
function boardCover(a) { if (a <= 0) return; g.save(); g.globalAlpha = a; g.fillStyle = 'rgba(15,40,30,.92)'; rr(BOARD.x + 8, BOARD.y + 8, BOARD.w - 16, BOARD.h - 16, 10); g.fill(); g.restore(); }
// büyük panel (dış mekân ve diğer arka planlarda tahta yerine)
function bigBoard(t, title, a = 1, y0 = 40, h = 430) { if (a <= 0) return; g.save(); g.globalAlpha = a; g.fillStyle = 'rgba(6,12,24,.45)'; g.fillRect(0, 0, W, H);
  g.fillStyle = '#8b5a2b'; rr(150, y0, 980, h, 20); g.fill(); const bg = g.createLinearGradient(0, y0, 0, y0 + h); bg.addColorStop(0, '#1f4d3a'); bg.addColorStop(1, '#16382b'); g.fillStyle = bg; rr(168, y0 + 18, 944, h - 36, 12); g.fill();
  if (title) txt(title, 640, y0 + 56, 32, '#fef9c3', F.heavy, 'center', 1, { ls: 2 }); g.restore(); }
function zzz(x, y, t, col = '#334155') { for (let i = 0; i < 3; i++) { const p = (t * .8 + i / 3) % 1; txt('z', x + p * 40, y - p * 60, 20 + p * 16, col, F.disp, 'center', (1 - p)); } }
function titleCard(t, line1, big, line2) { const k = eOut(k01(t, .2, .9)), out = 1 - k01(t, 3.6, 4.2); if (out <= 0) return; g.save(); g.globalAlpha = out; g.fillStyle = 'rgba(6,10,30,.5)'; g.fillRect(0, 0, W, H);
  txt(line1, W / 2, 240, 26, '#ffffff', F.heavy, 'center', k, { ls: 4 }); animeTitle(big, W / 2, 340, 78, '#ffd166', k01(t, .6, 1), { pop: true, rot: -.03 }); if (line2) txt(line2, W / 2, 430, 30, '#e0f2fe', F.med, 'center', k01(t, 1.2, 1.6)); g.restore(); }
function std(t, d) { fade(1 - k01(t, 0, .3)); if (d) fade(k01(t, d - .5, d)); vignette(.15); caption('tv'); }
// odak noktasını ekranın ortasına alarak yakınlaştır
function plateC(n, z, fx, fy) { fx = Math.max(640 / z, Math.min(W - 640 / z, fx)); fy = Math.max(360 / z, Math.min(H - 360 / z, fy)); g.save(); g.translate(640, 360); g.scale(z, z); g.translate(-fx, -fy); g.drawImage(IMG[n], 0, 0, W, H); g.restore(); }
function flash(t, t0, col = '255,255,255') { const k = k01(t, t0, t0 + .12) * (1 - k01(t, t0 + .12, t0 + .7)); if (k <= 0) return; g.save(); g.fillStyle = `rgba(${col},${k * .85})`; g.fillRect(0, 0, W, H); g.restore(); }
// ===== bildirimsel sahne kurucu =====
// mk('s2', { bg: ['sinif', 1.03, 836, 240] | fn, lay: 'sinif'|'sol'|'saha'|fn, items: [{ s: segIndex|[t0,t1], k: 'chip'|'q'|'a'|'panel'|'fn', ... }], title: [l1, big, l2] })
function segT(sid, s) { const S2 = SG[sid]; if (Array.isArray(s)) return s; const a = S2[s]; const next = S2[s + 1]; return [a[0], next ? next[0] - .1 : SG.d[sid]]; }
function mk(sid, o) {
  const items = (o.items || []).map((it) => ({ x: o.cx, ...it, T: segT(sid, it.s) }));
  const sfx = [...(o.sfx || [])];
  if (o.title) sfx.push([0, 'sy-whoosh', .5]);
  for (const it of items) { if (it.k === 'q') sfx.push([it.T[0] + .1, 'tick', .3]); else if (it.k === 'a') sfx.push([it.T[0] + .2, 'ding', .6]); else if (it.k === 'chip' && !it.silent) sfx.push([it.T[0] + .2, 'pop', .4]); else if (it.k === 'panel') sfx.push([it.T[0] + .1, 'chalk', .4]); }
  S[sid] = { d: SG.d[sid], sfx, draw(t) {
    if (typeof o.bg === 'function') o.bg(t); else { const [n, z = 1.03, fx = 640, fy = 360] = o.bg; plateOnly(n, z + (o.push ?? .03) * k01(t, 0, SG.d[sid]), fx, fy); }
    if (o.pre) o.pre(t);
    for (const it of items) { if (t < it.T[0] || t > (it.until ?? it.T[1])) continue; const t0 = it.T[0];
      if (it.k === 'chip') chip2(t, t0 + .1, it.x ?? 640, it.y ?? 110, it.text, it.col || '#ffd166', it.size || 30);
      else if (it.k === 'q') { qCard(t, t0); if (it.text) chip2(t, t0 + .3, it.x ?? 640, it.y ?? 110, it.text, '#e0f2fe', it.size || 28); if (it.opts) optionsAt(t, t0 + .7, it.opts, it.oy ?? (it.text ? 190 : 120), '#fde68a', it.osize || 28, it.x ?? 640); }
      else if (it.k === 'a') chip2(t, t0 + .2, it.x ?? 640, it.y ?? 110, it.text, '#4ade80', it.size || 30);
      else if (it.k === 'panel') { bigBoard(t, it.title, k01(t, t0, t0 + .3), it.py ?? 40, it.ph ?? 400); (it.lines || []).forEach((ln, i) => txt(ln, 640, (it.py ?? 40) + 120 + i * (it.lh || 62), it.ls || 38, i === (it.hi ?? -1) ? '#facc15' : '#fff', F.disp, 'center', k01(t, t0 + .4 + i * (it.stag ?? .6), t0 + .7 + i * (it.stag ?? .6)))); }
      else if (it.k === 'fn') it.fn(t, t0, it.T[1]); }
    if (typeof o.lay === 'function') o.lay(t); else cast(t, o.lay || 'sinif', o.cast || {});
    if (o.post) o.post(t);
    nibiruIfTalking(t); if (o.title) titleCard(t, ...o.title); std(t, o.last ? SG.d[sid] : 0); } };
}
// geometri yardımcıları
function arcAngle(x, y, r, a0, a1, col, lw = 5) { g.save(); g.strokeStyle = col; g.lineWidth = lw; g.beginPath(); g.arc(x, y, r, a0, a1); g.stroke(); g.restore(); }
function glowLine(x1, y1, x2, y2, col, w = 6, k = 1) { if (k <= 0) return; g.save(); g.strokeStyle = col; g.lineWidth = w; g.shadowColor = col; g.shadowBlur = 18; g.lineCap = 'round'; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x1 + (x2 - x1) * k, y1 + (y2 - y1) * k); g.stroke(); g.restore(); }
function darkPanel(x, y, w, h, a = .82) { g.save(); g.fillStyle = `rgba(6,12,28,${a})`; rr(x, y, w, h, 18); g.fill(); g.restore(); }
// iki paralel doğru + kesen (açı çizimi). marks: [{at:'top'|'bot', q:0..3, col, label}] q: 0 sağ üst,1 sol üst,2 sol alt,3 sağ alt
function parallels(t, t0, marks = [], cx = 800, col = '#ef4444') { // kesen yatayla 70° yapar
  const k = k01(t, t0, t0 + .6); darkPanel(cx - 320, 60, 640, 300); const yT = 140, yB = 280, tn = Math.tan(70 * Math.PI / 180);
  glowLine(cx - 290, yT, cx + 290, yT, col, 6, k); glowLine(cx - 290, yB, cx + 290, yB, col, 6, k);
  const xT = cx + 30, xB = xT - (yB - yT) / tn; glowLine(xT + 60 / tn, yT - 60, xB - 60 / tn, yB + 60, '#22d3ee', 6, k01(t, t0 + .4, t0 + 1));
  const up = -70 * Math.PI / 180, SEC = [[up, 0], [-Math.PI, up], [Math.PI - 70 * Math.PI / 180, Math.PI], [0, Math.PI - 70 * Math.PI / 180]];
  for (const m of marks) { const [x, y] = m.at === 'top' ? [xT, yT] : [xB, yB]; const [s0, s1] = SEC[m.q];
    g.save(); g.fillStyle = m.col + '66'; g.beginPath(); g.moveTo(x, y); g.arc(x, y, 34, s0, s1); g.closePath(); g.fill(); g.strokeStyle = m.col; g.lineWidth = 3; g.beginPath(); g.arc(x, y, 34, s0, s1); g.stroke(); g.restore();
    if (m.label) { const mid = (s0 + s1) / 2; txt(m.label, x + Math.cos(mid) * 62, y + Math.sin(mid) * 58, 22, '#fff', F.disp); } } }
