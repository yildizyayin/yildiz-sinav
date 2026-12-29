// PLATES: ["kamp"]
// MAT.6.2.2 · Göl Kenarında Kamp: Ateş Böceği Örüntüsü (Nisan) — sayı örüntüleri
function fireflies(t, n, cx = 640, y = 150, labels = true) { for (let i = 0; i < n.length; i++) { const x = cx + (i - (n.length - 1) / 2) * 150; const fl = .6 + .4 * Math.sin(t * 5 + i);
  g.save(); const gr = g.createRadialGradient(x, y, 2, x, y, 46); gr.addColorStop(0, `rgba(253,224,71,${fl})`); gr.addColorStop(1, 'rgba(253,224,71,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, 46, 0, 7); g.fill(); g.restore();
  if (labels) { g.save(); g.fillStyle = 'rgba(15,23,42,.8)'; rr(x - 40, y + 44, 80, 50, 12); g.fill(); g.restore(); txt(String(n[i]), x, y + 70, 32, n[i] === '?' ? '#4dd4e6' : '#fde68a', F.disp); }
  if (i && labels && n[i - 1] !== '' && n.step) txt(n.step, x - 75, y - 40, 22, '#86efac', F.heavy); } }
function stakes(t, k, ans) { darkPanel(220, 70, 840, 280); for (let i = 0; i < k; i++) { const x0 = 320 + i * 100; g.save(); g.strokeStyle = '#fbbf24'; g.lineWidth = 6; g.beginPath(); g.moveTo(x0, 300); g.lineTo(x0 + 50, 150); g.lineTo(x0 + 100, 300); g.closePath(); g.stroke(); g.restore(); }
  for (let i = 0; i <= k * 2; i++) { const x = 320 + i * 50, y = i % 2 ? 150 : 300; g.fillStyle = '#ef4444'; g.beginPath(); g.arc(x, y, 9, 0, 7); g.fill(); }
  txt(`${k} üçgen → ${ans ?? '?'} kazık`, 640, 335, 28, ans ? '#4ade80' : '#4dd4e6', F.disp); }
const ser = (a, step) => Object.assign(a, { step });
mk('s1', { bg: ['kamp', 1.02], lay: 'saha', title: ['6-A KAMPTA', 'ATEŞ BÖCEĞİ ÖRÜNTÜSÜ', 'Sayı örüntüleri'], pre: (t) => { if (t > 4.6) fireflies(t, ser([1, 3, 5, 7], t > 11.5 ? '+2' : null)); if (t < 4.1) nibiruCam(t); }, items: [] });
mk('s2', { bg: ['kamp', 1.02], lay: 'saha', pre: (t) => fireflies(t, ser([1, 3, 5, 7, t > 11.2 ? 9 : '?'], '+2')),
  items: [{ s: 0, k: 'chip', text: 'KURAL: +2', y: 300, col: '#bbf7d0' }, { s: 1, k: 'q', text: 'SIRADAKİ TERİM?', y: 300 }, { s: 2, k: 'a', text: '7 + 2 = 9', y: 300 }] });
mk('s3', { bg: ['kamp', 1.02], lay: 'saha', pre: (t) => stakes(t, segT('s3', 1)[0] < t ? 4 : Math.min(3, 1 + Math.floor(t / 2.2)), t < segT('s3', 1)[0] ? [3, 5, 7][Math.min(2, Math.floor(t / 2.2))] : (t > segT('s3', 2)[0] ? 9 : null)),
  items: [{ s: 1, k: 'q', text: '4 ÜÇGEN İÇİN KAÇ KAZIK?', y: 400 }, { s: 2, k: 'a', text: '7 + 2 = 9 KAZIK', y: 400 }] });
mk('s4', { bg: ['kamp', 1.02], lay: 'saha', pre: (t) => { darkPanel(300, 70, 680, 260); txt('Kazık = 2 × üçgen + 1', 640, 150, 40, '#fde68a', F.disp); txt(t > segT('s4', 2)[0] ? '2 × 10 + 1 = 21' : '10 üçgen → ?', 640, 250, 40, t > segT('s4', 2)[0] ? '#4ade80' : '#4dd4e6', F.disp); },
  items: [{ s: 1, k: 'q', text: '10 ÜÇGEN İÇİN?', y: 400 }, { s: 2, k: 'a', text: '21 KAZIK', y: 400 }] });
mk('s5', { bg: ['kamp', 1.02], lay: 'saha', last: true, sfx: [[14.6, 'sy-miyav', .7]],
  pre: (t) => { fireflies(t, ser([3, 6, 12, 24], t > segT('s5', 1)[0] ? '×2' : null)); if (t > segT('s5', 3)[0]) kuantum(640, 600, .5, t, { jump: true }); },
  items: [{ s: 0, k: 'q', text: 'KURAL NEDİR?', y: 300, opts: ['İkiyle çarpmak', 'Üç eklemek', 'Altı eklemek'], oy: 360 }, { s: 1, k: 'a', text: 'KURAL: ×2', y: 300 }], cast: { cheer: ['kenan', 'aras'] } });
