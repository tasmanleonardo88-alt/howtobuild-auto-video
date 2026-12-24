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
  return '';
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

const FALLBACK_EPISODES = [
  {
    topic: 'Cara Membangun Terowongan Bawah Laut',
    slug: 'terowongan-bawah-laut',
    youtubeTitle: 'Gimana Cara Bangun Terowongan di Dasar Laut Tanpa Banjir?! 🌊🚇 #shorts',
    youtubeDescription:
      'Pernah kepikiran gimana caranya manusia menggali jalan tol dan jalur kereta di bawah jutaan ton air laut tanpa bocor? 🌊🚇\n\nDi video animasi 3D ini kita bedah proses rekayasa terowongan bawah laut: mulai dari survei dasar laut, mesin bor raksasa TBM, cincin beton pracetak kedap air, hingga sistem ventilasi dan pompa darurat!\n\nHabis ini mau kita bedah cara bikin mega-proyek apa lagi? Tulis di komentar & Subscribe Howtobuild! 👇\n\n#Shorts #TerowonganBawahLaut #Engineering #HowToBuild #Animasi3D #TeknikSipil',
    tags: [
      'terowongan bawah laut',
      'cara membangun terowongan',
      'mesin tbm',
      'howtobuild',
      'animasi 3d',
      'engineering',
      'teknik sipil',
      'fakta teknik',
      'mega proyek',
      'shorts'
    ],
    theme: {
      bgHex: '#E6EEF5',
      accentHex: '#0284C7',
      secondaryHex: '#EA580C',
      envType: 'ocean'
    },
    acts: [
      {
        id: '01_hook',
        kicker: 'MEGA PROYEK LAUT',
        titleParts: [{ text: 'Terowongan di ' }, { text: 'dasar laut', highlight: true }],
        narration: 'Gimana sih caranya manusia bangun terowongan raksasa tepat di bawah lautan, tanpa air lautnya jebol masuk ke dalam?',
        pauseAfter: 0.25,
        highlightWords: ['terowongan', 'lautan', 'jebol'],
        wordEmojis: { lautan: '🌊' },
        visualModel: 'tunnel',
        statValue: '50 km',
        statLabel: 'Panjang Terowongan',
        accentNote: 'Tekanan air ekstrem'
      },
      {
        id: '02_challenge',
        kicker: 'TANTANGAN UTAMA',
        titleParts: [{ text: 'Tekanan air ' }, { text: 'sangat brutal', highlight: true }],
        narration: 'Di kedalaman puluhan meter, tekanan air laut bisa menghancurkan beton biasa dalam sekejap kalau salah hitung sedikit saja!',
        pauseAfter: 0.25,
        highlightWords: ['tekanan', 'menghancurkan', 'beton'],
        wordEmojis: { menghancurkan: '💥' },
        visualModel: 'foundation',
        statValue: '10 Bar',
        statLabel: 'Tekanan Dasar Laut',
        accentNote: 'Survei batuan keras'
      },
      {
        id: '03_tbm',
        kicker: 'SENJATA RAHASIA',
        titleParts: [{ text: 'Mesin bor ' }, { text: 'raksasa TBM', highlight: true }],
        narration: 'Solusinya pakai mesin bor raksasa bernama TBM! Kepalanya penuh gigi baja keras yang menggerus batu perlahan di bawah dasar laut.',
        pauseAfter: 0.25,
        highlightWords: ['mesin', 'TBM', 'gigi', 'baja'],
        wordEmojis: { TBM: '⚙️' },
        visualModel: 'cutaway',
        statValue: '15 m',
        statLabel: 'Diameter Bor TBM',
        accentNote: 'Pabrik bergerak bawah tanah'
      },
      {
        id: '04_rings',
        kicker: 'ANTI BOCOR',
        titleParts: [{ text: 'Cincin beton ' }, { text: 'kedap air', highlight: true }],
        narration: 'Begitu tanah terkeruk, lengan robot di belakang bor langsung memasang segmen cincin beton tebal berlapis karet anti air!',
        pauseAfter: 0.25,
        highlightWords: ['robot', 'cincin', 'beton', 'anti'],
        wordEmojis: { robot: '🤖' },
        visualModel: 'tunnel',
        statValue: '100%',
        statLabel: 'Lapisan Kedap Air',
        accentNote: 'Segel karet bertekanan'
      },
      {
        id: '05_cutaway',
        kicker: 'SISTEM KEAMANAN',
        titleParts: [{ text: 'Jalur ganda & ' }, { text: 'pompa darurat', highlight: true }],
        narration: 'Di dalamnya biasanya dibuat dua terowongan utama plus satu jalur evakuasi di tengah, lengkap dengan kipas raksasa dan pompa air.',
        pauseAfter: 0.25,
        highlightWords: ['dua', 'evakuasi', 'kipas', 'pompa'],
        wordEmojis: { evakuasi: '🚨' },
        visualModel: 'cutaway',
        statValue: '3 Jalur',
        statLabel: 'Utama & Evakuasi',
        accentNote: 'Ventilasi & drainase aktif'
      },
      {
        id: '06_compare',
        kicker: 'FAKTA MENCENGANGKAN',
        titleParts: [{ text: 'Menghubungkan ' }, { text: 'dua negara', highlight: true }],
        narration: 'Salah satu contohnya Channel Tunnel yang menyambungkan Inggris dan Prancis sepanjang lima puluh kilometer di bawah Selat Inggris!',
        pauseAfter: 0.3,
        highlightWords: ['Channel', 'Inggris', 'Prancis', 'kilometer'],
        wordEmojis: { kilometer: '🚄' },
        visualModel: 'compare',
        statValue: '35 Menit',
        statLabel: 'Lintas Selat Inggris',
        accentNote: 'Kereta cepat 160 km/jam'
      },
      {
        id: '07_outro',
        kicker: 'HOWTOBUILD.ID',
        titleParts: [{ text: 'Keren banget ' }, { text: 'kan?!', highlight: true }],
        narration: 'Luar biasa banget kan rekayasa manusia? Habis ini mau kita bedah cara bikin mega-proyek apa lagi? Tulis di komentar ya!',
        pauseAfter: 0.9,
        highlightWords: ['rekayasa', 'mega-proyek', 'komentar'],
        wordEmojis: { komentar: '👇' },
        visualModel: 'tunnel',
        statValue: 'NEXT?',
        statLabel: 'Tulis di Komentar',
        accentNote: 'Subscribe Howtobuild!'
      }
    ]
  },
  {
    topic: 'Cara Membangun Turbin Angin Lepas Pantai',
    slug: 'turbin-angin-lepas-pantai',
    youtubeTitle: 'Gimana Cara Pasang Kincir Angin Raksasa di Tengah Laut?! 🌊⚡ #shorts',
    youtubeDescription:
      'Tingginya bisa melampaui gedung pencakar langit dan berdiri kokoh di tengah ombak ganas! Gimana cara membangun turbin angin lepas pantai? 🌊⚡\n\nDi video animasi 3D ini kita bahas proses pemasangannya: kapal jack-up berkaki raksasa, tiang monopile baja ke dasar laut, perakitan baling-baling sepanjang lapangan bola, sampai kabel listrik bawah laut!\n\nHabis ini mau kita bedah cara bikin apa lagi? Tulis di komentar & Subscribe Howtobuild! 👇\n\n#Shorts #TurbinAngin #EnergiTerbarukan #HowToBuild #Animasi3D #Engineering',
    tags: [
      'turbin angin lepas pantai',
      'offshore wind turbine',
      'energi terbarukan',
      'howtobuild',
      'animasi 3d',
      'engineering',
      'pembangkit listrik',
      'shorts'
    ],
    theme: {
      bgHex: '#EAF4F4',
      accentHex: '#0F766E',
      secondaryHex: '#F59E0B',
      envType: 'ocean'
    },
    acts: [
      {
        id: '01_hook',
        kicker: 'ENERGI RAKSASA',
        titleParts: [{ text: 'Kincir angin di ' }, { text: 'tengah laut', highlight: true }],
        narration: 'Kok bisa ya kincir angin setinggi gedung pencakar langit berdiri tegak di tengah laut yang ombaknya ganas?',
        pauseAfter: 0.25,
        highlightWords: ['kincir', 'gedung', 'laut', 'ombaknya'],
        wordEmojis: { laut: '🌊' },
        visualModel: 'turbine',
        statValue: '260 m',
        statLabel: 'Tinggi Total Turbin',
        accentNote: 'Angin laut lebih stabil'
      },
      {
        id: '02_ship',
        kicker: 'KAPAL KHUSUS',
        titleParts: [{ text: 'Kapal berkaki ' }, { text: 'jack-up', highlight: true }],
        narration: 'Pertama, datang kapal khusus berkaki baja raksasa. Kakinya diturunkan ke dasar laut lalu badan kapal terangkat biar tidak goyang ombak!',
        pauseAfter: 0.25,
        highlightWords: ['kapal', 'kaki', 'dasar', 'terangkat'],
        wordEmojis: { kapal: '🚢' },
        visualModel: 'ship',
        statValue: '4 Kaki',
        statLabel: 'Penyangga Dasar Laut',
        accentNote: 'Stabil di ombak tinggi'
      },
      {
        id: '03_foundation',
        kicker: 'FONDASI BAJA',
        titleParts: [{ text: 'Pipa monopile ' }, { text: 'super dalam', highlight: true }],
        narration: 'Lalu palu hidrolik raksasa menancapkan pipa baja monopile sedalam puluhan meter ke dasar laut sebagai fondasi utamanya.',
        pauseAfter: 0.25,
        highlightWords: ['palu', 'pipa', 'monopile', 'fondasi'],
        wordEmojis: { palu: '🔨' },
        visualModel: 'foundation',
        statValue: '1.500 Ton',
        statLabel: 'Berat Fondasi Baja',
        accentNote: 'Tertancap ke batuan laut'
      },
      {
        id: '04_tower',
        kicker: 'PERAKITAN MENARA',
        titleParts: [{ text: 'Menara dirakit ' }, { text: 'per segmen', highlight: true }],
        narration: 'Setelah fondasi kuat, crane raksasa mengangkat potongan menara baja satu per satu dan membautnya hingga menjulang ratusan meter.',
        pauseAfter: 0.25,
        highlightWords: ['crane', 'menara', 'baja', 'ratusan'],
        wordEmojis: { menara: '🏗️' },
        visualModel: 'tower',
        statValue: '150 m',
        statLabel: 'Tinggi Tiang Menara',
        accentNote: 'Dirakit modular di laut'
      },
      {
        id: '05_blades',
        kicker: 'BALING-BALING RAKSASA',
        titleParts: [{ text: 'Bilah sepanjang ' }, { text: 'lapangan bola', highlight: true }],
        narration: 'Tiga bilah baling-baling dari serat karbon ringan dipasang di puncaknya. Panjang satu bilahnya saja bisa lebih dari seratus meter!',
        pauseAfter: 0.25,
        highlightWords: ['tiga', 'karbon', 'seratus', 'meter'],
        wordEmojis: { seratus: '💨' },
        visualModel: 'turbine',
        statValue: '108 m',
        statLabel: 'Panjang 1 Bilah',
        accentNote: 'Material komposit ringan'
      },
      {
        id: '06_compare',
        kicker: 'DAYA LISTRIK',
        titleParts: [{ text: 'Satu putaran ' }, { text: 'untuk seharian', highlight: true }],
        narration: 'Satu kali putaran penuh turbin modern ini bisa menghasilkan listrik cukup untuk satu rumah selama dua hari, lalu dikirim lewat kabel bawah laut!',
        pauseAfter: 0.3,
        highlightWords: ['putaran', 'listrik', 'dua', 'kabel'],
        wordEmojis: { listrik: '⚡' },
        visualModel: 'compare',
        statValue: '15 MW',
        statLabel: 'Kapasitas 1 Turbin',
        accentNote: 'Kabel listrik bawah laut'
      },
      {
        id: '07_outro',
        kicker: 'HOWTOBUILD.ID',
        titleParts: [{ text: 'Next kita bedah ' }, { text: 'apa lagi?', highlight: true }],
        narration: 'Keren banget kan teknologi energi bersih ini? Habis ini mau kita bedah cara bikin mega-proyek apa lagi? Tulis di komentar!',
        pauseAfter: 0.9,
        highlightWords: ['teknologi', 'mega-proyek', 'komentar'],
        wordEmojis: { komentar: '👇' },
        visualModel: 'turbine',
        statValue: 'NEXT?',
        statLabel: 'Tulis di Komentar',
        accentNote: 'Subscribe Howtobuild!'
      }
    ]
  },
  {
    topic: 'Cara Membangun Bendungan Raksasa PLTA',
    slug: 'bendungan-raksasa-plta',
    youtubeTitle: 'Gimana Cara Bangun Bendungan Raksasa Tanpa Hanyut Diterjang Sungai?! 🌊⚡ #shorts',
    youtubeDescription:
      'Bagaimana insinyur membendung sungai deras untuk membangun bendungan beton raksasa pembangkit listrik? 🌊⚡\n\nDi video animasi 3D ini kita bahas tahap demi tahapnya: pengalihan aliran sungai lewat terowongan, pengeringan dasar sungai dengan cofferdam, pengecoran beton berpendingin pipa air, hingga turbin listrik raksasa!\n\nHabis ini mau kita bedah cara bikin apa lagi? Tulis di komentar & Subscribe Howtobuild! 👇\n\n#Shorts #Bendungan #PLTA #HowToBuild #Animasi3D #TeknikSipil #Engineering',
    tags: [
      'bendungan raksasa',
      'cara membangun bendungan',
      'plta',
      'howtobuild',
      'animasi 3d',
      'teknik sipil',
      'engineering',
      'shorts'
    ],
    theme: {
      bgHex: '#EDE4D3',
      accentHex: '#1D4ED8',
      secondaryHex: '#D97706',
      envType: 'city'
    },
    acts: [
      {
        id: '01_hook',
        kicker: 'TEKNIK SIPIL EKSTREM',
        titleParts: [{ text: 'Membendung ' }, { text: 'sungai raksasa', highlight: true }],
        narration: 'Pernah mikir nggak, gimana cara tukang ngecor bendungan raksasa kalau air sungainya terus mengalir super deras?',
        pauseAfter: 0.25,
        highlightWords: ['ngecor', 'bendungan', 'sungainya', 'deras'],
        wordEmojis: { deras: '🌊' },
        visualModel: 'dam',
        statValue: '200+ m',
        statLabel: 'Tinggi Dinding Beton',
        accentNote: 'Menahan miliaran m3 air'
      },
      {
        id: '02_divert',
        kicker: 'LANGKAH PERTAMA',
        titleParts: [{ text: 'Alihkan aliran ' }, { text: 'lewat terowongan', highlight: true }],
        narration: 'Jawabannya: sungainya dibelokkan dulu! Insinyur menggali terowongan raksasa menembus tebing batu di samping sungai.',
        pauseAfter: 0.25,
        highlightWords: ['dibelokkan', 'terowongan', 'tebing', 'batu'],
        wordEmojis: { terowongan: '🚇' },
        visualModel: 'tunnel',
        statValue: 'Bypass',
        statLabel: 'Terowongan Pengelak',
        accentNote: 'Sungai dialihkan sementara'
      },
      {
        id: '03_cofferdam',
        kicker: 'PENGERINGAN DASAR',
        titleParts: [{ text: 'Tanggul sementara ' }, { text: 'cofferdam', highlight: true }],
        narration: 'Setelah air mengalir lewat terowongan, dibangun tanggul sementara lalu air di area proyek dipompa habis sampai dasar sungainya kering!',
        pauseAfter: 0.25,
        highlightWords: ['tanggul', 'dipompa', 'dasar', 'kering'],
        wordEmojis: { kering: '🏜️' },
        visualModel: 'foundation',
        statValue: '100%',
        statLabel: 'Area Proyek Kering',
        accentNote: 'Pembersihan batuan dasar'
      },
      {
        id: '04_concrete',
        kicker: 'PENGECORAN BETON',
        titleParts: [{ text: 'Beton didinginkan ' }, { text: 'pipa air es', highlight: true }],
        narration: 'Beton dicor blok demi blok. Karena beton tebal menghasilkan panas ekstrem saat mengeras, di dalamnya ditanam pipa air dingin biar tidak retak!',
        pauseAfter: 0.25,
        highlightWords: ['beton', 'panas', 'pipa', 'retak'],
        wordEmojis: { pipa: '❄️' },
        visualModel: 'dam',
        statValue: '27 Juta m3',
        statLabel: 'Volume Beton Raksasa',
        accentNote: 'Pipa pendingin internal'
      },
      {
        id: '05_turbine',
        kicker: 'PEMBANGKIT LISTRIK',
        titleParts: [{ text: 'Air memutar ' }, { text: 'turbin raksasa', highlight: true }],
        narration: 'Saat bendungan selesai, air dialirkan lewat pipa pesat bertekanan tinggi untuk memutar turbin raksasa yang menghasilkan listrik!',
        pauseAfter: 0.25,
        highlightWords: ['air', 'turbin', 'listrik'],
        wordEmojis: { listrik: '⚡' },
        visualModel: 'cutaway',
        statValue: '22.5 GW',
        statLabel: 'Daya Listrik Maksimal',
        accentNote: 'Energi air berkelanjutan'
      },
      {
        id: '06_compare',
        kicker: 'SKALA LUAR BIASA',
        titleParts: [{ text: 'Bisa menerangi ' }, { text: 'jutaan rumah', highlight: true }],
        narration: 'Satu bendungan raksasa modern mampu memasok listrik untuk puluhan juta penduduk sekaligus mencegah banjir di hilir sungai!',
        pauseAfter: 0.3,
        highlightWords: ['puluhan', 'juta', 'banjir'],
        wordEmojis: { banjir: '🛡️' },
        visualModel: 'compare',
        statValue: 'Jutaan',
        statLabel: 'Rumah Terpasok Listrik',
        accentNote: 'Pengendali banjir utama'
      },
      {
        id: '07_outro',
        kicker: 'HOWTOBUILD.ID',
        titleParts: [{ text: 'Habis ini bikin ' }, { text: 'apa lagi?', highlight: true }],
        narration: 'Jenius banget kan cara manusia menaklukkan alam? Habis ini mau kita bedah cara bikin apa lagi? Tulis di komentar ya!',
        pauseAfter: 0.9,
        highlightWords: ['jenius', 'alam', 'komentar'],
        wordEmojis: { komentar: '👇' },
        visualModel: 'dam',
        statValue: 'NEXT?',
        statLabel: 'Tulis di Komentar',
        accentNote: 'Subscribe Howtobuild!'
      }
    ]
  }
];

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function callGemini(apiKey, prompt) {
  const models = ['gemini-3.8-flash', 'gemini-3.5-flash-lite'];
  const retryDelays = [4000, 8000];
  let lastErr;

  for (let round = 0; round <= retryDelays.length; round++) {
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
          throw new Error(`${model} HTTP ${res.status}: ${errText.slice(0, 260)}`);
        }
        const data = await res.json();
        const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (!text) throw new Error(`${model} returned empty content`);
        return JSON.parse(text);
      } catch (err) {
        lastErr = err;
        console.warn(`[generate-episode] round ${round + 1} ${model} failed: ${err.message}`);
      }
    }
    if (round < retryDelays.length) {
      console.log(`[generate-episode] Waiting ${retryDelays[round] / 1000}s before retry...`);
      await sleep(retryDelays[round]);
    }
  }
  throw lastErr || new Error('All Gemini models failed');
}

function pickFallbackEpisode(history) {
  const usedSlugs = new Set((history.episodes || []).map((e) => e.slug || slugify(e.topic)));
  const unused = FALLBACK_EPISODES.find((ep) => !usedSlugs.has(ep.slug));
  return unused || FALLBACK_EPISODES[(history.episodes || []).length % FALLBACK_EPISODES.length];
}

async function main() {
  const apiKey = loadApiKey();
  const history = JSON.parse(fs.readFileSync(HISTORY_PATH, 'utf8'));
  const previousTopics = (history.episodes || []).map((e) => e.topic).join('\n- ');
  const manualTopic = (process.env.MANUAL_TOPIC || '').trim();

  const topicInstruction = manualTopic
    ? `TOPIK WAJIB HARI INI: "${manualTopic}".`
    : `Pilih SATU topik baru yang super menarik, bikin penasaran, dan berpotensi viral untuk channel YouTube Shorts edukasi animasi 3D engineering/konstruksi/mega-proyek. DILARANG mengulang topik yang sudah pernah dibuat:\n- ${previousTopics}`;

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
- Buat tepat 7 acts: Hook, Tantangan utama, Solusi langkah 1, Solusi langkah 2, Rahasia cutaway, Fakta/skala compare, Outro ajakan komentar.
- Semua teks bahasa Indonesia natural & seru. JSON valid 100%.`;

  let episode;
  if (apiKey) {
    try {
      console.log('[generate-episode] Generating daily episode with Gemini...');
      episode = await callGemini(apiKey, prompt);
    } catch (err) {
      console.warn(`[generate-episode] Gemini unavailable (${err.message}), using curated fallback episode.`);
      episode = pickFallbackEpisode(history);
    }
  } else {
    console.warn('[generate-episode] No GEMINI_API_KEY, using curated fallback episode.');
    episode = pickFallbackEpisode(history);
  }

  if (!Array.isArray(episode.acts) || episode.acts.length < 4) {
    episode = pickFallbackEpisode(history);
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
