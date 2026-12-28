const { chromium } = require('playwright'); const path = require('path'); const { spawn } = require('child_process');
(async () => { const [name, mode] = process.argv.slice(2); const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  await p.goto('file://' + path.join(__dirname, 'nibiru.html')); await p.evaluate(() => window.ready);
  const FPS = 30, D = mode === 'giris' ? 5.4 : 4.6; const out = `anunex-tv-${mode}-${name}.mp4`;
  const ff = spawn('ffmpeg', ['-y', '-v', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-', '-i', `ses_${mode}_${name}.wav`, '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', out]);
  for (let i = 0; i < FPS * D; i++) { const u = await p.evaluate(([t, n, m]) => window.draw(t, n, m), [i / FPS, name, mode]); if (!ff.stdin.write(Buffer.from(u.split(',')[1], 'base64'))) await new Promise((r) => ff.stdin.once('drain', r)); }
  ff.stdin.end(); await new Promise((r) => ff.on('close', r)); await b.close(); console.log('bitti', out); })();
