// PLATES: ["saha"]
// MAT.6.6.1 · Kartallar Yarışıyor 2: Penaltı Antrenmanı (5–18 Ekim)
const SHOTS = [1,1,0,1,1,1,0,1,1,1,1,0,1,1,1,0,1,1,0,1]; // 15 gol, 5 kaçan
function tally(t, t0, n = 20, x0 = 880, y0 = 150) { g.save(); g.fillStyle = 'rgba(8,14,36,.82)'; rr(x0 - 20, y0 - 50, 360, 310, 18); g.fill(); txt('20 ATIŞ', x0 + 160, y0 - 22, 24, '#fde047', F.heavy);
  let gol = 0, kac = 0; for (let i = 0; i < n; i++) { const a = k01(t, t0 + i * .13, t0 + i * .13 + .1); if (a <= 0) continue; const x = x0 + 20 + (i % 5) * 64, y = y0 + 30 + Math.floor(i / 5) * 54, ok = SHOTS[i]; ok ? gol++ : kac++;
    g.globalAlpha = a; g.fillStyle = ok ? '#22c55e' : '#ef4444'; g.beginPath(); g.arc(x, y, 20, 0, 7); g.fill(); txt(ok ? '⚽' : '✗', x, y + 1, ok ? 22 : 24, '#fff', F.heavy); }
  g.globalAlpha = 1; txt(`GOL ${gol}  ·  KAÇAN ${kac}`, x0 + 160, y0 + 238, 24, '#fff', F.heavy); g.restore(); }
function ballShot(t, t0, dir = 1) { const k = k01(t, t0, t0 + .45); if (k <= 0 || k >= 1) return; const x = lerp(640, 640 + dir * 140, k), y = lerp(660, 420, k) - Math.sin(k * Math.PI) * 60; g.save(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, 18 - k * 9, 0, 7); g.fill(); g.strokeStyle = '#111'; g.lineWidth = 2; g.stroke(); g.restore(); }
S.s1 = { d: SG.d.s1, sfx: [[0, 'whistle', .7], [0.4, 'chant-kartallar', .5], [5.3, 't6-kal-tez', .7], [8.2, 'pop', .4]],
  draw(t) { plateOnly('saha', 1.03 + .05 * k01(t, 0, 15)); if (t > 8) chip2(t, 8.3, 640, 110, 'ÖNCE GÖZLEM, SONRA TAHMİN', '#ffd166', 30);
    cast(t, 'saha', { cheer: ['aras'], jump: t > 5.2 && t < 7.4 }); if (t < 4.6) nibiruCam(t); titleCard(t, 'KARTALLAR YARIŞIYOR · 2', 'PENALTI ANTRENMANI', 'Gözleme dayalı olasılık'); std(t); } };
S.s2 = { d: SG.d.s2, sfx: [...[0,1,2,3,4,5].map((i) => [0.5 + i * .45, 'sy-top', .5]), [0.6, 'goal', .4], [3.8, 'chalk', .4], [11.0, 'tick', .3], [17.2, 'ding', .6]],
  draw(t) { plateC('saha', 2.3, 1165, 440); for (let i = 0; i < 6; i++) ballShot(t, .5 + i * .45, i % 2 ? -1 : 1);
    if (t < 10.8 || t > 17) tally(t, .5);
    if (t > 3.7 && t < 10.8) chip2(t, 4.0, 470, 120, 'OLASILIK ≈ GOL SAYISI ÷ ATIŞ SAYISI', '#fde68a', 22);
    if (t > 10.8 && t < 17) { qCard(t, 10.9); options(t, 11.2, ['15 / 20', '5 / 20', '20 / 15'], 120, '#e0f2fe', 32); }
    if (t > 17) chip2(t, 17.3, 470, 120, '15 / 20 = 3 / 4', '#4ade80', 34);
    cast(t, 'saha', { cheer: ['aras'] }); nibiruIfTalking(t); std(t); } };
S.s3 = { d: SG.d.s3, sfx: [[0.6, 'sy-vurgu', .4], [4.6, 'chalk', .4], [11.2, 'tick', .3], [17.4, 'ding', .6]],
  draw(t) { plateC('saha', 2.4, 1165, 440);
    if (t < 4.3) chip2(t, .8, 640, 110, 'SIRADAKİ ATIŞ KESİN GOL MÜ?', '#ffd166', 30);
    else if (t < 11) { chip2(t, 4.6, 640, 100, 'OLASILIK = TAHMİN, KESİNLİK DEĞİL', '#fde68a', 26); chip2(t, 7.4, 640, 165, 'DENEME SAYISI ARTTIKÇA TAHMİN GÜÇLENİR', '#e0f2fe', 22); }
    else if (t < 17.2) { qCard(t, 11.1); chip2(t, 11.5, 640, 120, '100 ATIŞ → YAKLAŞIK KAÇ GOL?', '#e0f2fe', 30); }
    else chip2(t, 17.5, 640, 120, '100 × 3/4 = 75 GOL CİVARI', '#4ade80', 30);
    cast(t, 'saha'); nibiruIfTalking(t); std(t); } };
S.s4 = { d: SG.d.s4, sfx: [[0.6, 'sy-top', .5], [1.1, 'thump', .5], [5.2, 'tick', .3], [11.5, 'ding', .6]],
  draw(t) { plateC('saha', 2.3, 1165, 440);
    // kalede Kenan
    const dive = Math.sin(t * 2.2) * 30; kid('kenan', 640 + dive, .3, { y: 560, pose: { ...STAND, la: [2.6, .6], ra: [2.6, .6] }, expr: 'fierce' });
    if (t < 5) chip2(t, .8, 640, 110, 'KALECİ KENAN: 20 ATIŞTA 8 KURTARIŞ', '#ffd166', 26);
    else if (t < 11.3) { qCard(t, 5.1); options(t, 5.5, ['8 / 20', '12 / 20', '8 / 12'], 120, '#e0f2fe', 32); }
    else chip2(t, 11.6, 640, 120, '8 / 20 = 2 / 5', '#4ade80', 34);
    kid('leyla', 150, .5, { pose: who() === 'O' ? POINT : STAND, look: [1, 0] }); kid('elif', 1030, .46, { dir: -1 }); kid('aras', 1170, .46, { dir: -1 });
    nibiruIfTalking(t); std(t); } };
S.s5 = { d: SG.d.s5, sfx: [[0.6, 'tick', .3], [9.4, 'ding', .5], [14.1, 'chant-kartallar', .5], [16.9, 'sy-miyav', .8], [17.2, 'sy-top', .5]],
  draw(t) { plateOnly('saha', 1.04);
    if (t < 9.2) { qCard(t, .6); chip2(t, 1.0, 640, 110, '5 ATIŞ · 5 GOL → "HER PENALTIYI ATAR" DOĞRU MU?', '#e0f2fe', 22); options(t, 3.0, ['EVET', 'HAYIR, DENEME AZ'], 180, '#fde68a', 26); }
    else if (t < 16.7) chip2(t, 9.5, 640, 110, '5 ATIŞ AZ → DAHA ÇOK GÖZLEM GEREKİR', '#4ade80', 26);
    if (t > 16.7) { const k = k01(t, 16.8, 20.5); const x = lerp(200, 1100, k); g.save(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x + 40, 600, 14, 0, 7); g.fill(); g.strokeStyle = '#111'; g.lineWidth = 2; g.stroke(); g.restore(); kuantum(x, 612, .45, t, { jump: true }); }
    cast(t, 'saha', { cheer: ['aras', 'elif'], jump: t > 14 && t < 16.4 }); nibiruIfTalking(t); std(t, S.s5.d); } };
