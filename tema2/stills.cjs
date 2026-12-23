// PAGE=<html> node stills.cjs sid:t … → st/<sid>-<t>.jpg  (picture time, no voice)
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
(async () => { const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  p.on('pageerror', (e) => console.log('ERR', e.message));
  await p.goto(process.env.URL || ('file://' + path.join(__dirname, process.env.PAGE))); await p.evaluate(() => window.ready); fs.mkdirSync(path.join(__dirname, 'st'), { recursive: true });
  for (const a of process.argv.slice(2)) { const [sid, t] = a.split(':'); const d = await p.evaluate(([s, t]) => window.frame(s, +t), [sid, t]); fs.writeFileSync(path.join(__dirname, 'st', `${sid}-${t}.jpg`), Buffer.from(d.split(',')[1], 'base64')); }
  await b.close(); })();
