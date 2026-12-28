  // ================= Yanlış Yayın — sitkom yeniden yazımı (sahip onayı 28.12.2026) =================
  WHO.O = ['Leyla Öğretmen', '#5eead4'];
  const LAUGH = (ts, v = .9) => ts.map((x) => [x, 'sy-kahkaha', v]);
  const who = () => window.CAP && window.CAP.who;
  function speaker(x, y, t, on) { // koridor hoparlörü, ses dalgaları
    g.fillStyle = '#334155'; rr(x - 38, y - 26, 76, 52, 10); g.fill(); g.fillStyle = '#0f172a'; g.beginPath(); g.arc(x, y, 18, 0, 7); g.fill();
    if (on) for (let i = 1; i <= 3; i++) { g.strokeStyle = `rgba(239,68,68,${.9 - i * .22})`; g.lineWidth = 5; g.beginPath(); g.arc(x, y, 28 + i * 16 + (t * 40 % 16), -.6, .6); g.stroke(); g.beginPath(); g.arc(x, y, 28 + i * 16 + (t * 40 % 16), Math.PI - .6, Math.PI + .6); g.stroke(); }
  }
  function zzz(x, y, t, a = 1) { for (let i = 0; i < 3; i++) { const p = (t * .8 + i / 3) % 1; txt('z', x + p * 40, y - p * 60, 22 + p * 18, '#e0f2fe', F.disp, 'center', a * (1 - p) * 1.2, { stroke: '#0f172a', sw: 4 }); } }
  function bigWord(t, t0, s, col, y = 150, size = 92) { const k = k01(t, t0, t0 + .25); if (k <= 0) return; const sc = 1 + .4 * (1 - eOut(k)); g.save(); g.translate(640, y); g.scale(sc, sc); g.rotate(-.05); txt(s, 0, 0, size, col, F.disp, 'center', 1, { stroke: '#101627', sw: 12, glow: col }); g.restore(); }
  function hallway(t, o = {}) { // koridor: yayın hoparlörden duyulur
    corridor(t); speaker(1180, 70, t, o.on);
    if (o.tea) { student('leyla', 300, 720, .6, { ...STAND, ra: [1.25, 1.35] }, { expr: o.leylaExpr || 'shock', look: [0, -.4], talk: o.leylaTalk }); g.fillStyle = '#fff'; rr(356, 452, 34, 38, 6); g.fill(); g.fillStyle = '#b45309'; g.fillRect(360, 458, 26, 8); if (o.leylaExpr === 'shock') { g.save(); g.translate(373, 430); g.fillStyle = 'rgba(180,83,9,.9)'; for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(-10 + i * 10, -((t * 60 + i * 9) % 40), 4, 0, 7); g.fill(); } g.restore(); } }
    if (o.jump) { const j = Math.abs(Math.sin(t * 7)) * 50; student('can', 700, 720 - j, .56, { ...STAND, la: [2.7, .2], ra: [2.7, .2] }, { expr: 'shout', air: true, dir: -1 }); }
    if (o.sleepy) { ['can', 'defne', 'mete'].forEach((k, i) => { student(k, 560 + i * 150, 720, .54, { ...STAND, lean: .12, la: [2.4, 1.6] }, { expr: 'calm', look: [0, .6], dir: -1, headTilt: .25 }); zzz(600 + i * 150, 300, t + i); }); }
    if (o.smile) { ['can', 'defne', 'mete'].forEach((k, i) => student(k, 560 + i * 150, 720, .54, { ...STAND, ra: [i === 1 ? 1.3 : .2, .3] }, { expr: 'happy', look: [1, -.5], dir: -1 })); }
  }
  function onAir(on) { if (!on) return; g.save(); g.fillStyle = '#dc2626'; rr(560, 18, 160, 40, 20); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(584, 38, 7, 0, 7); g.fill(); txt('CANLI', 652, 39, 22, '#fff', F.heavy); g.restore(); }
  function prompt(s) { panel(330, 560, 620, 56, '#071624', '#9fe8cc', 14); label(s, 640, 588, 23, '#e5fff3', 'center'); }
  // stüdyo: üç oyuncu + mimik kontrolü
  function studio3(t, o = {}) {
    studio(t);
    actor('kaan', 285, 780, .87, t, { gesture: o.kaanG || (active('kaan') ? 'point' : 'down'), expr: o.kaanE || 'happy', look: o.kaanLook || [.6, 0] });
    actor('ela', 650, 780, .87, t, { gesture: o.elaG || (active('ela') ? 'up' : 'down'), expr: o.elaE || 'happy', look: o.elaLook || [.6, 0] });
    actor('ali', 1015, 780, .87, t, { gesture: o.aliG || (active('ali') ? 'point' : 'down'), expr: o.aliE || 'happy', look: o.aliLook || [-.6, .1] });
    desk(t, o.wrong ? 'wrong' : 'normal');
    if (o.cat) kuantum(o.catX || 1120, o.catY || 615, o.catS || .54, t, { jump: o.catJump });
  }
  function catVideo(t) { // stüdyo ekranında kedi videosu
    g.save(); g.fillStyle = '#fef3c7'; rr(425, 69, 438, 192, 9); g.fill(); kuantum(560 + Math.sin(t * 3) * 30, 245, .45, t, { jump: true }); g.fillStyle = '#f59e0b'; g.beginPath(); g.arc(740, 210, 22 + Math.sin(t * 6) * 4, 0, 7); g.fill(); txt('▶ KEDİ VİDEOSU', 644, 92, 22, '#7c2d12', F.heavy); g.restore();
  }
  function endCard(t, t0) { const k = eOut(k01(t, t0, t0 + .5)); if (k <= 0) return; g.save(); g.globalAlpha = k; g.fillStyle = 'rgba(6,18,28,.78)'; g.fillRect(0, 0, W, H); txt('6-A’DA BİR GÜN', 640, 300, 72, '#ffda8a', F.disp, 'center', 1, { stroke: '#112139', sw: 8 }); txt('gelecek bölümde görüşmek üzere!', 640, 380, 30, '#fff', F.med); g.restore(); }

  const SG2 = SG; // plan zamanları
  S.s1 = { d: SG2.d.s1, sfx: [[0, 't6-jingle', 1.1], [9.4, 'sy-whoosh', .5], [11.75, 't6-click', 1], [11.9, 't6-mac', 1.9], [12.0, 'crowd', .5], [16.4, 'sy-vurgu', .6]].concat(LAUGH([15.0, 22.6])),
    draw(t) {
      if (t < 3.4) { title(t); return; }
      if (t < 9.3) { studio3(t, { cat: true }); onAir(true); }
      else if (t < 11.9) { close('ali', t, 'happy', 'point'); if (t > 10.2) txt('😉', 900, 230, 60, '#fff', F.heavy); }
      else if (t < 13.7) { wrongBroadcast(t - 11.9); }
      else if (t < 16.4) { hallway(t, { on: true, tea: true, jump: true }); bigWord(t, 13.8, 'GOOOL!', '#ffd166', 150); }
      else if (t < 19.2) { close('kaan', t, 'pop', 'up'); }
      else { close('ali', t, 'happy', 'down'); }
      fade(1 - k01(t, 3.4, 3.7)); vignette(.18); caption('tv');
    } };
  S.s2 = { d: SG2.d.s2, sfx: [[0.4, 'sy-vurgu', .5], [5.6, 't6-click', 1], [5.8, 't6-soylesi', 1.8], [8.3, 'sy-fon-dusunme', .3], [14.8, 'sy-fon-dusunme', .35], [22.8, 'ding', .6]].concat(LAUGH([9.8])),
    draw(t) {
      if (t < 3.2) { studio3(t, { elaE: 'shock', elaG: 'shock', kaanE: 'pop', aliE: 'happy', cat: true }); onAir(true); }
      else if (t < 5.8) { studio3(t, { aliG: 'point', aliE: 'happy', elaE: 'think', kaanE: 'think', cat: true }); onAir(true); }
      else if (t < 8.3) { hallway(t, { on: true, sleepy: true }); txt('Dil… çok… eski… bir… konudur…', 1000, 150, 26, '#1e293b', F.med, 'center', win(t, 5.9, 8.2)); }
      else if (t < 11.0) { studio3(t, { kaanE: 'calm', kaanG: 'down', elaE: 'angry', aliE: 'wow', cat: true, catX: 640, catY: 520, catS: .5 });
        zzz(300, 330, t); zzz(690, 430, t + .5); g.save(); g.fillStyle = 'rgba(15,23,42,.18)'; g.fillRect(0, 0, W, H); g.restore(); }
      else if (t < 14.6) { close('ela', t, 'angry', 'point'); }
      else if (t < 22.6) { tablet(t - 14.8, 'topics', -1, true); }
      else { tablet(t - 22.6 + 5, 'topics', 1); panel(353, 558, 847, 62, '#143b3b', '#75d6a9', 12); label('Amaç • Konu • Kaynak • Süre', 777, 588, 23, '#d7fff0', 'center'); }
      fade(1 - k01(t, 0, .3)); vignette(.18); caption('tv');
    } };
  S.s3 = { d: SG2.d.s3, sfx: [[2.8, 't6-click', 1], [3.0, 'sy-miyav', 1.0], [3.4, 'sy-whoosh', .6], [4.4, 'thump', .6], [9.95, 't6-success', .5], [10.0, 't6-deyim', 1.8], [15.0, 'sy-alkis', .6]].concat(LAUGH([5.2, 22.0])).concat([[9.9, 'sy-kahkaha', .5]]),
    draw(t) {
      if (t < 2.8) { close('ali', t, 'happy', 'point'); }
      else if (t < 7.1) { studio(t); catVideo(t); const k = eOut(k01(t, 3.2, 4.4)); kuantum(lerp(1120, 650, k), lerp(615, 250, k) - Math.sin(k * Math.PI) * 120, .6, t, { jump: true });
        actor('kaan', 285, 780, .87, t, { gesture: 'shock', expr: 'pop' }); actor('ela', 650, 780, .87, t, { gesture: 'shock', expr: 'shock' }); actor('ali', 1015, 780, .87, t, { gesture: 'shock', expr: 'pop', look: [-.6, -.3] }); desk(t);
        if (t > 4.4) bigWord(t, 4.4, 'MİYAAAV!', '#f59e0b', 330, 70); }
      else if (t < 10.2) { studio3(t, { kaanG: 'up', kaanE: 'shout', elaE: 'wow', aliE: 'happy', cat: true, catX: 300, catY: 470, catS: .5 }); }
      else if (t < 12.6) { studio3(t, { elaE: 'happy', kaanE: 'happy', aliE: 'happy', cat: true }); panel(892, 385, 226, 55, '#1b8b65', '#a8f2c7', 14); label('DOĞRU KAYIT ▶', 1005, 414, 23, '#fff', 'center'); onAir(true); }
      else if (t < 19.2) { hallway(t, { on: true, smile: true, tea: t > 14.6, leylaExpr: 'happy', leylaTalk: active('leyla') }); if (t < 14.8) { panel(420, 460, 440, 90, '#fff7ed', '#f59e0b', 16); txt('KULAK VERMEK', 640, 490, 30, '#9a3412', F.disp); txt('= dikkatle dinlemek', 640, 528, 24, '#7c2d12', F.med); } }
      else { const look = t > 21.8; studio3(t, { aliG: 'up', aliE: 'happy', elaLook: look ? [1, 0] : [.6, 0], kaanLook: look ? [1, 0] : [.6, 0], elaE: look ? 'angry' : 'happy', kaanE: look ? 'angry' : 'happy', cat: true }); }
      fade(1 - k01(t, 0, .3)); vignette(.18); caption('tv');
    } };
  S.s4 = { d: SG2.d.s4 + 3.2, sfx: [[0.4, 'sy-fon-dusunme', .35], [7.2, 'ding', .5], [15.3, 't6-click', 1], [15.4, 't6-mac', 1.9], [15.5, 'crowd', .5], [19.0, 'sy-alkis', .7]].concat(LAUGH([16.4, 18.2], 1)),
    draw(t) {
      if (t < 6.8) { studio3(t, { kaanE: 'think', kaanG: 'point', cat: true }); prompt('Kayıt amacımıza uymazsa ne yaparız?'); }
      else if (t < 12.6) { studio3(t, { elaG: 'up', elaE: 'happy', cat: true }); panel(330, 560, 620, 56, '#143b3b', '#75d6a9', 14); label('DURDUR → UYGUN KAYDI SEÇ', 640, 588, 23, '#d7fff0', 'center'); }
      else if (t < 15.3) { studio3(t, { aliG: 'up', aliE: 'calm', cat: true }); }
      else { studio3(t, { wrong: true, kaanE: 'pop', kaanG: 'shock', elaE: 'shock', elaG: 'shock', aliE: 'pop', aliG: 'shock', cat: true, catJump: true }); bigWord(t, 15.4, 'GOOOL!', '#ffd166', 160); }
      endCard(t, 19.6); fade(1 - k01(t, 0, .3)); fade(k01(t, S.s4.d - .5, S.s4.d)); vignette(.18); caption('tv');
    } };
})();
