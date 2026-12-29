// Videolu Hikâye, sesli kurgu: node build-voiced.cjs <voice.json> <wav dir> <out dir> [sahne…]
// Each scene's picture keeps its own beats; the beats are stretched to the spoken lines (a piecewise time map), the
// lines are laid on the timeline, the music bed sits under them, and the cue times move with the map.
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs'); const { spawn, execFileSync } = require('child_process');
const [specPath, wavDir, outDir, ...rest] = process.argv.slice(2);
const RENDER = (rest.find((x) => x.endsWith('.html'))) || 'render.html'; const only = rest.filter((x) => !x.endsWith('.html'));
const spec = JSON.parse(fs.readFileSync(specPath, 'utf8'));
const FPS = 24, LEAD = .25, GAP = .35, TAILPAD = .35;
let ORIG = {};
const dur = (f) => { const b = fs.readFileSync(f); const rate = b.readUInt32LE(24), ch = b.readUInt16LE(22), bits = b.readUInt16LE(34); let o = 12; while (o < b.length - 8) { const id = b.toString('ascii', o, o + 4), n = b.readUInt32LE(o + 4); if (id === 'data') return n / (rate * ch * bits / 8); o += 8 + n + (n % 2); } throw new Error('wav ' + f); };
fs.mkdirSync(outDir, { recursive: true });
// Some Gemini TTS models send a whole WAV (its own 44-byte header) inside the PCM; read as sound that header is a loud
// click. Every line is re-written as clean PCM first (owner, 2 Dec 2026: "cızırtı yine fazla").
const CLEAN = path.join(outDir, '_clean'); fs.mkdirSync(CLEAN, { recursive: true });
function clean(file) {
  const b = fs.readFileSync(file); let o = 12, data = null;
  while (o < b.length - 8) { const id = b.toString('ascii', o, o + 4), n = b.readUInt32LE(o + 4); if (id === 'data') { data = b.subarray(o + 8, o + 8 + n); break; } o += 8 + n + (n % 2); }
  if (!data) throw new Error('wav ' + file);
  if (data.toString('ascii', 0, 4) === 'RIFF') { const k = data.indexOf('data', 12); data = data.subarray(k + 8); }
  // Gemini also appends its C2PA provenance chunk ("C2PA" + size, ~7.7 KB) after the samples; played as sound it is the
  // crackle at the end of a line (owner, 7 Dec 2026: "seslerin geçişlerinde cırt sesi"). Cut it off.
  for (let k = data.indexOf('C2PA'); k >= 0; k = data.indexOf('C2PA', k + 1)) { const end = k + 8 + data.readUInt32LE(k + 4); if (end >= data.length - 1 && end <= data.length + 1) { data = data.subarray(0, k); break; } }
  if (data.length % 2) data = data.subarray(0, data.length - 1);
  const h = Buffer.from(b.subarray(0, 44)); h.write('RIFF', 0); h.writeUInt32LE(36 + data.length, 4); h.write('WAVE', 8); h.write('fmt ', 12); h.writeUInt32LE(16, 16);
  h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22); h.writeUInt32LE(24000, 24); h.writeUInt32LE(48000, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(data.length, 40);
  const out = path.join(CLEAN, path.basename(file)); fs.writeFileSync(out, Buffer.concat([h, data])); return out;
}

// Nibiru Hoca dudak senkronu: Rhubarb Lip Sync (fonetik tanıyıcı, Türkçe sesle çalışır), sonuç wav yanında önbelleğe alınır
const RHUBARB = '/home/claude/tools/rh/Rhubarb-Lip-Sync-1.13.0-Linux/rhubarb';
function lipOf(file) { const c = file + '.lip.json'; if (!fs.existsSync(c)) { const r = require('child_process').spawnSync(RHUBARB, ['-r', 'phonetic', '-f', 'json', '-q', '-o', c, file]); if (r.status !== 0) throw new Error('rhubarb ' + file); }
  return JSON.parse(fs.readFileSync(c, 'utf8')).mouthCues.map((m) => [m.start, m.end, m.value]); }
function plan(sid) {
  const segs = spec.scenes[sid], d = ORIG[sid];
  const anchors = [], lines = []; let A = segs[0].at[0];
  segs.forEach((seg, i) => {
    const [a, b] = seg.at; if (i > 0) A = anchors[i - 1].B + (a - segs[i - 1].at[1]);
    let t = A + LEAD;
    seg.lines.forEach(([who, text], j) => { const file = clean(path.join(wavDir, `${sid}-${i}-${j}.wav`)); const len = dur(file); lines.push({ who, text, file, a: t, b: t + len, caption: seg.caption !== false, lip: who === 'N' && fs.existsSync(RHUBARB) ? lipOf(file) : null }); t += len + GAP; });
    const B = Math.max(t - GAP + TAILPAD, A + .55 * (b - a));
    anchors.push({ a, b, A, B });
  });
  const last = anchors[anchors.length - 1]; const D = last.B + Math.max(.8, d - last.b);
  // new time → picture time, and picture time → new time
  const pts = [[0, 0]]; for (const x of anchors) pts.push([x.A, x.a], [x.B, x.b]); pts.push([D, d]);
  const lerp = (v, from, to) => { for (let k = 1; k < pts.length; k++) { const p0 = pts[k - 1], p1 = pts[k]; if (v <= p1[from] || k === pts.length - 1) { const span = p1[from] - p0[from]; return span <= 0 ? p1[to] : p0[to] + (p1[to] - p0[to]) * Math.min(1, Math.max(0, (v - p0[from]) / span)); } } return v; };
  return { D, lines, pts, toPicture: (T) => lerp(T, 0, 1), toNew: (t) => lerp(t, 1, 0) };
}

(async () => {
  const b = await chromium.launch({ args: ['--allow-file-access-from-files', '--disable-web-security'] }); const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  p.on('pageerror', (e) => console.log('ERR', e.message));
  await p.goto('file://' + path.join(__dirname, RENDER)); await p.evaluate(() => window.ready);
  ORIG = await p.evaluate(() => Object.fromEntries(Object.entries(window.S).map(([k, v]) => [k, v.d])));
  // sound effects a scene asks for at picture times: [[t, 'whoosh'], …] (files in ./sfx, made by us)
  const SFX = await p.evaluate(() => Object.fromEntries(Object.entries(window.S).map(([k, v]) => [k, v.sfx || []])));
  const timing = {};
  for (const sid of Object.keys(spec.scenes)) {
    if (only.length && !only.includes(sid)) continue;
    const P = plan(sid); const n = Math.round(P.D * FPS);
    timing[sid] = { duration: Math.round(P.D * 10) / 10, map: (t) => Math.round(P.toNew(t) * 10) / 10, pts: P.pts };
    const fx = (SFX[sid] || []).map(([pt, name, vol]) => ({ file: path.join(__dirname, 'sfx', `${name}.wav`), a: P.toNew(pt), vol: vol ?? 1 })).filter((x) => fs.existsSync(x.file) && x.a < P.D);
    // Owner, 21 Dec 2026 ("cızırtı"): Gemini TTS clips crackle; declip/declick/de-ess before the band-pass.
    const inputs = [], filters = []; P.lines.forEach((l, k) => { inputs.push('-i', l.file); filters.push(`[${k + 1}:a]aresample=48000,adeclip,adeclick=w=40:o=75:t=2,deesser=i=0.4:m=0.5:f=0.5,highpass=f=80,lowpass=f=8500:poles=2,volume=-2dB,aresample=44100,afade=t=in:st=0:d=0.05,afade=t=out:st=${Math.max(0, l.b - l.a - 0.05).toFixed(3)}:d=0.05,adelay=${Math.round(l.a * 1000)}:all=1[v${k}]`); });
    const bed = `aevalsrc='0.02*sin(2*PI*196*t)*(0.7+0.3*sin(2*PI*0.13*t))+0.014*sin(2*PI*246.94*t)*(0.7+0.3*sin(2*PI*0.09*t+1))+0.011*sin(2*PI*293.66*t)':s=44100:d=${P.D.toFixed(2)}`;
    fx.forEach((x, j) => { inputs.push('-i', x.file); filters.push(`[${P.lines.length + 1 + j}:a]aresample=44100,afade=t=in:d=0.005,volume=${(.55 * x.vol).toFixed(2)},adelay=${Math.round(x.a * 1000)}:all=1[x${j}]`); });
    // a story may bring its own music bed (bed/<story>.wav, made by us), looped under the voices; otherwise the soft drone
    const bedFile = path.join(__dirname, 'bed', `${spec.story}.wav`), ownBed = fs.existsSync(bedFile);
    // efektler konuşmanın altına iner (sahip, 28.12.2026: "efektler konuşmaların önüne geçmesin")
    const vIn = P.lines.map((_, k) => `[v${k}]`).join(''), fIn = fx.map((_, j) => `[x${j}]`).join('');
    const bedPart = `[0:a]${ownBed ? `atrim=0:${P.D.toFixed(2)},asetpts=N/SR/TB,aresample=44100,volume=0.33,` : 'lowpass=f=900,'}afade=t=in:d=1.2,afade=t=out:st=${(P.D - 1.2).toFixed(2)}:d=1.2[bed]`;
    const voBus = `${vIn}amix=inputs=${P.lines.length}:normalize=0:duration=longest,apad=whole_dur=${P.D.toFixed(2)}[vo]`;
    const mix = fx.length
      ? `${bedPart};${filters.join(';')};${voBus};[vo]asplit=2[vo1][vo2];${fIn}amix=inputs=${fx.length}:normalize=0:duration=longest,apad=whole_dur=${P.D.toFixed(2)}[fxb];[fxb][vo2]sidechaincompress=threshold=0.015:ratio=10:attack=15:release=450:makeup=1[fxd];[bed][vo1][fxd]amix=inputs=3:normalize=0:duration=first,alimiter=limit=0.85:attack=5:release=80[aout]`
      : `${bedPart};${filters.join(';')};${voBus};[bed][vo]amix=inputs=2:normalize=0:duration=first,alimiter=limit=0.85:attack=5:release=80[aout]`;
    const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', ...(ownBed ? ['-stream_loop', '-1', '-i', bedFile] : ['-f', 'lavfi', '-i', bed]), ...inputs, '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-',
      '-filter_complex', mix, '-map', `${P.lines.length + 1 + fx.length}:v`, '-map', '[aout]', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '28', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-c:a', 'aac', '-b:a', '160k', '-shortest', path.join(outDir, `${sid}.mp4`)]);
    ff.stderr.on('data', (d) => process.stderr.write(d));
    const done = new Promise((r) => ff.on('close', r));
    for (let i = 0; i < n; i++) {
      const T = i / FPS; const cap = P.lines.find((l) => T >= l.a - .05 && T <= l.b + .2) || null;
      const url = await p.evaluate(([sid, t, cap, T]) => window.frameV(sid, t, cap, T), [sid, P.toPicture(T), cap && { who: cap.who, text: cap.text, a: cap.a, b: cap.b, caption: cap.caption, lip: cap.lip }, T]);
      if (!ff.stdin.write(Buffer.from(url.split(',')[1], 'base64'))) await new Promise((r) => ff.stdin.once('drain', r));
    }
    ff.stdin.end(); await done;
    const posterT = Math.min(P.D - .5, P.toNew(3)); const cap0 = P.lines.find((l) => posterT >= l.a && posterT <= l.b) || null;
    const poster = await p.evaluate(([sid, t, cap, T]) => window.frameV(sid, t, cap, T), [sid, P.toPicture(posterT), cap0 && { who: cap0.who, text: cap0.text, a: cap0.a, b: cap0.b, caption: cap0.caption, lip: cap0.lip }, posterT]);
    fs.writeFileSync(path.join(outDir, `${sid}.jpg`), Buffer.from(poster.split(',')[1], 'base64'));
    console.log('sahne', sid, P.D.toFixed(1), 'sn');
  }
  // the graph's times, moved with each scene's map
  const out = {}; for (const [sid, x] of Object.entries(timing)) out[sid] = { duration: x.duration, pts: x.pts, map: Object.fromEntries([...new Set([0, ...spec.scenes[sid].flatMap((s) => s.at), ...(spec.cueTimes?.[sid] || [])])].map((t) => [t, x.map(t)])) };
  fs.writeFileSync(path.join(outDir, 'timing.json'), JSON.stringify(out, null, 1));
  await b.close();
})();
