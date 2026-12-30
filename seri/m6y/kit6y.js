// ===== 6. sınıf yeni kadro (Kaan YouTuber, Ela spiker) — kit.js üzerine =====
Object.assign(WHO, { K: ['Kaan', '#2fb37a'], E: ['Ela', '#ffb020'], B: ['Bulut', '#ffd166'], M: ['Kenan', '#93c5fd'], A: ['Ali', '#fca5a5'], L: ['Elif', '#f9a8d4'],
  T: ['Mete', '#fdba74'], R: ['Mert', '#60a5fa'], N: ['Nibiru Hoca', '#4dd4e6'], O: ['Leyla Öğretmen', '#5eead4'], Z: ['Zeynep', '#c4b5fd'], C: ['Can', '#86efac'], D: ['Defne', '#f0abfc'], H: ['Nehir', '#67e8f9'] });
Object.assign(WHOKEY, { kaan: 'K', ela: 'E', aras: 'B', kenan: 'M', ali: 'A', elif: 'L', mete: 'T', mert: 'R', nibiru: 'N', leyla: 'O', zeynep: 'Z', can: 'C', defne: 'D' });
// konuşan bakar ve eliyle gösterir; diğerleri dinler
function crew(list) { const w = who(); for (const [k, x, s, o = {}] of list) { const me = w === WHOKEY[k]; kid(k, x, s, { dir: o.dir, look: o.look, expr: o.expr, pose: me ? (o.talkPose || (o.dir === -1 ? POINTL : POINT)) : (o.pose || STAND), y: o.y }); } }
// Kaan'ın kamerası: konuşurken kayıt göstergesi
function recUI(t) { if (who() !== 'K') return; const T = window.TNOW || 0; g.save(); g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 4;
  const c = (x, y, dx, dy) => { g.beginPath(); g.moveTo(x, y + dy * 40); g.lineTo(x, y); g.lineTo(x + dx * 40, y); g.stroke(); }; c(40, 40, 1, 1); c(1240, 40, -1, 1); c(40, 560, 1, -1); c(1240, 560, -1, -1);
  if (Math.sin(T * 6) > -.3) { g.fillStyle = '#ef4444'; g.beginPath(); g.arc(78, 78, 11, 0, 7); g.fill(); } txt('KAYIT · KAAN ANALİZ', 100, 79, 20, '#fff', F.heavy, 'left'); g.restore(); }
// Ela'nın yayını: konuşurken alt bant
function liveUI(t) { if (who() !== 'E') return; g.save(); g.fillStyle = '#dc2626'; rr(40, 34, 110, 36, 8); g.fill(); txt('CANLI', 95, 53, 20, '#fff', F.heavy); g.fillStyle = 'rgba(15,23,42,.85)'; rr(156, 34, 230, 36, 8); g.fill(); txt('ANUNEX TV · ANUNEX SPOR', 271, 53, 15, '#fde68a', F.heavy); g.restore(); }
function overlays(t) { recUI(t); liveUI(t); }
