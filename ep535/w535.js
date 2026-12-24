// ANUNEX — Çokgenler Evreni 3D dünyası (MAT.5.3.5). Tamamı kod ile üretilmiş kendi low-poly modellerimiz; dış model/görsel yok.
import * as T from './three.module.min.js';
const W = 1280, H = 720; const glc = document.createElement('canvas'); glc.width = W; glc.height = H;
const R = new T.WebGLRenderer({ canvas: glc, antialias: true, preserveDrawingBuffer: true });
R.setPixelRatio(1); R.setSize(W, H, false); R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.05;
const scene = new T.Scene(); scene.fog = new T.Fog('#c9b8ff', 45, 150);
const cam = new T.PerspectiveCamera(42, W / H, .1, 400);
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const M = (c, o = {}) => new T.MeshStandardMaterial({ color: c, flatShading: true, roughness: .85, metalness: 0, ...o });
const mesh = (geo, mat, cast = true) => { const m = new T.Mesh(geo, mat); m.castShadow = cast; m.receiveShadow = true; return m; };
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), k01 = (t, a, b) => clamp((t - a) / (b - a)), ease = (x) => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2, eOut = (x) => 1 - Math.pow(1 - clamp(x), 3);
const eBack = (x) => { x = clamp(x); const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };
const lerp = (a, b, k) => a + (b - a) * k; const LV = (a, b, k) => new T.Vector3(lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k));
// ---------- world ----------
{ const geo = new T.SphereGeometry(300, 24, 12); const cols = []; const top = new T.Color('#5b8cff'), mid = new T.Color('#c4b5fd'), low = new T.Color('#fbcfe8');
  const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i) / 300; const c = y > .1 ? mid.clone().lerp(top, Math.min(1, (y - .1) / .6)) : low.clone().lerp(mid, Math.max(0, (y + .2) / .3)); cols.push(c.r, c.g, c.b); }
  geo.setAttribute('color', new T.Float32BufferAttribute(cols, 3)); scene.add(new T.Mesh(geo, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide, fog: false }))); }
scene.add(new T.HemisphereLight('#e0f2fe', '#7c3aed', 1.1));
const sun = new T.DirectionalLight('#fff1d6', 2.6); sun.position.set(22, 30, 16); sun.target.position.set(12, 0, 0); scene.add(sun.target); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -24, right: 24, top: 20, bottom: -20, near: 1, far: 90 }); sun.shadow.bias = -.0008; scene.add(sun);
{ const geo = new T.PlaneGeometry(500, 500, 70, 70); geo.rotateX(-Math.PI / 2); const p = geo.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, (rnd() - .5) * .8 - 9); geo.computeVertexNormals(); scene.add(mesh(geo, M('#38bdf8', { roughness: .4 }), false)); }
function island(r, h, col, x, y, z) { const grp = new T.Group();
  const top = new T.CylinderGeometry(r, r * .92, .8, 9, 1); const tp = top.attributes.position; for (let i = 0; i < tp.count; i++) if (tp.getY(i) > 0) tp.setY(i, tp.getY(i) + (rnd() - .5) * .12);
  top.computeVertexNormals(); grp.add(mesh(top, M(col)));
  const rock = new T.ConeGeometry(r * .9, h, 9, 2); const rp = rock.attributes.position; for (let i = 0; i < rp.count; i++) { rp.setX(i, rp.getX(i) * (.85 + rnd() * .3)); rp.setZ(i, rp.getZ(i) * (.85 + rnd() * .3)); }
  rock.rotateX(Math.PI); rock.translate(0, -h / 2 - .4, 0); rock.computeVertexNormals(); grp.add(mesh(rock, M('#8b5e3c')));
  grp.position.set(x, y, z); scene.add(grp); return grp; }
const home = island(7, 6, '#4ade80', 0, 0, 0), far = island(5, 5, '#86efac', 25, 0, 0);
const isl = [island(3, 4, '#86efac', -16, 4, -14), island(4, 5, '#34d399', 14, 5, -22), island(2.4, 3, '#a3e635', 34, 7, -20), island(3.5, 4, '#4ade80', -26, -1, -36), island(2, 3, '#bef264', -8, 9, -30), island(3, 4, '#a3e635', 31, 3, -12)];
function tree(x, z, s = 1, par = scene, y = .4) { const t = new T.Group(); t.add(mesh(new T.CylinderGeometry(.12 * s, .18 * s, 1 * s, 5), M('#92400e')));
  const c1 = mesh(new T.ConeGeometry(.8 * s, 1.6 * s, 6), M(rnd() > .5 ? '#16a34a' : '#15803d')); c1.position.y = 1.1 * s; t.add(c1); const c2 = mesh(new T.ConeGeometry(.6 * s, 1.2 * s, 6), M('#22c55e')); c2.position.y = 1.8 * s; t.add(c2);
  t.position.set(x, y + .5 * s, z); t.rotation.y = rnd() * 6; par.add(t); }
for (const [x, z, s] of [[-5, -3, 1.2], [-4.2, -4.6, .9], [3.6, -4.6, 1.3], [-5.6, 1.2, .8], [-5.4, 4.2, .9]]) tree(x, z, s, home);
for (const [x, z, s] of [[2, -3, 1], [1.5, 3.2, .9], [3.4, 1.8, .7]]) tree(x, z, s, far);
for (const I of isl) for (let k = 0; k < 3; k++) tree((rnd() - .5) * 3, (rnd() - .5) * 3, .7 + rnd() * .5, I);
for (const [x, z] of [[2.6, 4.6], [-3.5, 3.5], [1.2, -5]]) { const r = mesh(new T.DodecahedronGeometry(.5 + rnd() * .4, 0), M('#a8a29e')); r.position.set(x, .6, z); home.add(r); }
for (let i = 0; i < 9; i++) { const a = -2.2 + i * .6, d = 120 + rnd() * 30; const m = mesh(new T.ConeGeometry(14 + rnd() * 10, 30 + rnd() * 25, 5), M(['#a78bfa', '#c084fc', '#818cf8'][i % 3]), false); m.position.set(Math.sin(a) * d + 12, 3, -Math.cos(a) * d); m.rotation.y = rnd() * 3; scene.add(m); }
const clouds = []; for (let i = 0; i < 12; i++) { const c = new T.Group(); for (let k = 0; k < 4; k++) { const b = mesh(new T.IcosahedronGeometry(1 + rnd() * 1.2, 0), M('#ffffff', { roughness: 1 }), false); b.position.set(k * 1.4 - 2, rnd() * .6, rnd() - .5); c.add(b); }
  c.position.set((rnd() - .5) * 110 + 12, 15 + rnd() * 10, -24 - rnd() * 60); scene.add(c); clouds.push({ c, x: c.position.x }); }
const POLY = []; const pal = ['#f43f5e', '#f59e0b', '#22d3ee', '#a855f7', '#10b981', '#3b82f6'];
for (const [n, x, y, z, s] of [[3, -9, 9, -10, 2.6], [4, 10, 12, -14, 2.4], [5, 2, 15, -22, 3.4], [6, -20, 13, -26, 3.2], [8, 24, 10, -28, 3], [3, 18, 17, -40, 3], [6, -6, 5, -18, 1.4], [5, 38, 10, -4, 1.6], [7, 38, 12, -18, 2.2]]) {
  const geo = new T.CylinderGeometry(s, s, s * .35, n); geo.rotateX(Math.PI / 2); const col = pal[POLY.length % pal.length];
  const m = mesh(geo, M(col, { emissive: col, emissiveIntensity: .25, roughness: .5 })); m.add(new T.LineSegments(new T.EdgesGeometry(geo), new T.LineBasicMaterial({ color: '#ffffff' })));
  m.position.set(x, y, z); scene.add(m); POLY.push({ m, y, ph: rnd() * 6, sp: .2 + rnd() * .4 }); }
const portal = new T.Group(); { portal.add(mesh(new T.TorusGeometry(2.1, .32, 6, 8), M('#7c3aed', { emissive: '#7c3aed', emissiveIntensity: .6 })));
  const disc = new T.Mesh(new T.CircleGeometry(2.0, 8), new T.MeshBasicMaterial({ color: '#a5f3fc', transparent: true, opacity: .85 })); portal.add(disc); portal.userData.disc = disc; portal.position.set(0, 2.6, -2.4); home.add(portal); }
{ const pl = new T.PointLight('#67e8f9', 25, 12); pl.position.set(0, 2.6, -1.6); home.add(pl); }
function signTex(s, bg = '#0e0c18', fg = '#a5f3fc', w = 256, h = 64, size = 40) { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.fillStyle = bg; x.fillRect(0, 0, w, h); x.fillStyle = fg; x.font = `${size}px AB`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(s, w / 2, h / 2 + 2); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; }
const door = new T.Group(); let doorPanel; { const fr = M('#3b2a6b'); const add = (geo, m, x, y, z) => { const o = mesh(geo, m); o.position.set(x, y, z); door.add(o); return o; };
  add(new T.BoxGeometry(.3, 3.6, .3), fr, 0, 1.8, -1.05); add(new T.BoxGeometry(.3, 3.6, .3), fr, 0, 1.8, 1.05); add(new T.BoxGeometry(.3, .3, 2.4), fr, 0, 3.6, 0);
  const light = new T.Mesh(new T.PlaneGeometry(1.8, 3.4), new T.MeshBasicMaterial({ color: '#c4b5fd' })); light.position.set(.02, 1.75, 0); light.rotation.y = -Math.PI / 2; door.add(light);
  const hinge = new T.Group(); hinge.position.set(-.05, 0, -.9); door.add(hinge); doorPanel = hinge; const pan = mesh(new T.BoxGeometry(.12, 3.3, 1.8), M('#7c3aed')); pan.position.set(0, 1.7, .9); hinge.add(pan);
  const knob = mesh(new T.IcosahedronGeometry(.1, 0), M('#fde047', { emissive: '#fde047', emissiveIntensity: .5 })); knob.position.set(-.1, 1.7, 1.5); hinge.add(knob);
  const sign = new T.Mesh(new T.PlaneGeometry(2, .5), new T.MeshBasicMaterial({ map: signTex('? ? ?') })); sign.position.set(-.2, 4.1, 0); sign.rotation.y = -Math.PI / 2; door.add(sign);
  door.position.set(-1.5, .4, 0); far.add(door); }
for (const [x, sd] of [[6.6, 1], [20.4, -1]]) for (const z of [-1.4, 1.4]) { const p = mesh(new T.CylinderGeometry(.14, .18, 1.6, 6), M('#92400e')); p.position.set(x, 1.1, z); scene.add(p);
  const r = mesh(new T.CylinderGeometry(.04, .04, 1.4, 4), M('#d6a86b')); r.position.set(x + sd * .45, .9, z); r.rotation.z = sd * .9; scene.add(r); }
{ const spG = new T.BufferGeometry(); const spP = []; for (let i = 0; i < 400; i++) spP.push((rnd() - .5) * 90 + 12, rnd() * 25, -rnd() * 60 + 14); spG.setAttribute('position', new T.Float32BufferAttribute(spP, 3)); scene.add(new T.Points(spG, new T.PointsMaterial({ color: '#ffffff', size: .12 }))); }
// ---------- characters ----------
function kid(o) { const k = new T.Group(); const part = (geo, col, x, y, z, par = k) => { const m = mesh(geo, typeof col === 'string' ? M(col) : col); m.position.set(x, y, z); par.add(m); return m; };
  const legs = [-1, 1].map((sd) => { const p = new T.Group(); p.position.set(.2 * sd, 1.0, 0); k.add(p); part(new T.BoxGeometry(.3, .9, .32), o.pants, 0, -.45, 0, p); part(new T.BoxGeometry(.34, .2, .5), o.shoe, 0, -.95, .08, p); return p; });
  part(new T.CylinderGeometry(.42, .5, 1.0, 6), o.top, 0, 1.5, 0); if (o.extra) o.extra(k, part);
  const arms = [-1, 1].map((sd) => { const p = new T.Group(); p.position.set(.58 * sd, 1.9, 0); k.add(p); part(new T.BoxGeometry(.22, .8, .24), o.top, 0, -.38, 0, p); part(new T.IcosahedronGeometry(.14, 0), o.skin, 0, -.85, 0, p); return p; });
  const head = new T.Group(); head.position.set(0, 2.55, 0); k.add(head); part(new T.IcosahedronGeometry(.55, 1), o.skin, 0, 0, 0, head);
  for (const sd of [-1, 1]) { part(new T.IcosahedronGeometry(.11, 1), '#ffffff', .19 * sd, .05, .47, head); part(new T.IcosahedronGeometry(.065, 0), '#1c1410', .19 * sd, .05, .56, head); part(new T.IcosahedronGeometry(.12, 0), o.skin, .56 * sd, 0, 0, head); }
  const mouth = part(new T.TorusGeometry(.12, .03, 3, 6, Math.PI), '#7f1d1d', 0, -.2, .5, head); mouth.rotation.z = Math.PI;
  const open = part(new T.CircleGeometry(.09, 6), new T.MeshBasicMaterial({ color: '#5b0f0f' }), 0, -.22, .53, head);
  o.hairFn(head, part); k.userData = { legs, arms, head, mouth, open }; return k; }
const bulut = kid({ skin: '#f4d0b5', top: '#dc2626', pants: '#1e3a8a', shoe: '#f8fafc', hairFn: (h, part) => { const cap = part(new T.IcosahedronGeometry(.6, 1), '#3a2416', 0, .16, -.08, h); cap.scale.set(1.02, .78, 1); for (let i = 0; i < 5; i++) { const f = part(new T.ConeGeometry(.13, .34, 4), '#5c3a24', -.32 + i * .16, .4, .4, h); f.rotation.x = 2.2; f.rotation.z = (i - 2) * .25; } } });
const kenan = kid({ skin: '#c98a5e', top: '#2563eb', pants: '#334155', shoe: '#111827', hairFn: (h, part) => { for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; part(new T.IcosahedronGeometry(.2, 0), '#15110e', Math.cos(a) * .42, .32 + Math.sin(i * 2.3) * .06, Math.sin(a) * .42 - .05, h); } part(new T.IcosahedronGeometry(.45, 0), '#15110e', 0, .38, -.05, h); } });
scene.add(bulut, kenan);
// hidden faces of later episodes (never named): a girl with a camera, twins with scarves and a folded banner
const photog = kid({ skin: '#e8b894', top: '#0d9488', pants: '#1f2937', shoe: '#f59e0b', hairFn: (h, part) => { const c = part(new T.IcosahedronGeometry(.6, 1), '#7c2d12', 0, .12, -.1, h); c.scale.set(1.05, .8, 1); part(new T.IcosahedronGeometry(.25, 0), '#7c2d12', 0, -.05, -.62, h); } });
const camBody = mesh(new T.BoxGeometry(.5, .32, .3), M('#111827')); const lens = mesh(new T.CylinderGeometry(.12, .12, .2, 8), M('#334155')); lens.rotation.x = Math.PI / 2; lens.position.z = .2; camBody.add(lens);
const flash = new T.Mesh(new T.IcosahedronGeometry(.12, 0), new T.MeshBasicMaterial({ color: '#ffffff', transparent: true })); flash.position.set(.18, .14, .16); camBody.add(flash); camBody.position.set(0, 2.45, .62); photog.add(camBody);
photog.userData.arms.forEach((a) => { a.rotation.x = -1.4; }); photog.position.set(0, .4, 0); photog.rotation.y = -.6; isl[2].add(photog);
const twin = () => kid({ skin: '#f1c7a3', top: '#facc15', pants: '#1e3a8a', shoe: '#f8fafc', extra: (k, part) => { const sc = part(new T.TorusGeometry(.42, .1, 4, 8), '#dc2626', 0, 2.05, 0, k); sc.rotation.x = Math.PI / 2; }, hairFn: (h, part) => { const c = part(new T.IcosahedronGeometry(.6, 1), '#a16207', 0, .16, -.06, h); c.scale.set(1.02, .76, 1); } });
const twins = [twin(), twin()]; twins.forEach((k, i) => { k.position.set(-.7 + i * 1.4, .4, 0); k.rotation.y = -.9; isl[5].add(k); });
{ const banner = mesh(new T.CylinderGeometry(.18, .18, 2.2, 6), M('#f8fafc')); banner.rotation.z = Math.PI / 2; banner.position.set(0, 1.9, .5); isl[5].add(banner); const st = mesh(new T.CylinderGeometry(.19, .19, .5, 6), M('#dc2626')); st.rotation.z = Math.PI / 2; st.position.set(0, 1.9, .5); isl[5].add(st); }
const cat = new T.Group(); { const p = (geo, col, x, y, z) => { const m = mesh(geo, M(col)); m.position.set(x, y, z); cat.add(m); return m; };
  const b = p(new T.IcosahedronGeometry(.45, 0), '#7c8196', 0, .45, 0); b.scale.set(1.3, .9, .9); p(new T.IcosahedronGeometry(.36, 1), '#8a8fa6', .55, .8, 0);
  for (const sd of [-1, 1]) { const e = p(new T.ConeGeometry(.13, .28, 3), '#8a8fa6', .55, 1.15, .18 * sd); e.rotation.x = -.3 * sd; p(new T.IcosahedronGeometry(.07, 0), '#a3e635', .86, .86, .13 * sd); }
  const tl = p(new T.CylinderGeometry(.07, .09, .8, 5), '#6d7287', -.7, .8, 0); tl.rotation.z = .7; const sc = p(new T.TorusGeometry(.3, .08, 4, 8), '#dc2626', .45, .6, 0); sc.rotation.y = Math.PI / 2; sc.rotation.x = .3;
  cat.scale.setScalar(1.3); scene.add(cat); }
const robot = new T.Group(); let rEyes, rMouth, rAnt; { const add = (geo, m, x, y, z, par = robot) => { const o = mesh(geo, m); o.position.set(x, y, z); par.add(o); return o; };
  const body = M('#e2e8f0'), teal = M('#14b8a6'), glow = new T.MeshBasicMaterial({ color: '#67e8f9' });
  add(new T.ConeGeometry(.6, .9, 6), teal, 0, .45, 0).rotation.x = Math.PI; add(new T.BoxGeometry(1.3, 1.0, 1.0), body, 0, 1.4, 0);
  add(new T.BoxGeometry(1.5, 1.05, 1.15), body, 0, 2.55, 0); add(new T.BoxGeometry(1.25, .78, .05), new T.MeshStandardMaterial({ color: '#0f172a', flatShading: true }), 0, 2.55, .6);
  rEyes = [-1, 1].map((sd) => add(new T.BoxGeometry(.24, .24, .04), glow, .3 * sd, 2.65, .64)); rMouth = add(new T.BoxGeometry(.5, .07, .04), glow, 0, 2.35, .64);
  add(new T.CylinderGeometry(.04, .04, .5, 4), teal, 0, 3.3, 0); rAnt = add(new T.IcosahedronGeometry(.13, 0), new T.MeshBasicMaterial({ color: '#f472b6' }), 0, 3.6, 0);
  for (const sd of [-1, 1]) { const a = add(new T.BoxGeometry(.25, .8, .25), teal, .8 * sd, 1.4, 0); a.rotation.z = .3 * sd; add(new T.OctahedronGeometry(.3, 0), M('#f59e0b'), .9 * sd, 2.55, 0); }
  robot.scale.setScalar(.95); scene.add(robot); }
// ---------- shapes ----------
const BAR = (len, col = '#f59e0b') => { const g = new T.Group(); const m = mesh(new T.BoxGeometry(len, .35, .35), M(col)); g.add(m); m.add(new T.LineSegments(new T.EdgesGeometry(m.geometry), new T.LineBasicMaterial({ color: '#7c2d12' }))); return g; };
function slab(n, r, col) { const geo = new T.CylinderGeometry(r, r, .4, n); const m = mesh(geo, M(col, { emissive: col, emissiveIntensity: .15 })); m.add(new T.LineSegments(new T.EdgesGeometry(geo, 30), new T.LineBasicMaterial({ color: '#ffffff' }))); const g = new T.Group(); g.add(m); g.userData.m = m; scene.add(g); return g; }
function openShape(pts, col) { const g = new T.Group(); for (let i = 0; i < pts.length - 1; i++) { const [x0, z0] = pts[i], [x1, z1] = pts[i + 1]; const len = Math.hypot(x1 - x0, z1 - z0); const b = BAR(len + .3, col); b.position.set((x0 + x1) / 2, 0, (z0 + z1) / 2); b.rotation.y = -Math.atan2(z1 - z0, x1 - x0); g.add(b); } scene.add(g); return g; }
const U = []; { const pts = [[-1.3, -1.3], [-1.3, 1.3], [1.3, 1.3], [1.3, -1.3]]; for (let i = 0; i < 3; i++) { const [x0, z0] = pts[i], [x1, z1] = pts[i + 1]; const b = BAR(2.9); b.userData = { x: (x0 + x1) / 2, z: (z0 + z1) / 2 + 3.2, ry: -Math.atan2(z1 - z0, x1 - x0) }; scene.add(b); U.push(b); } }
const disc = slab(40, 1.4, '#f472b6');
const stones = [slab(4, 1.75, '#f59e0b'), slab(5, 1.7, '#22d3ee'), slab(6, 1.7, '#a855f7'), slab(3, 1.9, '#10b981')];
const SLOT = [8.8, 12.0, 15.2, 18.4];
const candU = openShape([[-1, -1], [-1, 1], [1, 1], [1, -1]], '#f59e0b'), candSq = slab(4, 1.3, '#f59e0b'), candCirc = slab(40, 1.15, '#f472b6');
const candPent = slab(5, 1.2, '#22d3ee'), candCirc2 = slab(40, 1.15, '#f472b6'), candZig = openShape([[-1.4, .8], [-.5, -.8], [.4, .8], [1.3, -.8]], '#22d3ee');
const candHex = slab(6, 1.4, '#a855f7');
const HOLO = new T.MeshBasicMaterial({ color: '#67e8f9', transparent: true, opacity: .9 }); const HOLOR = new T.MeshBasicMaterial({ color: '#fb7185', transparent: true, opacity: .9 });
const holo = [0, 1, 2, 3].map(() => { const m = new T.Mesh(new T.BoxGeometry(1.75, .2, .2), HOLO); scene.add(m); return m; });
const gapMark = new T.Mesh(new T.TorusGeometry(.5, .08, 4, 12), HOLOR); scene.add(gapMark);
const tri = [0, 1, 2].map(() => { const b = BAR(2.4, '#10b981'); scene.add(b); return b; });
const scanBeam = new T.Mesh(new T.CylinderGeometry(.04, .5, 1, 8, 1, true), new T.MeshBasicMaterial({ color: '#67e8f9', transparent: true, opacity: .35, side: T.DoubleSide })); scene.add(scanBeam);
const burst = []; for (let i = 0; i < 40; i++) { const m = new T.Mesh(new T.OctahedronGeometry(.12, 0), new T.MeshBasicMaterial({ color: pal[i % 6] })); scene.add(m); burst.push({ m, d: new T.Vector3(rnd() - .5, rnd() * .9 + .3, rnd() - .5).normalize().multiplyScalar(2 + rnd() * 3) }); }
// ---------- helpers ----------
const talk = (w) => !!(window.VOICED && window.CAP && window.CAP.who === w) ? (.5 + .5 * Math.abs(Math.sin((window.TNOW || 0) * 17))) : 0;
function pose(k, t, o = {}) { const { legs, arms, head, mouth, open } = k.userData; const walk = o.walk || 0, ph = t * 9;
  legs[0].rotation.x = Math.sin(ph) * .7 * walk; legs[1].rotation.x = -Math.sin(ph) * .7 * walk;
  const amaze = o.amaze || 0, cheer = o.cheer || 0;
  arms[0].rotation.x = -Math.sin(ph) * .6 * walk; arms[1].rotation.x = Math.sin(ph) * .6 * walk;
  arms[0].rotation.z = -(.2 + (amaze + cheer) * 2.3) + Math.sin(t * 6) * .05 * amaze; arms[1].rotation.z = (.2 + amaze * 2.3 * (o.wave ? 1 : .2) + cheer * 2.3) + (o.wave ? Math.sin(t * 12) * .35 * amaze : 0);
  if (o.point) { arms[1].rotation.z = .2; arms[1].rotation.x = -1.4 * o.point; }
  if (o.shrug) { arms[0].rotation.z = -1.0 * o.shrug; arms[1].rotation.z = 1.0 * o.shrug; arms[0].rotation.x = arms[1].rotation.x = -.5 * o.shrug; }
  head.rotation.x = -.25 * amaze + (o.look || 0); head.rotation.y = o.turn || 0;
  const tk = o.talk || 0; mouth.visible = tk < .1; open.visible = tk >= .1; open.scale.set(1, .4 + tk, 1);
  return Math.abs(Math.sin(t * 7)) * .18 * (amaze + cheer) + (walk ? Math.abs(Math.sin(ph)) * .08 : 0); }
function place(k, x, z, ry, y = .4, bob = 0) { k.position.set(x, y + bob, z); k.rotation.y = ry; }
function shot(t, list) { let s = list[0]; for (const x of list) if (t >= x[0]) s = x; const [t0, t1, p0, p1, l0, l1, fov = 42] = s; const k = ease(k01(t, t0, t1)); cam.position.copy(LV(p0, p1, k)); cam.lookAt(LV(l0, l1, k)); cam.fov = fov; cam.updateProjectionMatrix(); }
const setStone = (i, show) => { const s = stones[i]; s.visible = show; s.position.set(SLOT[i], .25, 0); s.rotation.set(0, 0, 0); };
function flyStone(i, t, t0, from) { const s = stones[i], k = ease(k01(t, t0, t0 + 1.2)); s.visible = true; s.position.copy(LV(from, [SLOT[i], .25, 0], k)); s.position.y += Math.sin(k * Math.PI) * 2.5; s.rotation.set(0, (1 - k) * 6, (1 - k) * .8); return k; }
function doBurst(t, t0, at) { const q = t - t0; burst.forEach((b) => { b.m.visible = q > 0 && q < 1.2; if (b.m.visible) b.m.position.set(at[0] + b.d.x * q, at[1] + b.d.y * q * 1.4 - 2 * q * q, at[2] + b.d.z * q); b.m.rotation.set(q * 6, q * 4, 0); }); }
const CANDS = [candU, candSq, candCirc, candPent, candCirc2, candZig, candHex];
function hideAll() { [disc, ...CANDS, gapMark, scanBeam, ...holo, ...tri, ...U].forEach((o) => { o.visible = false; }); burst.forEach((b) => { b.m.visible = false; });
  stones.forEach((s, i) => { setStone(i, false); s.scale.setScalar(1); s.userData.m.material.emissiveIntensity = .15; }); cat.visible = true; robot.visible = true; bulut.visible = kenan.visible = true; doorPanel.rotation.y = 0;
  [bulut, kenan].forEach((o) => o.scale.setScalar(1)); cat.scale.setScalar(1.3); robot.scale.setScalar(.95); CANDS.forEach((o) => o.scale.setScalar(1)); disc.userData.m.material.color.set('#f472b6'); }
function hover(o, x, y, z, t, ph = 0) { o.visible = true; x *= 1.35; z = 4.8; o.scale.setScalar(.62); o.position.set(x, y + Math.sin(t * 2 + ph) * .12, z); o.rotation.set(-.9, t * .8 + ph, 0); }
function scan(from, to, k) { scanBeam.visible = k > 0 && k < 1; if (!scanBeam.visible) return; const a = new T.Vector3(...from), b = new T.Vector3(...to); const d = b.clone().sub(a); scanBeam.scale.set(1, d.length(), 1); scanBeam.position.copy(a.clone().add(b).multiplyScalar(.5)); scanBeam.quaternion.setFromUnitVectors(new T.Vector3(0, -1, 0), d.normalize()); scanBeam.material.opacity = .25 + .2 * Math.sin(k * 40); }
function robotAt(x, y, z, t, ry = 0) { robot.position.set(x, y + Math.sin(t * 2.4) * .15, z); robot.rotation.y = ry; const tk = talk('R'); rMouth.scale.set(1, 1 + tk * 3, 1); rEyes.forEach((e) => e.scale.set(1, (Math.sin(t * 1.3) > .97 ? .15 : 1), 1)); rAnt.material.color.set(tk > 0 ? '#f472b6' : '#a78bfa'); }
export const SCREEN = []; const PEND = [];
function label(o, text, dy = 1.6, col = '#ffffff') { PEND.push([o, text, dy, col]); }
function flushLabels() { cam.updateMatrixWorld(true); for (const [o, text, dy, col] of PEND) { const v = o.isVector3 ? o.clone() : o.position.clone(); if (!o.isVector3) v.y += dy; v.project(cam); SCREEN.push([(v.x + 1) / 2 * W, (1 - v.y) / 2 * H, text, col]); } PEND.length = 0; }
export const STATE = { bridge: 0 };
// ---------- scenes (picture time) ----------
const KIDS = (t, o = {}) => [pose(bulut, t, { talk: talk('B'), ...(o.b || {}) }), pose(kenan, t + .3, { talk: talk('M'), ...(o.m || {}) })];
const S = {};
S.s2 = (t) => {
  const amaze = eOut(k01(t, .6, 1.2)) * (1 - k01(t, 10, 11)); const [bb, kb] = KIDS(t, { b: { amaze, wave: true, turn: t > 10.5 ? .35 * k01(t, 10.5, 11.2) : 0 }, m: { amaze: amaze * .9, shrug: k01(t, 25, 25.5) * (1 - k01(t, 28, 28.4)), turn: t > 10.5 ? .3 : 0 } });
  place(bulut, -.9, 0, 0, .4, bb); place(kenan, .95, .1, 0, .4, kb);
  const q = k01(t, 6.6, 7.4); cat.visible = t > 6.6; cat.position.set(lerp(0, -3.4, q), 2.6 + Math.sin(q * Math.PI) * 2.2 - q * 2.2 + .2 * (1 - q), lerp(-2.2, -1.2, q)); cat.rotation.set(0, -Math.PI / 2, q < 1 ? q * Math.PI * 4 : 0);
  if (q >= 1) cat.position.y = .4 + Math.abs(Math.sin((t - 7.4) * 9)) * .3 * Math.max(0, 1 - (t - 7.4) * 1.5);
  const rd = eOut(k01(t, 10.2, 11.6)); robotAt(3.2, lerp(14, .6, rd), 1.2, t, -.5);
  shot(t, [[0, 6.2, [.9, 2.6, 6.1], [-8, 12, 22], [0, 2.2, 0], [4, 6, -14], 40], [8, 10, [-.5, 2.6, 9.5], [-1, 2.5, 9], [-.8, 1.6, 1], [-.8, 1.6, 1]], [10.2, 11.5, [0, 3, 9], [1.2, 2.8, 8.5], [1, 3.5, 0], [1.6, 2.4, .5]],
    [11.5, 15, [4.4, 3, 6.4], [3.8, 2.9, 5.6], [3, 2.6, 1], [3, 2.6, 1]], [15.5, 19.5, [6, 6, 18], [13, 9, 24], [8, 1, 0], [13, 0, 0], 50], [20.5, 24.5, [3.8, 3, 6], [3.4, 3, 5.4], [3, 2.6, 1], [3, 2.6, 1]], [25, 28, [1.4, 2.8, 4.6], [1.2, 2.8, 4.2], [1, 2.4, 0], [1, 2.4, 0]]]); };
S.s3 = (t) => {
  const [bb, kb] = KIDS(t, { b: { point: k01(t, 3.2, 3.6) * (1 - k01(t, 7, 7.4)), cheer: k01(t, 27.2, 27.6), look: .35 }, m: { look: .35, amaze: k01(t, 13, 13.3) * (1 - k01(t, 15.5, 16)) * .6, cheer: k01(t, 27.4, 27.8) * .8 } });
  place(bulut, -.9, 0, .15, .4, bb); place(kenan, .95, .1, -.15, .4, kb); robotAt(3.4, .6, 1.4, t, -.7);
  U.forEach((b, i) => { const k = eBack(k01(t, 3.6 + i * .9, 4.2 + i * .9)); b.visible = t > 3.6 + i * .9 && t < 13.2; const u = b.userData;
    const wob = t > 10.6 && t < 11.0 ? Math.sin(t * 60) * .08 : 0; const fall = k01(t, 11.0, 11.9); b.position.set(u.x + (i - 1) * 1.6 * fall, .55 + (1 - k) * 4 + Math.sin(fall * Math.PI) * 1.0 - fall * .25, u.z + (i === 1 ? .9 : -.4) * fall); b.rotation.set(fall * (i - 1) * 1.2 + wob, u.ry + fall * (i - 1) * .9, fall * .5 * (i === 1 ? 1 : -1)); });
  scan([3.4, 3.2, 1.6], [0, .6, 3.2 + Math.sin(t * 5) * 1.2], k01(t, 7.3, 9.0));
  if (t > 8.6 && t < 10.6) label(new T.Vector3(0, 1.6, 1.9), 'Ucu açık ✗', 0, '#fecaca'); gapMark.visible = t > 8.6 && t < 12.5; gapMark.position.set(0, .7, 1.9); gapMark.rotation.x = Math.PI / 2; gapMark.scale.setScalar(1 + .15 * Math.sin(t * 10));
  const c = k01(t, 10.4, 11.8), jin = k01(t, 5.7, 6.3); cat.visible = true; if (t < 10.4) { cat.position.set(lerp(-3.4, 0, jin), .4 + Math.sin(jin * Math.PI) * 1.4, lerp(-1.2, 3.3, jin)); cat.rotation.set(0, t < 5.7 ? -.6 : t < 6.3 ? -1.2 : -.3 + Math.sin(t * 2) * .2, 0); } else { cat.position.set(lerp(0, -3.5, c * c), .4 + Math.abs(Math.sin(t * 14)) * .3, lerp(3.3, -3.5, c)); cat.rotation.set(0, Math.PI / 2 + .45, 0); } if (c >= 1) cat.visible = false;
  const hk = (i) => eOut(k01(t, 16.4 + i * 1.1, 17 + i * 1.1)); const hp = [[0, -.8, 0], [.8, 0, Math.PI / 2], [0, .8, 0], [-.8, 0, Math.PI / 2]];
  holo.forEach((m, i) => { m.visible = t > 16.2 && t < 22.4 && hk(i) > 0; m.position.set(1.2 + hp[i][0], 4.3 + hp[i][1], 2.5); m.rotation.set(0, 0, hp[i][2]); m.scale.set(hk(i), t > 20.9 ? 1 + .5 * Math.sin(t * 20) : 1, 1); });
  const ck = eBack(k01(t, 22.7, 23.3)); if (t > 22.7 && t < 26.9) { hover(candU, -2.4, 2.3 * ck, 3.8, t); hover(candSq, 0, 2.3 * ck, 3.8, t, 1); hover(candCirc, 2.4, 2.3 * ck, 3.8, t, 2); label(candU, 'Ucu açık U', -1.3); label(candSq, 'Kare', -1.3); label(candCirc, 'Daire', -1.3); }
  const fk = flyStone(0, t, 26.6, [0, 2.3, 4.8]); stones[0].visible = t > 26.6; if (fk >= 1) doBurst(t, 27.8, [SLOT[0], .6, 0]);
  STATE.bridge = t > 27.8 ? 1 : 0;
  shot(t, [[0, 3.4, [0, 3, 6.2], [-.6, 2.9, 5.6], [-.9, 2.4, 0], [-.9, 2.3, 0]], [3.5, 7, [0, 8.5, 9], [.5, 8, 8.4], [0, 0, 2.6], [0, 0, 2.6], 45], [7.2, 10.3, [6, 4.5, 7], [5.6, 4.3, 6.6], [1.4, 1.2, 2], [1.4, 1.2, 2]],
    [10.3, 12.8, [-2.5, 5, 9.5], [-2, 4.6, 8.6], [-.6, .6, 2], [-1, .6, 1]], [13, 15.5, [1.8, 2.8, 4.4], [1.6, 2.8, 4.1], [.95, 2.5, 0], [.95, 2.5, 0]], [16, 22.3, [1.2, 4.6, 9.5], [1.2, 4.5, 8.4], [1.2, 3.9, 2.5], [1.2, 4.1, 2.5]],
    [22.5, 26.5, [0, 3.6, 13.2], [0, 3.4, 12.4], [0, 2, 4.8], [0, 2, 4.8]], [26.5, 30.5, [3, 5, 12], [12, 6, 10], [3, 1, 1], [9, .5, 0], 46]]); };
S.s4 = (t) => {
  const [bb, kb] = KIDS(t, { b: { look: .3, cheer: k01(t, 25.2, 25.6) }, m: { point: k01(t, .5, 1) * (1 - k01(t, 4.5, 5)), look: .3, shrug: k01(t, 10.5, 11) * (1 - k01(t, 13, 13.4)) * .6, cheer: k01(t, 17.2, 17.6) * (1 - k01(t, 20, 20.4)) } });
  place(bulut, -.9, 0, .15, .4, bb); place(kenan, .95, .1, -.15, .4, kb); robotAt(3.4, .6, 1.4, t, -.7); STATE.bridge = t > 18.1 ? (t > 27.5 ? 3 : 2) : 1;
  stones[0].visible = true; stones[0].position.set(SLOT[0], .25, 0); cat.position.set(-3.4, .4, -1.2); cat.rotation.set(0, -.6, 0);
  const r = eOut(k01(t, .5, 2.4)); disc.visible = t < 13.2; disc.position.set(lerp(-6, 0, r), r < 1 ? 1.5 : .55, 3.2); disc.rotation.set(r < 1 ? Math.PI / 2 : 0, 0, r < 1 ? -r * 10 : 0);
  if (t > 6 && t < 10.5) label(new T.Vector3(-1, 1.4, 3.2), 'Kapalı ✓', 0, '#bbf7d0'); if (t > 7.6 && t < 10.5) label(new T.Vector3(1.2, 1.4, 3.2), 'Kenarı eğri ✗', 0, '#fed7aa');
  disc.userData.m.material.color.set(t > 6 && t < 7.6 ? '#4ade80' : t > 7.6 && t < 10.5 ? '#fb923c' : '#f472b6'); disc.userData.m.material.emissiveIntensity = t > 6 && t < 10.5 ? .45 + .3 * Math.sin(t * 12) : .15;
  scan([3.4, 3.2, 1.6], [Math.sin(t * 4) * 1.2, .6, 3.2], k01(t, 5.2, 7.4));
  const ck = eBack(k01(t, 13.7, 14.3)); if (t > 13.7 && t < 17.0) { hover(candPent, -2.4, 2.3 * ck, 3.8, t); hover(candCirc2, 0, 2.3 * ck, 3.8, t, 1); hover(candZig, 2.4, 2.3 * ck, 3.8, t, 2); label(candPent, 'Beşgen', -1.3); label(candCirc2, 'Daire', -1.3); label(candZig, 'Ucu açık zikzak', -1.3); }
  const f1 = flyStone(1, t, 16.8, [-3.2, 2.3, 4.8]); stones[1].visible = t > 16.8; if (f1 >= 1 && t < 19.5) doBurst(t, 18.0, [SLOT[1], .6, 0]);
  const hk = eBack(k01(t, 20.8, 21.4)); if (t > 20.8 && t < 26.3) { hover(candHex, 0, 2.6 * hk, 3.8, t); if (t > 25.0) { candHex.rotation.set(-.9, 0, 0); candHex.updateMatrixWorld(true); const e = Math.floor(k01(t, 25.0, 26.0) * 6.99); for (let i = 0; i < e; i++) { const a = (i + .5) / 6 * Math.PI * 2; const v = new T.Vector3(Math.cos(a) * 1.25, .3, Math.sin(a) * 1.25); candHex.userData.m.localToWorld(v); label(v, String(i + 1), 0, '#e9d5ff'); } } }
  const f2 = flyStone(2, t, 26.3, [0, 2.6, 4.8]); stones[2].visible = t > 26.3; if (f2 >= 1) doBurst(t, 27.5, [SLOT[2], .6, 0]);
  shot(t, [[0, 4.5, [-3, 3, 8], [-1.5, 2.8, 7.4], [-1, 1, 3], [0, 1.2, 2.4]], [5, 10, [6, 4.5, 7], [5.6, 4.3, 6.6], [1.4, 1.2, 2.5], [1.4, 1.2, 2.5]], [10.5, 13, [1.8, 2.8, 4.4], [1.6, 2.8, 4.1], [.95, 2.5, 0], [.95, 2.5, 0]],
    [13.5, 16.6, [0, 3.6, 13.2], [0, 3.4, 12.4], [0, 2, 4.8], [0, 2, 4.8]], [16.6, 20.4, [5, 6, 12], [12, 6, 10], [5, 1, 1], [11, .5, 0], 46], [20.5, 26.3, [0, 3.6, 10.4], [0, 3.4, 9.2], [0, 2.6, 4.8], [0, 2.6, 4.8]], [26.3, 28.5, [9, 6, 12], [14, 6, 11], [9, 1, 1], [14, .5, 0], 46]]); };
S.s5 = (t) => {
  STATE.bridge = t > 10.2 ? 4 : 3; for (let i = 0; i < 3; i++) { stones[i].visible = true; stones[i].position.set(SLOT[i], .25, 0); }
  const L = 2.4, h = L * Math.sqrt(3) / 2, cx = 0, cz = 3.3; const tp = [[cx - L / 2, cz + h / 3], [cx + L / 2, cz + h / 3], [cx, cz - 2 * h / 3]];
  const seg = (b, p, q) => { b.position.set((p[0] + q[0]) / 2, .55, (p[1] + q[1]) / 2); b.rotation.set(0, -Math.atan2(q[1] - p[1], q[0] - p[0]), 0); };
  if (t < 10.4) { tri.forEach((b) => { b.visible = false; }); const k0 = eBack(k01(t, .8, 1.3)), k1 = eBack(k01(t, 1.6, 2.1)), k2 = eBack(k01(t, 6.2, 6.8));
    if (t > .8) { tri[0].visible = true; seg(tri[0], tp[2], tp[0]); tri[0].position.y += (1 - k0) * 3; } if (t > 1.6) { tri[1].visible = true; seg(tri[1], tp[2], tp[1]); tri[1].position.y += (1 - k1) * 3; }
    if (t > 6.2) { tri[2].visible = true; seg(tri[2], tp[0], tp[1]); tri[2].position.y += (1 - k2) * 3; }
    gapMark.visible = t > 2.4 && t < 6.2; gapMark.position.set(cx, .7, cz + h / 3); gapMark.rotation.x = Math.PI / 2; gapMark.scale.setScalar(1 + .15 * Math.sin(t * 10)); }
  const f3 = flyStone(3, t, 8.6, [0, .55, 3.3]); stones[3].visible = t > 7.4; if (t > 7.4 && t < 8.6) { stones[3].position.set(0, .45 + eOut(k01(t, 7.4, 8.4)) * .1, 3.3); stones[3].rotation.set(0, Math.PI / 6, 0); stones[3].scale.setScalar(.76); } else stones[3].scale.setScalar(1);
  if (f3 >= 1 && t < 11.4) doBurst(t, 9.8, [SLOT[3], .6, 0]);
  const glowAll = k01(t, 10.4, 11) * (1 - k01(t, 12.6, 13.4)); stones.forEach((s, i) => { s.userData.m.material.emissiveIntensity = .15 + glowAll * (.6 + .3 * Math.sin(t * 10 - i)); });
  const w = k01(t, 13.6, 23); const walking = t > 13.6 && t < 23; const path = (u) => lerp(-.9, 22.2, u); const hop = (x) => (x > 7 && x < 20.2) ? Math.abs(Math.sin((x - 7) / 3.2 * Math.PI)) * .5 : 0;
  const bx = t < 13.6 ? -.9 : path(w), kx = t < 13.6 ? .95 : path(clamp(w - .07));
  const [bb, kb] = KIDS(t, { b: { walk: walking ? 1 : 0, cheer: k01(t, 10.6, 11) * (1 - k01(t, 13.2, 13.6)), look: t < 10 ? .3 : 0 }, m: { walk: walking ? 1 : 0, cheer: k01(t, 6.4, 6.8) * (1 - k01(t, 9.8, 10.2)) + k01(t, 10.8, 11.2) * (1 - k01(t, 13.2, 13.6)), look: t < 10 ? .3 : 0 } });
  const exitK = k01(t, 29.2, 31);
  place(bulut, bx + (t > 29 ? exitK * 3 : 0), t < 13.6 ? 0 : -.9, t < 13.6 ? .15 : Math.PI / 2, .4 + hop(bx), walking ? 0 : bb); place(kenan, kx + (t > 29 ? exitK * 3 : 0), t < 13.6 ? .1 : .8, t < 13.6 ? -.15 : Math.PI / 2, .4 + hop(kx), walking ? 0 : kb);
  bulut.visible = !(t > 30.2); kenan.visible = !(t > 30.6);
  const cx2 = t < 13.6 ? .3 : path(clamp(w - .1)) - .6; cat.position.set(cx2 + (t > 29 ? k01(t, 29.6, 31) * 3.4 : 0), .4 + hop(cx2) + Math.abs(Math.sin(t * 12)) * .15 * walking, t < 13.6 ? 1.8 : .9); cat.rotation.set(0, 0, 0); cat.visible = !(t > 31.1);
  robotAt(t < 13.6 ? 3.4 : lerp(3.4, 24.5, k01(t, 13.6, 22.5)), t < 13.6 ? .6 : t < 22.5 ? 1.8 : lerp(1.8, .9, k01(t, 22.5, 23.3)), t < 13.6 ? 1.4 : 2.6, t, t < 13.6 ? -.7 : t < 23 ? 1.2 : -1.4);
  doorPanel.rotation.y = -eOut(k01(t, 28.4, 29.2)) * 1.7;
  shot(t, [[0, 5, [0, 6.5, 9.5], [0, 6.2, 9], [0, .4, 2.8], [0, .4, 2.8], 44], [5.5, 7.4, [0, 6.2, 9], [0, 6, 8.6], [0, .4, 2.8], [0, .4, 2.8], 44], [7.4, 10.4, [4, 5, 12], [12, 6, 10], [3, 1, 2], [13.6, .5, 0], 46],
    [10.4, 13.4, [13.6, 14, 20], [13.6, 16, 24], [13.6, 0, 0], [13.6, 0, 0], 46], [13.5, 23, [-1, 3.2, 8], [21, 3.2, 8], [1, 1.5, 0], [23, 1.5, 0], 44], [23.3, 28, [17.2, 4.2, 10.5], [17.8, 4.1, 10], [23.4, 2.3, .8], [23.4, 2.3, .8]],
    [28.3, 31.5, [16, 3.5, 6], [18.5, 3, 4.5], [23.5, 2, 0], [23.5, 2, 0]]]); };
export function render3D(sid, t) { SCREEN.length = 0; hideAll(); for (const P of POLY) { P.m.rotation.y = t * P.sp + P.ph; P.m.rotation.x = Math.sin(t * .5 + P.ph) * .3; P.m.position.y = P.y + Math.sin(t * 1.2 + P.ph) * .5; }
  clouds.forEach((c, i) => { c.c.position.x = c.x + Math.sin(t * .05 + i) * 3; }); portal.rotation.z = t * .6; portal.userData.disc.material.opacity = .7 + .2 * Math.sin(t * 8);
  flash.material.opacity = (Math.sin(t * 1.7 + 1) > .985) ? 1 : 0; twins.forEach((k, i) => { k.userData.arms[0].rotation.z = -.4 - Math.max(0, Math.sin(t * 3 + i)) * .6; });
  S[sid](t); flushLabels(); R.render(scene, cam); return glc; }
window.W3 = { render3D, SCREEN, STATE }; window.__w3 && window.__w3(true);
