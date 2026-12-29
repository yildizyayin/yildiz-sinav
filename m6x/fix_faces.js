// ===== yüz düzeltmeleri (sahip 29.12: gözlükler ve erkek karakterlerde toka görüntüsü) =====
// duruş: sağ kol gövdenin önünden çapraz geçiyordu ("7" gibi) → iki kol da yanlarda, hafif dışa açık
STAND.la = [-.1, -.12]; STAND.ra = [.1, -.12]; STAND.lt = [-.05, 0]; STAND.rt = [.05, 0];
(function () {
  const hf0 = hairFront;
  hairFront = function (key, P, T) { // Kenan: saçtaki beyaz parlama toka gibi görünüyordu → kaldırıldı
    if (key === 'kenan') { g.fillStyle = P.hair; g.beginPath(); g.moveTo(-68, -4); g.bezierCurveTo(-74, -60, -36, -84, 0, -84); g.bezierCurveTo(40, -84, 74, -60, 68, -4); g.bezierCurveTo(56, -40, 30, -50, 0, -48); g.bezierCurveTo(-30, -50, -56, -40, -68, -4); g.fill();
      for (let i = 0; i < 8; i++) { g.beginPath(); g.arc(-48 + i * 14, -78 - (i % 2) * 6, 13, 0, 7); g.fill(); } g.fillStyle = P.hairL; for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(-30 + i * 20, -82, 4, 0, 7); g.fill(); } return; }
    return hf0(key, P, T); };
  const hsfL = hairStudentFront;
  hairStudentFront = function (key, P, T) { // Leyla: gözlük camları gözü tam çevreler, çerçeve göz bebeğini kesmez
    if (key === 'leyla') { g.fillStyle = P.hair; g.beginPath(); g.moveTo(-74, 10); g.bezierCurveTo(-80, -90, 70, -100, 76, 10); g.quadraticCurveTo(40, -50, -10, -56); g.quadraticCurveTo(-50, -40, -74, 10); g.fill();
      g.save(); g.fillStyle = 'rgba(255,255,255,.10)'; g.strokeStyle = '#7c2d12'; g.lineWidth = 4.5;
      for (const s of [-1, 1]) { g.beginPath(); g.arc(s * 27, 5, 23, 0, 7); g.fill(); g.stroke(); }
      g.beginPath(); g.moveTo(-5, 1); g.quadraticCurveTo(0, -3, 5, 1); g.stroke(); g.beginPath(); g.moveTo(-50, 2); g.lineTo(-64, -2); g.moveTo(50, 2); g.lineTo(64, -2); g.stroke();
      g.globalAlpha = .45; g.strokeStyle = '#fff'; g.lineWidth = 2.5; for (const s of [-1, 1]) { g.beginPath(); g.arc(s * 27, 5, 16, -2.5, -1.7); g.stroke(); } g.restore(); return; }
    return hsfL(key, P, T); };
})();
