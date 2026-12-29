// PLATES: ["muze","bloklar"]
// MAT.6.1.5 · Müzede Bir Gün: Yapı Blokları Evreni (Ekim sonu)
function glowButton(t, x, y) { const p = .5 + .5 * Math.sin(t * 6); g.save(); g.fillStyle = '#334155'; rr(x - 34, y - 14, 68, 34, 8); g.fill(); g.fillStyle = `rgba(239,68,68,${.7 + .3 * p})`; g.shadowColor = '#f87171'; g.shadowBlur = 20 * p; g.beginPath(); g.arc(x, y, 14, 0, 7); g.fill(); g.restore(); }
function swirl(t, t0) { const k = k01(t, t0, t0 + .9); if (k <= 0 || k >= 1) return; g.save(); g.translate(640, 360); for (let i = 0; i < 40; i++) { const a = i * .5 + k * 12, r = (1 - k) * 700 * (i / 40); g.fillStyle = ['#ef4444', '#facc15', '#3b82f6', '#22c55e'][i % 4]; g.globalAlpha = .8; rr(Math.cos(a) * r - 14, Math.sin(a) * r - 9, 28, 18, 3); g.fill(); } g.restore(); }
function gateSign(t, a, s = '1,25 m') { if (a <= 0) return; g.save(); g.globalAlpha = a; g.fillStyle = '#fef3c7'; rr(760, 238, 164, 58, 10); g.fill(); g.strokeStyle = '#b45309'; g.lineWidth = 4; g.stroke(); txt(s, 842, 268, 34, '#7c2d12', F.disp); g.restore(); }
function placeTable(t, t0, digits, hiIdx = -1, y = 200) { // birler | , | onda birler | yüzde birler
  const a = k01(t, t0, t0 + .4); if (a <= 0) return; g.save(); g.globalAlpha = a; g.fillStyle = 'rgba(8,14,36,.85)'; rr(300, y - 70, 680, 190, 18); g.fill();
  const heads = ['BİRLER', '', 'ONDA BİRLER', 'YÜZDE BİRLER'], xs = [420, 520, 650, 850];
  heads.forEach((h, i) => { if (h) txt(h, xs[i], y - 38, 18, '#fde047', F.heavy); });
  digits.forEach((d, i) => { const on = i === hiIdx; if (on) { g.fillStyle = 'rgba(250,204,21,.35)'; g.beginPath(); g.arc(xs[i], y + 30, 40, 0, 7); g.fill(); } txt(d, xs[i], y + 30, 72, on ? '#facc15' : '#fff', F.disp); });
  g.restore(); }
function blocks(t, t0, x, y, n1, n2, n3) { // büyük kutu (1), çubuk (1/10), küçük (1/100)
  let k = 0; const step = (i) => k01(t, t0 + i * .12, t0 + i * .12 + .1); let cx = x;
  for (let i = 0; i < n1; i++) { const a = step(k++); g.save(); g.globalAlpha = a; g.fillStyle = '#facc15'; rr(cx, y, 90, 90, 6); g.fill(); g.strokeStyle = '#a16207'; g.lineWidth = 3; g.stroke(); for (let j = 1; j < 10; j++) { g.strokeStyle = 'rgba(161,98,7,.4)'; g.lineWidth = 1; g.beginPath(); g.moveTo(cx + j * 9, y); g.lineTo(cx + j * 9, y + 90); g.stroke(); g.beginPath(); g.moveTo(cx, y + j * 9); g.lineTo(cx + 90, y + j * 9); g.stroke(); } g.restore(); cx += 104; }
  for (let i = 0; i < n2; i++) { const a = step(k++); g.save(); g.globalAlpha = a; g.fillStyle = '#3b82f6'; rr(cx, y, 12, 90, 3); g.fill(); g.restore(); cx += 22; }
  cx += 10; for (let i = 0; i < n3; i++) { const a = step(k++); g.save(); g.globalAlpha = a; g.fillStyle = '#ef4444'; rr(cx + (i % 4) * 16, y + 50 + Math.floor(i / 4) * 16, 12, 12, 2); g.fill(); g.restore(); } }
S.s1 = { d: SG.d.s1, sfx: [[0, 'sy-whoosh', .5], [7.6, 'tick', .4], [9.9, 'alert', .5], [10.1, 'whoosh', .8], [10.3, 'sparkle', .8]],
  draw(t) { if (t < 10.2) { plateOnly('muze', 1.03 + .04 * k01(t, 0, 10)); glowButton(t, 700, 540); if (t > 3.7 && t < 7) chip2(t, 3.9, 640, 110, 'DOKUNMAK YASAK!', '#fca5a5', 30); cast(t, 'sol', { noLeyla: false, expr: { aras: t > 7.4 ? 'happy' : undefined } }); }
    else { plateOnly('bloklar', 1.06 - .05 * k01(t, 10.2, 14)); cast(t, 'sol', { expr: { elif: 'wow', kenan: 'wow', aras: 'wow' }, noLeyla: true }); }
    swirl(t, 9.8); flash(t, 10.1); if (t < 3.2) nibiruCam(t); titleCard(t, '6. SINIF MATEMATİK', 'MÜZEDE BİR GÜN', 'Ondalık gösterim'); std(t); } };
S.s2 = { d: SG.d.s2, sfx: [[0.6, 'evren-oyun', .4], [7.4, 'pop', .5], [11.7, 'chalk', .4], [18.4, 'sparkle', .5], [26.1, 'tick', .3], [33.2, 'ding', .6]],
  draw(t) { plateOnly('bloklar', 1.02); gateSign(t, k01(t, 7.3, 7.7));
    if (t > 11.3 && t < 26) { placeTable(t, 11.5, ['1', ',', '2', '5']); if (t > 18.2) chip2(t, 18.5, 640, 370, '1 + 2/10 + 5/100 = 1 25/100', '#fde68a', 28); }
    if (t > 25.9 && t < 32.9) { placeTable(t, 25.9, ['1', ',', '2', '5'], -1); qCard(t, 26.0); options(t, 26.4, ['2', '2 / 10', '2 / 100'], 370, '#e0f2fe', 30); }
    if (t > 32.9) { placeTable(t, 32.9, ['1', ',', '2', '5'], 2); chip2(t, 33.3, 640, 370, '2 → ONDA İKİ = 0,2', '#4ade80', 30); }
    cast(t, 'sol', { noLeyla: true, cheer: ['elif'] }); kid('leyla', 1190, .66, { dir: -1, pose: who() === 'O' ? POINTL : STAND, look: [-1, -.2] }); nibiruIfTalking(t); std(t); } };
S.s3 = { d: SG.d.s3, sfx: [[0.6, 'pop', .4], [6.8, 'pop', .4], [11.4, 'tick', .3], [17.6, 'unlock', .6]],
  draw(t) { plateOnly('bloklar', 1.08, 842, 400);
    g.save(); g.fillStyle = 'rgba(8,14,36,.82)'; rr(240, 60, 800, 330, 20); g.fill(); g.restore();
    if (t < 6.6) { blocks(t, .8, 330, 120, 1, 0, 0); txt('= 1', 470, 165, 30, '#fff', F.disp, 'center', k01(t, 1, 1.3)); blocks(t, 2.2, 540, 120, 0, 1, 0); txt('= 1/10', 610, 165, 28, '#fff', F.disp, 'center', k01(t, 2.4, 2.7)); blocks(t, 3.6, 690, 120, 0, 0, 1); txt('= 1/100', 800, 165, 28, '#fff', F.disp, 'center', k01(t, 3.8, 4.1)); }
    else { blocks(t, 6.8, 300, 130, 2, 3, 7); if (t > 17.4) chip2(t, 17.6, 640, 330, '2 + 3/10 + 7/100 = 2,37', '#4ade80', 30); }
    if (t > 11.2 && t < 17.4) { qCard(t, 11.3); options(t, 11.7, ['2,37', '23,7', '2,73'], 330, '#e0f2fe', 32); }
    cast(t, 'sol', { noLeyla: true, cheer: ['kenan'] }); nibiruIfTalking(t); std(t); } };
function bars(t, t0) { const a = k01(t, t0, t0 + .4); if (a <= 0) return; g.save(); g.globalAlpha = a; g.fillStyle = 'rgba(8,14,36,.85)'; rr(250, 70, 780, 330, 20); g.fill();
  for (let i = 0; i < 10; i++) { g.fillStyle = i < 5 ? '#facc15' : 'rgba(255,255,255,.15)'; g.fillRect(300 + i * 30, 150, 28, 200); } txt('0,5 = 5/10', 450, 110, 30, '#fff', F.disp);
  for (let i = 0; i < 100; i++) { const c = i % 10, r = Math.floor(i / 10); g.fillStyle = c < 5 ? '#60a5fa' : 'rgba(255,255,255,.15)'; g.fillRect(680 + c * 30, 150 + r * 20, 28, 18); } txt('0,50 = 50/100', 830, 110, 30, '#fff', F.disp);
  if (t > t0 + 5) txt('=', 640, 250, 70, '#4ade80', F.disp); g.restore(); }
S.s4 = { d: SG.d.s4, sfx: [[0.6, 'pop', .4], [6.2, 'chalk', .4], [15.3, 'tick', .3], [21.5, 'unlock', .7], [21.7, 'sparkle', .6]],
  draw(t) { plateOnly('bloklar', 1.03);
    if (t < 6) chip2(t, .8, 640, 110, '0,5 = 0,50 ?', '#ffd166', 40);
    else if (t < 15.1) bars(t, 6.2);
    else if (t < 21.3) { qCard(t, 15.2); chip2(t, 15.5, 640, 120, '0,7 = ?', '#e0f2fe', 36); options(t, 15.9, ['7 / 100', '70 / 100', '7 / 1000'], 200, '#fde68a', 30); }
    else { chip2(t, 21.6, 640, 120, '0,7 = 7/10 = 70/100', '#4ade80', 34); flash(t, 21.5, '250,204,21'); }
    cast(t, 'sol', { noLeyla: true, cheer: ['elif'] }); kid('leyla', 1190, .66, { dir: -1, pose: who() === 'O' ? POINTL : STAND, look: [-1, -.2] }); nibiruIfTalking(t); std(t); } };
S.s5 = { d: SG.d.s5, sfx: [[0.6, 'tick', .3], [7.8, 'ding', .6], [10.3, 'whoosh', .8], [15.2, 'sy-miyav', .7], [17.6, 'alert', .5]],
  draw(t) { if (t < 10.4) { plateOnly('bloklar', 1.03); if (t < 7.6) { qCard(t, .6); chip2(t, 1.0, 640, 110, '0,35 → 5 HANGİ BASAMAKTA?', '#e0f2fe', 30); options(t, 1.6, ['ONDA BİRLER', 'YÜZDE BİRLER', 'BİRLER'], 190, '#fde68a', 24); }
      else { placeTable(t, 7.8, ['0', ',', '3', '5'], 3, 220); } cast(t, 'sol', { noLeyla: true, cheer: ['kenan'] }); }
    else { plateOnly('muze', 1.03); glowButton(t, 700, 540); if (t > 15) { kuantum(740, 560, .5, t); } cast(t, 'sol', { expr: { aras: t > 15 ? 'wow' : undefined } }); flash(t, 17.6, '255,255,255'); }
    swirl(t, 10.0); flash(t, 10.3); nibiruIfTalking(t); std(t, S.s5.d); } };
