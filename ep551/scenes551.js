// ================= MAT.5.5.1 — Büyük Derbi (Şampiyonluk Yolu) — Kartallar 4–2 Şimşekler =================
// Owner, 24 Dec 2026: 0–2'de Bulut ve Kenan girer; Kartal Kanadı, Yıldırım Pikesi, 90+2 Kartal Şutu (sinematik),
// Gökkuşağı Çalımı + Mert'in faulü + sarı kart + özür, 90+4 Kasırga Falsosu. Gerçek saha çizimi, güçlü tezahürat.
EP_TITLE = 'BÜYÜK DERBİ';
TEAM.simsek = { name: 'MAVİ ŞİMŞEKLER', short: 'ŞMŞ', c1: '#38bdf8', c2: '#e0f2fe' };
for (const k of ['d1', 'd2', 'd3', 'd4', 'd5']) KIT[k] = 'simsek';
KIT.ali = 'kartal'; KIT.mete = 'kartal'; KIT.can = 'kartal';

// ---------- the real pitch: 105 × 68 m, every marking, drawn through a broadcast camera ----------
// cam: { cx: pitch x at screen centre, zN: distance to near touchline (m), h: camera height (m), hy: horizon y, ny: near touchline y }
function dCam(cam) { const f = (cam.ny - cam.hy) * cam.zN / cam.h, zF = cam.zN + 68;
  const y0 = cam.y0 || 0; const P = (x, y, z = 0) => { const d = Math.max(2, cam.zN + y - y0); return [W / 2 + f * (x - cam.cx) / d, cam.hy + f * (cam.h - z) / d]; };
  P.s = (y) => f / Math.max(2, cam.zN + y - y0); P.f = f; P.zF = zF; return P; }
function dPitch(t, cam, o = {}) {
  const P = dCam(cam);
  blurStadium(t, { blur: 3, jump: o.jump });
  // ad boards along the far touchline
  const [, yb] = P(0, 71.5); const [, yb2] = P(0, 69.5); g.fillStyle = '#0b1230'; g.fillRect(0, yb - 16, W, yb2 - yb + 22);
  for (let i = -2; i < 14; i++) { const x0 = i * 12 - 6, [a] = P(x0, 70.2), [b] = P(x0 + 11.6, 70.2); g.fillStyle = ['#e11d48', '#1e3a8a', '#facc15', '#0ea5e9'][(i + 20) % 4]; g.fillRect(a, yb - 12, b - a, (yb2 - yb) + 10);
    txt(['ANUNEX', 'OKUL LİGİ', 'ŞAMPİYONLUK YOLU', 'ANUNEX SPOR'][(i + 20) % 4], (a + b) / 2, yb - 12 + ((yb2 - yb) + 10) / 2, Math.max(9, (yb2 - yb) * .7), '#ffffff', F.heavy, 'center', .95); }
  // grass with mowing bands across the length (every 5.25 m)
  const poly = (pts) => { g.beginPath(); pts.forEach(([x, y], i) => { const [X, Y] = P(x, y); i ? g.lineTo(X, Y) : g.moveTo(X, Y); }); g.closePath(); };
  g.fillStyle = '#2a8a3e'; poly([[-6, -4], [111, -4], [111, 70], [-6, 70]]); g.fill();
  for (let i = 0; i < 20; i++) { if (i % 2) continue; g.fillStyle = '#33a149'; poly([[i * 5.25, 0], [(i + 1) * 5.25, 0], [(i + 1) * 5.25, 68], [i * 5.25, 68]]); g.fill(); }
  // markings
  g.strokeStyle = 'rgba(255,255,255,.92)'; g.lineJoin = 'round';
  const line = (pts, w = 1) => { g.lineWidth = Math.min(7, Math.max(1.5, P.s(pts.reduce((a, q) => a + q[1], 0) / pts.length) * .12 * w)); g.beginPath(); pts.forEach(([x, y], i) => { const [X, Y] = P(x, y); i ? g.lineTo(X, Y) : g.moveTo(X, Y); }); g.stroke(); };
  const arc = (cx, cy, r, a0, a1, n = 40) => { const pts = []; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } line(pts); };
  const spot = (x, y) => { const [X, Y] = P(x, y), s = P.s(y); g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(X, Y, s * .22, s * .1, 0, 0, 7); g.fill(); };
  line([[0, 0], [105, 0], [105, 68], [0, 68], [0, 0]]); line([[52.5, 0], [52.5, 68]]); arc(52.5, 34, 9.15, 0, PI * 2, 64); spot(52.5, 34);
  for (const side of [0, 1]) { const X = (x) => side ? 105 - x : x;
    line([[X(0), 13.84], [X(16.5), 13.84], [X(16.5), 54.16], [X(0), 54.16]]);   // ceza sahası
    line([[X(0), 24.84], [X(5.5), 24.84], [X(5.5), 43.16], [X(0), 43.16]]);     // kale alanı
    spot(X(11), 34); const a = Math.acos(5.5 / 9.15); side ? arc(105 - 11, 34, 9.15, PI - a, PI + a) : arc(11, 34, 9.15, -a, a); // penaltı noktası ve yayı
  }
  arc(0, 0, 1, 0, PI / 2, 8); arc(105, 0, 1, PI / 2, PI, 8); arc(0, 68, 1, -PI / 2, 0, 8); arc(105, 68, 1, PI, PI * 1.5, 8);  // korner yayları
  // goals with nets (2.44 m high, 7.32 m wide, 2 m deep)
  for (const side of [0, 1]) { const gx = side ? 105 : 0, back = side ? 107 : -2;
    g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 1;
    for (let k = 0; k <= 8; k++) { const y = 30.34 + 7.32 * k / 8; const [a1, b1] = P(gx, y, 2.44), [a2, b2] = P(back, y, 1.6), [a3, b3] = P(back, y, 0); g.beginPath(); g.moveTo(a1, b1); g.lineTo(a2, b2); g.lineTo(a3, b3); g.stroke(); }
    g.strokeStyle = '#ffffff'; g.lineWidth = Math.max(2, P.s(34) * .14);
    const p = (x, y, z) => P(x, y, z); g.beginPath(); let q = p(gx, 30.34, 0); g.moveTo(q[0], q[1]); q = p(gx, 30.34, 2.44); g.lineTo(q[0], q[1]); q = p(gx, 37.66, 2.44); g.lineTo(q[0], q[1]); q = p(gx, 37.66, 0); g.lineTo(q[0], q[1]); g.stroke(); }
  // corner flags
  for (const [x, y] of [[0, 0], [105, 0], [0, 68], [105, 68]]) { const [a, b] = P(x, y), [c2, d2] = P(x, y, 1.5); g.strokeStyle = '#facc15'; g.lineWidth = 2; g.beginPath(); g.moveTo(a, b); g.lineTo(c2, d2); g.stroke(); g.fillStyle = '#ef4444'; g.beginPath(); g.moveTo(c2, d2); g.lineTo(c2 + P.s(y) * .8, d2 + P.s(y) * .25); g.lineTo(c2, d2 + P.s(y) * .5); g.fill(); }
  return P;
}
// a small player on the pitch (broadcast distance): shadow, legs, shirt, head, number
function dMini(P, x, y, team, num, o = {}) { const s = P.s(y), [X, Y] = P(x, y), h = s * 1.8, run = o.run ? Math.sin((window.TNOW || 0) * 14 + x) : 0;
  const c1 = team === 'k' ? '#dc2626' : team === 'gk' ? '#f97316' : team === 'gk2' ? '#a3e635' : '#38bdf8', c2 = team === 'k' ? '#1e3a8a' : team === 's' ? '#ffffff' : '#111827';
  g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.ellipse(X, Y, h * .28, h * .08, 0, 0, 7); g.fill();
  g.strokeStyle = '#1f2937'; g.lineWidth = Math.max(1.5, h * .09); g.lineCap = 'round'; g.beginPath(); g.moveTo(X - h * .07, Y - h * .45); g.lineTo(X - h * .1 - run * h * .1, Y); g.moveTo(X + h * .07, Y - h * .45); g.lineTo(X + h * .1 + run * h * .1, Y); g.stroke();
  g.fillStyle = c2; g.fillRect(X - h * .14, Y - h * .55, h * .28, h * .14);
  g.fillStyle = c1; rr(X - h * .17, Y - h * .9, h * .34, h * .38, h * .06); g.fill(); if (team === 'k') { g.fillStyle = '#1e3a8a'; g.fillRect(X - h * .03, Y - h * .9, h * .07, h * .38); }
  g.fillStyle = o.skin || '#e8b48a'; g.beginPath(); g.arc(X, Y - h * 1.02, h * .12, 0, 7); g.fill(); g.fillStyle = o.hair || '#1f1a17'; g.beginPath(); g.arc(X, Y - h * 1.06, h * .12, PI, 0); g.fill();
  if (o.star) { glowCircle(X, Y - h * .6, h * .9, o.star, .35); }
  if (o.label) { const w = tw(o.label, Math.max(12, h * .2), F.heavy) + 16; g.fillStyle = team === 'k' ? '#dc2626' : '#0369a1'; rr(X - w / 2, Y - h * 1.55, w, Math.max(18, h * .28), 6); g.fill(); txt(o.label, X, Y - h * 1.55 + Math.max(18, h * .28) / 2, Math.max(12, h * .2), '#ffffff', F.heavy); }
}
function dBall(P, x, y, z = 0) { const s = P.s(y), [X, Y] = P(x, y), [X2, Y2] = P(x, y, z); g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(X, Y, s * .2, s * .07, 0, 0, 7); g.fill(); ball(X2, Y2 - s * .11, Math.max(3, s * .13), (window.TNOW || 0) * 8); return [X2, Y2]; }
// keyframed path: [[t, x, y], …] → [x, y]
function path2(t, keys) { if (t <= keys[0][0]) return keys[0].slice(1); for (let i = 1; i < keys.length; i++) if (t <= keys[i][0]) { const [t0, x0, y0] = keys[i - 1], [t1, x1, y1] = keys[i], k = eInOut((t - t0) / (t1 - t0)); return [lerp(x0, x1, k), lerp(y0, y1, k)]; } return keys[keys.length - 1].slice(1); }
const SKIN = { aras: ['#f1c29c', '#5a3a22'], kenan: ['#a86b45', '#141010'], mert: ['#e8b48a', '#2a1a10'] };
function passLine(P, a, b, k, col = '#facc15') { if (k <= 0) return; const [x1, y1] = P(...a), [x2, y2] = P(...b); g.save(); g.setLineDash([10, 8]); g.strokeStyle = col; g.lineWidth = 4; g.beginPath(); g.moveTo(x1, y1); g.lineTo(lerp(x1, x2, k), lerp(y1, y2, k)); g.stroke(); g.restore(); }
// score bug with clock
function dBug(t, score, clock) { tvBug(t, score); g.fillStyle = 'rgba(6,10,30,.85)'; rr(550, 24, 96, 44, 10); g.fill(); txt(clock, 598, 47, 20, '#facc15', F.disp); }
// LED board of the fourth official
function ledBoard(x, y, s, rows) { g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = '#111827'; rr(-150, -110, 300, 220, 16); g.fill(); g.strokeStyle = '#4b5563'; g.lineWidth = 8; g.stroke();
  rows.forEach(([text, col], i) => txt(text, 0, -50 + i * 100, 84, col, F.disp, 'center', 1, { glow: col, blur: 18 })); g.fillStyle = '#374151'; g.fillRect(-14, 110, 28, 90); g.restore(); }
// a referee's arm raising a card
function cardArm(t, t0, col = '#facc15') { const k = eBack(k01(t, t0, t0 + .45)); if (k <= 0) return; g.save(); g.translate(760, 760 - 420 * k); g.rotate(-.12);
  g.fillStyle = '#111827'; rr(-46, 40, 92, 400, 30); g.fill(); g.fillStyle = '#e8b48a'; g.beginPath(); g.ellipse(0, 30, 52, 44, 0, 0, 7); g.fill();
  g.fillStyle = col; g.strokeStyle = '#0e0c18'; g.lineWidth = 6; rr(-70, -190, 140, 200, 12); g.fill(); g.stroke(); g.fillStyle = '#e8b48a'; g.beginPath(); g.ellipse(-10, 10, 50, 30, 0, 0, 7); g.fill(); g.restore();
  g.save(); g.globalCompositeOperation = 'lighter'; glowCircle(760, 230, 260, col, .25 * Math.min(1, k)); g.restore(); }
// huge face close-up for the cinematic cut
function bigFace(t, key, expr, o = {}) { const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, o.bg1 || '#1e293b'); bg.addColorStop(1, o.bg2 || '#0f172a'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
  focusLines(t, 640, 360, o.lines || 'rgba(255,255,255,.55)', 1, 110);
  g.save(); g.translate(640 + (o.dx || 0), 470 + (o.dy || 0)); const z = o.zoom || 3.2; g.scale(z, z); outlined(() => head(key, { expr, look: o.look || [0, 0] }), 3); g.restore();
  if (o.sweat) for (let i = 0; i < 3; i++) { const y = 230 + ((t * 120 + i * 90) % 260); g.fillStyle = '#7dd3fc'; g.strokeStyle = '#0e0c18'; g.lineWidth = 4; g.beginPath(); g.moveTo(420 + i * 230, y - 30); g.quadraticCurveTo(440 + i * 230, y, 420 + i * 230, y + 10); g.quadraticCurveTo(400 + i * 230, y, 420 + i * 230, y - 30); g.fill(); g.stroke(); } }
function heartbeat(t, t0) { const ph = (t - t0) % .8; const k = ph < .1 ? ph / .1 : ph < .25 ? 1 - (ph - .1) / .15 : 0; g.save(); g.strokeStyle = `rgba(239,68,68,${.55 * k})`; g.lineWidth = 30; g.strokeRect(0, 0, W, H); g.restore(); }
// close goal from the front, keeper inside
function goalCloseBg(t) { pitchShot(t, 2000, { blur: 2 }); g.fillStyle = '#ffffff'; g.fillRect(250, 150, 18, 430); g.fillRect(1012, 150, 18, 430); g.fillRect(250, 150, 780, 18);
  g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 2; for (let x = 268; x < 1012; x += 32) { g.beginPath(); g.moveTo(x, 168); g.lineTo(x, 580); g.stroke(); } for (let y = 168; y < 580; y += 32) { g.beginPath(); g.moveTo(268, y); g.lineTo(1012, y); g.stroke(); } g.fillStyle = 'rgba(255,255,255,.85)'; g.fillRect(100, 578, 1080, 7); }
// tornado swirl around a ball
function swirl(t, x, y, r, a = 1) { g.save(); g.globalAlpha = a; g.translate(x, y); for (let i = 0; i < 4; i++) { g.rotate(t * 9 + i * PI / 2); g.strokeStyle = ['#7dd3fc', '#ffffff', '#38bdf8', '#e0f2fe'][i]; g.lineWidth = 5; g.beginPath(); for (let k = 0; k < 40; k++) { const a2 = k * .25, rr2 = r * (1 + k * .06); (k ? g.lineTo : g.moveTo).call(g, Math.cos(a2) * rr2, Math.sin(a2) * rr2 * .5); } g.stroke(); } g.restore(); }
function bolt(x0, y0, x1, y1, seed, w = 8, col = '#fde047') { g.save(); g.strokeStyle = col; g.lineWidth = w; g.shadowColor = '#ffffff'; g.shadowBlur = 30; g.lineJoin = 'miter'; g.beginPath(); g.moveTo(x0, y0); for (let i = 1; i < 8; i++) { const k = i / 8; g.lineTo(lerp(x0, x1, k) + (rnd(seed + i) - .5) * 80, lerp(y0, y1, k)); } g.lineTo(x1, y1); g.stroke(); g.restore(); }
function davul(t, x, y, s, hit) { g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = '#b91c1c'; rr(-90, -60, 180, 120, 20); g.fill(); g.strokeStyle = '#facc15'; g.lineWidth = 6; for (let i = -3; i <= 3; i++) { g.beginPath(); g.moveTo(i * 26, -60); g.lineTo(i * 26 + 13, 60); g.stroke(); } g.fillStyle = '#f5f5f4'; g.beginPath(); g.ellipse(-90, 0, 18, 60, 0, 0, 7); g.fill(); g.strokeStyle = '#0e0c18'; g.lineWidth = 4; g.stroke();
  g.save(); g.translate(-130, -40); g.rotate(-.6 + hit * .8); g.fillStyle = '#78350f'; g.fillRect(-6, -110, 12, 110); g.fillStyle = '#fef3c7'; g.beginPath(); g.arc(0, -110, 18, 0, 7); g.fill(); g.restore(); g.restore(); }
function banner(x, y, w, h, text, c1, c2, wave, t) { g.save(); g.translate(x, y); g.fillStyle = c1; g.beginPath(); g.moveTo(-w / 2, -h / 2 + Math.sin(t * 3) * wave); g.quadraticCurveTo(0, -h / 2 - Math.sin(t * 3) * wave, w / 2, -h / 2 + Math.sin(t * 3 + 1) * wave); g.lineTo(w / 2, h / 2 + Math.sin(t * 3 + 1) * wave); g.quadraticCurveTo(0, h / 2 - Math.sin(t * 3) * wave, -w / 2, h / 2 + Math.sin(t * 3) * wave); g.closePath(); g.fill(); g.strokeStyle = c2; g.lineWidth = 6; g.stroke(); txt(text, 0, 0, h * .5, c2, F.disp, 'center', 1, { ls: 2 }); g.restore(); }

const CAM_WIDE = { cx: 52.5, zN: 70, h: 45, hy: 110, ny: 700 };
const camAt = (cx, zN = 34, h = 20, y0 = 0) => ({ cx, zN, h, hy: 150, ny: 720, y0 });

// ---------- v2 (owner, 24 Dec 2026: "bizim önceki video gibi olsun" → Deplasman Bütçesi style) ----------
// chalk pitch for Nibiru Hoca's board: true proportions, every marking
function chalkPitch(x, y, w, a = .75) { const s = w / 105, h = 68 * s; const X = (m) => x + m * s, Y = (m) => y + m * s; g.save(); g.strokeStyle = `rgba(255,255,255,${a})`; g.lineWidth = 3; g.lineJoin = 'round';
  g.strokeRect(x, y, w, h); g.beginPath(); g.moveTo(X(52.5), y); g.lineTo(X(52.5), y + h); g.stroke(); g.beginPath(); g.arc(X(52.5), Y(34), 9.15 * s, 0, 7); g.stroke();
  for (const sd of [0, 1]) { const xx = (m) => sd ? X(105 - m) : X(m), w2 = (m) => (sd ? -1 : 1) * m * s;
    g.strokeRect(Math.min(xx(0), xx(16.5)), Y(13.84), 16.5 * s, 40.32 * s); g.strokeRect(Math.min(xx(0), xx(5.5)), Y(24.84), 5.5 * s, 18.32 * s);
    g.fillStyle = `rgba(255,255,255,${a})`; g.beginPath(); g.arc(xx(11), Y(34), 3, 0, 7); g.fill(); const an = Math.acos(5.5 / 9.15); g.beginPath(); sd ? g.arc(xx(11), Y(34), 9.15 * s, PI - an, PI + an) : g.arc(xx(11), Y(34), 9.15 * s, -an, an); g.stroke();
    g.lineWidth = 5; g.beginPath(); g.moveTo(xx(0), Y(30.34)); g.lineTo(xx(0) - w2(2), Y(30.34)); g.lineTo(xx(0) - w2(2), Y(37.66)); g.lineTo(xx(0), Y(37.66)); g.stroke(); g.lineWidth = 3; }
  g.fillStyle = `rgba(255,255,255,${a})`; g.beginPath(); g.arc(X(52.5), Y(34), 3, 0, 7); g.fill();
  for (const [cx, cy, a0] of [[0, 0, 0], [105, 0, PI / 2], [105, 68, PI], [0, 68, PI * 1.5]]) { g.beginPath(); g.arc(X(cx), Y(cy), 1.4 * s, a0, a0 + PI / 2); g.stroke(); } g.restore(); return { X, Y, s }; }
function tahta(t, title) { const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#0f3d24'); bg.addColorStop(1, '#0a2a19'); g.fillStyle = bg; g.fillRect(0, 0, W, H); g.save(); g.globalAlpha = .08; for (let i = 0; i < 300; i++) { g.fillStyle = '#fff'; g.fillRect(rnd(i) * W, rnd(i + 1) * H, 1 + rnd(i + 2) * 3, 1); } g.restore();
  chalkPitch(250, 90, 780, .22); if (title) txt(title, W / 2, 34, 28, '#ffffff', F.disp, 'center', 1, { ls: 6 }); }
function chip2(x, y, num, col, name, k = 1) { if (k <= 0) return; g.save(); g.translate(x, y); g.scale(k, k); g.fillStyle = col; g.beginPath(); g.arc(0, 0, 20, 0, 7); g.fill(); g.strokeStyle = '#ffffff'; g.lineWidth = 3; g.stroke(); txt(num, 0, 1, 18, '#ffffff', F.disp); if (name) txt(name, 0, 36, 16, '#ffffff', F.heavy); g.restore(); }
function golBant(t, t0, t1, num, line1, minute, line2, col = '#b91c1c') { const k = eOut(k01(t, t0, t0 + .5)), out = 1 - eOut(k01(t, t1 - .4, t1)); if (k <= 0 || out <= 0) return; g.save(); g.globalAlpha = Math.min(k, out); g.translate((1 - k) * -W, -90); g.fillStyle = col; g.beginPath(); g.moveTo(120, 500); g.lineTo(1160, 500); g.lineTo(1130, 566); g.lineTo(90, 566); g.fill(); g.fillStyle = 'rgba(6,10,30,.92)'; g.fillRect(90, 566, 1040, 40);
  if (col === '#b91c1c') jersey(170, 533, .5, num); else { g.fillStyle = '#38bdf8'; rr(140, 506, 60, 56, 10); g.fill(); txt(num, 170, 534, 30, '#ffffff', F.disp); }
  txt(line1, 230, 534, 38, '#ffffff', F.disp, 'left', 1, { ls: 2 }); txt(minute, 1100, 534, 30, '#ffd166', F.disp, 'right'); txt(line2, 230, 587, 20, '#ffd166', F.heavy, 'left', 1, { ls: 2 }); g.restore(); }
function chantTxt(t, t0, t1, s, y = 660, col = '#ffd166') { if (t < t0 || t > t1) return; const beat = Math.abs(Math.sin((t - t0) * PI * 1.8)); txt(s, 640, y, 52 + beat * 8, col, F.disp, 'center', Math.min(1, (t - t0) / .3, (t1 - t) / .3), { stroke: '#0e0c18', sw: 10, ls: 4 }); }
const CHAT1 = [['@ece_k', 'DERBİ GÜNÜ!!', 20.0], ['@simsek_mert', 'Kupa bizim 😏', 21.2], ['@bulut10', 'Kartallar uçacak 🦅', 22.4], ['@kuantum', 'miyav', 23.6]];

// ================= s1 (v2): Kaan TV, the pre-match interview, Nibiru Hoca's board, the bench =================
S.s1 = { d: 38.6, sfx: [[0, 'jen-futbol-full', 1.3], [12, 'whoosh'], [12.2, 'tribun-fon', .35], [19.6, 'whoosh'], [19.9, 'chant-kartallar', .9], [24.7, 'whoosh'], [25.0, 'chant-simsekler', .5], [28.5, 'chalk', .6], [29.4, 'pop'], [30.0, 'pop'], [31.4, 'sy-vurgu', .5], [34.6, 'whoosh']],
  draw(t) { if (t < 12) return JEN(t);
    if (t < 19.6) { pressBoard(t); bust('ela', 360, 730, 1.0, { arms: 'mic', look: [.5, -.1], expr: 'happy' });
      const k = eBack(k01(t, 13.4, 13.9)); if (k > 0) { g.save(); g.translate(900, 330); g.scale(k, k); g.fillStyle = 'rgba(6,10,30,.92)'; rr(-280, -120, 560, 240, 22); g.fill(); g.strokeStyle = '#ffd166'; g.lineWidth = 4; g.stroke(); crest('kartal', -170, -10, 70); crest('simsek', 170, -10, 70); txt('VS', 0, -10, 70, '#ffd166', F.disp, 'center', 1, { glow: '#ffb020' }); txt('KARTALLAR', -170, 90, 26, '#ffffff', F.disp); txt('ŞİMŞEKLER', 170, 90, 26, '#ffffff', F.disp); g.restore(); }
      g.save(); g.fillStyle = '#b91c1c'; g.beginPath(); g.moveTo(40, 92); g.lineTo(600, 92); g.lineTo(580, 138); g.lineTo(40, 138); g.fill(); txt('BÜYÜK DERBİ · MAÇ ÖNCESİ', 60, 116, 30, '#ffffff', F.disp, 'left', 1, { ls: 2 }); g.restore(); txt('OKUL LİGİ · ŞAMPİYONLUK YOLU', 60, 158, 18, '#ffd166', F.heavy, 'left', 1, { ls: 2 });
      kuantum(1150, 650, .6, t); fade(1 - k01(t, 12, 12.35)); }
    else if (t < 24.7) { const hit = Math.max(0, Math.sin(t * PI * 3.6)); stadium(t, { jump: hit * 6, lights: true }); banner(330, 300, 420, 90, 'HAYDİ KARTALLAR', '#dc2626', '#ffffff', 6, t); banner(900, 260, 380, 80, 'BULUT ★ KENAN', '#1e3a8a', '#facc15', 5, t + 1); banner(640, 420, 360, 70, 'ŞAMPİYON KARTAL', '#facc15', '#7f1d1d', 4, t + 2);
      davul(t, 260, 600, .9, hit); animeTitle('KAR-TAL-LAR!', 640, 150, 60, '#facc15', k01(t, 20.1, 20.4), { pop: true });
      facecam('kaan', 120, 600, 84, { name: 'KAAN', ring: '#2fb37a', talk: talking('K') }); streamUI(t, { chat: CHAT1, hearts: true }); flash(t, 19.6, .3); }
    else if (t < 28.5) { pressBoard(t); bust('ela', 300, 740, .85, { arms: 'mic', look: [.6, -.1], expr: 'happy' }); bust('mert', 760, 735, 1.0, { arms: talking('X') ? 'point' : 'down', look: [-.4, -.1], expr: 'fierce' });
      lowerThird(t, 25.0, 'MERT · 8', 'ŞİMŞEKLER KAPTANI', '#0369a1', 70, 470); animeTitle('KUPA BİZİM!', 900, 140, 56, '#7dd3fc', k01(t, 26.6, 26.9), { pop: true }); flash(t, 24.7, .3); }
    else if (t < 34.6) { tahta(t, "NİBİRU HOCA'NIN TAHTASI · İLK 11"); const P = chalkPitch(250, 90, 780, .8);
      const K = [[4, 34, 'K'], [16, 14, '2'], [16, 54, '3'], [14, 34, '4'], [30, 22, '6'], [30, 46, '8'], [40, 34, '7'], [46, 16, '11'], [46, 52, '5']]; K.forEach(([x, y, n], i) => chip2(P.X(x), P.Y(y), n, '#dc2626', null, eBack(k01(t, 28.8 + i * .12, 29.2 + i * .12))));
      const S2 = [[101, 34, 'K'], [88, 20, '2'], [88, 48, '4'], [76, 34, '5'], [66, 18, '7'], [66, 50, '9'], [58, 34, '8']]; S2.forEach(([x, y, n], i) => chip2(P.X(x), P.Y(y), n, '#0284c7', n === '8' ? 'MERT' : null, eBack(k01(t, 29.4 + i * .1, 29.8 + i * .1))));
      const k = eBack(k01(t, 31.4, 31.9)); if (k > 0) { g.save(); g.translate(640, 660); g.scale(k, k); g.fillStyle = 'rgba(6,10,30,.92)'; rr(-330, -38, 660, 76, 16); g.fill(); g.strokeStyle = '#ffd166'; g.lineWidth = 3; g.stroke(); txt('YEDEK:', -250, 0, 28, '#ffd166', F.disp); chip2(-130, 0, '10', '#dc2626'); txt('BULUT', -50, 0, 26, '#ffffff', F.disp); chip2(80, 0, '9', '#dc2626'); txt('KENAN', 160, 0, 26, '#ffffff', F.disp); txt('?!', 280, 0, 36, '#ef4444', F.disp); g.restore(); }
      facecam('ela', 1170, 150, 80, { name: 'ELA', ring: '#ffb020', talk: talking('E') }); bust('nibiru', 150, 790, .8, { arms: 'point', look: [.6, -.2], expr: 'happy' }); }
    else { const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#0b1640'); bg.addColorStop(1, '#13245a'); g.fillStyle = bg; g.fillRect(0, 0, W, H); blurStadium(t, { blur: 6 });
      g.fillStyle = 'rgba(186,230,253,.25)'; g.beginPath(); g.moveTo(120, 140); g.quadraticCurveTo(640, 40, 1160, 140); g.lineTo(1160, 190); g.quadraticCurveTo(640, 100, 120, 190); g.fill(); g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 4; g.stroke();
      g.fillStyle = '#1f2937'; rr(140, 560, 1000, 60, 12); g.fill();
      bust('kenan', 470, 660, 1.0, { expr: 'happy', look: [.5, 0] }); bust('aras', 810, 660, 1.0, { expr: 'fierce', look: [-.5, 0] });
      lowerThird(t, 34.8, 'BULUT · 10   KENAN · 9', 'YEDEK KULÜBESİ', '#dc2626', 70, 90); kuantum(1120, 640, .55, t); flash(t, 34.6, .3); }
    vignette(.3); caption('tv'); } };

// ================= s2 (v2): 0–2 in close anime shots =================
S.s2 = { d: 16.4, sfx: [[0, 'tribun-fon', .4], [.4, 'whistle', .7], [3.3, 'sy-top', .9], [3.35, 'whoosh'], [4.5, 'sy-top', 1], [4.55, 'boom', .5], [5.4, 'goal', .7], [5.5, 'chant-simsekler', .8], [8.6, 'whoosh'], [9.35, 'thump', .9], [10.2, 'goal', .7], [10.3, 'chant-simsekler', .7], [11.9, 'sy-fon-dusunme', .3]],
  draw(t) {
    if (t < 3.3) { const ph = t * 10; pitchShot(t, t * 520, { blur: 3 }); player('d1', 260 + t * 20, 600, .62, RUN(ph + 2), { num: '7', look: [.6, 0] }); player('mert', 560, 690, .86, RUN(ph), { num: '8', expr: 'fierce', look: [1, .2] }); const kick = Math.abs(Math.sin(ph * .5)); ball(680 + kick * 30, 676 - kick * 14, 24, t * 14, { shadowY: 14 + kick * 14 }); turf(t, 680, 690, ph); speedLines(t, 'rgba(255,255,255,.35)', 26, 'h', .6); tvBug(t, '0 - 0'); fade(1 - k01(t, 0, .3)); }
    else if (t < 4.5) { pitchShot(t, 1400, { blur: 4 }); const k = k01(t, 3.3, 3.5); player('mert', 420, 700, .85, { ...STAND, rt: [lerp(.8, -1.2, k), .2], la: [1.6, .4], lean: -.15 }, { num: '8', expr: 'shout', look: [1, 0] }); const q = k01(t, 3.35, 4.4); ball(lerp(520, 1250, q), 680 - q * 30, 24, t * 30, { shadowY: 12 }); speedLines(t, 'rgba(255,255,255,.6)', 40, 'h', .9); animeTitle('ARA PASI!', 760, 150, 64, '#7dd3fc', k01(t, 3.4, 3.7), { pop: true, glow: '#38bdf8' }); }
    else if (t < 5.4) { goalCloseBg(t); const q = k01(t, 4.5, 5.3); player('gk', lerp(640, 760, q), 560, .55, { ...STAND, la: [2.4, .3], ra: [2.4, .3], lean: .6 * q }, { expr: 'shock', air: q > .2 }); ball(lerp(560, 360, q), lerp(720, 300, q), lerp(46, 20, q), t * 30); speedLines(t, 'rgba(255,255,255,.5)', 30, 'h', .6); }
    else if (t < 7.6) { const hit = Math.max(0, Math.sin(k01(t, 5.4, 6.4) * PI * 2) * (1 - k01(t, 5.4, 6.8))); netView(t, hit, 360, 300); animeTitle('GOL!', 640, 300, 110, '#7dd3fc', k01(t, 5.5, 5.8), { pop: true, glow: '#38bdf8' }); golBant(t, 5.9, 7.6, '7', 'GOL · ŞİMŞEKLER', "8'", 'ASİST · MERT (8)', '#0369a1'); tvBug(t, '0 - 1'); }
    else if (t < 9.35) { pitchShot(t, 1800, { blur: 3 }); const q = k01(t, 7.6, 9.35); ball(lerp(60, 700, q), 620 - Math.sin(q * PI) * 380 - q * 120, 24, t * 15, { shadowY: 0 }); const jump = eOut(k01(t, 8.6, 9.3)); player('d3', 760, 720, .85, { ...STAND, la: [2.2, .4], ra: [-2.2, .4], lt: [.4, 1.2 * jump], rt: [-.3, 1.0 * jump] }, { num: '9', expr: 'fierce', look: [-1, -.6], air: jump > 0, lift: -260 * jump }); player('ali', 980, 720, .75, { ...STAND, la: [1.5, .3] }, { num: '4', dir: -1, expr: 'shock' }); animeTitle('KORNER', 300, 140, 56, '#ffffff', k01(t, 7.7, 8)); }
    else if (t < 10.2) { goalCloseBg(t); impactFrame(t, 9.35, .1); const q = k01(t, 9.35, 10.1); ball(lerp(640, 900, q), lerp(160, 330, q), lerp(40, 22, q), t * 30); player('gk', 520, 560, .55, { ...STAND, la: [2.6, .2], ra: [2.6, .2] }, { expr: 'shock' }); animeTitle('KAFA!', 640, 640, 80, '#7dd3fc', k01(t, 9.4, 9.6), { pop: true }); }
    else if (t < 11.9) { const hit = Math.max(0, Math.sin(k01(t, 10.2, 11.2) * PI * 2) * (1 - k01(t, 10.2, 11.6))); netView(t, hit, 900, 330); golBant(t, 10.4, 11.9, '9', 'GOL · ŞİMŞEKLER', "28'", 'KAFA VURUŞU', '#0369a1'); tvBug(t, '0 - 2'); }
    else { stadium(t, { lights: true }); stillPanel(k01(t, 11.9, 12.3)); scoreboard(t, 390, 200, 500, 160, { score: '0 - 2', clock: 'DEVRE' }); facecam('kaan', 130, 600, 90, { name: 'KAAN', ring: '#2fb37a', talk: talking('K'), expr: 'shock' }); streamUI(t, { chat: [['@bulut10', 'olamaz 😢', 12.4], ['@simsek_mert', '2-0 😎', 13.4], ['@ece_k', 'Bulut ne zaman giriyor?', 14.4]] }); }
    vignette(.2); caption('tv'); } };

// ================= s3: the substitution, 1–2, 2–2 =================
S.s3 = { d: 35.6, sfx: [[0, 'tribun-fon', .4], [3.6, 'sy-vurgu', .6], [4.2, 'chant-bulut', .9], [8.2, 'chant-kenan', .7], [12.6, 'sy-top', .6], [13.6, 'sy-top', .6], [14.6, 'sy-top', .6], [15.6, 'sy-top', .6], [19.4, 'sy-top', 1], [19.5, 'boom', .6], [19.6, 'whoosh'], [20.9, 'goal', .8], [21.0, 'chant-gol', 1], [24.6, 'sy-top', 1], [25.4, 'whoosh'], [27.2, 'boom', .7], [28.4, 'goal', .8], [29.6, 'chant-kartallar', 1], [30.5, 'firework', .5]],
  draw(t) {
    if (t < 4.0) { blurStadium(t, { blur: 5 }); ledBoard(640, 300, 1.2 * eBack(k01(t, .4, .9)), [['10 ▲', '#22c55e'], ['9 ▲', '#22c55e']]); txt('OYUNCU DEĞİŞİKLİĞİ', 640, 80, 40, '#ffffff', F.disp, 'center', eOut(k01(t, .6, 1)), { ls: 3 }); }
    else if (t < 8.4) { pitchShot(t, t * 600, { blur: 3 }); player('kenan', lerp(-100, 470, eOut(k01(t, 4, 5.5))), 700, .75, RUN(t * 10), { num: '9', expr: 'fierce', look: [1, 0] }); player('aras', lerp(-300, 780, eOut(k01(t, 4.3, 6))), 720, .8, RUN(t * 10 + 1), { num: '10', expr: 'fierce', look: [1, 0] }); starCards(t, 5.8, 8.3, 250); }
    else if (t < 12.2) { pitchShot(t, 900, { blur: 4 }); player('kenan', 380, 760, 1.0, { ...STAND, ra: [1.4, .3] }, { num: '9', expr: 'happy', look: [1, 0] }); player('aras', 860, 760, 1.0, { ...STAND, la: talking('B') ? [1.4, .5] : [.2, .3] }, { num: '10', expr: talking('B') ? 'shout' : 'happy', dir: -1, look: [-1, 0] }); }
    else if (t < 17.0) { // one-two-one-two: four quick panels, each pass a streak (Deplasman Bütçesi style)
      const lt = t - 12.2, i = Math.min(3, Math.floor(lt / 1.2)), s0 = lt - i * 1.2, from = i % 2 ? 'kenan' : 'aras', to = i % 2 ? 'aras' : 'kenan';
      pitchShot(t, lt * 700 + i * 900, { blur: 4, tint: ['#7f1d1d', '#1e3a8a', '#7f1d1d', '#1e3a8a'][i], tintA: .35 }); speedLines(t, 'rgba(255,255,255,.6)', 40, i % 2 ? 'r' : 'h', .7);
      const k = k01(s0, .15, .3); player(from, 300, 700, .78, { ...STAND, rt: [lerp(.8, -1.2, k), .2], la: [1.5, .4], lean: -.12 }, { num: from === 'aras' ? '10' : '9', expr: 'fierce', look: [1, 0] });
      player(to, 1000, 700, .78, { ...RUN(t * 10, .5) }, { num: to === 'aras' ? '10' : '9', expr: 'happy', dir: -1, look: [-1, 0] }); player(['d1', 'd2', 'd4', 'd5'][i], 650, 650, .6, { ...STAND, la: [1.6, .3], ra: [-1.6, .3], lean: .3 }, { dir: -1, expr: 'shock', look: [-1, -.2] });
      const q = k01(s0, .25, .95); ball(lerp(400, 930, q), 680 - Math.sin(q * PI) * 40, 24, t * 30, { shadowY: 12 }); if (q > 0 && q < 1) { g.save(); g.globalCompositeOperation = 'lighter'; g.strokeStyle = 'rgba(253,224,71,.7)'; g.lineWidth = 10; g.beginPath(); g.moveTo(400, 680); g.lineTo(lerp(400, 930, q), 680 - Math.sin(q * PI) * 40); g.stroke(); g.restore(); }
      animeTitle(String(i + 1), 160, 200, 150, '#ffffff', k01(s0, .02, .2), { glow: '#ffd166', pop: true, rot: -.12 }); animeTitle('PAS!', 640, 160, 70, '#ffd166', k01(s0, .2, .4), { pop: true, glow: '#ff7a1a' });
      chantTxt(t, 13.0, 17.0, 'BU-LUT!  KE-NAN!'); letterbox(.6); tvBug(t, '0 - 2'); wipe(t, 12.2 + (i + 1) * 1.2 - .2, .2); }
    else if (t < 19.4) { // Kartal Kanadı: both strike together
      pitchShot(t, 1200, { blur: 3 }); speedLines(t, 'rgba(255,255,255,.55)', 40, 'h', .8); const k = k01(t, 17.1, 19.3);
      g.save(); g.globalCompositeOperation = 'lighter'; flames(t, 470, 480, 70, -1, .3, 60, .8 * k, 1); flames(t, 810, 480, 70, 1, .3, 60, .8 * k, 7); g.restore();
      player('kenan', 420, 720, .82, { ...STAND, rt: [-.9 * k, .2], la: [1.6, .4], lean: -.15 }, { num: '9', expr: 'fierce', look: [1, 0] }); player('aras', 860, 720, .82, { ...STAND, rt: [-.9 * k, .2], ra: [1.6, .4], lean: -.15 }, { num: '10', expr: 'fierce', dir: -1, look: [-1, 0] });
      ball(640, 640, 30, t * 10, { shadowY: 14 }); animeTitle('KARTAL KANADI!', 640, 150, 80, '#facc15', k01(t, 17.4, 17.7), { pop: true, glow: '#f97316' }); }
    else if (t < 20.9) { // the twin-wing shot flies: a red wing and a blue wing
      goalCloseBg(t); const q = k01(t, 19.4, 20.9), bx = lerp(640, 900, q), by = lerp(700, 260, q), r = lerp(40, 16, q);
      for (const [sd, col, col2] of [[-1, '#ef4444', '#fecaca'], [1, '#3b82f6', '#bfdbfe']]) { g.save(); g.translate(bx, by); g.scale(sd * (1.2 - q * .5), 1.2 - q * .5); const flap = Math.sin(t * 14) * .15;
        for (let f = 0; f < 8; f++) { g.save(); g.rotate(-.9 + f * .22 + flap); g.globalCompositeOperation = 'lighter'; g.fillStyle = f % 2 ? col : col2; g.globalAlpha = .85; g.beginPath(); g.ellipse(40 + f * 14, 0, 110 + f * 10, 16, 0, 0, 7); g.fill(); g.restore(); }
        g.restore(); }
      flames(t, bx, by, r * 1.4, .5, -1, 40, .9, 3); ball(bx, by, r, t * 30); speedLines(t, 'rgba(255,255,255,.5)', 30, 'h', .6); impactFrame(t, 19.45, .1); }
    else if (t < 22.6) { const hit = Math.max(0, Math.sin(k01(t, 20.9, 21.9) * PI * 2) * (1 - k01(t, 20.9, 22.2))); netView(t, hit, 900, 230); animeTitle('GOL!', 640, 300, 110, '#facc15', k01(t, 21.0, 21.2), { pop: true, glow: '#f97316' }); golBant(t, 21.3, 22.6, '10', 'GOL · BULUT & KENAN', "64'", 'KARTAL KANADI · İKİLİ ŞUT'); tvBug(t, '1 - 2'); confetti(t, 21, 640, 200, 120); chantTxt(t, 21.2, 22.6, 'BU-LUT!  BU-LUT!', 690); }
    else if (t < 25.4) { // Yıldırım Pikesi: lob from outside the box, straight up
      pitchShot(t, 1600, { blur: 3 }); player('aras', 600, 720, .85, t < 24.6 ? { ...STAND, rt: [.6, .3] } : { ...STAND, rt: [-1.2, .1], la: [1.8, .4], lean: -.2 }, { num: '10', expr: 'fierce', look: [.3, -.8] });
      const q = k01(t, 24.6, 25.4); ball(lerp(700, 900, q), lerp(700, -80, q), 28, t * 20, { shadowY: t < 24.6 ? 12 : 0 }); if (t > 24.6) { speedLines(t, 'rgba(255,255,255,.5)', 30, 'v', .8); txt('CEZA SAHASI DIŞI', 640, 120, 30, '#ffffff', F.heavy, 'center', .8); } }
    else if (t < 27.2) { // high above the pitch: lightning, then the dive
      const sky = g.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, '#1e1b4b'); sky.addColorStop(1, '#3b82f6'); g.fillStyle = sky; g.fillRect(0, 0, W, H);
      for (let i = 0; i < 6; i++) { g.fillStyle = 'rgba(255,255,255,.25)'; g.beginPath(); g.ellipse((i * 260 + t * 80) % (W + 300) - 150, 120 + (i % 3) * 180, 160, 40, 0, 0, 7); g.fill(); }
      const q = k01(t, 25.4, 26.2), dq = k01(t, 26.2, 27.2); const bx = 640 + dq * 200, by = lerp(560, 260, eOut(q)) + dq * dq * 700; ball(bx, by, 40 - dq * 10, t * 30);
      if (t > 26.0 && t < 26.5) { bolt(bx - 300, -20, bx, by - 30, Math.floor(t * 20), 10); flash(t, 26.05, .25, '#fde047'); }
      if (dq > 0) { g.save(); g.globalCompositeOperation = 'lighter'; g.strokeStyle = 'rgba(253,224,71,.8)'; g.lineWidth = 18; g.beginPath(); g.moveTo(bx - 60, by - 200); g.lineTo(bx, by); g.stroke(); g.restore(); speedLines(t, 'rgba(255,255,255,.6)', 40, 'v', .9); }
      animeTitle('YILDIRIM PİKESİ!', 640, 640, 76, '#fde047', k01(t, 26.1, 26.4), { pop: true, glow: '#facc15' }); }
    else if (t < 31.4) { const hit = Math.max(0, Math.sin(k01(t, 27.2, 28.2) * PI * 2) * (1 - k01(t, 27.2, 28.6))); netView(t, hit, 330, 200); if (t > 28.3) animeTitle('GOL! 2 - 2', 640, 300, 100, '#facc15', k01(t, 28.4, 28.6), { pop: true, glow: '#f97316' }); golBant(t, 28.8, 31.4, '10', 'GOL · BULUT', "78'", 'YILDIRIM PİKESİ · ASİST: KENAN MARİNİ (9)'); tvBug(t, t > 28.3 ? '2 - 2' : '1 - 2'); }
    else { stadium(t, { jump: Math.abs(Math.sin(t * 9)) * 12, lights: true }); fireworks(t, 30.5, 5); banner(640, 330, 520, 100, 'KARTALLAR GERİ DÖNDÜ', '#dc2626', '#ffffff', 8, t); scoreboard(t, 470, 470, 340, 130, { score: '2 - 2', clock: "78:40" }); confetti(t, 31.4, 640, 100, 200); }
    fade(1 - k01(t, 0, .3)); vignette(.15); caption('tv'); } };

// ================= s4: 90+2 Kartal Şutu (cinematic), the foul, 90+4 Kasırga Falsosu =================
S.s4 = { d: 54, sfx: [[0, 'tribun-fon', .45], [.6, 'sy-vurgu', .6], [4.6, 'whoosh'], [5.0, 'tick', .5], [5.8, 'tick', .5], [6.6, 'tick', .5], [7.4, 'thump', .7], [8.9, 'sy-top', 1], [8.95, 'boom', .8], [11.0, 'whoosh', .6], [15.0, 'boom', .7], [15.2, 'goal', 1], [16.0, 'chant-gol', 1], [19.2, 'sparkle'], [21.6, 'whoosh'], [22.4, 'thump', .9], [23.5, 'whistle', .9], [24.6, 'alert', .5], [35.3, 'chant-haydi', .7], [39.4, 'sy-top', 1], [39.5, 'whoosh'], [41.6, 'boom', .6], [42.0, 'goal', 1], [43.0, 'whistle', .9], [43.3, 'chant-kartallar', 1], [43.6, 'firework', .7], [45.0, 'cheer', .7], [48.6, 'sy-fon-dusunme', .3]],
  draw(t) { let shk = [0, 0];
    if (t < 4.6) { if (t < 2) { blurStadium(t, { blur: 5 }); ledBoard(640, 320, 1.2 * eBack(k01(t, .3, .8)), [['+2', '#ef4444'], ['90:00', '#facc15']]); txt('UZATMA', 640, 80, 44, '#ffffff', F.disp, 'center', 1, { ls: 4 }); }
      else { pitchShot(t, t * 900, { blur: 3 }); player('aras', 640, 720, .9, RUN(t * 12), { num: '10', expr: 'fierce', look: [1, 0] }); ball(760, 700, 26, t * 20, { shadowY: 10 }); player('d2', 1100, 740, .8, RUN(t * 11), { num: '4', dir: -1, look: [-1, 0] }); dBug(t, '2 - 2', '90+2'); } }
    else if (t < 7.4) { // the camera snaps to Bulut's eyes, then to the keeper's face
      if (t < 5.7) { bigFace(t, 'aras', 'fierce', { zoom: lerp(2.2, 3.6, eOut(k01(t, 4.6, 5.0))), dy: 120, bg1: '#7f1d1d', bg2: '#1e3a8a' }); letterbox(1); heartbeat(t, 4.6); txt('BULUT', 120, 640, 36, '#ffffff', F.disp, 'left', .9); }
      else if (t < 6.8) { bigFace(t, 'gk', 'shock', { zoom: lerp(2.2, 3.4, eOut(k01(t, 5.7, 6.1))), dy: 110, sweat: true, bg1: '#14532d', bg2: '#052e16' }); letterbox(1); heartbeat(t, 4.6); txt('KALECİ', 1160, 640, 36, '#ffffff', F.disp, 'right', .9); }
      else { goalCloseBg(t); player('gk', 640, 560, .55, { ...STAND, la: [2.2, .5], ra: [-2.2, .5] }, { expr: 'shock' }); letterbox(1); heartbeat(t, 4.6); }
      flash(t, 4.6, .15); flash(t, 5.7, .15); flash(t, 6.8, .15); }
    else if (t < 9.4) { // KARTAL ŞUTUUU
      pitchShot(t, 1800, { blur: 3 }); const k = k01(t, 8.6, 8.95); eagle(t, 640, 330, .8 * eOut(k01(t, 7.5, 8.5)), Math.sin(t * 8), .9);
      player('aras', 600, 730, .95, { ...STAND, rt: [lerp(.9, -1.4, k), .2], la: [1.8, .4], ra: [-1.0, .4], lean: -.2 * k }, { num: '10', expr: 'shout', look: [1, -.2] }); ball(720, 700, 30, t * 5, { shadowY: 10 });
      if (t > 8.95) { impactFrame(t, 8.95, .12); shk = shake(t, 8.95, .5, 20); } animeTitle('KARTAL ŞUTUUU!', 640, 130, 86, '#facc15', k01(t, 7.6, 7.9), { pop: true, glow: '#f97316' }); }
    else if (t < 11.0) { // split screen: Kenan delighted, Mert worried
      const k = eOut(k01(t, 9.4, 9.8)); g.save(); g.beginPath(); g.moveTo(0, 0); g.lineTo(700, 0); g.lineTo(580, H); g.lineTo(0, H); g.closePath(); g.clip(); g.translate(-(1 - k) * 700, 0); bigFace(t, 'kenan', 'shout', { zoom: 2.4, dx: -330, dy: 90, bg1: '#dc2626', bg2: '#7f1d1d' }); g.restore();
      g.save(); g.beginPath(); g.moveTo(700, 0); g.lineTo(W, 0); g.lineTo(W, H); g.lineTo(580, H); g.closePath(); g.clip(); g.translate((1 - k) * 700, 0); bigFace(t, 'mert', 'shock', { zoom: 2.4, dx: 330, dy: 90, sweat: true, bg1: '#0369a1', bg2: '#082f49' }); g.restore();
      g.strokeStyle = '#ffffff'; g.lineWidth = 14; g.beginPath(); g.moveTo(700, 0); g.lineTo(580, H); g.stroke(); txt('KENAN', 80, 650, 34, '#ffffff', F.disp, 'left'); txt('MERT', 1200, 650, 34, '#ffffff', F.disp, 'right'); }
    else if (t < 15.0) { // slow motion, but you can feel how hard it is
      goalCloseBg(t); const q = k01(t, 11.0, 15.0), qq = q * q * .15 + q * .85; const bx = lerp(820, 330, qq), by = lerp(760, 225, qq), r = lerp(64, 22, qq);
      g.save(); g.globalCompositeOperation = 'lighter'; flames(t * .25, bx, by, r * 1.3, .6, 1, 80, 1, 11); g.restore(); eagle(t * .25, bx + 120, by + 90, .45, Math.sin(t * 2), .55);
      for (let i = 0; i < 4; i++) { const rk = ((t * .7 + i * .25) % 1); g.strokeStyle = `rgba(255,255,255,${.5 * (1 - rk)})`; g.lineWidth = 6; g.beginPath(); g.ellipse(lerp(820, bx, rk), lerp(760, by, rk), r * (1 + rk * 1.5), r * (1 + rk * 1.5) * .6, .8, 0, 7); g.stroke(); }  // shock rings along the path
      for (let i = 0; i < 40; i++) { const s2 = i * 1.7, life = ((t - 11) * .3 + rnd(s2)) % 1; g.fillStyle = i % 3 ? '#4ade80' : '#a16207'; g.fillRect(820 + (rnd(s2 + 1) - .5) * 260 - life * 120, 740 - life * 260 + life * life * 200, 6, 10); }  // grass and dust
      const gp = k01(t, 13.2, 15); player('gk', lerp(880, 640, eOut(gp)), lerp(560, 430, eOut(gp)), .5, { ...STAND, la: [2.6, .2], ra: [2.4 + gp * .6, .2], lean: .7 * gp }, { expr: 'shock', air: gp > 0, dir: -1 });
      ball(bx, by, r, t * 3); g.fillStyle = 'rgba(255,255,255,.07)'; for (let y = 0; y < H; y += 4) g.fillRect(0, y, W, 1); letterbox(1); txt('AĞIR ÇEKİM', 1180, 50, 22, '#ffffff', F.heavy, 'right', .8); if (gp > .85) { txt('ELDİVEN GERİ SEKTİ!', 640, 680, 26, '#facc15', F.heavy, 'center', 1); } }
    else if (t < 18.6) { const hit = Math.max(0, Math.sin(k01(t, 15.0, 16.0) * PI * 2) * (1 - k01(t, 15.0, 16.4))); shk = shake(t, 15.0, .6, 22); netView(t, hit, 320, 200); impactFrame(t, 15.0, .1); animeTitle('GOL! 3 - 2', 640, 300, 104, '#facc15', k01(t, 15.2, 15.4), { pop: true, glow: '#f97316' }); golBant(t, 15.8, 18.6, '10', 'GOL · ARAS BULUT YILDIZ', '90+2', 'KARTAL ŞUTU'); tvBug(t, '3 - 2'); confetti(t, 15.2, 640, 120, 200); chantTxt(t, 16.0, 18.6, 'BU-LUT!  BU-LUT!', 690); }
    else if (t < 24.0) { // Gökkuşağı Çalımı, Mert slides in
      pitchShot(t, 2200 + t * 200, { blur: 3 }); const q = k01(t, 19.0, 21.2); const pts = []; for (let i = 0; i <= 20; i++) { const k = i / 20 * q; pts.push([lerp(500, 780, k), 640 - Math.sin(k * PI) * 430]); }
      if (q > 0) rainbowTrail(pts, 7, 1 - k01(t, 22.5, 23.2)); const by = q < 1 ? 640 - Math.sin(q * PI) * 430 : 640; const bx = lerp(500, 780, q);
      const fall = k01(t, 22.0, 22.6); g.save(); if (fall > 0) { g.translate(600, 720); g.rotate(fall * 1.2); g.translate(-600, -720); } player('aras', 600, 720, .85, q > 0 && q < .3 ? { ...STAND, rt: [-1.4, .1], lt: [.3, .9], lean: .1 } : RUN(t * 10), { num: '10', expr: fall > 0 ? 'shock' : 'fierce', look: [1, -.4] }); g.restore();
      const sl = k01(t, 21.4, 22.3); if (t > 21.0) { g.save(); g.translate(lerp(1300, 700, eOut(sl)), 740); g.rotate(-1.1); player('mert', 0, 0, .8, { ...STAND, rt: [1.3, .1], lt: [.4, .8], la: [1.6, .3] }, { num: '8', dir: -1, expr: 'fierce' }); g.restore(); for (let i = 0; i < 20; i++) { g.fillStyle = '#4ade80'; g.fillRect(lerp(1300, 700, sl) + 80 + rnd(i) * 200, 720 - rnd(i + 3) * 80 * sl, 6, 10); } }
      ball(bx, by, 26, t * 15, { shadowY: 0 }); if (t > 19.1 && t < 21.4) animeTitle('GÖKKUŞAĞI ÇALIMI!', 640, 130, 70, '#ffffff', k01(t, 19.2, 19.5), { pop: true, glow: '#a855f7' });
      if (t > 22.4) { impactFrame(t, 22.4, .1); surprise(t, t - 22.6, 640, 200, 'FAUL!'); } }
    else if (t < 26.6) { blurStadium(t, { blur: 6 }); cardArm(t, 24.4); txt('SARI KART', 360, 330, 64, '#facc15', F.disp, 'center', eOut(k01(t, 24.8, 25.2)), { stroke: '#0e0c18', sw: 10 }); txt('MERT · 8', 360, 410, 36, '#ffffff', F.disp, 'center', eOut(k01(t, 25.0, 25.4))); }
    else if (t < 35.0) { // fair play: Mert helps Bulut up
      pitchShot(t, 2600, { blur: 5 }); const up = eInOut(k01(t, 28.2, 29.6)); g.save(); g.translate(560, 730); g.rotate((1 - up) * 1.25); player('aras', 0, 0, .85, { ...STAND, ra: [lerp(2.6, 1.6, up), .1] }, { num: '10', expr: talking('B') ? 'happy' : 'calm', look: [1, -.3] }); g.restore();
      player('mert', 820, 730, .85, { ...STAND, la: [lerp(1.9, 1.5, up), .1], lean: (1 - up) * .35 }, { num: '8', dir: -1, expr: talking('X') ? 'calm' : 'happy', look: [-1, .2] });
      if (t > 31.2) { animeTitle('FAIR PLAY', 640, 130, 60, '#86efac', k01(t, 31.3, 31.6), { pop: true }); } }
    else if (t < 39.4) { // free kick: wall, Kenan behind the ball, 90+4
      pitchShot(t, 3000, { blur: 2 }); for (let i = 0; i < 4; i++) player(['d1', 'd2', 'd3', 'mert'][i], 760 + i * 95, 650, .5, { ...STAND, la: [.4, 1.4], ra: [-.4, 1.4] }, { num: ['2', '4', '5', '8'][i], dir: -1, expr: 'shock' });
      g.fillStyle = 'rgba(255,255,255,.85)'; g.fillRect(1090, 360, 10, 230); g.fillRect(1090, 360, 190, 10); player('kenan', 300, 740, .85, { ...STAND, la: [.6, .4] }, { num: '9', expr: 'fierce', look: [1, -.3] }); ball(430, 710, 28, 0, { shadowY: 10 });
      ledBoard(150, 220, .45, [['+4', '#ef4444'], ['90:00', '#facc15']]); dBug(t, '3 - 2', '90+4'); }
    else if (t < 41.6) { // KASIRGA FALSOSU
      pitchShot(t, 3000, { blur: 2 }); for (let i = 0; i < 4; i++) player(['d1', 'd2', 'd3', 'mert'][i], 760 + i * 95, 650, .5, { ...STAND, la: [2.5, .3], ra: [-2.5, .3] }, { num: ['2', '4', '5', '8'][i], dir: -1, expr: 'shock', air: true, lift: -30 });
      const k = k01(t, 39.4, 41.6); player('kenan', 300, 740, .85, { ...STAND, rt: [-1.3, .1], la: [1.8, .4], lean: -.2 }, { num: '9', expr: 'shout', look: [1, -.3] });
      const bx = lerp(430, 1180, k), by = 710 - Math.sin(k * PI) * 420 + k * -40, bxx = bx - Math.sin(k * PI) * 160; swirl(t, bxx, by, 30 + k * 20, .9); ball(bxx, by, 28 - k * 10, t * 40, { shadowY: 0 }); animeTitle('KASIRGA FALSOSU!', 640, 120, 76, '#7dd3fc', k01(t, 39.6, 39.9), { pop: true, glow: '#38bdf8' }); }
    else if (t < 43.0) { const hit = Math.max(0, Math.sin(k01(t, 41.6, 42.6) * PI * 2) * (1 - k01(t, 41.6, 43))); netView(t, hit, 1000, 170); animeTitle('GOOOL!', 640, 300, 110, '#facc15', k01(t, 41.8, 42), { pop: true, glow: '#f97316' }); golBant(t, 42.0, 43.0, '9', 'GOL · KENAN MARİNİ', '90+4', 'KASIRGA FALSOSU · SERBEST VURUŞ'); }
    else if (t < 48.4) { stadium(t, { jump: Math.abs(Math.sin(t * 9)) * 14, lights: true }); fireworks(t, 43.6, 7); scoreboard(t, 390, 200, 500, 170, { score: '4 - 2', clock: 'MAÇ SONU' }); confetti(t, 43.2, 640, 80, 260); player('aras', 420, 760, .7, { ...STAND, la: [2.0, .6], ra: [-2.0, .6] }, { num: '10', expr: 'happy', air: true, lift: -Math.abs(Math.sin(t * 6)) * 60 }); player('kenan', 860, 760, .7, { ...STAND, la: [2.0, .6], ra: [-2.0, .6] }, { num: '9', expr: 'happy', air: true, dir: -1, lift: -Math.abs(Math.sin(t * 6 + 1)) * 60 }); chantTxt(t, 43.4, 48.4, 'KAR-TAL-LAR!  KAR-TAL-LAR!', 660); }
    else { mertBg(t); bust('mert', 640, 790, 1.0, { arms: 'thumb', expr: 'happy' }); streamUI(t, { name: 'ŞİMŞEK MERT', viewers: '9 120', col: '#0369a1', chat: [['@ece_k', 'Fair play 👏', 49.2], ['@bulut10', 'Rövanşta görüşürüz!', 50.4], ['@kuantum', 'miyav', 51.6]] }); if (t > 50.5) animeTitle('RÖVANŞTA GÖRÜŞÜRÜZ!', 640, 150, 56, '#7dd3fc', k01(t, 50.6, 50.9), { pop: true }); }
    if (shk[0] || shk[1]) { const img = g.getImageData(0, 0, W, H); g.putImageData(img, shk[0], shk[1]); }
    fade(1 - k01(t, 0, .3)); vignette(.15); caption('tv'); } };

// ================= s5: the match in data =================
function chartAxes(x, y, w, h, max, step, label) { g.strokeStyle = '#e2e8f0'; g.lineWidth = 3; g.beginPath(); g.moveTo(x, y - h); g.lineTo(x, y); g.lineTo(x + w, y); g.stroke();
  for (let v = 0; v <= max; v += step) { const yy = y - h * v / max; g.strokeStyle = 'rgba(226,232,240,.18)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x, yy); g.lineTo(x + w, yy); g.stroke(); txt(String(v), x - 14, yy, 20, '#e2e8f0', F.heavy, 'right'); }
  txt(label, x, y - h - 28, 20, '#cbd5e1', F.heavy, 'left'); }
function tally(x, y, n, k, col = '#ffffff') { const shown = Math.floor(n * k); for (let i = 0; i < shown; i++) { const grp = Math.floor(i / 5), j = i % 5, gx = x + grp * 70; g.strokeStyle = col; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); if (j < 4) { g.moveTo(gx + j * 14, y - 16); g.lineTo(gx + j * 14, y + 16); } else { g.moveTo(gx - 8, y + 16); g.lineTo(gx + 52, y - 16); } g.stroke(); } }
function dataBoard(t, title) { tahta(t, "NİBİRU HOCA'NIN TAHTASI"); g.fillStyle = 'rgba(4,20,12,.6)'; g.fillRect(170, 70, 900, 600); txt(title, 640, 104, 30, '#fde68a', F.disp, 'center', 1, { ls: 2 }); const sp = window.CAP && window.CAP.who; const map = { N: ['nibiru', 'NİBİRU HOCA', '#4dd4e6'], Z: ['zeynep', 'ZEYNEP', '#f472b6'], D: ['defne', 'DEFNE', '#f59e0b'], L: ['elif', 'ELİF', '#a78bfa'], T: ['mete', 'METE', '#22c55e'], Y: ['can', 'CAN', '#38bdf8'], B: ['aras', 'BULUT', '#dc2626'], K: ['kaan', 'KAAN', '#2fb37a'] }; const m = map[sp] || map.N; facecam(m[0], 1170, 150, 80, { name: m[1], ring: m[2], talk: true }); kuantum(1180, 650, .5, t); }
S.s5 = { d: 79, sfx: [[0, 'sy-fon-dusunme', .3], [.4, 'sy-zil', .5], [8.0, 'chalk', .6], [17.0, 'pop'], [17.6, 'pop'], [18.2, 'pop'], [18.8, 'pop'], [22.6, 'tick', .5], [30.2, 'chalk', .5], [37.6, 'pop'], [44.8, 'pop'], [46.9, 'tick', .5], [49.2, 'pop'], [49.8, 'pop'], [50.4, 'pop'], [55.1, 'tick', .5], [68.8, 'tick', .5], [70.8, 'sy-devam', 1.1]],
  draw(t) {
    if (t < 7.6) { dataBoard(t, 'MAÇIN VERİLERİ'); bust('nibiru', 150, 790, .85, { arms: 'point', look: [.6, -.2], expr: 'happy' });
      const items = [['ŞUT', '#facc15'], ['GOL TÜRÜ', '#f97316'], ['KORNER', '#38bdf8'], ['KART', '#ef4444']]; items.forEach(([s2, col], i) => labelChip(t, 1.5 + i * .9, 260 + (i % 2) * 300, 420 + Math.floor(i / 2) * 90, s2, col, '#0e0c18'));
      txt('KATEGORİK VERİ', 410, 330, 38, '#86efac', F.disp, 'center', eOut(k01(t, 5.2, 5.6))); }
    else if (t < 16.2) { dataBoard(t, 'ŞUTLAR · ÇETELE TABLOSU'); const k1 = k01(t, 8.2, 11.6), k2 = k01(t, 11.8, 15.2);
      const rows = [['Kartallar · isabetli', 6, k1, '#fca5a5'], ['Kartallar · isabetsiz', 6, k1, '#fca5a5'], ['Şimşekler · isabetli', 3, k2, '#7dd3fc'], ['Şimşekler · isabetsiz', 12, k2, '#7dd3fc']];
      rows.forEach(([lab, n, k, col], i) => { const y = 220 + i * 80; txt(lab, 200, y, 28, col, F.heavy, 'left'); tally(560, y, n, k, '#ffffff'); txt(String(n), 1060, y, 34, '#facc15', F.disp, 'center', k >= 1 ? 1 : 0); }); }
    else if (t < 24.0) { dataBoard(t, 'İSABETLİ VE İSABETSİZ ŞUTLAR'); const X0 = 300, Y0 = 520, Hh = 320; chartAxes(X0, Y0, 640, Hh, 15, 3, 'şut sayısı');
      const bars = [['Kartallar', 6, 6], ['Şimşekler', 3, 12]]; bars.forEach(([lab, a, b], i) => { const x = X0 + 90 + i * 300; const ka = eOut(k01(t, 17 + i * 1.2, 17.6 + i * 1.2)), kb = eOut(k01(t, 17.6 + i * 1.2, 18.2 + i * 1.2));
        g.fillStyle = '#22c55e'; g.fillRect(x, Y0 - Hh * a / 15 * ka, 90, Hh * a / 15 * ka); g.fillStyle = '#94a3b8'; g.fillRect(x + 100, Y0 - Hh * b / 15 * kb, 90, Hh * b / 15 * kb); txt(lab, x + 95, Y0 + 30, 26, '#ffffff', F.disp);
        if (ka >= 1) txt(String(a), x + 45, Y0 - Hh * a / 15 - 20, 26, '#bbf7d0', F.disp); if (kb >= 1) txt(String(b), x + 145, Y0 - Hh * b / 15 - 20, 26, '#e2e8f0', F.disp); });
      g.fillStyle = '#22c55e'; g.fillRect(990, 240, 26, 26); txt('isabetli', 1026, 253, 22, '#ffffff', F.heavy, 'left'); g.fillStyle = '#94a3b8'; g.fillRect(990, 280, 26, 26); txt('isabetsiz', 1026, 293, 22, '#ffffff', F.heavy, 'left');
      if (t > 22.3) bannerQ(t, 22.4, 'Hangi takım daha çok isabetli şut attı?', 640, 640); }
    else if (t < 29.8) { dataBoard(t, 'İSABETLİ VE İSABETSİZ ŞUTLAR'); const X0 = 300, Y0 = 520, Hh = 320; chartAxes(X0, Y0, 640, Hh, 15, 3, 'şut sayısı');
      [['Kartallar', 6, 6], ['Şimşekler', 3, 12]].forEach(([lab, a, b], i) => { const x = X0 + 90 + i * 300; g.fillStyle = '#22c55e'; g.fillRect(x, Y0 - Hh * a / 15, 90, Hh * a / 15); g.fillStyle = '#94a3b8'; g.fillRect(x + 100, Y0 - Hh * b / 15, 90, Hh * b / 15); txt(lab, x + 95, Y0 + 30, 26, '#ffffff', F.disp); txt(String(a), x + 45, Y0 - Hh * a / 15 - 20, 26, '#bbf7d0', F.disp); txt(String(b), x + 145, Y0 - Hh * b / 15 - 20, 26, '#e2e8f0', F.disp); });
      const k = eBack(k01(t, 25.6, 26.1)); if (k > 0) { g.save(); g.translate(435, 300); g.scale(k, k); g.strokeStyle = '#facc15'; g.lineWidth = 8; g.beginPath(); g.ellipse(0, 0, 80, 130, 0, 0, 7); g.stroke(); g.restore(); txt('Kartallar: 6 isabetli', 1010, 360, 30, '#facc15', F.disp, 'center', k); } }
    else if (t < 37.2) { dataBoard(t, 'GOL TÜRLERİ · SIKLIK TABLOSU'); const rows = [['Kartal Kanadı (ikili şut)', 1, '#fca5a5'], ['Yıldırım Pikesi', 1, '#fca5a5'], ['Kartal Şutu', 1, '#fca5a5'], ['Serbest vuruş: Kasırga Falsosu', 1, '#fca5a5'], ['Şimşekler: ayakla şut', 1, '#7dd3fc'], ['Şimşekler: kafa', 1, '#7dd3fc']];
      g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 2; g.strokeRect(200, 170, 880, 360); g.beginPath(); g.moveTo(760, 170); g.lineTo(760, 530); g.moveTo(940, 170); g.lineTo(940, 530); g.stroke(); txt('Gol türü', 480, 192, 24, '#fde68a', F.heavy); txt('Çetele', 850, 192, 24, '#fde68a', F.heavy); txt('Sıklık', 1010, 192, 24, '#fde68a', F.heavy);
      rows.forEach(([lab, n, col], i) => { const y = 250 + i * 48, k = k01(t, 30.4 + i * .8, 30.8 + i * .8); txt(lab, 220, y, 24, col, F.heavy, 'left', k); tally(840, y, n, k); txt(String(n), 1010, y, 28, '#facc15', F.disp, 'center', k); }); }
    else if (t < 49.0) { dataBoard(t, 'MAÇ OLAYLARI'); const rows = [['Korner · Kartallar', 5, '⚑', '#fca5a5'], ['Korner · Şimşekler', 3, '⚑', '#7dd3fc'], ['Faul', 1, '✕', '#ffffff'], ['Sarı kart', 1, '■', '#facc15']];
      rows.forEach(([lab, n, ic, col], i) => { const y = 220 + i * 86, k = k01(t, 37.6 + i * 1.4, 38.2 + i * 1.4); txt(lab, 210, y, 28, col, F.heavy, 'left', k); for (let j = 0; j < Math.floor(n * Math.min(1, k * 1.5)); j++) { if (ic === '■') { g.fillStyle = '#facc15'; rr(620 + j * 70, y - 26, 38, 52, 6); g.fill(); } else if (ic === '⚑') { g.fillStyle = '#facc15'; g.fillRect(622 + j * 70, y - 28, 5, 56); g.fillStyle = '#ef4444'; g.beginPath(); g.moveTo(627 + j * 70, y - 28); g.lineTo(667 + j * 70, y - 16); g.lineTo(627 + j * 70, y - 4); g.fill(); } else txt('✕', 640 + j * 70, y, 44, '#ffffff', F.disp); } });
      txt('⚑ = 1 korner', 1000, 520, 22, '#e2e8f0', F.heavy, 'center'); if (t > 46.7) bannerQ(t, 46.8, 'Toplam kaç korner kullanıldı?', 640, 640); }
    else if (t < 57.0) { dataBoard(t, 'TRİBÜN ANKETİ · MAÇIN OYUNCUSU'); const X0 = 300, Y0 = 530, Hh = 300; chartAxes(X0, Y0, 640, Hh, 16, 2, 'oy sayısı');
      [['Bulut', 14, '#dc2626'], ['Kenan', 10, '#1e3a8a'], ['Mert', 6, '#38bdf8']].forEach(([lab, v, col], i) => { const x = X0 + 70 + i * 200, k = eOut(k01(t, 49.4 + i * .6, 50.2 + i * .6)); g.fillStyle = col; g.fillRect(x, Y0 - Hh * v / 16 * k, 120, Hh * v / 16 * k); g.strokeStyle = '#ffffff'; g.lineWidth = 3; g.strokeRect(x, Y0 - Hh * v / 16 * k, 120, Hh * v / 16 * k); txt(lab, x + 60, Y0 + 30, 26, '#ffffff', F.disp); if (k >= 1) txt(String(v), x + 60, Y0 - Hh * v / 16 - 20, 28, '#facc15', F.disp); });
      if (t > 54.9) bannerQ(t, 55.0, 'Ankete göre maçın oyuncusu kim?', 640, 640); }
    else if (t < 70.7) { dataBoard(t, 'TRİBÜN ANKETİ · MAÇIN OYUNCUSU'); const X0 = 300, Y0 = 530, Hh = 300; chartAxes(X0, Y0, 640, Hh, 16, 2, 'oy sayısı');
      [['Bulut', 14, '#dc2626'], ['Kenan', 10, '#1e3a8a'], ['Mert', 6, '#38bdf8']].forEach(([lab, v, col], i) => { const x = X0 + 70 + i * 200; g.fillStyle = col; g.fillRect(x, Y0 - Hh * v / 16, 120, Hh * v / 16); g.strokeStyle = '#ffffff'; g.lineWidth = 3; g.strokeRect(x, Y0 - Hh * v / 16, 120, Hh * v / 16); txt(lab, x + 60, Y0 + 30, 26, '#ffffff', F.disp); txt(String(v), x + 60, Y0 - Hh * v / 16 - 20, 28, '#facc15', F.disp); });
      
      if (t > 63.5 && t < 68.7) { const k = eBack(k01(t, 63.6, 64.1)); g.save(); g.translate(440, 260); g.scale(k, k); g.fillStyle = '#facc15'; starShape(0, 0, 46, '#facc15'); g.restore(); txt('EN ÇOK OY', 560, 262, 24, '#facc15', F.disp, 'center', k); }
      if (t > 68.7) bannerQ(t, 68.8, 'Bulut ile Kenan arasında kaç oy fark var?', 640, 640); }
    else if (t < 75.6) { mertBg(t); bust('mert', 640, 790, .9, { arms: 'thumb', expr: 'happy' }); vlogFrame(t, t - 70.7); bust('kaan', 1120, 820, .55, { arms: 'mic', expr: 'happy' }); txt("MERT'İN VLOGU", 640, 140, 64, '#ffffff', F.disp, 'center', eOut(k01(t, 71, 71.5)), { stroke: '#0e0c18', sw: 10 }); }
    else endCard(t, 75.6, "Mert'in Vlogu");
    fade(1 - k01(t, 0, .3)); vignette(.15); caption('tv'); } };
