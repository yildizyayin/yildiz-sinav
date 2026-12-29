const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
(async () => { const b = await chromium.launch({ args: ['--allow-file-access-from-files', '--disable-web-security'] }); const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  p.on('pageerror', (e) => console.log('ERR', e.message)); p.on('console', (m) => { if (m.type() === 'error') console.log('CONSOLE', m.text()); });
  await p.goto('file://' + path.join(__dirname, 'mat613.html')); await p.evaluate(() => window.ready);
  for (const a of process.argv.slice(2)) { const [sid, t, who] = a.split(':'); const cap = who ? { who, text: 'Deneme altyazısı burada görünür.', a: +t - 1, b: +t + 2 } : null;
    const url = await p.evaluate(([s, t, cap]) => window.frameV(s, t, cap, t), [sid, +t, cap]); fs.writeFileSync(`chk_${sid}_${t}.jpg`, Buffer.from(url.split(',')[1], 'base64')); }
  await b.close(); })();
