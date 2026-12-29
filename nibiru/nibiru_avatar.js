// ===== ANUNEX ortak karakter modülü: Nibiru Hoca konuşan avatar =====
// Kaynak: sahibin Nibiru Hoca görseli (yeniden çizim yok). Ağız pozları sahibin 8 ağız görselinden, Rhubarb Lip Sync zamanlamasıyla.
// Kullanım: sahne kodu hiçbir şey çağırmaz; Nibiru (N) konuşurken sağ alt köşede yumuşakça belirir, bitince kaybolur.
(function () {
  const SHAPES = { X: 'X', A: 'MBP', B: 'S', C: 'E', D: 'A', E: 'O', F: 'U', G: 'FV', H: 'L' };
  const IMGS = {}; const base = window.NIBIRU_DIR || 'nibiru/';
  window.NIBREADY = Promise.all(['X', 'MBP', 'A', 'E', 'O', 'U', 'FV', 'L', 'S'].map((k) => new Promise((ok, no) => { const im = new Image(); im.onload = () => { IMGS[k] = im; ok(); }; im.onerror = () => no(new Error('nibiru ' + k)); im.src = base + 'kare_' + k + '.png'; })));
  const CFG = window.NIBIRU_POS || { x: 1182, y: 566, r: 92 };
  const EYES = [[300, 317], [401, 317]], SK = '#f3b47f';
  let last = null;
  function shapeAt(cap, T) { if (!cap || !cap.lip) return 'X'; const u = T - cap.a; for (const [a, b, v] of cap.lip) if (u >= a && u < b) return SHAPES[v] || 'X'; return 'X'; }
  function blink(T) { const p = (T * 1000 / 3700) % 1, q = (T + 1.7) % 5.3; const k = p < .045 ? Math.sin(p / .045 * Math.PI) : (q < .16 ? Math.sin(q / .16 * Math.PI) : 0); return k; }
  window.nibiruAvatar = function (T, cap) {
    const talk = cap && cap.who === 'N';
    if (talk) last = { a: cap.a, b: cap.b, cap };
    if (last && (T < last.a - .05 || T > last.b + .6)) last = talk ? last : null;
    if (!last) return;
    const fin = k01(T, last.a - .25, last.a + .1), fout = 1 - k01(T, last.b + .15, last.b + .55), al = Math.min(fin, fout); if (al <= 0) return;
    const im = IMGS[talk ? shapeAt(cap, T) : 'X']; if (!im) return;
    const { x, y, r } = CFG, sc = eOut(al) * .15 + .85;
    g.save(); g.globalAlpha = al; g.translate(x, y); g.scale(sc, sc);
    g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = 18; g.fillStyle = '#9cc8f5'; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); g.shadowBlur = 0;
    g.save(); g.beginPath(); g.arc(0, 0, r, 0, 7); g.clip();
    const tilt = talk ? Math.sin(T * 1.9) * .025 : 0, bob = talk ? Math.sin(T * 3.1) * 1.2 : 0, S2 = (2 * r) / 658 * 1.45;
    g.translate(0, bob); g.rotate(tilt); g.scale(S2, S2); g.translate(-329, -372); g.drawImage(im, 0, 0);
    const bk = blink(T); if (bk > .05) for (const [ex, ey] of EYES) { g.save(); g.beginPath(); g.ellipse(ex, ey, 25, 21, 0, 0, 7); g.clip(); g.fillStyle = SK; g.fillRect(ex - 30, ey - 24, 60, 46 * bk); g.strokeStyle = '#3b1f10'; g.lineWidth = 4; g.beginPath(); g.moveTo(ex - 26, ey - 24 + 46 * bk); g.quadraticCurveTo(ex, ey - 20 + 46 * bk, ex + 26, ey - 24 + 46 * bk); g.stroke(); g.restore(); }
    g.restore();
    g.strokeStyle = '#4dd4e6'; g.lineWidth = 5; g.shadowColor = '#4dd4e6'; g.shadowBlur = talk ? 22 : 8; g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke(); g.shadowBlur = 0;
    const w = tw('NİBİRU HOCA', 17, F.heavy) + 26; g.fillStyle = '#4dd4e6'; rr(-w / 2, r - 14, w, 28, 14); g.fill(); txt('NİBİRU HOCA', 0, r, 17, '#0b0b1a', F.heavy);
    g.restore();
  };
  // eski köşe kameraları artık çizilmez; avatar her karede kendiliğinden gelir
  const fc0 = facecam; facecam = function (key, ...rest) { if (key === 'nibiru') return; return fc0(key, ...rest); };
  const dv0 = window.drawV; window.drawV = (id, t, cap, tnow) => { const r = dv0(id, t, cap, tnow); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; window.nibiruAvatar(tnow, cap); return r; };
  window.ready = Promise.all([window.ready, window.NIBREADY]).then(() => true);
})();
