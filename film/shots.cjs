const { chromium } = require('playwright'); const fs = require('fs');
(async () => { const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  p.on('pageerror', (e) => console.log('ERR', e.message)); p.on('console', (m) => { if (m.type() === 'error') console.log('CONSOLE', m.text()); });
  await p.goto('http://localhost:8767/film.html'); await p.evaluate(() => window.ready); fs.mkdirSync('st', { recursive: true });
  for (const t of process.argv.slice(2)) { const t0 = Date.now(); const d = await p.evaluate((t) => window.frameAt(+t), t); fs.writeFileSync(`st/f-${t}.jpg`, Buffer.from(d.split(',')[1], 'base64')); console.log(t, Date.now() - t0, 'ms'); }
  await b.close(); })();
