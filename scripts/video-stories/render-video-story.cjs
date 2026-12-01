// Videolu Hikâye sahnelerini üretir (1 Dec 2026): node scripts/video-stories/render-video-story.cjs <çıktı klasörü>. Playwright + ffmpeg (H.264, CRF 28, veryfast).
const { chromium } = require('playwright'); const path = require('path'); const { spawn } = require('child_process');
(async () => {
  const out = process.argv[2]; const FPS = 24;
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  p.on('pageerror', (e) => console.log('ERR', e.message));
  await p.goto('file://' + path.join(__dirname, 'fb511-render.html')); await p.evaluate(() => window.ready);
  const ids = await p.evaluate(() => Object.keys(window.S).map((k) => [k, window.S[k].d]));
  for (const [id, d] of ids) {
    const n = Math.round(d * FPS);
    const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-',
      '-f', 'lavfi', '-i', `aevalsrc='0.035*sin(2*PI*196*t)*(0.7+0.3*sin(2*PI*0.13*t))+0.025*sin(2*PI*246.94*t)*(0.7+0.3*sin(2*PI*0.09*t+1))+0.02*sin(2*PI*293.66*t)':s=44100:d=${d}`,
      '-filter:a', `lowpass=f=900,afade=t=in:d=1.2,afade=t=out:st=${d - 1.2}:d=1.2`,
      '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '28', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-c:a', 'aac', '-b:a', '64k', '-shortest', path.join(out, `${id}.mp4`)]);
    const done = new Promise((r) => ff.on('close', r));
    for (let i = 0; i < n; i++) { const dataUrl = await p.evaluate(([id, t]) => window.frame(id, t), [id, i / FPS]); if (!ff.stdin.write(Buffer.from(dataUrl.split(',')[1], 'base64'))) await new Promise((r) => ff.stdin.once('drain', r)); }
    ff.stdin.end(); await done;
    const poster = await p.evaluate(([id, t]) => window.frame(id, t), [id, Math.min(d - .5, 3)]);
    require('fs').writeFileSync(path.join(out, `${id}.jpg`), Buffer.from(poster.split(',')[1], 'base64'));
    console.log('done', id, n);
  }
  await b.close();
})();
