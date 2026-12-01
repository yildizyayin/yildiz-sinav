// Videolu Hikâye seslendirmesi (owner, 1 Dec 2026: "öğretmenimiz Nibiru olsun … Gemini API mevcutta var").
// node scripts/video-stories/voice.mjs <voice.json> <out dir>
// Reads GEMINI_API_KEY from the environment (never printed). Each line → one WAV (24 kHz mono). Lines already made are
// skipped, so a run stopped by the free-tier quota continues on the next run. Only the story text leaves ANUNEX.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
const [, , specPath, outDir] = process.argv;
const key = process.env.GEMINI_API_KEY;
if (!key) { console.log('GEMINI_API_KEY yok (bu iş ortamında tanımlı değil).'); process.exit(3); }
const spec = JSON.parse(readFileSync(specPath, 'utf8'));
mkdirSync(outDir, { recursive: true });
const API = 'https://generativelanguage.googleapis.com/v1beta';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const list = await (await fetch(`${API}/models?pageSize=200`, { headers: { 'x-goog-api-key': key } })).json();
const tts = (list.models || []).map((m) => m.name.replace('models/', '')).filter((n) => /tts/i.test(n));
console.log('TTS modelleri:', tts.join(', ') || '(yok)');
const rank = (n) => (/flash/.test(n) ? 0 : 10) + (/lite/.test(n) ? 3 : 0) + (/preview/.test(n) ? 1 : 0) - (parseFloat((n.match(/(\d+(\.\d+)?)/) || [0, 0])[1]) || 0) / 100;
// each TTS model has its own free daily quota: when one is spent, the next one (same prebuilt voices) continues
const models = process.env.TTS_MODEL ? [process.env.TTS_MODEL] : tts.sort((a, b) => rank(a) - rank(b));
let mi = 0; let model = models[0];
if (!model) { console.log('TTS modeli bulunamadı.'); process.exit(4); }
console.log('Model sırası:', models.join(' → '));

const jobs = [];
for (const [sid, segs] of Object.entries(spec.scenes)) segs.forEach((seg, i) => seg.lines.forEach(([who, text, say], j) => jobs.push({ id: `${sid}-${i}-${j}`, who, text: say || text })));
for (const [id, [who, text]] of Object.entries(spec.clips)) jobs.push({ id, who, text });

function wav(pcm, rate = 24000) {
  const h = Buffer.alloc(44); h.write('RIFF', 0); h.writeUInt32LE(36 + pcm.length, 4); h.write('WAVE', 8); h.write('fmt ', 12); h.writeUInt32LE(16, 16);
  h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22); h.writeUInt32LE(rate, 24); h.writeUInt32LE(rate * 2, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([h, pcm]);
}
let made = 0, skipped = 0;
for (const job of jobs) {
  const file = join(outDir, `${job.id}.wav`);
  if (existsSync(file)) { skipped++; continue; }
  const [who, override] = job.who.split(':'); const v = spec.voices[who];
  // only the line itself: an instruction in front of it was sometimes read aloud (1 Dec 2026), the voice gives the character
  const body = { contents: [{ parts: [{ text: job.text }] }],
    generationConfig: { responseModalities: ['AUDIO'], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: override || v.voice } } } } };
  for (let attempt = 1; ; attempt++) {
    const res = await fetch(`${API}/models/${model}:generateContent`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key }, body: JSON.stringify(body) });
    const data = await res.json().catch(() => ({}));
    const audio = data?.candidates?.[0]?.content?.parts?.find((p) => p.inlineData)?.inlineData;
    if (res.ok && audio?.data) {
      const rate = Number((audio.mimeType || '').match(/rate=(\d+)/)?.[1] || 24000);
      const pcm = Buffer.from(audio.data, 'base64'), secs = pcm.length / (rate * 2), cps = job.text.length / secs;
      // a line read at a natural pace is 8–20 characters a second; far slower means something else was read too
      if ((cps < 7.5 || secs > job.text.length / 7.5 + 2) && attempt < 3) { console.log(`↻ ${job.id}: ${secs.toFixed(1)} sn, ${cps.toFixed(1)} karakter/sn — yeniden`); await sleep(2000); continue; }
      writeFileSync(file, wav(pcm, rate)); made++; console.log('✓', job.id, model, `${secs.toFixed(1)} sn`, `${cps.toFixed(1)} k/sn`); await sleep(1500); break;
    }
    const msg = data?.error?.message || res.statusText;
    if (res.status === 429) {
      const retry = (data?.error?.details || []).find((d) => d.retryDelay)?.retryDelay;
      const wait = retry ? parseFloat(retry) * 1000 + 1000 : 30000;
      if (/per day|PerDay|daily/i.test(JSON.stringify(data?.error || {})) || attempt > 6 || wait > 120000) {
        if (mi + 1 < models.length) { model = models[++mi]; attempt = 0; console.log(`${models[mi - 1]} kotası doldu → ${model}`); continue; }
        console.log(`Kota doldu (${made} yeni, ${jobs.length - made - skipped} kaldı): ${msg.slice(0, 200)}`); process.exit(0);
      }
      console.log(`… bekleniyor ${Math.round(wait / 1000)} sn (${job.id})`); await sleep(wait); continue;
    }
    if (attempt < 3 && res.status >= 500) { await sleep(5000); continue; }
    console.log(`✗ ${job.id}: ${res.status} ${msg.slice(0, 300)}`); process.exit(5);
  }
}
console.log(`Bitti: ${made} yeni, ${skipped} zaten vardı, toplam ${jobs.length}.`);
