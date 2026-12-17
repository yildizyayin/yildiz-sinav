// Videolu Hikâye görüntü denemesi (owner, 17 Dec 2026: "gemini yapabiliyorsa oraya ödeme yaptık ya oradan bir deneyelim").
// node scripts/video-stories/omni.mjs <omni.json> <out dir>
// Uses GEMINI_API_KEY (the prepaid TTS project only; never printed). Each clip → one MP4. Clips already made are
// skipped, so nothing is paid twice. Only the scene description text leaves ANUNEX: no student data, no names of
// real people. Gemini Omni Flash replaced the Veo preview in the Gemini API on 22 Oct 2026.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
const [, , specPath, outDir] = process.argv;
const key = process.env.GEMINI_API_KEY;
if (!key) { console.log('GEMINI_API_KEY yok (bu iş ortamında tanımlı değil).'); process.exit(3); }
const spec = JSON.parse(readFileSync(specPath, 'utf8'));
mkdirSync(outDir, { recursive: true });
const API = 'https://generativelanguage.googleapis.com/v1beta';
const H = { 'Content-Type': 'application/json', 'x-goog-api-key': key };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const model = spec.model || 'gemini-omni-1.1-flash';
const limit = Number(spec.maxClipsPerRun || 1);   // owner pays per second: a run makes at most this many new clips

const list = await (await fetch(`${API}/models?pageSize=200`, { headers: H })).json().catch(() => ({}));
const videoModels = (list.models || []).map((m) => m.name.replace('models/', '')).filter((n) => /omni|veo/i.test(n));
console.log('Video modelleri:', videoModels.join(', ') || '(liste boş)');

/** Short, key-free description of a response, for the log. */
const shape = (o, d = 0) => (o && typeof o === 'object' && d < 4 ? Object.fromEntries(Object.entries(o).slice(0, 12).map(([k, v]) => [k, typeof v === 'string' ? (v.length > 80 ? `${v.slice(0, 40)}…(${v.length})` : v) : shape(v, d + 1)])) : o);

async function download(uri, file) {
  const id = (uri.match(/files\/([^/:?]+)/) || [])[1];
  if (id) for (let i = 0; i < 60; i++) {           // a large output is a file that must be ACTIVE first
    const f = await (await fetch(`${API}/files/${id}`, { headers: H })).json().catch(() => ({}));
    if (f.state === 'ACTIVE' || !f.state) break; if (f.state === 'FAILED') throw new Error('dosya FAILED'); await sleep(5000);
  }
  const url = id ? `${API}/files/${id}:download?alt=media` : uri;
  const res = await fetch(url, { headers: { 'x-goog-api-key': key }, redirect: 'follow' });
  if (!res.ok) throw new Error(`indirme ${res.status}`);
  writeFileSync(file, Buffer.from(await res.arrayBuffer()));
}

let made = 0;
for (const [id, clip] of Object.entries(spec.clips)) {
  const file = join(outDir, `${id}.mp4`);
  if (existsSync(file)) { console.log(`= ${id} zaten var`); continue; }
  if (made >= limit) { console.log(`… ${id} sonraki çalıştırmaya kaldı (bu çalıştırmada en çok ${limit} sahne)`); continue; }
  const body = { model, input: clip.prompt, response_format: { type: 'video', aspect_ratio: clip.aspect || '16:9', resolution: clip.resolution || '720p', delivery: 'uri' } };
  const t0 = Date.now();
  const res = await fetch(`${API}/interactions`, { method: 'POST', headers: H, body: JSON.stringify(body) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) { console.log(`✗ ${id}: HTTP ${res.status} ${JSON.stringify(shape(data)).slice(0, 900)}`); continue; }
  const items = (data.steps || []).flatMap((s) => s.content || []).filter((c) => c?.type === 'video');
  const v = items[0];
  if (!v) { console.log(`✗ ${id}: video yok. Yanıt: ${JSON.stringify(shape(data)).slice(0, 1500)}`); continue; }
  try {
    if (v.data) writeFileSync(file, Buffer.from(v.data, 'base64')); else await download(v.uri, file);
    made++;
    console.log(`✓ ${id} (${Math.round((Date.now() - t0) / 1000)} sn) kullanım: ${JSON.stringify(data.usage || data.usage_metadata || data.usageMetadata || {})}`);
  } catch (e) { console.log(`✗ ${id}: ${e.message}`); }
}
console.log(`Bitti: ${made} yeni sahne.`);
