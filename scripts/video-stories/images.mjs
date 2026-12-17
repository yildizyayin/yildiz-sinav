// Videolu Hikâye resimleri (owner, 17 Dec 2026: "blue samuray çizgi dizisindeki gibi bir sahne olsun … bir adet deneyelim").
// node scripts/video-stories/images.mjs <img.json> <out dir>
// Google draws the key illustrations; ANUNEX animates them (camera, layers, pencil doodles, voices). Uses only the
// prepaid TTS project key (never printed). Images already made are skipped, so nothing is paid twice. A picture may
// take earlier pictures as references (refs), which keeps the characters the same from scene to scene.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
const [, , specPath, outDir] = process.argv;
const key = process.env.GEMINI_API_KEY;
if (!key) { console.log('GEMINI_API_KEY yok.'); process.exit(3); }
const spec = JSON.parse(readFileSync(specPath, 'utf8'));
mkdirSync(outDir, { recursive: true });
const API = 'https://generativelanguage.googleapis.com/v1beta';
const H = { 'Content-Type': 'application/json', 'x-goog-api-key': key };
const list = await (await fetch(`${API}/models?pageSize=200`, { headers: H })).json().catch(() => ({}));
const imageModels = (list.models || []).map((m) => m.name.replace('models/', '')).filter((n) => /image/i.test(n));
console.log('Resim modelleri:', imageModels.join(', ') || '(liste boş)');
const model = spec.model && imageModels.includes(spec.model) ? spec.model
  : imageModels.filter((n) => /flash/.test(n) && !/lite|preview|2\.0|2\.5/.test(n)).sort().pop() || imageModels.filter((n) => /flash/.test(n)).sort().pop();
if (!model) { console.log('Resim modeli bulunamadı.'); process.exit(4); }
console.log('Kullanılan model:', model);
const limit = Number(spec.maxImagesPerRun || 20);
let made = 0;
for (const [id, img] of Object.entries(spec.images)) {
  const file = join(outDir, `${id}.png`);
  if (existsSync(file)) { console.log(`= ${id} zaten var`); continue; }
  if (made >= limit) { console.log(`… ${id} sonraki çalıştırmaya kaldı`); continue; }
  const parts = [{ text: `${spec.style}\n\n${img.prompt}` }];
  for (const r of img.refs || []) { const rf = join(outDir, `${r}.png`); if (existsSync(rf)) parts.push({ inlineData: { mimeType: 'image/png', data: readFileSync(rf).toString('base64') } }); }
  const body = { contents: [{ parts }], generationConfig: { responseModalities: ['IMAGE'], imageConfig: { aspectRatio: img.aspect || '16:9' } } };
  let ok = false;
  for (let attempt = 1; attempt <= 2 && !ok; attempt++) {
    const res = await fetch(`${API}/models/${model}:generateContent`, { method: 'POST', headers: H, body: JSON.stringify(body) });
    const data = await res.json().catch(() => ({}));
    const out = data?.candidates?.[0]?.content?.parts?.find((p) => p.inlineData)?.inlineData;
    if (res.ok && out?.data) { writeFileSync(file, Buffer.from(out.data, 'base64')); made++; ok = true; console.log(`✓ ${id} kullanım: ${JSON.stringify(data.usageMetadata || {})}`); }
    else console.log(`✗ ${id} (deneme ${attempt}): HTTP ${res.status} ${JSON.stringify(data?.promptFeedback || data?.candidates?.[0]?.finishReason || data?.error?.message || '').slice(0, 400)}`);
  }
}
console.log(`Bitti: ${made} yeni resim.`);
