const { chromium } = require('playwright'); const { spawn } = require('child_process');
(async () => { const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  await p.goto('http://localhost:8767/film.html'); await p.evaluate(() => window.ready); const DUR = await p.evaluate(() => window.DUR); const N = Math.round(DUR * 24);
  const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', '24', '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-pix_fmt', 'yuv420p', 'video.mp4']);
  for (let i = 0; i < N; i++) { const d = await p.evaluate((t) => window.frameAt(t), i / 24); const buf = Buffer.from(d.split(',')[1], 'base64'); if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r)); if (i % 240 === 0) console.log('frame', i, '/', N); }
  ff.stdin.end(); await new Promise((r) => ff.on('close', r)); await b.close(); console.log('done'); })();
