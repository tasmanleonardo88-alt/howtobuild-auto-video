import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import ffmpegPath from 'ffmpeg-static';
import { MsEdgeTTS, OUTPUT_FORMAT } from 'msedge-tts';

const PROJECT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ASSETS_DIR = path.join(PROJECT_DIR, 'assets');
const CLIPS_DIR = path.join(ASSETS_DIR, 'clips');
fs.mkdirSync(CLIPS_DIR, { recursive: true });

function loadApiKey() {
  if (process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim()) {
    return process.env.GEMINI_API_KEY.trim();
  }
  const envPath = path.join(PROJECT_DIR, '.env');
  if (fs.existsSync(envPath)) {
    const raw = fs.readFileSync(envPath, 'utf8');
    const m = raw.match(/^\s*GEMINI_API_KEY\s*=\s*(\S+)\s*$/m);
    if (m) return m[1].trim();
  }
  return '';
}

function probeDuration(filePath) {
  try {
    execFileSync(ffmpegPath, ['-i', filePath], { stdio: ['ignore', 'pipe', 'pipe'] });
  } catch (err) {
    const stderr = (err.stderr || '').toString('utf8');
    const m = stderr.match(/Duration:\s*(\d+):(\d+):(\d+(?:\.\d+)?)/);
    if (m) {
      return Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]);
    }
  }
  throw new Error(`Could not probe duration for ${filePath}`);
}

function makeSilence(sec, outFile) {
  execFileSync(
    ffmpegPath,
    [
      '-y',
      '-f', 'lavfi',
      '-i', 'anullsrc=r=48000:cl=stereo',
      '-t', Math.max(0.05, sec).toFixed(4),
      '-c:a', 'pcm_s16le',
      outFile
    ],
    { stdio: 'ignore' }
  );
}

function pcmToWav(pcmBuf, sampleRate, outPath) {
  const numChannels = 1;
  const bitsPerSample = 16;
  const byteRate = sampleRate * numChannels * (bitsPerSample / 8);
  const blockAlign = numChannels * (bitsPerSample / 8);
  const header = Buffer.alloc(44);
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + pcmBuf.length, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(numChannels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitsPerSample, 34);
  header.write('data', 36);
  header.writeUInt32LE(pcmBuf.length, 40);
  fs.writeFileSync(outPath, Buffer.concat([header, pcmBuf]));
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function synthGeminiTTS(apiKey, text, wavOut) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-tts:generateContent?key=${encodeURIComponent(apiKey)}`;
  let lastErr;
  for (let attempt = 1; attempt <= 4; attempt++) {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: `Bacakan narasi edukasi YouTube Shorts bahasa Indonesia ini dengan gaya ceria, antusias, jelas, dan bertempo cepat alami:\n${text}`
              }
            ]
          }
        ],
        generationConfig: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: 'Puck' }
            }
          }
        }
      })
    });
    if (res.status === 429 || res.status === 503) {
      const errText = await res.text();
      lastErr = new Error(`Gemini TTS HTTP ${res.status}: ${errText.slice(0, 200)}`);
      const waitMs = res.status === 429 ? 25000 : 8000;
      console.log(`[generate-audio] Gemini TTS HTTP ${res.status} (attempt ${attempt}/4), waiting ${waitMs / 1000}s...`);
      await sleep(waitMs);
      continue;
    }
    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`Gemini TTS HTTP ${res.status}: ${errText.slice(0, 200)}`);
    }
    const data = await res.json();
    const inline = data?.candidates?.[0]?.content?.parts?.[0]?.inlineData;
    if (!inline?.data) throw new Error('Gemini TTS returned no inline audio');
    const rawPcm = Buffer.from(inline.data, 'base64');
    const rawWav = wavOut.replace(/\.wav$/, '.raw.wav');
    pcmToWav(rawPcm, 24000, rawWav);
    execFileSync(
      ffmpegPath,
      [
        '-y',
        '-i', rawWav,
        '-af', 'silenceremove=start_periods=1:start_silence=0.05:start_threshold=-45dB,aresample=48000',
        '-ac', '2',
        '-c:a', 'pcm_s16le',
        wavOut
      ],
      { stdio: 'ignore' }
    );
    fs.unlinkSync(rawWav);
    return;
  }
  throw lastErr || new Error('Gemini TTS failed after retries');
}

async function synthEdgeTTS(text, wavOut) {
  const tts = new MsEdgeTTS();
  await tts.setMetadata('id-ID-ArdiNeural', OUTPUT_FORMAT.AUDIO_24KHZ_96KBITRATE_MONO_MP3);
  const mp3Tmp = wavOut.replace(/\.wav$/, '.mp3');
  const { audioStream } = tts.toStream(text);
  await new Promise((resolve, reject) => {
    const ws = fs.createWriteStream(mp3Tmp);
    audioStream.pipe(ws);
    ws.on('finish', resolve);
    ws.on('error', reject);
    audioStream.on('error', reject);
  });
  execFileSync(
    ffmpegPath,
    [
      '-y',
      '-i', mp3Tmp,
      '-af', 'silenceremove=start_periods=1:start_silence=0.05:start_threshold=-45dB,aresample=48000',
      '-ac', '2',
      '-c:a', 'pcm_s16le',
      wavOut
    ],
    { stdio: 'ignore' }
  );
  fs.unlinkSync(mp3Tmp);
}

function normalizeWord(w) {
  return w.toLowerCase().replace(/[^a-z0-9]/g, '');
}

function alignWords(text, clipDuration, globalOffset) {
  const tokens = text.split(/\s+/).filter(Boolean);
  const weights = tokens.map((tok) => {
    const clean = normalizeWord(tok);
    const vowels = (clean.match(/[aiueo]+/g) || []).length;
    const syllables = Math.max(1, vowels);
    const commaPause = /[,;:]$/.test(tok) ? 1.15 : 0;
    const endPause = /[.!?]$/.test(tok) ? 1.7 : 0;
    return syllables + 0.35 + commaPause + endPause;
  });
  const leadPad = Math.min(0.07, clipDuration * 0.03);
  const tailPad = Math.min(0.1, clipDuration * 0.04);
  const usable = Math.max(0.25, clipDuration - leadPad - tailPad);
  const totalW = weights.reduce((a, b) => a + b, 0) || 1;

  const words = [];
  let cursor = leadPad;
  for (let i = 0; i < tokens.length; i++) {
    const dur = (weights[i] / totalW) * usable;
    words.push({
      text: tokens[i],
      start: Number((globalOffset + cursor).toFixed(3)),
      end: Number((globalOffset + cursor + dur * 0.92).toFixed(3))
    });
    cursor += dur;
  }
  return words;
}

function buildCaptionChunks(words, act) {
  const highlightSet = new Set((act.highlightWords || []).map(normalizeWord));
  const emojiMap = new Map(
    Object.entries(act.wordEmojis || {}).map(([k, v]) => [normalizeWord(k), v])
  );
  const chunks = [];
  let cur = [];

  const flush = () => {
    if (!cur.length) return;
    chunks.push({
      start: cur[0].start,
      end: cur[cur.length - 1].end,
      words: cur.map((w) => {
        const norm = normalizeWord(w.text);
        return {
          text: w.text,
          start: w.start,
          end: w.end,
          highlight: highlightSet.has(norm),
          emoji: emojiMap.get(norm) || null
        };
      })
    });
    cur = [];
  };

  for (const w of words) {
    cur.push(w);
    const chars = cur.reduce((s, x) => s + x.text.length + 1, 0);
    if (cur.length >= 4 || chars >= 24 || /[.!?]$/.test(w.text)) {
      flush();
    }
  }
  flush();
  return chunks;
}

function writeStereoWav(samplesL, samplesR, sampleRate, outPath) {
  const len = samplesL.length;
  const dataSize = len * 4;
  const buf = Buffer.alloc(44 + dataSize);
  buf.write('RIFF', 0);
  buf.writeUInt32LE(36 + dataSize, 4);
  buf.write('WAVE', 8);
  buf.write('fmt ', 12);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(2, 22);
  buf.writeUInt32LE(sampleRate, 24);
  buf.writeUInt32LE(sampleRate * 4, 28);
  buf.writeUInt16LE(4, 32);
  buf.writeUInt16LE(16, 34);
  buf.write('data', 36);
  buf.writeUInt32LE(dataSize, 40);

  for (let i = 0; i < len; i++) {
    const l = Math.max(-1, Math.min(1, samplesL[i]));
    const r = Math.max(-1, Math.min(1, samplesR[i]));
    buf.writeInt16LE(Math.round(l * 32767), 44 + i * 4);
    buf.writeInt16LE(Math.round(r * 32767), 44 + i * 4 + 2);
  }
  fs.writeFileSync(outPath, buf);
}

function synthesizeBgm(totalDuration, outPath) {
  const sr = 48000;
  const totalSamples = Math.ceil(totalDuration * sr);
  const L = new Float32Array(totalSamples);
  const R = new Float32Array(totalSamples);
  const chords = [
    [261.63, 329.63, 392.0, 493.88],
    [220.0, 261.63, 329.63, 392.0],
    [174.61, 220.0, 261.63, 329.63],
    [196.0, 246.94, 293.66, 392.0]
  ];
  const barDur = 3.2;

  for (let i = 0; i < totalSamples; i++) {
    const t = i / sr;
    const barIdx = Math.floor(t / barDur) % chords.length;
    const barT = t % barDur;
    const chord = chords[barIdx];
    const env = Math.sin(Math.min(1, barT / 0.35) * Math.PI * 0.5) * (0.78 + 0.22 * Math.cos((barT / barDur) * Math.PI));

    let padL = 0;
    let padR = 0;
    for (let n = 0; n < chord.length; n++) {
      const f = chord[n];
      padL += Math.sin(2 * Math.PI * f * t) * 0.08;
      padR += Math.sin(2 * Math.PI * (f * 1.002) * t) * 0.08;
    }

    const beatT = t % 0.4;
    const pulse = Math.exp(-beatT * 11) * Math.sin(2 * Math.PI * (chord[0] * 0.5) * t) * 0.14;
    const fadeIn = Math.min(1, t / 0.8);
    const fadeOut = Math.min(1, Math.max(0, (totalDuration - t) / 1.2));
    const gain = fadeIn * fadeOut;

    L[i] = (padL * env + pulse) * gain;
    R[i] = (padR * env + pulse) * gain;
  }
  writeStereoWav(L, R, sr, outPath);
}

function synthesizeSfx(actStarts, totalDuration, outPath) {
  const sr = 48000;
  const totalSamples = Math.ceil(totalDuration * sr);
  const L = new Float32Array(totalSamples);
  const R = new Float32Array(totalSamples);

  for (const startSec of actStarts) {
    if (startSec <= 0.05) continue;
    const startIdx = Math.floor(startSec * sr);
    const durSamples = Math.floor(0.24 * sr);
    for (let k = 0; k < durSamples && startIdx + k < totalSamples; k++) {
      const u = k / durSamples;
      const env = Math.sin(u * Math.PI) * Math.exp(-u * 4.5);
      const freq = 320 + u * 520;
      const val = Math.sin(2 * Math.PI * freq * (k / sr)) * env * 0.22;
      L[startIdx + k] += val;
      R[startIdx + k] += val;
    }
  }
  writeStereoWav(L, R, sr, outPath);
}

async function main() {
  const episode = JSON.parse(fs.readFileSync(path.join(ASSETS_DIR, 'episode.json'), 'utf8'));
  const apiKey = loadApiKey();
  const useGemini = Boolean(apiKey) && process.env.FORCE_EDGE_TTS !== '1';

  const concatEntries = [];
  const timelineActs = [];
  const allCaptions = [];
  let cursor = 0;

  for (let i = 0; i < episode.acts.length; i++) {
    const act = episode.acts[i];
    const wavPath = path.join(CLIPS_DIR, `${act.id}.wav`);
    console.log(`[generate-audio] Act ${i + 1}/${episode.acts.length}: ${act.id}`);

    let synthesized = false;
    if (useGemini) {
      try {
        await synthGeminiTTS(apiKey, act.narration, wavPath);
        synthesized = true;
      } catch (err) {
        console.warn(`[generate-audio] Gemini TTS fallback to EdgeTTS for ${act.id}: ${err.message}`);
      }
    }
    if (!synthesized) {
      await synthEdgeTTS(act.narration, wavPath);
    }

    const speechDur = probeDuration(wavPath);
    const pauseDur = Math.max(0.15, Number(act.pauseAfter || 0.25));
    const pausePath = path.join(CLIPS_DIR, `${act.id}_pause.wav`);
    makeSilence(pauseDur, pausePath);

    const words = alignWords(act.narration, speechDur, cursor);
    const chunks = buildCaptionChunks(words, act);
    allCaptions.push(...chunks);

    const actStart = cursor;
    const actEnd = cursor + speechDur + pauseDur;
    timelineActs.push({
      ...act,
      start: Number(actStart.toFixed(3)),
      end: Number(actEnd.toFixed(3)),
      speechEnd: Number((cursor + speechDur).toFixed(3))
    });

    concatEntries.push(wavPath, pausePath);
    cursor = actEnd;
  }

  const listPath = path.join(CLIPS_DIR, 'concat.txt');
  fs.writeFileSync(
    listPath,
    concatEntries.map((p) => `file '${p.replace(/'/g, "'\\''")}'`).join('\n')
  );

  const narrationPath = path.join(ASSETS_DIR, 'narration.wav');
  execFileSync(
    ffmpegPath,
    ['-y', '-f', 'concat', '-safe', '0', '-i', listPath, '-ar', '48000', '-ac', '2', '-c:a', 'pcm_s16le', narrationPath],
    { stdio: 'ignore' }
  );

  const totalDuration = probeDuration(narrationPath);
  const fps = 30;
  const totalFrames = Math.ceil(totalDuration * fps);

  synthesizeBgm(totalDuration, path.join(ASSETS_DIR, 'bgm.wav'));
  synthesizeSfx(
    timelineActs.map((a) => a.start),
    totalDuration,
    path.join(ASSETS_DIR, 'sfx.wav')
  );

  const timeline = {
    fps,
    totalDuration: Number(totalDuration.toFixed(3)),
    totalFrames,
    topic: episode.topic,
    slug: episode.slug,
    theme: episode.theme,
    acts: timelineActs,
    captions: allCaptions
  };

  fs.writeFileSync(path.join(ASSETS_DIR, 'timeline.json'), JSON.stringify(timeline, null, 2));
  console.log(`[generate-audio] Done: ${totalDuration.toFixed(2)}s (${totalFrames} frames @ ${fps}fps)`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
