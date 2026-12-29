const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
(async () => { const b = await chromium.launch({ args: ['--allow-file-access-from-files', '--disable-web-security'] }); const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  p.on('pageerror', (e) => console.log('ERR', e.message)); const [file, ...ts] = process.argv.slice(2);
  await p.goto('file://' + path.join(__dirname, file)); await p.evaluate(() => window.ready);
  for (const a of ts) { const [sid, t, who] = a.split(':'); const cap = who ? { who, text: 'Deneme altyazısı burada görünür.', a: +t - 1, b: +t + 2 } : null;
    const url = await p.evaluate(([s, t, cap]) => window.frameV(s, t, cap, t), [sid, +t, cap]); fs.writeFileSync(`chk_${sid}_${t}.jpg`, Buffer.from(url.split(',')[1], 'base64')); }
  await b.close(); })();
