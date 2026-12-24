import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const PROJECT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ASSETS_DIR = path.join(PROJECT_DIR, 'assets');
const HISTORY_PATH = path.join(PROJECT_DIR, 'episodes', 'history.json');

fs.mkdirSync(ASSETS_DIR, { recursive: true });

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
  throw new Error('GEMINI_API_KEY not found in environment or .env');
}

function slugify(str) {
  return String(str || 'howtobuild-episode')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48) || 'howtobuild-episode';
}

const VALID_MODELS = new Set([
  'foundation',
  'bridge',
  'tower',
  'tunnel',
  'rocket',
  'turbine',
  'dam',
  'ship',
  'cutaway',
  'compare'
]);

const VALID_ENVS = new Set(['ocean', 'sky', 'city', 'underground', 'space']);

async function callGemini(apiKey, prompt) {
  const models = ['gemini-3.8-flash', 'gemini-3.5-flash-lite'];
  let lastErr;
  for (const model of models) {
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.85,
            responseMimeType: 'application/json'
          }
        })
      });
      if (!res.ok) {
        const errText = await res.text();
        throw new Error(`${model} HTTP ${res.status}: ${errText.slice(0, 300)}`);
      }
      const data = await res.json();
      const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!text) throw new Error(`${model} returned empty content`);
      return JSON.parse(text);
    } catch (err) {
      lastErr = err;
      console.warn(`[generate-episode] ${model} failed: ${err.message}`);
    }
  }
  throw lastErr || new Error('All Gemini models failed');
}

async function main() {
  const apiKey = loadApiKey();
  const history = JSON.parse(fs.readFileSync(HISTORY_PATH, 'utf8'));
  const previousTopics = (history.episodes || []).map((e) => e.topic).join('\n- ');
  const manualTopic = (process.env.MANUAL_TOPIC || '').trim();

  const topicInstruction = manualTopic
    ? `TOPIK WAJIB HARI INI: "${manualTopic}".`
    : `Pilih SATU topik baru yang super menarik, bikin penasaran, dan berpotensi viral untuk channel YouTube Shorts edukasi animasi 3D engineering/konstruksi/mega-proyek (contoh: terowongan bawah laut, bendungan raksasa pembangkit listrik, turbin angin lepas pantai, kereta peluru Shinkansen/Maglev, pulau buatan di tengah laut, peluncuran roket reusable, stasiun luar angkasa, kabel internet bawah laut, kapal selam nuklir, jalan tol melayang di atas laut, dll). DILARANG mengulang topik yang sudah pernah dibuat:\n- ${previousTopics}`;

  const prompt = `Kamu adalah sutradara & penulis naskah YouTube Shorts untuk channel "Howtobuild" (@howtobuildd) berbahasa Indonesia.
${topicInstruction}

Buat 1 episode video Shorts vertikal (durasi target 40-55 detik) dalam format JSON murni dengan skema berikut:
{
  "topic": "Nama topik singkat dalam bahasa Indonesia",
  "slug": "slug-singkat-huruf-kecil-tanpa-spasi",
  "youtubeTitle": "Judul YouTube Shorts bahasa Indonesia yang click-worthy dan bikin penasaran, maksimal 92 karakter, akhiri dengan emoji relevan dan #shorts",
  "youtubeDescription": "Deskripsi YouTube SEO bahasa Indonesia: 1 paragraf hook singkat, 1 paragraf ringkasan proses engineeringnya, 1 baris ajakan komentar & subscribe Howtobuild, lalu 6 hashtag relevan termasuk #Shorts #HowToBuild #Engineering #Animasi3D",
  "tags": ["8 sampai 12 tag SEO bahasa Indonesia & Inggris tanpa tanda #"],
  "theme": {
    "bgHex": "#EDE4D3 atau warna latar terang/editorial lembut yang serasi",
    "accentHex": "#2563EB atau warna aksen kontras",
    "secondaryHex": "#F97316 atau warna aksen kedua",
    "envType": "pilih satu: ocean | sky | city | underground | space"
  },
  "acts": [
    {
      "id": "01_hook",
      "kicker": "LABEL PENDEK 2-4 KATA HURUF BESAR",
      "titleParts": [
        { "text": "Teks biasa " },
        { "text": "kata sorotan", "highlight": true }
      ],
      "narration": "Narasi santai, seru, mudah dipahami dalam bahasa Indonesia (16-26 kata per act, kalimat pendek dan punchy).",
      "pauseAfter": 0.25,
      "highlightWords": ["3-5 kata kunci dari narration"],
      "wordEmojis": { "kata": "🚀" },
      "visualModel": "pilih satu: foundation | bridge | tower | tunnel | rocket | turbine | dam | ship | cutaway | compare",
      "statValue": "Angka fakta menarik singkat misal 50 km atau 300 km/j",
      "statLabel": "Label singkat 2-3 kata",
      "accentNote": "Catatan diagram singkat 3-5 kata"
    }
  ]
}

ATURAN WAJIB:
- Buat tepat 7 acts:
  1. Hook mengejutkan/pertanyaan besar
  2. Tantangan teknik utama #1
  3. Solusi engineering langkah #1
  4. Tantangan/solusi langkah #2
  5. Rahasia struktur/sistem di dalamnya (cutaway)
  6. Skala/fakta mencengangkan (compare)
  7. Outro cepat + pertanyaan pemancing komentar ("Habis ini mau kita bedah cara bikin apa lagi?")
- Semua teks dalam bahasa Indonesia yang natural dan seru (tidak kaku).
- Pastikan JSON valid 100%.`;

  console.log('[generate-episode] Generating daily episode with Gemini...');
  const episode = await callGemini(apiKey, prompt);

  if (!Array.isArray(episode.acts) || episode.acts.length < 4) {
    throw new Error('Gemini returned invalid acts array');
  }

  const today = new Date().toISOString().slice(0, 10);
  const cleanSlug = slugify(episode.slug || episode.topic);

  episode.slug = cleanSlug;
  episode.date = today;
  episode.theme = {
    bgHex: episode.theme?.bgHex || '#EDE4D3',
    accentHex: episode.theme?.accentHex || '#2563EB',
    secondaryHex: episode.theme?.secondaryHex || '#EA580C',
    envType: VALID_ENVS.has(episode.theme?.envType) ? episode.theme.envType : 'city'
  };

  episode.acts = episode.acts.map((act, idx) => ({
    id: act.id || `${String(idx + 1).padStart(2, '0')}_act`,
    kicker: String(act.kicker || 'HOW TO BUILD').toUpperCase().slice(0, 32),
    titleParts: Array.isArray(act.titleParts) && act.titleParts.length > 0
      ? act.titleParts
      : [{ text: episode.topic, highlight: true }],
    narration: String(act.narration || '').trim(),
    pauseAfter: typeof act.pauseAfter === 'number' ? act.pauseAfter : (idx === episode.acts.length - 1 ? 0.9 : 0.25),
    highlightWords: Array.isArray(act.highlightWords) ? act.highlightWords : [],
    wordEmojis: act.wordEmojis && typeof act.wordEmojis === 'object' ? act.wordEmojis : {},
    visualModel: VALID_MODELS.has(act.visualModel) ? act.visualModel : 'cutaway',
    statValue: String(act.statValue || '').slice(0, 18),
    statLabel: String(act.statLabel || '').slice(0, 28),
    accentNote: String(act.accentNote || '').slice(0, 36)
  }));

  fs.writeFileSync(path.join(ASSETS_DIR, 'episode.json'), JSON.stringify(episode, null, 2));

  history.episodes = history.episodes || [];
  history.episodes.push({
    date: today,
    slug: cleanSlug,
    topic: episode.topic,
    title: episode.youtubeTitle
  });
  fs.writeFileSync(HISTORY_PATH, JSON.stringify(history, null, 2) + '\n');

  console.log(`[generate-episode] Ready: "${episode.topic}" (${episode.acts.length} acts) -> ${cleanSlug}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
