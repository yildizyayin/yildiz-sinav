// ================= MAT.5.3.5 — Çokgenler Evreni (2D kapı + 3D low-poly evren) =================
OUTFIT.aras = { style: 'hoodie', c1: '#dc2626', c2: '#b91c1c', bottom: 'pants', b: '#1e3a8a', shoe: '#f8fafc' };
OUTFIT.kenan = { style: 'shirt', c1: '#2563eb', c2: '#ffffff', bottom: 'pants', b: '#334155', shoe: '#111827' };
EP_TITLE = 'ÇOKGENLER EVRENİ'; WHO.R = ['Köşegen', '#5eead4']; WHO.B = ['Bulut', '#ffd166']; WHO.M = ['Kenan', '#93c5fd'];
function portalDoor(t, open) { const x = 880, y = 150, w = 230, h = 425, hue = (t * 60) % 360;
  g.save(); g.globalCompositeOperation = 'lighter'; const glow = g.createRadialGradient(x + w / 2, y + h / 2, 40, x + w / 2, y + h / 2, 420); glow.addColorStop(0, `rgba(120,220,255,${.35 + .25 * open})`); glow.addColorStop(1, 'rgba(120,80,255,0)'); g.fillStyle = glow; g.fillRect(x - 400, y - 300, w + 800, h + 700); g.restore();
  g.fillStyle = '#3b2a6b'; rr(x - 16, y - 16, w + 32, h + 16, 14); g.fill();
  g.save(); rr(x, y, w, h, 8); g.clip(); const bg = g.createLinearGradient(x, y, x, y + h); bg.addColorStop(0, '#22d3ee'); bg.addColorStop(.5, '#a78bfa'); bg.addColorStop(1, '#f0abfc'); g.fillStyle = bg; g.fillRect(x, y, w, h);
  for (let i = 0; i < 14; i++) { const n = 3 + (i % 4), r = 18 + (i * 7) % 40, a = t * (1 + i % 3) * .8 + i, px = x + w / 2 + Math.cos(i * 2.1 + t * .7) * (30 + i * 4), py = y + h / 2 + Math.sin(i * 1.7 + t * .9) * (60 + i * 8);
    g.save(); g.translate(px, py); g.rotate(a); g.strokeStyle = `hsla(${(hue + i * 40) % 360},100%,92%,.9)`; g.lineWidth = 4; g.beginPath(); for (let k = 0; k <= n; k++) { const q = k / n * Math.PI * 2; g.lineTo(Math.cos(q) * r, Math.sin(q) * r); } g.stroke(); g.restore(); }
  const pw = w * (1 - .88 * open); const wood = g.createLinearGradient(x, 0, x + pw, 0); wood.addColorStop(0, '#7c3aed'); wood.addColorStop(1, '#5b21b6'); g.fillStyle = wood; g.fillRect(x, y, pw, h);
  if (pw > 40) { g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(x + pw * .15, y + 30, pw * .7, h * .38); g.fillRect(x + pw * .15, y + h * .5, pw * .7, h * .4); g.fillStyle = '#fde047'; g.beginPath(); g.arc(x + pw * .85, y + h * .52, 9, 0, 7); g.fill(); }
  g.restore(); g.save(); g.globalCompositeOperation = 'lighter'; g.strokeStyle = `rgba(160,240,255,${.6 + .3 * Math.sin(t * 8)})`; g.lineWidth = 5; g.strokeRect(x - 2, y - 2, w + 4, h + 4); g.restore();
  g.fillStyle = '#0e0c18'; rr(x - 10, y - 70, w + 20, 44, 10); g.fill(); txt('? ? ?', x + w / 2, y - 48, 24, '#a5f3fc', F.heavy); }
function polyPath(n, r, rot = -Math.PI / 2) { g.beginPath(); for (let i = 0; i < n; i++) { const a = rot + i / n * Math.PI * 2; i ? g.lineTo(Math.cos(a) * r, Math.sin(a) * r) : g.moveTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); }
function hud(n, a = 1) { if (a <= 0) return; g.save(); g.globalAlpha = a; g.fillStyle = 'rgba(14,12,24,.78)'; rr(24, 22, 330, 74, 16); g.fill(); g.strokeStyle = '#67e8f9'; g.lineWidth = 3; g.stroke();
  txt('KÖPRÜ', 74, 59, 24, '#a5f3fc', F.disp, 'center', 1, { ls: 2 }); const cols = ['#f59e0b', '#22d3ee', '#a855f7', '#10b981'], ns = [4, 5, 6, 3];
  for (let i = 0; i < 4; i++) { g.save(); g.translate(150 + i * 46, 59); polyPath(ns[i], 17, ns[i] === 4 ? -Math.PI / 4 : -Math.PI / 2); if (i < n) { g.fillStyle = cols[i]; g.fill(); } g.strokeStyle = i < n ? '#ffffff' : 'rgba(255,255,255,.4)'; g.lineWidth = 3; g.stroke(); g.restore(); }
  txt(n + '/4', 316, 59, 26, '#ffffff', F.heavy); g.restore(); }
function siraSende(t, t0, t1) { if (t < t0 || t > t1) return; const k = eBack(k01(t, t0, t0 + .4)), p = 1 + .05 * Math.sin(t * 8); g.save(); g.translate(640, 70); g.scale(k * p, k * p);
  g.fillStyle = '#facc15'; rr(-190, -36, 380, 72, 36); g.fill(); g.strokeStyle = '#0e0c18'; g.lineWidth = 5; g.stroke();
  g.fillStyle = '#0e0c18'; rr(-170, -16, 52, 32, 12); g.fill(); g.fillStyle = '#facc15'; g.fillRect(-160, -3, 16, 6); g.fillRect(-155, -8, 6, 16); g.beginPath(); g.arc(-131, -4, 4, 0, 7); g.arc(-127, 5, 4, 0, 7); g.fill();
  txt('SIRA SENDE!', 30, 2, 40, '#0e0c18', F.disp, 'center', 1, { ls: 3 }); g.restore(); }
function chips() { for (const it of W3.SCREEN) { const [x, y, s, col] = it; g.font = `24px ${F.heavy}`; const w = g.measureText(s).width + 36; g.fillStyle = col || '#ffffff'; rr(x - w / 2, y - 22, w, 44, 22); g.fill(); g.strokeStyle = '#0e0c18'; g.lineWidth = 4; g.stroke(); txt(s, x, y, 24, '#0e0c18', F.heavy); } }
function gl(sid, t) { g.drawImage(W3.render3D(sid, t), 0, 0); chips(); }
function whiteIn(t, t0, d) { const a = 1 - k01(t, t0, t0 + d); if (a > 0) { g.fillStyle = `rgba(255,255,255,${a})`; g.fillRect(0, 0, W, H); } }
function corridorDoor(t) {
  const zoom = 1 + 5 * Math.pow(eInOut(k01(t, 10.6, 12)), 2), cx = 640 + 355 * eInOut(k01(t, 10.2, 11.6)), cy = 360 + 30 * eInOut(k01(t, 10.2, 11.6));
  camera(t, () => { sunnyCorridor(t); portalDoor(t, eInOut(k01(t, 7.2, 8.2)));
    const walk = (x0, x1, t0, t1) => x0 + (x1 - x0) * k01(t, t0, t1);
    const bx = t < 1.6 ? walk(300, 520, 0, 1.6) : t < 8.4 ? 520 + 60 * k01(t, 6.6, 8.4) : walk(580, 1010, 8.4, 10.0), kx = t < 1.6 ? walk(120, 360, 0, 1.6) : t < 8.6 ? 360 + 60 * k01(t, 6.8, 8.6) : walk(420, 975, 8.6, 10.4);
    const mvB = (t < 1.6 || (t > 6.6 && t < 10.0)), mvK = (t < 1.6 || (t > 6.8 && t < 10.4)); const kitty = t < 9 ? walk(-120, 230, 0.4, 2.4) : walk(230, 990, 9.2, 10.9);
    if (t < 10.4) student('kenan', kx, 640, .5 - .08 * k01(t, 10.0, 10.4), mvK ? RUN(t * 7, .35) : { ...STAND, la: talking('M') ? [.9, .6] : [.15, .25] }, { expr: 'happy', look: [1, 0] });
    if (t < 10.0) student('aras', bx, 650, .5 - .08 * k01(t, 9.6, 10.0), mvB ? RUN(t * 7 + 1, .35) : { ...STAND, la: [1.6, .3] }, { expr: talking('B') ? 'shout' : 'happy', look: [1, 0] });
    if (t < 10.9) kuantum(kitty, 660, .55, t, { jump: t < 2.4 || t > 9.2 });
    for (const [t0, px] of [[10.0, 1010], [10.4, 975]]) { const q = k01(t, t0, t0 + .5); if (q > 0 && q < 1) { g.save(); g.globalCompositeOperation = 'lighter'; g.strokeStyle = `rgba(200,250,255,${1 - q})`; g.lineWidth = 10 * (1 - q) + 2; g.beginPath(); g.arc(px, 450, 40 + 160 * q, 0, 7); g.stroke(); g.restore(); } }
  }, { zoom, cx, cy });
  const wf = k01(t, 11.3, 12); if (wf > 0) { g.fillStyle = `rgba(255,255,255,${wf})`; g.fillRect(0, 0, W, H); } }
S.s1 = { d: 24, sfx: [[0, 'jen-okul-full', 1.6], [12, 'whoosh'], [12.2, 'sy-fon-dusunme', .35], [19.2, 'sy-kapi', .9], [19.3, 'sparkle'], [22, 'whoosh'], [22.4, 'whoosh'], [22.9, 'sy-whoosh', .8]],
  draw(t) { if (t < 12) return JEN2(t); corridorDoor(t - 12); caption(); } };
S.s2 = { d: 29, sfx: [[0, 'evren-oyun', .5], [0, 'sparkle'], [6.6, 'whoosh'], [6.9, 'sy-miyav'], [7.4, 'thump', .8], [10.2, 'unlock', .7], [15.5, 'sy-vurgu', .5]], draw(t) { gl('s2', t); hud(0, k01(t, 16, 16.6)); whiteIn(t, 0, .6); caption(); } };
S.s3 = { d: 31, sfx: [[0, 'evren-oyun', .5], [3.6, 'pop'], [4.5, 'pop'], [5.4, 'pop'], [7.3, 'type', .6], [8.6, 'buzz', .7], [8.6, 'alert', .5], [10.4, 'sy-miyav'], [10.7, 'boom', .5], [16.4, 'tick'], [17.5, 'tick'], [18.6, 'tick'], [19.7, 'tick'], [20.9, 'ding'], [22.7, 'sy-vurgu', .7], [26.6, 'whoosh'], [27.8, 'sparkle'], [27.8, 'ding']],
  draw(t) { gl('s3', t); hud(W3.STATE.bridge); siraSende(t, 22.6, 26.7); caption(); } };
S.s4 = { d: 28.5, sfx: [[0, 'evren-oyun', .5], [.5, 'sy-top', .6], [5.2, 'type', .6], [6, 'ding', .6], [7.6, 'buzz', .6], [13.7, 'sy-vurgu', .7], [16.8, 'whoosh'], [18, 'sparkle'], [18, 'ding'], [20.8, 'sy-vurgu', .7], [25.15, 'tick'], [25.3, 'tick'], [25.45, 'tick'], [25.6, 'tick'], [25.75, 'tick'], [25.9, 'tick'], [26.3, 'whoosh'], [27.5, 'sparkle'], [27.5, 'ding']],
  draw(t) { gl('s4', t); hud(W3.STATE.bridge); siraSende(t, 13.6, 16.9); siraSende(t, 20.7, 25.0); caption(); } };
S.s5 = { d: 32, sfx: [[0, 'evren-oyun', .5], [.8, 'pop'], [1.6, 'pop'], [2.4, 'buzz', .6], [6.2, 'pop'], [6.7, 'ding'], [8.6, 'whoosh'], [9.8, 'sparkle'], [9.8, 'ding'], [10.4, 'sy-zafer', .7], [10.6, 'firework', .6], [28.4, 'sy-kapi', .9], [30.6, 'sy-whoosh', .8]],
  draw(t) { gl('s5', t); hud(W3.STATE.bridge, 1 - k01(t, 13.5, 14.2)); siraSende(t, 2.6, 5.4); const wf = k01(t, 30.8, 32); if (wf > 0) { g.fillStyle = `rgba(255,255,255,${wf})`; g.fillRect(0, 0, W, H); } caption(); } };
function hexInMouth(x, y, t) { g.save(); g.translate(x, y); g.rotate(Math.sin(t * 3) * .1); g.fillStyle = '#a855f7'; polyPath(6, 18, 0); g.fill(); g.strokeStyle = '#ffffff'; g.lineWidth = 3; g.stroke(); g.restore(); }
S.s6 = { d: 29, sfx: [[21.6, 'crowd', .35], [22.4, 'whistle', .5], [24.2, 'sparkle'], [0, 'sy-whoosh', .8], [.5, 'sy-kapi', .8], [1.1, 'thump'], [1.5, 'thump'], [14.6, 'sy-kapi', .6], [15.0, 'sy-miyav'], [15.2, 'sparkle'], [17.6, 'sy-devam', 1.0]],
  draw(t) { library(t); const op = eInOut(k01(t, .3, .7)) * (1 - eInOut(k01(t, 2.4, 2.9))) + eInOut(k01(t, 14.4, 14.8)) * (1 - eInOut(k01(t, 15.8, 16.3))); const da = 1 - k01(t, 16.4, 17.2);
    if (da > 0) { g.save(); g.globalAlpha = da; portalDoor(t, op); g.restore(); }
    const tb = eOut(k01(t, .6, 1.5)), tk = eOut(k01(t, 1.0, 1.9)); const bx = lerp(990, 520, tb), kx = lerp(990, 760, tk), by = 700 - Math.sin(tb * Math.PI) * 90, ky = 700 - Math.sin(tk * Math.PI) * 90;
    if (t > .6) student('aras', bx, by, .5, tb < 1 ? { ...STAND, la: [2.4, .3], ra: [2.3, .3] } : { ...STAND, la: talking('B') ? [1.2, .6] : [.15, .25] }, { expr: talking('B') ? 'shout' : 'happy', look: [t < 2 ? -1 : .6, 0], air: tb < 1 });
    if (t > 1.0) student('kenan', kx, ky, .5, tk < 1 ? { ...STAND, la: [2.4, .3], ra: [2.3, .3] } : { ...STAND, ra: talking('M') ? [1.4, .3] : [-.15, .25] }, { expr: 'happy', look: [t < 2.2 ? -1 : -.6, 0], dir: -1, air: tk < 1 });
    if (t > 14.8) { const kc = eOut(k01(t, 14.8, 15.6)); const cx = lerp(990, 640, kc), cy = 700 - Math.sin(kc * Math.PI) * 70; kuantum(cx, cy, .55, t, { jump: false }); hexInMouth(cx + 30, cy - 50, t); }
    caption();
    const e = k01(t, 17.6, 18.3); if (e > 0) { g.fillStyle = `rgba(46,16,101,${e})`; g.fillRect(0, 0, W, H);
      for (let i = 0; i < 12; i++) { g.save(); g.globalAlpha = e * .5; g.translate(100 + i * 100, 120 + (i % 3) * 200 + Math.sin(t + i) * 20); g.rotate(t * .5 + i); g.strokeStyle = ['#f59e0b', '#22d3ee', '#a855f7', '#10b981'][i % 4]; g.lineWidth = 5; polyPath(3 + i % 5, 30); g.stroke(); g.restore(); }
      txt('ÇOKGENLER EVRENİ', 640, 320, 96, '#ffffff', F.disp, 'center', eOut(k01(t, 18, 18.6)), { ls: 6 }); txt('ANUNEX SINIFI · 5. SINIF MATEMATİK', 640, 420, 30, '#fde68a', F.heavy, 'center', eOut(k01(t, 18.5, 19.1)), { ls: 3 }); }
    teaser6(t); } };
// Owner, 24 Dec 2026: a suspicious hint that next year brings a match in the Polygon Universe.
function teaser6(t) {
  const e = k01(t, 21, 21.8); if (e <= 0) return;
  g.fillStyle = `rgba(8,6,24,${e})`; g.fillRect(0, 0, W, H);
  for (const [lx, dir] of [[140, 1], [1140, -1]]) { const gr = g.createLinearGradient(lx, 0, lx + dir * 420, 600); gr.addColorStop(0, `rgba(255,250,220,${.35 * e})`); gr.addColorStop(1, 'rgba(255,250,220,0)');
    g.fillStyle = gr; g.beginPath(); g.moveTo(lx - 30, 0); g.lineTo(lx + 30, 0); g.lineTo(lx + dir * 520, 640); g.lineTo(lx + dir * 260, 640); g.closePath(); g.fill(); }
  g.fillStyle = `rgba(22,101,52,${e})`; g.beginPath(); g.ellipse(640, 720, 760, 170, 0, 0, Math.PI * 2); g.fill();
  g.strokeStyle = `rgba(255,255,255,${.6 * e})`; g.lineWidth = 3; g.beginPath(); g.ellipse(640, 690, 170, 40, 0, 0, Math.PI * 2); g.stroke();
  // a football is a polygon ball: pentagons and hexagons
  const k = eOut(k01(t, 21.8, 23)), bx = 640, by = lerp(-120, 560, k) - Math.abs(Math.sin(k01(t, 23, 26) * Math.PI * 2)) * 40 * (t < 26 ? 1 : 0), R = 92, rot = t * 1.6;
  g.save(); g.translate(bx, by); g.globalAlpha = e;
  g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(0, 690 - by, R * .9, 16, 0, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.arc(0, 0, R, 0, Math.PI * 2); g.fillStyle = '#f8fafc'; g.fill(); g.save(); g.clip();
  g.rotate(rot); g.strokeStyle = '#334155'; g.lineWidth = 3;
  const pent = (x, y, r, a, fill) => { g.beginPath(); for (let i = 0; i < 5; i++) { const q = a + i * Math.PI * 2 / 5 - Math.PI / 2; g.lineTo(x + Math.cos(q) * r, y + Math.sin(q) * r); } g.closePath(); g.fillStyle = fill; g.fill(); g.stroke(); };
  pent(0, 0, 30, 0, '#a855f7');
  for (let i = 0; i < 5; i++) { const q = i * Math.PI * 2 / 5 - Math.PI / 2 + Math.PI / 5; const x = Math.cos(q) * 78, y = Math.sin(q) * 78; pent(x, y, 26, q + Math.PI / 2 + Math.PI / 5, ['#f59e0b', '#22d3ee', '#10b981', '#ef4444', '#3b82f6'][i]);
    const q2 = q - Math.PI / 5; g.beginPath(); g.moveTo(Math.cos(q2) * 26, Math.sin(q2) * 26); g.lineTo(Math.cos(q2) * 60, Math.sin(q2) * 60); g.stroke(); }
  g.restore(); g.beginPath(); g.arc(0, 0, R, 0, Math.PI * 2); g.lineWidth = 4; g.strokeStyle = '#0f172a'; g.stroke();
  g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.ellipse(-30, -38, 26, 14, -.6, 0, Math.PI * 2); g.fill(); g.restore();
  const q1 = eOut(k01(t, 23.2, 23.9)), q2 = eOut(k01(t, 25.2, 25.9));
  txt('Çokgenler Evreni\'nde bir MAÇ mı planlanıyor?', 640, 150, 50, '#fde68a', F.disp, 'center', q1, { ls: 1 });
  for (let i = 0; i < 3; i++) txt('?', 470 + i * 170 + Math.sin(t * 3 + i) * 10, 330 + Math.cos(t * 2 + i) * 10, 64, ['#a855f7', '#22d3ee', '#f59e0b'][i], F.disp, 'center', q1 * .8);
  txt('Seneye görüşürüz...', 640, 232, 40, '#ffffff', F.heavy, 'center', q2, { ls: 2 });
  g.fillStyle = `rgba(0,0,0,${k01(t, 28.2, 29)})`; g.fillRect(0, 0, W, H);
}
