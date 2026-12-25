// ANUNEX — "Yağmurda Penaltı" film sahnesi. Tamamı kodla üretilmiş kendi modellerimiz (dış model/görsel yok).
import * as T from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

const W = 1280, H = 720; const glc = document.createElement('canvas'); glc.width = W; glc.height = H; document.body.appendChild(glc);
const R = new T.WebGLRenderer({ canvas: glc, antialias: true, preserveDrawingBuffer: true }); R.setPixelRatio(1); R.setSize(W, H, false);
R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.15;
const scene = new T.Scene(); scene.background = new T.Color('#05080f'); scene.fog = new T.FogExp2('#0d1622', .0075);
const cam = new T.PerspectiveCamera(40, W / H, .05, 600);
let sd = 11; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647; const rh = (i) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), k01 = (t, a, b) => clamp((t - a) / (b - a)), lerp = (a, b, k) => a + (b - a) * k;
const ease = (x) => { x = clamp(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }, eOut = (x) => 1 - Math.pow(1 - clamp(x), 3), eIn = (x) => clamp(x) ** 3;
const V3 = (a) => new T.Vector3(...a); const LV = (a, b, k) => new T.Vector3(lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k));
const STD = (c, o = {}) => new T.MeshStandardMaterial({ color: c, roughness: .7, metalness: 0, ...o });
const mesh = (g, m, cast = true, rec = true) => { const x = new T.Mesh(g, m); x.castShadow = cast; x.receiveShadow = rec; return x; };
// pitch coordinates: x along length (-52.5..52.5), z across (-34..34); goal of Şimşekler at x = +52.5
// ---------- reflections: a small environment with bright floodlight spots for wet surfaces ----------
{ const es = new T.Scene(); es.background = new T.Color('#0a1018'); const em = new T.MeshBasicMaterial({ color: '#ffffff' }); for (const [x, z] of [[-60, -45], [60, -45], [-60, 45], [60, 45]]) { const s = new T.Mesh(new T.SphereGeometry(6, 12, 8), em); s.position.set(x, 40, z); es.add(s); }
  const ring = new T.Mesh(new T.CylinderGeometry(90, 90, 30, 32, 1, true), new T.MeshBasicMaterial({ color: '#2a2f3a', side: T.BackSide })); ring.position.y = 10; es.add(ring);
  const pm = new T.PMREMGenerator(R); scene.environment = pm.fromScene(es, .02).texture; scene.environmentIntensity = .4; }
// ---------- pitch texture: real markings, mowing bands, mud at the spots ----------
function pitchTex() { const S = 18, c = document.createElement('canvas'); c.width = 125 * S; c.height = 88 * S; const x = c.getContext('2d'); const ox = 10 * S, oy = 10 * S;
  x.fillStyle = '#1f5f2c'; x.fillRect(0, 0, c.width, c.height); for (let i = 0; i < 20; i++) { x.fillStyle = i % 2 ? '#22672f' : '#1c5727'; x.fillRect(ox + i * 5.25 * S, 0, 5.25 * S, c.height); }
  const img = x.getImageData(0, 0, c.width, c.height); for (let i = 0; i < img.data.length; i += 4) { const n = (Math.random() - .5) * 18; img.data[i] += n; img.data[i + 1] += n * 1.3; img.data[i + 2] += n * .6; } x.putImageData(img, 0, 0);
  const mud = (mx, my, r) => { const gr = x.createRadialGradient(ox + mx * S, oy + my * S, 0, ox + mx * S, oy + my * S, r * S); gr.addColorStop(0, 'rgba(70,52,30,.9)'); gr.addColorStop(.6, 'rgba(60,50,30,.5)'); gr.addColorStop(1, 'rgba(40,60,30,0)'); x.fillStyle = gr; x.fillRect(ox + (mx - r) * S, oy + (my - r) * S, 2 * r * S, 2 * r * S); };
  mud(52.5, 34, 4); mud(11, 34, 2.4); mud(94, 34, 2.4); mud(3, 34, 3.5); mud(102, 34, 3.5);
  x.strokeStyle = 'rgba(240,245,240,.92)'; x.lineWidth = .12 * S; const L = (pts) => { x.beginPath(); pts.forEach(([a, b], i) => i ? x.lineTo(ox + a * S, oy + b * S) : x.moveTo(ox + a * S, oy + b * S)); x.stroke(); };
  const A = (cx, cy, r, a0, a1) => { x.beginPath(); x.arc(ox + cx * S, oy + cy * S, r * S, a0, a1); x.stroke(); };
  L([[0, 0], [105, 0], [105, 68], [0, 68], [0, 0]]); L([[52.5, 0], [52.5, 68]]); A(52.5, 34, 9.15, 0, 7);
  for (const sdd of [0, 1]) { const X = (v) => sdd ? 105 - v : v; L([[X(0), 13.84], [X(16.5), 13.84], [X(16.5), 54.16], [X(0), 54.16]]); L([[X(0), 24.84], [X(5.5), 24.84], [X(5.5), 43.16], [X(0), 43.16]]); const an = Math.acos(5.5 / 9.15); sdd ? A(94, 34, 9.15, Math.PI - an, Math.PI + an) : A(11, 34, 9.15, -an, an); x.fillStyle = '#eef2ee'; x.beginPath(); x.arc(ox + X(11) * S, oy + 34 * S, .2 * S, 0, 7); x.fill(); }
  x.beginPath(); x.arc(ox + 52.5 * S, oy + 34 * S, .2 * S, 0, 7); x.fill(); A(0, 0, 1, 0, Math.PI / 2); A(105, 0, 1, Math.PI / 2, Math.PI); A(0, 68, 1, -Math.PI / 2, 0); A(105, 68, 1, Math.PI, Math.PI * 1.5);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; }
const pitch = mesh(new T.PlaneGeometry(125, 88), new T.MeshPhysicalMaterial({ color: '#ffffff', map: pitchTex(), roughness: .5, metalness: 0, specularIntensity: .12, clearcoat: .35, clearcoatRoughness: .55 }), false, true); pitch.rotation.x = -Math.PI / 2; scene.add(pitch);
// puddles (mirror-like patches)
for (const [px, pz, r] of [[49, 33, 1.6], [44, 37, 1.1], [51.5, 30, .9], [-3, 31, 1.2], [20, -12, 1.4], [36, 20, 1]]) { const m = mesh(new T.CircleGeometry(r, 32), STD('#203828', { roughness: .04, metalness: .1, transparent: true, opacity: .55 }), false, true); m.rotation.x = -Math.PI / 2; m.position.set(px, .012, pz - 34 + 34 - 34 + 34); m.position.z = pz - 34; scene.add(m); }
// goals with nets
function goal(xg, dir) { const g = new T.Group(); const pm = STD('#f4f4f4', { roughness: .25, metalness: .3 }); const post = (a, b) => { const v = new T.Vector3().subVectors(b, a); const m = mesh(new T.CylinderGeometry(.06, .06, v.length(), 10), pm); m.position.copy(a).add(b).multiplyScalar(.5); m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), v.clone().normalize()); g.add(m); };
  post(V3([0, 0, -3.66]), V3([0, 2.44, -3.66])); post(V3([0, 0, 3.66]), V3([0, 2.44, 3.66])); post(V3([0, 2.44, -3.66]), V3([0, 2.44, 3.66]));
  const nc = document.createElement('canvas'); nc.width = nc.height = 128; const nx = nc.getContext('2d'); nx.strokeStyle = 'rgba(255,255,255,.85)'; nx.lineWidth = 3; for (let i = 0; i <= 128; i += 16) { nx.beginPath(); nx.moveTo(i, 0); nx.lineTo(i, 128); nx.moveTo(0, i); nx.lineTo(128, i); nx.stroke(); }
  const nt = new T.CanvasTexture(nc); nt.wrapS = nt.wrapT = T.RepeatWrapping; nt.repeat.set(14, 5); const nm = new T.MeshStandardMaterial({ map: nt, transparent: true, alphaTest: .3, side: T.DoubleSide, roughness: .5 });
  const back = new T.Mesh(new T.PlaneGeometry(7.32, 2.44, 24, 8), nm); back.position.set(-2 * dir * -1, 1.22, 0); back.rotation.y = Math.PI / 2; back.position.x = 2 * dir; g.add(back); g.userData.net = back;
  for (const sz of [-3.66, 3.66]) { const s = new T.Mesh(new T.PlaneGeometry(2, 2.44), nm); s.position.set(dir, 1.22, sz); g.add(s); }
  const top = new T.Mesh(new T.PlaneGeometry(2, 7.32), nm); top.rotation.x = -Math.PI / 2; top.rotation.z = Math.PI / 2; top.position.set(dir, 2.44, 0); g.add(top);
  g.position.set(xg, 0, 0); scene.add(g); return g; }
const goalS = goal(52.5, 1), goalK = goal(-52.5, -1);
const netBase = goalS.userData.net.geometry.attributes.position.array.slice();
function netWave(t0, t, hz, hy) { const p = goalS.userData.net.geometry.attributes.position; const q = t - t0; for (let i = 0; i < p.count; i++) { const x = netBase[i * 3], y = netBase[i * 3 + 1]; let d = 0; if (q > 0 && q < 2.5) { const r = Math.hypot(x - hz, y - hy); d = Math.max(0, 1 - r / 3) * Math.sin(q * 14 - r * 3) * Math.exp(-q * 1.6) * .9 + Math.max(0, 1 - r / 2.2) * .7 * Math.exp(-q * 2.5); } p.setZ(i, d); } p.needsUpdate = true; }
// ---------- stadium: stands, roof, ad boards, floodlight towers ----------
const concrete = STD('#3a3f48', { roughness: .9 }); const seatMat = STD('#7f1d1d', { roughness: .6 });
function stand(cx, cz, len, rotY) { const g = new T.Group(); for (let r = 0; r < 14; r++) { const step = mesh(new T.BoxGeometry(len, .5, 1.2), r % 2 ? concrete : seatMat, false, true); step.position.set(0, .4 + r * .62, -r * 1.05); g.add(step); }
  const roof = mesh(new T.BoxGeometry(len + 2, .3, 18), STD('#1b2029', { roughness: .4, metalness: .6 }), false, false); roof.position.set(0, 13, -7); roof.rotation.x = -.08; g.add(roof);
  const wall = mesh(new T.BoxGeometry(len + 2, 14, .5), concrete, false); wall.position.set(0, 7, -15.5); g.add(wall);
  for (let i = 0; i < 12; i++) { const l = new T.Mesh(new T.BoxGeometry(1.4, .12, .4), new T.MeshBasicMaterial({ color: '#ffd9a0' })); l.position.set(-len / 2 + (i + .5) * len / 12, 12.8, -3); g.add(l); }
  g.position.set(cx, 0, cz); g.rotation.y = rotY; scene.add(g); return g; }
const STANDS = [stand(0, -42, 112, 0), stand(0, 42, 112, Math.PI), stand(-62, 0, 76, Math.PI / 2), stand(62, 0, 76, -Math.PI / 2)];
// ad boards
{ const txts = ['ANUNEX', 'OKUL LİGİ', 'ŞAMPİYONLUK YOLU', 'ANUNEX SPOR', 'KARTALLAR', 'ŞİMŞEKLER']; const cols = ['#b91c1c', '#1e3a8a', '#0f766e', '#7c2d12', '#b91c1c', '#0369a1'];
  const mk = (s, bg) => { const c = document.createElement('canvas'); c.width = 512; c.height = 64; const x = c.getContext('2d'); x.fillStyle = bg; x.fillRect(0, 0, 512, 64); x.fillStyle = '#fff'; x.font = '44px AN'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(s, 256, 34); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; };
  const mats = txts.map((s, i) => new T.MeshStandardMaterial({ map: mk(s, cols[i]), emissive: '#ffffff', emissiveMap: mk(s, cols[i]), emissiveIntensity: .55, roughness: .4 }));
  for (let i = 0; i < 18; i++) for (const zz of [-36.5, 36.5]) { const b = mesh(new T.BoxGeometry(6.2, .9, .15), mats[(i + (zz > 0 ? 3 : 0)) % 6], false); b.position.set(-54 + i * 6.3 + 3, .45, zz); if (zz > 0) b.rotation.y = Math.PI; scene.add(b); }
  for (let i = 0; i < 11; i++) for (const xx of [-56, 56]) { const b = mesh(new T.BoxGeometry(6.2, .9, .15), mats[(i + 1) % 6], false); b.position.set(xx, .45, -33 + i * 6.3 + 1); b.rotation.y = xx > 0 ? -Math.PI / 2 : Math.PI / 2; scene.add(b); } }
// floodlights
const glowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.2, 'rgba(220,235,255,.6)'); g.addColorStop(1, 'rgba(200,220,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new T.CanvasTexture(c); })();
const TOWERS = [[-64, -50], [64, -50], [-64, 50], [64, 50]];
TOWERS.forEach(([x, z], i) => { const pole = mesh(new T.CylinderGeometry(.5, .8, 40, 10), STD('#4b5563', { metalness: .6, roughness: .4 }), false); pole.position.set(x, 20, z); scene.add(pole);
  const panel = new T.Mesh(new T.BoxGeometry(8, 4, .6), new T.MeshBasicMaterial({ color: '#ffffff' })); panel.position.set(x * .97, 41, z * .97); panel.lookAt(0, 0, 0); scene.add(panel);
  const spr = new T.Sprite(new T.SpriteMaterial({ map: glowTex, color: '#dbe8ff', transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false })); spr.scale.set(9, 9, 1); spr.position.copy(panel.position); scene.add(spr);
  const sl = new T.SpotLight('#e8f0ff', 2600, 260, .6, .7, 1.5); sl.position.copy(panel.position); sl.target.position.set(x * .15, 0, z * .15); scene.add(sl, sl.target);
  if (i === 1) { sl.castShadow = true; sl.shadow.mapSize.set(2048, 2048); sl.shadow.bias = -.0004; sl.shadow.camera.near = 20; sl.shadow.camera.far = 200; } });
scene.add(new T.HemisphereLight('#8aa0c0', '#0b1410', .35));
// ---------- crowd: thousands of invented people in ponchos, scarves, umbrellas ----------
const CROWD = []; { const body = new T.CapsuleGeometry(.24, .55, 4, 8); const head = new T.SphereGeometry(.15, 10, 8);
  const pal = ['#b91c1c', '#991b1b', '#1e3a8a', '#f8fafc', '#111827', '#374151', '#dc2626', '#facc15', '#0f172a', '#7f1d1d', '#1d4ed8', '#e5e7eb'];
  const N = 5200; const bm = new T.InstancedMesh(body, STD('#ffffff', { roughness: .45, metalness: .05 }), N), hm = new T.InstancedMesh(head, STD('#ffffff', { roughness: .6 }), N); const skins = ['#f1c7a3', '#d9a27a', '#a86b45', '#7a4b2e', '#e8b48a'];
  const c = new T.Color(); let n = 0; for (const s of STANDS) { s.updateMatrixWorld(true); const len = s === STANDS[0] || s === STANDS[1] ? 110 : 74; for (let r = 0; r < 13 && n < N; r++) for (let i = 0; i < len / .62 && n < N; i++) { if (rnd() < .12) continue; const lp = new T.Vector3(-len / 2 + i * .62 + (rnd() - .5) * .15, .95 + r * .62, -r * 1.05 - .2); lp.applyMatrix4(s.matrixWorld);
      CROWD.push({ p: lp, ph: rnd() * 6.28, amp: .5 + rnd(), kind: rnd(), hgt: .9 + rnd() * .2 }); bm.setColorAt(n, c.set(pal[Math.floor(rnd() * pal.length)])); hm.setColorAt(n, c.set(rnd() < .35 ? pal[Math.floor(rnd() * 4)] : skins[Math.floor(rnd() * 5)])); n++; } }
  bm.count = hm.count = n; bm.instanceMatrix.setUsage(T.DynamicDrawUsage); hm.instanceMatrix.setUsage(T.DynamicDrawUsage); scene.add(bm, hm); CROWD.bm = bm; CROWD.hm = hm; }
const _m = new T.Matrix4(), _q = new T.Quaternion(), _s = new T.Vector3(1, 1, 1), _v = new T.Vector3();
function crowdUpdate(t, energy) { CROWD.forEach((p, i) => { const j = Math.max(0, Math.sin(t * (6 + p.amp * 2) + p.ph)) * .35 * energy * p.amp; _v.set(p.p.x, p.p.y + j, p.p.z); _s.set(1, p.hgt, 1); _m.compose(_v, _q, _s); CROWD.bm.setMatrixAt(i, _m); _v.y += .62 * p.hgt; _s.set(1, 1, 1); _m.compose(_v, _q, _s); CROWD.hm.setMatrixAt(i, _m); }); CROWD.bm.instanceMatrix.needsUpdate = CROWD.hm.instanceMatrix.needsUpdate = true; }
// ---------- rain: three layers of streaks around the camera + splashes on the ground ----------
const RAIN_N = 14000; const rainGeo = new T.BufferGeometry(); const rp = new Float32Array(RAIN_N * 6); rainGeo.setAttribute('position', new T.BufferAttribute(rp, 3));
const rain = new T.LineSegments(rainGeo, new T.LineBasicMaterial({ color: '#cfe0ff', transparent: true, opacity: .22, depthWrite: false, blending: T.AdditiveBlending })); rain.frustumCulled = false; scene.add(rain);
const RS = []; for (let i = 0; i < RAIN_N; i++) RS.push([rh(i) * 2 - 1, rh(i + .3), rh(i + .7) * 2 - 1, .8 + rh(i + .9) * .5]);
function rainUpdate(t, slow = 1) { const c = cam.position; const box = 26, hgt = 30, sp = 24; for (let i = 0; i < RAIN_N; i++) { const [a, b, d, v] = RS[i]; const near = i < RAIN_N * .12; const bx = near ? 7 : box, bz = near ? 7 : box; let x = c.x + a * bx, z = c.z + d * bz; if (near && Math.hypot(x - c.x, z - c.z) < 2.2) { x += (x >= c.x ? 2.2 : -2.2); }
    let y = ((b * hgt - t * sp * v * slow) % hgt + hgt) % hgt + Math.max(0, c.y - hgt * .5) * 0; const len = (near ? .55 : .9) * (slow < .5 ? .25 : 1); const wx = .12 * len, wz = .05 * len;
    rp[i * 6] = x; rp[i * 6 + 1] = y; rp[i * 6 + 2] = z; rp[i * 6 + 3] = x - wx; rp[i * 6 + 4] = y + len; rp[i * 6 + 5] = z - wz; } rainGeo.attributes.position.needsUpdate = true; }
const SPL_N = 900; const spl = new T.InstancedMesh(new T.RingGeometry(.03, .06, 12), new T.MeshBasicMaterial({ color: '#dfeaff', transparent: true, opacity: .45, depthWrite: false, side: T.DoubleSide }), SPL_N); spl.frustumCulled = false; scene.add(spl);
function splashUpdate(t) { const c = cam.position; const e = new T.Euler(-Math.PI / 2, 0, 0); _q.setFromEuler(e); for (let i = 0; i < SPL_N; i++) { const per = .5 + rh(i * 3.1) * .4, ph = ((t + rh(i) * per) % per) / per, cyc = Math.floor((t + rh(i) * per) / per);
    let x = c.x + (rh(i + cyc * 7.7) - .5) * 30, z = c.z + (rh(i * 1.7 + cyc * 3.3) - .5) * 30; const dd = Math.hypot(x - c.x, z - c.z); if (dd < 4) { x = c.x + (x - c.x) / (dd || 1) * 4; z = c.z + (z - c.z) / (dd || 1) * 4; } const s = .4 + ph * 2.2; _v.set(x, .02, z); _s.set(s, s, s); _m.compose(_v, _q, _s); spl.setMatrixAt(i, _m); } spl.instanceMatrix.needsUpdate = true; spl.material.opacity = .16; }
// ---------- characters: stylized, smooth (feature-animation look) ----------
function jerseyTex(c1, c2, num, stripes) { const c = document.createElement('canvas'); c.width = 256; c.height = 256; const x = c.getContext('2d'); x.fillStyle = c1; x.fillRect(0, 0, 256, 256); if (stripes) { x.fillStyle = c2; for (let i = 0; i < 256; i += 64) x.fillRect(i + 24, 0, 18, 256); }
  x.fillStyle = stripes ? '#ffffff' : c2; x.font = '96px AN'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(num, 64, 140); x.fillText(num, 192, 140); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; }
function person(o) { const g = new T.Group(); const P = {}; const skin = STD(o.skin, { roughness: .55 }); const shirt = STD('#ffffff', { map: jerseyTex(o.c1, o.c2, o.num, o.stripes), roughness: .45 }); const shorts = STD(o.shorts, { roughness: .5 }); const sock = STD(o.sock, { roughness: .6 }); const boot = STD('#111111', { roughness: .3, metalness: .2 });
  const hip = new T.Group(); hip.position.y = .95; g.add(hip); P.hip = hip;
  const torso = new T.Group(); hip.add(torso); P.torso = torso; const ch = mesh(new T.CapsuleGeometry(.2, .36, 6, 14), shirt); ch.position.y = .32; ch.scale.set(1.05, 1, .72); torso.add(ch);
  const sh = mesh(new T.CapsuleGeometry(.16, .06, 4, 10), shorts); sh.position.y = .0; sh.scale.set(1.15, 1, .8); hip.add(sh);
  const neck = new T.Group(); neck.position.y = .62; torso.add(neck); P.neck = neck; const head = new T.Group(); head.position.y = .2; neck.add(head); P.head = head;
  const hd = mesh(new T.SphereGeometry(.2, 24, 18), skin); hd.scale.set(.95, 1.05, 1); head.add(hd);
  for (const sx of [-1, 1]) { const ew = mesh(new T.SphereGeometry(.05, 14, 10), STD('#ffffff', { roughness: .2 })); ew.position.set(sx * .075, .02, .165); ew.scale.set(1, 1.15, .55); head.add(ew); const pu = mesh(new T.SphereGeometry(.026, 12, 8), STD(o.eye || '#2b1a10', { roughness: .1 })); pu.position.set(sx * .075, .02, .19); head.add(pu); (P.pupils = P.pupils || []).push(pu); const br = mesh(new T.BoxGeometry(.07, .014, .02), STD(o.hairC)); br.position.set(sx * .075, .085, .18); br.rotation.z = -sx * .1; head.add(br); (P.brows = P.brows || []).push(br); const ear = mesh(new T.SphereGeometry(.045, 10, 8), skin); ear.position.set(sx * .19, 0, 0); ear.scale.set(.5, 1, .8); head.add(ear); }
  const nose = mesh(new T.SphereGeometry(.028, 10, 8), skin); nose.position.set(0, -.03, .195); head.add(nose); const mouth = mesh(new T.CapsuleGeometry(.008, .045, 4, 8), STD('#7a2e22')); mouth.rotation.z = Math.PI / 2; mouth.position.set(0, -.09, .175); head.add(mouth); P.mouth = mouth;
  o.hair(head, STD(o.hairC, { roughness: .5 }));
  const limb = (par, x, y, upper, lower, mat, matL, isLeg) => { const a = new T.Group(); a.position.set(x, y, 0); par.add(a); const u = mesh(new T.CapsuleGeometry(isLeg ? .085 : .06, upper, 4, 10), mat); u.position.y = -upper / 2 - .04; a.add(u); const b = new T.Group(); b.position.y = -upper - .08; a.add(b); const l = mesh(new T.CapsuleGeometry(isLeg ? .07 : .05, lower, 4, 10), matL); l.position.y = -lower / 2 - .04; b.add(l);
    const end = isLeg ? mesh(new T.BoxGeometry(.11, .08, .26), boot) : mesh(new T.SphereGeometry(.055, 10, 8), o.glove ? STD(o.glove, { roughness: .5 }) : skin); end.position.set(0, -lower - .08, isLeg ? .06 : 0); if (o.glove && !isLeg) end.scale.setScalar(1.6); b.add(end); return [a, b]; };
  P.legL = limb(hip, -.1, -.05, .36, .36, skin, sock, true); P.legR = limb(hip, .1, -.05, .36, .36, skin, sock, true); P.armL = limb(torso, -.27, .55, .26, .24, o.longSleeve ? shirt : skin, o.longSleeve ? shirt : skin); P.armR = limb(torso, .27, .55, .26, .24, o.longSleeve ? shirt : skin, o.longSleeve ? shirt : skin);
  [P.armL, P.armR].forEach(([a]) => { const sl = mesh(new T.CapsuleGeometry(.075, .08, 4, 10), shirt); sl.position.y = -.07; a.add(sl); });
  g.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } }); g.userData = P; g.scale.setScalar(o.scale || 1); scene.add(g); return g; }
const hairMessy = (c) => (h, m) => { const cap = mesh(new T.SphereGeometry(.218, 20, 14, 0, Math.PI * 2, 0, Math.PI * .4), m); cap.position.set(0, .035, -.012); h.add(cap); const back = mesh(new T.SphereGeometry(.2, 16, 12), m); back.position.set(0, .03, -.05); back.scale.set(1.04, 1, .9); h.add(back); for (let i = 0; i < 7; i++) { const tuft = mesh(new T.SphereGeometry(.07, 10, 8), m); const a = -1.0 + i * .33; tuft.position.set(Math.sin(a) * .14, .16, Math.cos(a) * .1 + .05); tuft.scale.set(1, .55, 1.4); tuft.rotation.set(.5, a * .4, 0); h.add(tuft); } };
const hairCurly = (h, m) => { for (let i = 0; i < 26; i++) { const b = mesh(new T.SphereGeometry(.07, 8, 6), m); const th = rh(i) * Math.PI * 2, ph = rh(i + 5) * 1.1; b.position.set(Math.sin(ph) * Math.cos(th) * .2, .06 + Math.cos(ph) * .18, Math.sin(ph) * Math.sin(th) * .2 - .01); h.add(b); } };
const hairShort = (h, m) => { const cap = mesh(new T.SphereGeometry(.212, 18, 12, 0, Math.PI * 2, 0, Math.PI * .38), m); cap.position.set(0, .03, -.01); h.add(cap); const back = mesh(new T.SphereGeometry(.2, 16, 12), m); back.position.set(0, .02, -.05); back.scale.set(1.03, .98, .9); h.add(back); };
const KART = { c1: '#c81e1e', c2: '#1e2f6b', stripes: true, shorts: '#ffffff', sock: '#c81e1e' }, SIM = { c1: '#7cc4f0', c2: '#0b3b66', stripes: false, shorts: '#0b3b66', sock: '#7cc4f0' };
const bulut = person({ ...KART, num: '10', skin: '#f1c29c', hairC: '#5a3a22', hair: hairMessy(), eye: '#3b2414' });
const kenan = person({ ...KART, num: '9', skin: '#a86b45', hairC: '#141010', hair: hairCurly });
const k3 = person({ ...KART, num: '6', skin: '#e8b48a', hairC: '#2a1a10', hair: hairShort }), k4 = person({ ...KART, num: '4', skin: '#d9a27a', hairC: '#3b2a1a', hair: hairShort });
const tuna = person({ ...SIM, num: '5', skin: '#e9bd96', hairC: '#c7a26b', hair: hairShort, scale: 1.08 }), mert = person({ ...SIM, num: '8', skin: '#e8b48a', hairC: '#2a1a10', hair: hairMessy() });
const s2 = person({ ...SIM, num: '7', skin: '#c58b62', hairC: '#1a1210', hair: hairShort }), s3 = person({ ...SIM, num: '3', skin: '#f0caa6', hairC: '#6b4a2a', hair: hairShort });
const demir = person({ c1: '#f97316', c2: '#111827', stripes: false, num: '1', shorts: '#111827', sock: '#f97316', skin: '#e6b88f', hairC: '#1a1a1a', hair: hairShort, glove: '#e5e7eb', longSleeve: true, scale: 1.1 });
const ref = person({ c1: '#111111', c2: '#facc15', stripes: false, num: '', shorts: '#111111', sock: '#111111', skin: '#d9a27a', hairC: '#222', hair: hairShort, scale: 1.12 });
const ALL = [bulut, kenan, k3, k4, tuna, mert, s2, s3, demir, ref];
// ball
const ballTex = (() => { const c = document.createElement('canvas'); c.width = 256; c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#f4f4f4'; x.fillRect(0, 0, 256, 128); x.fillStyle = '#1f2937'; for (let i = 0; i < 12; i++) { const px = (i % 6) * 44 + (i > 5 ? 22 : 0), py = i > 5 ? 90 : 38; x.beginPath(); for (let k = 0; k < 5; k++) x.lineTo(px + Math.cos(k * 1.2566) * 12, py + Math.sin(k * 1.2566) * 12); x.fill(); } const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; })();
const ball = mesh(new T.SphereGeometry(.11, 24, 16), STD('#ffffff', { map: ballTex, roughness: .25 })); scene.add(ball);
// red card
const card = mesh(new T.BoxGeometry(.07, .1, .005), new T.MeshStandardMaterial({ color: '#ff1a1a', emissive: '#ff0000', emissiveIntensity: 1.6 })); scene.add(card); card.visible = false;
// water spray particles (feet, slide, knee slide, ball)
const SPR_N = 1600; const sprGeo = new T.BufferGeometry(); const sprP = new Float32Array(SPR_N * 3); sprGeo.setAttribute('position', new T.BufferAttribute(sprP, 3));
const spray = new T.Points(sprGeo, new T.PointsMaterial({ color: '#e6f0ff', size: .05, transparent: true, opacity: .75, depthWrite: false })); spray.frustumCulled = false; scene.add(spray);
const EMIT = []; // [t0, x, z, dirx, dirz, power, n]
function sprayUpdate(t) { let k = 0; for (const [t0, x, z, dx, dz, pw, n] of EMIT) { const q = t - t0; if (q < 0 || q > 1.4) continue; for (let i = 0; i < n && k < SPR_N; i++, k++) { const a = rh(i + t0 * 13) - .5, vy = (1.5 + rh(i * 2.3 + t0) * 2.5) * pw, sp = (1 + rh(i * 3.7) * 2) * pw; const qq = Math.min(q, .9); sprP[k * 3] = x + (dx + a * .8) * sp * qq; sprP[k * 3 + 1] = Math.max(.01, vy * qq - 4.9 * qq * qq); sprP[k * 3 + 2] = z + (dz + (rh(i * 5.1) - .5) * .8) * sp * qq; } }
  for (; k < SPR_N; k++) { sprP[k * 3 + 1] = -50; } sprGeo.attributes.position.needsUpdate = true; }
// breath steam sprites
const steamMat = new T.SpriteMaterial({ map: glowTex, color: '#cfd8e6', transparent: true, opacity: .0, depthWrite: false });
const steam = new T.Sprite(steamMat); scene.add(steam);
// ---------- posing ----------
function rest(p) { const P = p.userData; P.hip.position.set(0, .95, 0); P.hip.rotation.set(0, 0, 0); P.torso.rotation.set(0, 0, 0); P.neck.rotation.set(0, 0, 0); P.head.rotation.set(0, 0, 0); for (const L of [P.legL, P.legR, P.armL, P.armR]) { L[0].rotation.set(0, 0, 0); L[1].rotation.set(0, 0, 0); } P.mouth.scale.set(1, 1, 1); p.rotation.set(0, p.rotation.y, 0); }
function run(p, t, sp = 1, ph = 0) { const P = p.userData, a = t * 10 * sp + ph, s = Math.sin(a), c = Math.cos(a); P.legL[0].rotation.x = s * .9; P.legR[0].rotation.x = -s * .9; P.legL[1].rotation.x = Math.max(0, -c) * 1.3 + .2; P.legR[1].rotation.x = Math.max(0, c) * 1.3 + .2;
  P.armL[0].rotation.x = -s * .8; P.armR[0].rotation.x = s * .8; P.armL[1].rotation.x = -1.2; P.armR[1].rotation.x = -1.2; P.torso.rotation.x = .22; P.hip.position.y = .93 + Math.abs(c) * .06; }
function idle(p, t, ph = 0) { const P = p.userData; P.hip.position.y = .95 + Math.sin(t * 2 + ph) * .01; P.armL[0].rotation.z = .12; P.armR[0].rotation.z = -.12; P.torso.rotation.x = Math.sin(t * 1.6 + ph) * .02 + .04; }
function at(p, x, z, ry, y = 0) { p.position.set(x, y, z); p.rotation.y = ry; }
const face = (dx, dz) => Math.atan2(dx, dz);
// path helper: keys [[t, x, z]] → position + facing
function path(t, keys) { if (t <= keys[0][0]) return [keys[0][1], keys[0][2], face(keys[1][1] - keys[0][1], keys[1][2] - keys[0][2])]; for (let i = 1; i < keys.length; i++) if (t <= keys[i][0]) { const [t0, x0, z0] = keys[i - 1], [t1, x1, z1] = keys[i]; const k = (t - t0) / (t1 - t0); return [lerp(x0, x1, k), lerp(z0, z1, k), face(x1 - x0, z1 - z0)]; } const n = keys.length; return [keys[n - 1][1], keys[n - 1][2], face(keys[n - 1][1] - keys[n - 2][1], keys[n - 1][2] - keys[n - 2][2])]; }
// ---------- post-processing ----------
const comp = new EffectComposer(R); comp.setPixelRatio(1); comp.setSize(W, H); comp.addPass(new RenderPass(scene, cam)); const bloom = new UnrealBloomPass(new T.Vector2(W / 2, H / 2), .32, .4, .93); comp.addPass(bloom);
const grade = new ShaderPass({ uniforms: { tDiffuse: { value: null }, uT: { value: 0 }, uVig: { value: .9 }, uDesat: { value: 0 }, uFlash: { value: 0 }, uBars: { value: 0 } }, vertexShader: 'varying vec2 vUv; void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float uT,uVig,uDesat,uFlash,uBars; varying vec2 vUv; float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);} void main(){ vec4 c=texture2D(tDiffuse,vUv); float l=dot(c.rgb,vec3(.299,.587,.114)); c.rgb=mix(c.rgb,vec3(l),uDesat);
  c.rgb=mix(c.rgb, c.rgb*vec3(.92,1.0,1.08), .5); vec2 d=vUv-.5; c.rgb*=1.-uVig*dot(d,d)*1.1; c.rgb+= (h(vUv*1000.+uT)-.5)*.035; c.rgb+=uFlash; if(vUv.y<uBars||vUv.y>1.-uBars) c.rgb=vec3(0.); gl_FragColor=c; }` }); comp.addPass(grade); comp.addPass(new OutputPass());
// overlay canvas for broadcast graphics
const oc = document.createElement('canvas'); oc.width = W; oc.height = H; const og = oc.getContext('2d');
function txt(s, x, y, size, col, font = 'AN', align = 'center', a = 1) { og.save(); og.globalAlpha = a; og.font = `${size}px ${font}`; og.textAlign = align; og.textBaseline = 'middle'; og.fillStyle = col; og.fillText(s, x, y); og.restore(); }
function bug(t, score, clock) { og.save(); og.fillStyle = 'rgba(8,12,24,.82)'; og.fillRect(40, 30, 380, 46); og.fillStyle = '#c81e1e'; og.fillRect(40, 30, 8, 46); txt('KRT', 90, 54, 24, '#fff'); txt(score, 175, 54, 28, '#ffd166'); txt('ŞMŞ', 260, 54, 24, '#fff'); og.fillStyle = 'rgba(255,255,255,.12)'; og.fillRect(310, 30, 110, 46); txt(clock, 365, 54, 22, '#fff', 'AB'); og.restore(); }
// ================== SHOTS ==================
const DUR = 88; const F = (t) => t; // picture time = film time
const KICK = [0, 0];
function reset() { ALL.forEach((p) => { rest(p); p.visible = true; }); card.visible = false; EMIT.length = 0; steam.material.opacity = 0; }
function lineup(t) { // both teams in their halves
  const kp = [[-10, -12], [-10, 12], [-22, -6], [-22, 6]], sp = [[10, -10], [10, 10], [20, -4], [20, 4]];
  [k3, k4].forEach((p, i) => { at(p, kp[i + 2][0], kp[i + 2][1], Math.PI / 2); idle(p, t, i); }); at(kenan, -.3, .4, Math.PI / 2); idle(kenan, t); at(bulut, -6, -5, Math.PI / 2 - .3); idle(bulut, t, 2);
  [tuna, mert, s2, s3].forEach((p, i) => { at(p, sp[i][0], sp[i][1], -Math.PI / 2); idle(p, t, i + 3); }); at(demir, 51, 0, -Math.PI / 2); idle(demir, t); at(ref, 3, -14, 0); idle(ref, t); }
function camSet(p, l, fov = 40, roll = 0) { cam.position.copy(p); cam.up.set(Math.sin(roll), Math.cos(roll), 0); cam.lookAt(l); cam.fov = fov; cam.updateProjectionMatrix(); }
// The run: Kenan → Bulut, three dribbles, box
const RUN = [[22.6, -6, -5], [24.2, 2, -3], [26.2, 14, -2], [28, 22, 1], [30.5, 30, -1], [33, 36, 2], [35.5, 41, 0], [38.5, 44.5, 1.5], [40.2, 46.5, 2]];
function bulutRun(t) { const [x, z, ry] = path(t, RUN); at(bulut, x, z, ry); run(bulut, t, 1.25); const k = (Math.sin(t * 12.5) > .6) ? 1 : 0; if (k && Math.floor(t * 8) % 3 === 0) EMIT.push([Math.floor(t * 8) / 8, x, z, -Math.sin(ry) * .5, -Math.cos(ry) * .5, .35, 14]); ball.position.set(x + Math.sin(ry) * .55, .11 + Math.abs(Math.sin(t * 6)) * .05, z + Math.cos(ry) * .55); return [x, z, ry]; }
function defenders(t) { // three beaten defenders + Tuna arriving
  const D = [[s2, 30, 3, 30.0], [s3, 36, -2, 32.5], [mert, 41, 2.5, 35.0]]; D.forEach(([p, x, z, tb], i) => { const k = k01(t, tb - .6, tb + .4); at(p, x - k * 1.5, z + (i % 2 ? 1 : -1) * k * 1.6, -Math.PI / 2 + (k > .5 ? (i % 2 ? .9 : -.9) : 0)); if (t < tb) run(p, t, .6, i); else { rest(p); const P = p.userData; P.torso.rotation.z = (i % 2 ? .4 : -.4) * k; P.armL[0].rotation.z = .6; P.armR[0].rotation.z = -.6; P.legL[0].rotation.x = .5 * k; } });
  const [tx, tz] = path(t, [[35, 50, -6], [38, 46, -2], [40, 46.2, 1.2]]); at(tuna, tx, tz, face(46.5 - tx, 2 - tz)); run(tuna, t, 1.1); }
function frameAt(t) { reset(); og.clearRect(0, 0, W, H); let energy = .6, bars = 0, desat = 0, flash = 0, slow = 1, vig = .9; const P = bulut.userData;
  lineup(t); crowdUpdate(t, 1); steam.visible = false;
  if (t < 6) { // 1: aerial descent
    const k = ease(t / 6); camSet(LV([-70, 95, -60], [-40, 38, -48], k), V3([0, 0, 0]), 42, -.05); energy = 1; }
  else if (t < 12) { // 2: along the stands
    const k = (t - 6) / 6; camSet(LV([-34, 4.5, -22], [-8, 5, -23], k), LV([-30, 6, -44], [-4, 7, -45], k), 40); crowdUpdate(t, 1.6); energy = 1.6; }
  else if (t < 15) { // 3: wet scarf macro → stylized as a fan's scarf with drips
    camSet(V3([-14, 3.2, -30]), V3([-12, 5.5, -44]), 30); crowdUpdate(t, 1.4); slow = .35; }
  else if (t < 18) { // 4: crash zoom to the centre circle
    const k = eIn(k01(t, 15.6, 16.6)); camSet(LV([-8, 12, -40], [-6, 3.2, -14], k), V3([0, .8, 0]), lerp(40, 28, k)); flash = (t > 15.6 && t < 15.8) ? .05 : 0; }
  else if (t < 22.3) { // 5: low angle at the ball, Kenan's boots come in
    ball.position.set(0, .11, 0); const kk = k01(t, 19.4, 20.4); at(kenan, lerp(-1.8, -.35, kk), .2, Math.PI / 2); if (kk < 1) run(kenan, t, .5); camSet(V3([1.8, .25, 1.5]), V3([-.5, .35, 0]), 32); slow = .5;
    if (t > 21.4) { const k = k01(t, 21.4, 21.8); kenan.userData.legR[0].rotation.x = -1.1 * k; } }
  else if (t < 24.4) { // 6: kickoff, pass to Bulut
    const q = k01(t, 22.3, 23.6); ball.position.set(lerp(0, -5.5, q), .11, lerp(0, -4.6, q)); at(kenan, -.4, .3, -2.3); kenan.userData.legR[0].rotation.x = -1.0 * (1 - q);
    const [x, z] = [-6, -5]; at(bulut, x, z, face(ball.position.x - x, ball.position.z - z)); if (t > 23.5) bulutRun(t); camSet(V3([-3, 1.6, 6]), V3([-3, .8, -2]), 38); EMIT.push([22.35, 0, 0, -1, -1, .3, 30]); }
  else if (t < 30) { // 7: Bulut at full speed, tracking at hip height
    const [x, z, ry] = bulutRun(t); camSet(V3([x - 1.2, .95, z + 3.2]), V3([x + 1.5, .9, z]), 44); energy = 1.1; }
  else if (t < 38.5) { // 8: three dribbles, speed ramps
    const [x, z, ry] = bulutRun(t); defenders(t); const beat = [30, 32.5, 35][Math.min(2, Math.floor((t - 30) / 2.5))]; const lt = t - beat;
    const side = Math.floor((t - 30) / 2.5) % 2 ? 1 : -1; camSet(V3([x + 2.6, 1.1, z + side * 3.2]), V3([x, .7, z]), 36); slow = (lt > .9 && lt < 1.6) ? .3 : 1;
    if (lt > .9 && lt < 1.6) { P.legR[0].rotation.x = -.6; P.legR[0].rotation.z = .5 * side; P.torso.rotation.z = -.3 * side; } energy = 1.8; crowdUpdate(t, 2); }
  else if (t < 40.4) { // 9: into the box, behind Bulut, keeper ahead
    const [x, z] = bulutRun(t); defenders(t); camSet(V3([x - 3, 1.5, z - .4]), V3([x + 6, 1, z]), 34); }
  else if (t < 42.4) { // 10: the slide tackle — slow motion, wall of water, Bulut flips
    const q = k01(t, 40.4, 42.4); const x = 46.5 + q * 1.2, z = 2; at(bulut, x, z, Math.PI / 2, Math.sin(q * Math.PI) * 1.1); bulut.rotation.z = 0; bulut.rotation.x = 0; bulut.userData.hip.rotation.x = -q * 5.6; run(bulut, 40.4, 0); P.armL[0].rotation.x = -2.6; P.armR[0].rotation.x = -2.4; P.legL[0].rotation.x = 1.2;
    at(tuna, lerp(44.6, 46.4, eOut(q * 1.5)), 2.15, Math.PI / 2, .1); tuna.userData.hip.rotation.x = -1.25; tuna.userData.legR[0].rotation.x = -1.4; tuna.userData.legL[0].rotation.x = .3; tuna.userData.armL[0].rotation.x = -.8;
    ball.position.set(47 + q * 3, .11 + q * .4, 2.6); EMIT.push([40.5, 46, 2.15, 1, .1, .8, 260]); EMIT.push([40.9, 46.8, 2.0, .6, .5, .6, 160]); camSet(V3([45.5, .7, 7]), V3([46.8, .9, 2]), 34); slow = .25; desat = .15; bars = .08; }
  else if (t < 46.4) { // 11: on his back; eyes, rain on face; then POV to the sky
    at(bulut, 48.4, 2.2, Math.PI / 2); bulut.userData.hip.position.y = .14; bulut.userData.hip.rotation.x = -Math.PI / 2; at(tuna, 47.2, 3.4, Math.PI / 2 + .6, 0); tuna.userData.hip.position.y = .2; tuna.userData.hip.rotation.x = -1.3;
    const P2 = bulut.userData; bulut.updateMatrixWorld(true); const hp = new T.Vector3(); P2.head.getWorldPosition(hp);
    if (t < 44.6) { const br = Math.sin(t * 3.2) * .5 + .5; camSet(V3([hp.x + .9, hp.y + .9 + br * .02, hp.z + .6]), hp, 30, 0); P2.mouth.scale.set(1, 1 + br * 2.5, 1); P2.pupils.forEach((p) => p.position.y = .035); }
    else { camSet(V3([hp.x, hp.y + .1, hp.z]), V3([hp.x + .3, hp.y + 20, hp.z]), 70, Math.sin(t * .7) * .05); }
    desat = .35; vig = 1.5; slow = .45; }
  else if (t < 50.2) { // 12: chaos, referee runs in, red card against the floodlight
    at(bulut, 48.4, 2.2, Math.PI / 2); bulut.userData.hip.position.y = .14; bulut.userData.hip.rotation.x = -Math.PI / 2; const k = k01(t, 46.4, 48.2); at(ref, lerp(40, 46.6, k), lerp(-4, 3.6, k), face(1, 1)); if (k < 1) run(ref, t, .9); else { ref.userData.armR[0].rotation.x = -3.0 * k01(t, 48.2, 48.6); }
    at(tuna, 47.4, 4.2, -2.4); [s2, s3].forEach((p, i) => { at(p, 49 + i, 5 + i * .6, -2.8); run(p, t, .3, i); }); [k3, k4].forEach((p, i) => { at(p, 47 + i * 2, -.5 - i, .3); idle(p, t, i); });
    card.visible = t > 48.3; ref.updateMatrixWorld(true); const hand = new T.Vector3(); ref.userData.armR[1].getWorldPosition(hand); card.position.copy(hand).add(V3([0, .3, 0]));
    if (t < 48.2) camSet(V3([44, 1.6, -3]), V3([47, 1, 3]), 36); else camSet(V3([card.position.x - 2.2, .6, card.position.z - 1.6]), card.position, 32); }
  else if (t < 54.3) { // 13: teammates lift Bulut; Mert calms Tuna
    const k = ease(k01(t, 50.8, 52.6)); at(bulut, 48.4, 2.2, -Math.PI / 2); bulut.userData.hip.position.y = lerp(.14, .95, k); bulut.userData.hip.rotation.x = lerp(-Math.PI / 2, 0, k);
    at(kenan, 49.2, 1.4, -2.5); kenan.userData.armR[0].rotation.x = -1.3; kenan.userData.torso.rotation.x = .3 * (1 - k); at(k3, 47.6, 1.2, 2.3); k3.userData.armL[0].rotation.x = -1.2; at(tuna, 46, 4.5, 2.4); at(mert, 45.6, 3.6, 1.0); mert.userData.armR[0].rotation.x = -1.4;
    camSet(V3([50.6 + Math.sin(t * 1.3) * .08, 1.5, -.6]), V3([48.2, 1.1, 2.4]), 38); }
  else if (t < 58.3) { // 14: penalty — Bulut places and wipes the ball
    at(bulut, 41.8, .2, Math.PI / 2); const P3 = bulut.userData; P3.torso.rotation.x = .9 * (1 - k01(t, 56.8, 57.8)); P3.armL[0].rotation.x = -1.2; P3.armR[0].rotation.x = -1.2; P3.legL[1].rotation.x = .6; P3.hip.position.y = .8; ball.position.set(41.5 + .9 * 0 + .5, .11, 0); ball.position.x = 41.5; ball.rotation.y = t * 1.5;
    at(ref, 44, -3, -2.3); ref.userData.armR[0].rotation.x = -1.6; camSet(V3([40.6, .45, 1.4]), V3([41.5, .2, 0]), 30); }
  else if (t < 63.2) { // 15: close-up — calm, thinking
    at(bulut, 40, 0, Math.PI / 2); idle(bulut, t); ball.position.set(41.5, .11, 0); bulut.updateMatrixWorld(true); const hp = new T.Vector3(); bulut.userData.head.getWorldPosition(hp); const k = (t - 58.3) / 4.9;
    camSet(V3([hp.x + lerp(1.9, 1.3, k), hp.y + .05, hp.z + .5]), V3([hp.x, hp.y - .05, hp.z]), 30); bulut.userData.mouth.scale.set(1, 1 + (Math.sin(t * 2.4) * .5 + .5) * .8, 1); steam.visible = true; steam.position.set(hp.x + .2, hp.y - .08, hp.z); steam.scale.setScalar(.15 + ((t * .4) % 1) * .25); steam.material.opacity = .25 * (1 - ((t * .4) % 1)); vig = 1.3; desat = .1; }
  else if (t < 67.2) { // 16: Demir dances on his line
    at(demir, 52.2, Math.sin(t * 3) * .7, -Math.PI / 2); const D = demir.userData; const j = Math.abs(Math.sin(t * 5)); D.hip.position.y = .95 + j * .12; D.armL[0].rotation.z = 1.3 + Math.sin(t * 6) * .3; D.armR[0].rotation.z = -1.3 - Math.sin(t * 6) * .3; D.torso.rotation.z = Math.sin(t * 3) * .15;
    ball.position.set(41.5, .11, 0); at(bulut, 40, 0, Math.PI / 2); idle(bulut, t); camSet(V3([46.5, 1.4, 2.2]), V3([52.2, 1.4, 0]), 32);
    og.save(); og.globalAlpha = k01(t, 63.6, 64); og.fillStyle = 'rgba(8,12,24,.86)'; og.fillRect(60, 560, 520, 90); og.fillStyle = '#f97316'; og.fillRect(60, 560, 10, 90); txt('DEMİR  ·  1', 100, 590, 30, '#fff', 'AN', 'left'); txt('15 MAÇ  ·  0 GOL', 100, 628, 26, '#ffd166', 'AB', 'left'); og.restore(); }
  else if (t < 69.2) { // 17: Bulut sharp in front, keeper sharp behind
    at(bulut, 40, 0, Math.PI / 2); idle(bulut, t); ball.position.set(41.5, .11, 0); at(demir, 52.2, Math.sin(t * 3) * .5, -Math.PI / 2); demir.userData.armL[0].rotation.z = 1.3; demir.userData.armR[0].rotation.z = -1.3;
    camSet(V3([38.6, 1.55, -.9]), V3([46, 1.3, .2]), 30); bars = .1; }
  else if (t < 70.2) { // 18: whistle
    at(ref, 44.5, -4, -2.3); idle(ref, t); ref.updateMatrixWorld(true); const hp = new T.Vector3(); ref.userData.head.getWorldPosition(hp); camSet(V3([hp.x - 1.1, hp.y - .1, hp.z + 1.3]), hp, 30); ball.position.set(41.5, .11, 0); }
  else if (t < 73.2) { // 19: run-up from behind the keeper; Bulut's eyes glance left
    const k = k01(t, 70.4, 73.2); at(bulut, lerp(38.6, 41.2, k), lerp(-.8, -.1, k), Math.PI / 2 - .2); run(bulut, t, .55); ball.position.set(41.5, .11, 0); at(demir, 52.2, 0, -Math.PI / 2); demir.userData.hip.position.y = .85; demir.userData.legL[0].rotation.z = .3; demir.userData.legR[0].rotation.z = -.3;
    bulut.userData.pupils.forEach((p) => { p.position.x += (t > 72 ? -.015 : 0); }); camSet(V3([57.5, 2.0, 1.2]), V3([41, .9, 0]), 28); }
  else if (t < 75.2) { // 20: the keeper flies left, the ball rolls calmly right
    const q = k01(t, 73.2, 75.2), qb = k01(t, 73.4, 74.8); at(bulut, 41.2, -.1, Math.PI / 2); bulut.userData.legR[0].rotation.x = -1.0 * (1 - q); ball.position.set(lerp(41.5, 52.8, qb), .11, lerp(0, 2.6, qb)); ball.rotation.z = -qb * 20;
    const dq = eOut(k01(t, 73.25, 74.6)); at(demir, 52.2, lerp(0, -3.0, dq), -Math.PI / 2, Math.sin(dq * Math.PI) * .9); demir.rotation.z = 0; demir.userData.hip.rotation.z = dq * 1.35; demir.userData.armL[0].rotation.z = 2.6; demir.userData.armR[0].rotation.z = .3;
    netWave(74.8, t, -2.6, .3); if (t < 74.6) camSet(V3([50, .5, 5]), V3([48, .5, 0]), 34); else camSet(V3([54.2, 1.0, 3.4]), V3([52.5, .4, 2.2]), 40); slow = .4; }
  else if (t < 78.2) { // 21: keeper in the mud: "Hayır... olamaz!"
    at(demir, 52.0, -3.0, -Math.PI / 2 + .4); const D = demir.userData; D.hip.position.y = .35; D.hip.rotation.x = .9; D.head.rotation.x = .5; D.armL[0].rotation.x = -.6; D.armR[0].rotation.x = -.6; netWave(74.8, t, -2.6, .3); ball.position.set(53.6, .11, 2.6);
    demir.updateMatrixWorld(true); const hp = new T.Vector3(); D.head.getWorldPosition(hp); camSet(V3([hp.x - 2.2, .55, hp.z + 1.4]), hp, 32); D.mouth.scale.set(1, 1 + (t > 75.3 && t < 77.6 ? Math.abs(Math.sin(t * 14)) * 3 : 0), 1); desat = .2; }
  else if (t < 84.2) { // 22: explosion — knee slide in the rain, pile-on, drone pulls up
    const k = k01(t, 78.2, 80.2); at(bulut, lerp(45, 49, eOut(k)), lerp(-4, -6, k), Math.PI / 2 - .4); const P4 = bulut.userData; P4.hip.position.y = .55; P4.legL[0].rotation.x = -1.5; P4.legL[1].rotation.x = 1.6; P4.legR[0].rotation.x = -1.5; P4.legR[1].rotation.x = 1.6; P4.armL[0].rotation.z = 2.5; P4.armR[0].rotation.z = -2.5; P4.torso.rotation.x = -.35;
    if (t < 80.2) EMIT.push([Math.floor(t * 6) / 6, bulut.position.x, bulut.position.z, .3, .6, .6, 40]);
    [kenan, k3, k4].forEach((p, i) => { const kk = k01(t, 79.5 + i * .3, 81.5 + i * .3); at(p, lerp(40 - i * 3, 48 + i * .6, kk), lerp(-2 + i * 2, -5.5 + i * .4, kk), face(1, -.4)); if (kk < 1) run(p, t, 1, i); else { p.userData.armL[0].rotation.x = -2.6; p.userData.armR[0].rotation.x = -2.6; } });
    const cu = ease(k01(t, 80.8, 84.2)); camSet(LV([52, 1.2, -3], [60, 26, -26], cu), V3([48.5, .8, -5.5]), lerp(34, 46, cu)); crowdUpdate(t, 2.6); energy = 2.6; flash = Math.max(0, .12 - (t - 78.2) * .3); }
  else { // 23: the stands — hugging fans, "BU-LUT!"
    const k = (t - 84.2) / 3.8; camSet(LV([20, 6, 33], [12, 6.4, 33], k), LV([22, 5, 44], [14, 6, 44], k), 44); crowdUpdate(t, 2.4); energy = 2.4; }
  // score bug in broadcast shots
  const goalIn = t >= 74.9; if ([1, 7, 9, 12, 16].some(() => false)) {} if (t > 18 && t < 40.4 || (t > 54.3 && t < 58.3) || t > 78.2 && t < 84.2) bug(t, goalIn ? '1 - 0' : '0 - 0', t < 54 ? "01'" : (t < 78 ? "03'" : "04'"));
  if (t > 46.6 && t < 50) { og.save(); og.globalAlpha = k01(t, 48.4, 48.7); og.fillStyle = 'rgba(8,12,24,.86)'; og.fillRect(60, 600, 460, 60); og.fillStyle = '#ff1a1a'; og.fillRect(60, 600, 40, 60); txt('KIRMIZI KART · TUNA (5)', 120, 631, 28, '#fff', 'AN', 'left'); og.restore(); }
  if (t > 54.5 && t < 58) { og.save(); og.globalAlpha = k01(t, 54.6, 55) * (1 - k01(t, 57.5, 58)); txt('PENALTI', 640, 120, 90, '#ffffff', 'AN', 'center'); og.restore(); }
  if (t > 75 && t < 78) { og.save(); og.globalAlpha = k01(t, 75.2, 75.5) * (1 - k01(t, 77.6, 78)); og.fillStyle = 'rgba(200,30,30,.92)'; og.fillRect(0, 580, W, 80); txt('GOL  ·  ARAS BULUT YILDIZ  ·  10', 640, 621, 40, '#fff', 'AN'); og.restore(); }
  // weather & fx
  rainUpdate(t, slow); splashUpdate(t); sprayUpdate(t); grade.uniforms.uT.value = t; grade.uniforms.uDesat.value = desat; grade.uniforms.uFlash.value = flash; grade.uniforms.uBars.value = bars; grade.uniforms.uVig.value = vig;
  comp.render(); }
// output: WebGL frame + broadcast overlay → JPEG
const outc = document.createElement('canvas'); outc.width = W; outc.height = H; const ox = outc.getContext('2d');
window.frameAt = (t) => { frameAt(t); ox.drawImage(glc, 0, 0); ox.drawImage(oc, 0, 0); return outc.toDataURL('image/jpeg', .9); };
window.DUR = DUR; window.filmReady = true;
window.DBG = { rain, spl, spray, bloom, steam, scene, pitch };
