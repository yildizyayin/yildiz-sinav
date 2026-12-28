const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
(async () => { const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1920, height: 1080 } }); p.on('pageerror', (e) => console.log('ERR', e.message));
  await p.goto('file://' + path.join(__dirname, 'intro.html')); await p.evaluate(() => window.ready);
  const [name, ...ts] = process.argv.slice(2);
  for (const t of ts) { const u = await p.evaluate(([t, n]) => window.draw(+t, n), [t, name]); fs.writeFileSync(`s_${name}_${t}.jpg`, Buffer.from(u.split(',')[1], 'base64')); }
  await b.close(); })();
