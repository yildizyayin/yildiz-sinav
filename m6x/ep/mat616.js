// PLATES: ["ogretmenler"]
// MAT.6.1.6 · Öğretmenler Günü Pastası (24 Kasım)
const PLATES4 = [[360, 470], [520, 500], [700, 500], [860, 470]];
function cake(x, y, r, slices = 0, take = 0, col = '#f9a8d4') { // üstten görünüm pasta; slices: dilim çizgisi; take: alınan dilim
  g.save(); g.translate(x, y); g.scale(1, .55); g.fillStyle = '#fde68a'; g.beginPath(); g.arc(0, 8, r, 0, 7); g.fill();
  for (let i = 0; i < Math.max(1, slices); i++) { if (i < take) continue; const a0 = -Math.PI / 2 + i * 2 * Math.PI / Math.max(1, slices), a1 = a0 + 2 * Math.PI / Math.max(1, slices); g.fillStyle = col; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, r, a0, a1); g.closePath(); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 3; g.stroke(); }
  g.fillStyle = '#ef4444'; for (let i = 0; i < 6; i++) { const a = i / 6 * 7; g.beginPath(); g.arc(Math.cos(a) * r * .6, Math.sin(a) * r * .6, 6, 0, 7); g.fill(); } g.restore(); }
function plateDish(x, y, quarters, label) { g.save(); g.translate(x, y); g.scale(1, .5); g.fillStyle = '#f8fafc'; g.beginPath(); g.arc(0, 0, 52, 0, 7); g.fill(); g.strokeStyle = '#cbd5e1'; g.lineWidth = 3; g.stroke();
  for (let i = 0; i < quarters; i++) { const a0 = -Math.PI / 2 + i * Math.PI / 2; g.fillStyle = ['#f9a8d4', '#fbcfe8', '#f472b6'][Math.floor(i / 4) % 3]; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 40, a0 + .05, a0 + Math.PI / 2 - .05); g.closePath(); g.fill(); }
  g.restore(); if (label) txt(label, x, y + 44, 22, '#7c2d12', F.disp, 'center', 1, { stroke: '#fff', sw: 6 }); }
function ruleTable(t, t0, rows, y = 120) { const a = k01(t, t0, t0 + .4); if (a <= 0) return; g.save(); g.globalAlpha = a; g.fillStyle = 'rgba(8,14,36,.85)'; rr(330, y - 50, 620, 60 + rows.length * 56, 18); g.fill();
  rows.forEach(([l, r, col], i) => { txt(l, 520, y + 6 + i * 56, 34, '#fff', F.disp); txt('=', 640, y + 6 + i * 56, 34, '#fde047', F.disp); txt(r, 760, y + 6 + i * 56, 34, col || '#fff', F.disp); }); g.restore(); }
function castO(t, o = {}) { const w = who(); kid('leyla', 140, .62, { pose: w === 'O' ? POINT : STAND, look: [1, 0], expr: o.leyla });
  kid('elif', 1010, .56, { dir: -1, pose: w === 'L' ? POINTL : STAND }); kid('kenan', 1110, .56, { dir: -1, pose: w === 'M' ? POINTL : STAND, expr: o.kenan }); kid('aras', 1210, .56, { dir: -1, pose: w === 'B' ? (o.cheer ? CHEER : POINTL) : STAND }); }
S.s1 = { d: SG.d.s1, sfx: [[0, 'sy-whoosh', .5], [7.0, 'pop', .5], [7.4, 'pop', .5], [7.8, 'pop', .5], [17.0, 'slice', .7]],
  draw(t) { plateOnly('ogretmenler', 1.03 + .04 * k01(t, 0, 23));
    if (t > 6.9) { [[470, 440], [590, 430], [710, 420]].forEach(([x, y], i) => { if (t > 7 + i * .4) cake(x, y, 46, t > 17 && i === 0 ? 4 : 0); }); }
    if (t > 6.9 && t < 16.5) chip2(t, 7.2, 640, 110, '3 PASTA · 4 ÖĞRETMEN', '#ffd166', 34);
    if (t > 16.7) chip2(t, 17.0, 640, 110, '1 PASTA → 4 DİLİM', '#fde68a', 30);
    castO(t); if (t < 6.4) nibiruCam(t); titleCard(t, '6. SINIF MATEMATİK', 'ÖĞRETMENLER GÜNÜ PASTASI', 'Kesir ve bölme'); std(t); } };
S.s2 = { d: SG.d.s2, sfx: [[0.6, 'slice', .6], [4.6, 'slice', .6], [11.4, 'slice', .6], [14.2, 'chalk', .4], [23.1, 'tick', .3], [30.5, 'ding', .6]],
  draw(t) { plateOnly('ogretmenler', 1.05, 640, 420);
    const n = t < 4.3 ? 1 : t < 11.2 ? 2 : 3; const show = t < 14 || t > 30.3;
    if (show) { const q = t > 30.3 ? 3 : n; PLATES4.forEach(([x, y], i) => plateDish(x, y, q, t > 30.3 ? '3/4' : `${q}/4`)); chip2(t, t < 4.3 ? .6 : t < 11.2 ? 4.6 : t < 14 ? 11.4 : 30.5, 640, 100, t > 30.3 ? '3 ÷ 4 = 3/4' : `${n} PASTA ÷ 4 KİŞİ`, t > 30.3 ? '#4ade80' : '#ffd166', 30); }
    else if (t < 22.9) ruleTable(t, 14.2, [['1 ÷ 4', '1/4'], ['2 ÷ 4', '2/4'], ['a ÷ b', 'a/b', '#facc15']]);
    else { ruleTable(t, 22.9, [['3 ÷ 4', '?', '#4dd4e6']], 200); qCard(t, 23.0); options(t, 23.4, ['4 / 3', '3 / 4', '1 / 3'], 330, '#e0f2fe', 32); }
    castO(t, { cheer: t > 30 }); nibiruIfTalking(t); std(t); } };
function borek(x, y, w = 70, part = 1) { g.save(); g.fillStyle = '#d97706'; rr(x, y, w * part, 30, 6); g.fill(); g.strokeStyle = '#92400e'; g.lineWidth = 2; g.stroke(); g.restore(); }
S.s3 = { d: SG.d.s3, sfx: [[0.6, 'pop', .4], [4.4, 'tick', .3], [11.7, 'slice', .6], [12.3, 'ding', .6]],
  draw(t) { plateOnly('ogretmenler', 1.05, 640, 420);
    if (t < 11.5) { for (let i = 0; i < 5; i++) borek(380 + i * 100, 440); chip2(t, .7, 640, 100, '5 BÖREK · 2 ÖĞRETMEN', '#ffd166', 32); if (t > 4.2) { qCard(t, 4.3); options(t, 4.7, ['5 / 2', '2 / 5', '3 / 2'], 180, '#e0f2fe', 32); } }
    else { const k = eOut(k01(t, 11.6, 12.4)); [[0, 1], [1, 1], [2, .5]].forEach(([i, p]) => { borek(lerp(380 + i * 100, 300 + i * 80, k), 440, 70, p); borek(lerp(380 + i * 100, 720 + i * 80, k), 440, 70, p); }); plateDish(400, 510, 0, '2 ½'); plateDish(820, 510, 0, '2 ½'); chip2(t, 12.3, 640, 100, '5 ÷ 2 = 5/2 = 2 ½', '#4ade80', 34); }
    castO(t, { kenan: t > 11.5 ? 'happy' : undefined }); nibiruIfTalking(t); std(t); } };
S.s4 = { d: SG.d.s4, sfx: [[0.6, 'chalk', .4], [3.2, 'sparkle', .5], [7.6, 'tick', .3], [13.4, 'ding', .6]],
  draw(t) { plateOnly('ogretmenler', 1.04); g.save(); g.fillStyle = 'rgba(8,14,36,.85)'; rr(380, 70, 520, 300, 20); g.fill(); g.restore();
    if (t < 7.3) { const m = k01(t, 3, 4.2); txt('7', 640, 140, 64, '#fff', F.disp); txt('8', 640, 290, 64, '#fff', F.disp); g.save(); g.strokeStyle = '#facc15'; g.lineWidth = 8; g.beginPath(); g.moveTo(640 - 60 * (1 - m * .7), 215); g.lineTo(640 + 60 * (1 - m * .7), 215); g.stroke(); if (m > 0) { g.fillStyle = '#facc15'; g.globalAlpha = m; g.beginPath(); g.arc(640, 185, 8, 0, 7); g.fill(); g.beginPath(); g.arc(640, 245, 8, 0, 7); g.fill(); } g.restore(); if (t > 4.3) txt('7 ÷ 8', 800, 215, 40, '#4ade80', F.disp, 'center', k01(t, 4.3, 4.7)); }
    else if (t < 13.2) { qCard(t, 7.5); txt('2/5 = ?', 640, 180, 56, '#4dd4e6', F.disp); options(t, 7.9, ['5 ÷ 2', '2 ÷ 5', '2 × 5'], 300, '#e0f2fe', 32); }
    else { txt('2/5 = 2 ÷ 5', 640, 210, 56, '#4ade80', F.disp, 'center', k01(t, 13.4, 13.8)); }
    castO(t); nibiruIfTalking(t); std(t); } };
S.s5 = { d: SG.d.s5, sfx: [[0.6, 'tick', .3], [8.1, 'ding', .6], [11.2, 'sy-alkis', .7], [14.9, 'sy-miyav', .8]],
  draw(t) { plateOnly('ogretmenler', 1.04);
    if (t < 7.8) { for (let i = 0; i < 6; i++) cake(420 + (i % 3) * 120, 420 + Math.floor(i / 3) * 70, 34); qCard(t, .6); chip2(t, 1.0, 640, 100, '6 PASTA ÷ 3 ÖĞRETMEN = ?', '#e0f2fe', 30); }
    else { [[400, 480], [640, 500], [880, 480]].forEach(([x, y]) => { cake(x - 30, y, 30); cake(x + 30, y, 30); }); chip2(t, 8.2, 640, 100, '6 ÷ 3 = 2 PASTA', '#4ade80', 34); }
    if (t > 11 && t < 14.6) confetti(t, 11.1, 640, 60, 120);
    if (t > 14.6) { kuantum(640, 470, .45, t); }
    castO(t, { cheer: t > 8, kenan: t > 14.8 ? 'wow' : undefined }); nibiruIfTalking(t); std(t, S.s5.d); } };
