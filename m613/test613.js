for (const k of Object.keys(S)) delete S[k];
WHO.O = ['Leyla Öğretmen', '#5eead4']; WHO.B = ['Bulut', '#ffd166']; WHO.M = ['Kenan', '#93c5fd']; WHO.L = ['Elif', '#f9a8d4'];
WHOKEY.leyla = 'O'; WHOKEY.aras = 'B'; WHOKEY.kenan = 'M'; WHOKEY.elif = 'L';
const IMG = {}; const platesReady = Promise.all(['sinif', 'koridor'].map((n) => new Promise((ok) => { const im = new Image(); im.onload = () => { IMG[n] = im; ok(); }; im.src = 'plates/' + n + '.jpg'; })));
function plate(n, z = 1) { const w = W * z, h = H * z; g.drawImage(IMG[n], (W - w) / 2, (H - h) / 2, w, h); }
function shadowUnder(x, y, w) { g.save(); g.fillStyle = 'rgba(60,30,10,.22)'; g.beginPath(); g.ellipse(x, y, w, w * .18, 0, 0, 7); g.fill(); g.restore(); }
S.t1 = { d: 5, draw(t) { plate('sinif');
  // tahtaya tebeşir: çarpan ağacı
  const cx = 836, top = 180; g.save(); g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 4; g.lineCap = 'round';
  const L = (a, b, c, d) => { g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); };
  L(cx, top + 22, cx - 70, top + 70); L(cx, top + 22, cx + 70, top + 70); L(cx + 70, top + 92, cx + 20, top + 140); L(cx + 70, top + 92, cx + 120, top + 140); g.restore();
  txt('12', cx, top, 40, '#fff', F.disp); txt('2', cx - 80, top + 86, 36, '#fde047', F.disp); txt('6', cx + 75, top + 82, 36, '#fff', F.disp); txt('2', cx + 15, top + 158, 36, '#fde047', F.disp); txt('3', cx + 125, top + 158, 36, '#fde047', F.disp);
  txt('12 = 2 × 2 × 3', cx, top + 205, 30, '#fde047', F.disp);
  shadowUnder(240, 712, 60); student('leyla', 240, 712, .66, { ...STAND, ra: [1.3, .3] }, { look: [1, 0] });
  for (const [k, x] of [['elif', 820], ['kenan', 960], ['aras', 1100]]) { shadowUnder(x, 712, 52); student(k, x, 712, .6, STAND, { dir: -1 }); }
  caption('tv'); } };
S.t2 = { d: 5, draw(t) { plate('koridor');
  const notes = [[795, 190, 'BİLİM\n12'], [883, 143, 'SATRANÇ\n13'], [1023, 143, 'MÜZİK\n9'], [892, 290, 'KULÜPLER'], [795, 300, 'RESİM\n15'], [1025, 260, 'SPOR\n11']];
  for (const [x, y, s] of notes) { const [a, b] = s.split('\n'); txt(a, x, b ? y - 14 : y, b ? 15 : 22, '#1e293b', F.heavy); if (b) txt(b, x, y + 14, 26, '#b91c1c', F.disp); }
  shadowUnder(330, 712, 52); student('aras', 330, 712, .6, { ...STAND, ra: [2.3, .4] }, { look: [1, -.3] });
  shadowUnder(470, 712, 52); student('elif', 470, 712, .6, STAND, { look: [1, -.3] }); kuantum(600, 700, .45, t);
  caption('tv'); } };
