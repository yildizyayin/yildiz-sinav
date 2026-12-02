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
let made = 0, skipped = 0, failed = 0, calls = 0;

/** Silent stretches of 16-bit mono PCM, as [startSample, endSample]. */
function silences(pcm, rate) {
  const win = Math.round(rate * .02), n = Math.floor(pcm.length / 2 / win), out = []; let run = -1;
  for (let w = 0; w <= n; w++) {
    let sum = 0; if (w < n) for (let i = 0; i < win; i++) { const v = pcm.readInt16LE((w * win + i) * 2); sum += v * v; }
    const quiet = w < n && Math.sqrt(sum / win) < 350;
    if (quiet && run < 0) run = w; else if (!quiet && run >= 0) { if ((w - run) * .02 >= .22) out.push([run * win, w * win]); run = -1; }
  }
  return out;
}
const trim = (pcm, rate) => { const s = silences(pcm, rate), total = pcm.length / 2, pad = Math.round(rate * .08); let a = 0, b = total;
  if (s.length && s[0][0] === 0) a = Math.max(0, s[0][1] - pad); if (s.length && s[s.length - 1][1] >= total - Math.round(rate * .02)) b = Math.min(total, s[s.length - 1][0] + pad);
  return pcm.subarray(a * 2, b * 2); };
const okPace = (text, secs) => { const cps = text.length / secs; return cps >= 7.5 && cps <= 24 && secs <= text.length / 7.5 + 2; };

async function speak(text, voiceName) {
  const body = { contents: [{ parts: [{ text }] }], generationConfig: { responseModalities: ['AUDIO'], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName } } } } };
  for (let attempt = 1; ; attempt++) {
    calls++;
    const res = await fetch(`${API}/models/${model}:generateContent`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key }, body: JSON.stringify(body) });
    const data = await res.json().catch(() => ({}));
    const audio = data?.candidates?.[0]?.content?.parts?.find((p) => p.inlineData)?.inlineData;
    if (res.ok && audio?.data) {
      // some models send a whole WAV: keep only its samples (its header would be a click)
      let pcm = Buffer.from(audio.data, 'base64'), rate = Number((audio.mimeType || '').match(/rate=(\d+)/)?.[1] || 24000);
      if (pcm.toString('ascii', 0, 4) === 'RIFF') { rate = pcm.readUInt32LE(24) || rate; pcm = pcm.subarray(pcm.indexOf('data', 12) + 8); }
      return { pcm, rate };
    }
    const msg = data?.error?.message || data?.candidates?.[0]?.finishReason || res.statusText;
    if (res.status === 429) {
      const retry = (data?.error?.details || []).find((d) => d.retryDelay)?.retryDelay;
      const wait = retry ? parseFloat(retry) * 1000 + 1000 : 30000;
      if (/per day|PerDay|daily/i.test(JSON.stringify(data?.error || {})) || attempt > 6 || wait > 120000) {
        if (mi + 1 < models.length) { model = models[++mi]; attempt = 0; console.log(`${models[mi - 1]} kotası doldu → ${model}`); continue; }
        return { quota: true, msg };
      }
      console.log(`… bekleniyor ${Math.round(wait / 1000)} sn`); await sleep(wait); continue;
    }
    if (attempt < 3) { console.log(`… yeniden (${res.status} ${String(msg).slice(0, 80)})`); await sleep(4000); continue; }
    return { error: `${res.status} ${String(msg).slice(0, 200)}` };
  }
}

// several lines of one voice in one request (the free quota counts requests), cut at the longest pauses; when the
// cut does not give lines at a natural pace, each line is asked for on its own
const todo = jobs.filter((j) => { const f = join(outDir, `${j.id}.wav`); if (existsSync(f)) { skipped++; return false; } return true; });
const groups = []; for (const j of todo) { const g = groups[groups.length - 1]; if (g && g[0].who === j.who && g.length < 4 && g.reduce((n, x) => n + x.text.length, 0) + j.text.length < 420) g.push(j); else groups.push([j]); }
outer: for (const group of groups) {
  const [who, override] = group[0].who.split(':'); const voiceName = override || spec.voices[who].voice;
  const pieces = [];
  if (group.length > 1) {
    const r = await speak(group.map((j) => j.text).join('\n\n'), voiceName);
    if (r.quota) { console.log(`Kota doldu: ${r.msg?.slice?.(0, 160)}`); break; }
    if (r.pcm) {
      const total = r.pcm.length / 2, cuts = silences(r.pcm, r.rate).filter(([a, b]) => a > 0 && b < total).sort((x, y) => (y[1] - y[0]) - (x[1] - x[0])).slice(0, group.length - 1).sort((x, y) => x[0] - y[0]);
      if (cuts.length === group.length - 1) {
        const marks = [0, ...cuts.map(([a, b]) => Math.round((a + b) / 2)), total];
        const parts = group.map((j, k) => trim(r.pcm.subarray(marks[k] * 2, marks[k + 1] * 2), r.rate));
        // each piece must also be about as long as its share of the text, or the cut fell inside a line
        const rateAll = parts.reduce((n, p) => n + p.length, 0) / group.reduce((n, j) => n + j.text.length, 0);
        const fair = parts.every((p, k) => Math.abs(p.length / group[k].text.length / rateAll - 1) < .35);
        if (fair && parts.every((p, k) => okPace(group[k].text, p.length / 2 / r.rate))) parts.forEach((p, k) => pieces.push([group[k], p, r.rate]));
      }
      if (!pieces.length) console.log(`↻ ${group.map((j) => j.id).join(',')}: birlikte okuma bölünemedi, tek tek`);
    }
  }
  if (!pieces.length) for (const j of group) {
    let got = null;
    for (let t = 0; t < 3 && !got; t++) { const r = await speak(j.text, voiceName); if (r.quota) { console.log(`Kota doldu: ${r.msg?.slice?.(0, 160)}`); break outer; } if (r.error) { console.log(`✗ ${j.id}: ${r.error}`); break; } const p = trim(r.pcm, r.rate); if (okPace(j.text, p.length / 2 / r.rate)) got = [j, p, r.rate]; else console.log(`↻ ${j.id}: hız uygun değil`); }
    if (got) pieces.push(got); else failed++;
  }
  for (const [j, p, rate] of pieces) { writeFileSync(join(outDir, `${j.id}.wav`), wav(p, rate)); made++; const secs = p.length / 2 / rate; console.log('✓', j.id, model, `${secs.toFixed(1)} sn`, `${(j.text.length / secs).toFixed(1)} k/sn`); }
  await sleep(1200);
}
console.log(`Bitti: ${made} yeni, ${skipped} zaten vardı, ${failed} olmadı, ${jobs.length - made - skipped - failed} kaldı; ${calls} istek.`);
