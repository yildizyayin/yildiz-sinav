// Karakter görselleri (owner, 29 Dec 2026: "bence deneyelim bir kere yaptık mı gerisi kolay"): Gemini resim modeliyle
// karakter sayfası, ifade sayfası ve hareket kareleri. node scripts/video-stories/gorsel.mjs <spec.json> <out dir>
// GEMINI_API_KEY ortamdan okunur, asla yazdırılmaz. Yapılmış işler atlanır. Yalnızca istem metni ve referans görseller gider.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
const [, , specPath, outDir] = process.argv;
const key = process.env.GEMINI_API_KEY;
if (!key) { console.log('GEMINI_API_KEY yok.'); process.exit(3); }
const spec = JSON.parse(readFileSync(specPath, 'utf8')); mkdirSync(outDir, { recursive: true });
const API = 'https://generativelanguage.googleapis.com/v1beta';
const list = await (await fetch(`${API}/models?pageSize=200`, { headers: { 'x-goog-api-key': key } })).json();
const img = (list.models || []).filter((m) => /image/i.test(m.name) && !/imagen/i.test(m.name) && (m.supportedGenerationMethods || []).includes('generateContent')).map((m) => m.name.replace('models/', ''));
console.log('Resim modelleri:', img.join(', ') || '(yok)');
const rank = (n) => (/pro/.test(n) ? 0 : 10) + (/preview/.test(n) ? 1 : 0) - (parseFloat((n.match(/(\d+(\.\d+)?)/) || [0, 0])[1]) || 0) / 100;
const models = spec.model ? [spec.model] : img.sort((a, b) => rank(a) - rank(b));
if (!models.length) { console.log('Resim modeli bulunamadı.'); process.exit(4); }
console.log('Model sırası:', models.join(' → '));
const refPart = (p) => { const f = p.startsWith('@') ? join(outDir, p.slice(1) + '.png') : join(dirname(specPath), p); const ext = f.endsWith('.jpg') ? 'jpeg' : 'png'; return { inlineData: { mimeType: `image/${ext}`, data: readFileSync(f).toString('base64') } }; };
let made = 0, skipped = 0, failed = 0;
for (const job of spec.jobs) {
  const out = join(outDir, job.id + '.png');
  if (existsSync(out)) { skipped++; continue; }
  const parts = [...(job.refs || []).map(refPart), { text: (spec.style ? spec.style + '\n\n' : '') + job.prompt }];
  let ok = false;
  for (const model of models) {
    for (let attempt = 1; attempt <= 2 && !ok; attempt++) {
      const body = { contents: [{ parts }], generationConfig: { responseModalities: ['IMAGE', 'TEXT'], ...(job.aspect ? { imageConfig: { aspectRatio: job.aspect } } : {}) } };
      const res = await fetch(`${API}/models/${model}:generateContent`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key }, body: JSON.stringify(body) });
      const data = await res.json().catch(() => ({}));
      const pic = data?.candidates?.[0]?.content?.parts?.find((p) => p.inlineData)?.inlineData;
      if (res.ok && pic?.data) { writeFileSync(out, Buffer.from(pic.data, 'base64')); console.log(`✓ ${job.id} (${model}) çıktı jetonu: ${data.usageMetadata?.candidatesTokenCount ?? '?'}`); ok = true; made++; }
      else console.log(`✗ ${job.id} (${model}) ${res.status} ${(data?.error?.message || data?.candidates?.[0]?.finishReason || '').slice(0, 160)}`);
    }
    if (ok) break;
  }
  if (!ok) failed++;
}
console.log(`Bitti: ${made} yeni, ${skipped} atlandı, ${failed} başarısız.`);
