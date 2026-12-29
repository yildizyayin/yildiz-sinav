// Veo kısa video denemesi (owner, 29 Dec 2026: "tamam 1 dolar harca"). node scripts/video-stories/veo.mjs <spec.json> <out dir>
// GEMINI_API_KEY ortamdan okunur, asla yazdırılmaz. Her iş bir kez denenir (bütçe), yapılmış işler atlanır.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
const [, , specPath, outDir] = process.argv;
const key = process.env.GEMINI_API_KEY; if (!key) { console.log('GEMINI_API_KEY yok.'); process.exit(3); }
const spec = JSON.parse(readFileSync(specPath, 'utf8')); mkdirSync(outDir, { recursive: true });
const API = 'https://generativelanguage.googleapis.com/v1beta', H = { 'Content-Type': 'application/json', 'x-goog-api-key': key };
const names = []; let tok = '';
do { const l = await (await fetch(`${API}/models?pageSize=200${tok ? '&pageToken=' + tok : ''}`, { headers: H })).json(); (l.models || []).forEach((m) => names.push(m.name.replace('models/', ''))); tok = l.nextPageToken || ''; } while (tok);
console.log('Model sayısı:', names.length);
const veo = names.filter((n) => /veo/i.test(n));
console.log('Veo modelleri:', veo.join(', ') || '(yok)');
const want = spec.model || veo.filter((n) => /fast/.test(n) && !/lite/.test(n)).sort().reverse()[0] || 'veo-3.1-fast-generate-preview';
if (!want) { console.log('Uygun Veo Fast modeli yok.'); process.exit(4); }
console.log('Model:', want);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
for (const job of spec.jobs) {
  const out = join(outDir, job.id + '.mp4'); if (existsSync(out)) { console.log('atlandı', job.id); continue; }
  const inst = { prompt: job.prompt };
  if (job.image) inst.image = { bytesBase64Encoded: readFileSync(join(dirname(specPath), job.image)).toString('base64'), mimeType: job.image.endsWith('.png') ? 'image/png' : 'image/jpeg' };
  const body = { instances: [inst], parameters: { aspectRatio: '16:9', durationSeconds: job.seconds || 8, resolution: job.resolution || '720p', ...(job.negative ? { negativePrompt: job.negative } : {}) } };
  const r = await fetch(`${API}/models/${want}:predictLongRunning`, { method: 'POST', headers: H, body: JSON.stringify(body) });
  let op = await r.json().catch(() => ({}));
  if (!r.ok) { console.log('✗', job.id, r.status, (op?.error?.message || '').slice(0, 300)); continue; }
  console.log('başladı', job.id, op.name);
  for (let i = 0; i < 90 && !op.done; i++) { await sleep(10000); op = await (await fetch(`${API}/${op.name}`, { headers: H })).json(); }
  if (!op.done) { console.log('✗ zaman aşımı', job.id); continue; }
  if (op.error) { console.log('✗', job.id, (op.error.message || '').slice(0, 300)); continue; }
  const uri = op.response?.generateVideoResponse?.generatedSamples?.[0]?.video?.uri;
  if (!uri) { console.log('✗ video yok', job.id, JSON.stringify(op.response || {}).slice(0, 300)); continue; }
  const v = await fetch(uri, { headers: { 'x-goog-api-key': key }, redirect: 'follow' });
  writeFileSync(out, Buffer.from(await v.arrayBuffer())); console.log('✓', job.id, (await import('node:fs')).statSync(out).size, 'bayt');
}
