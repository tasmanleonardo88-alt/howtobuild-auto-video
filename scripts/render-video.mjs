import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn, execFileSync } from 'node:child_process';
import ffmpegPath from 'ffmpeg-static';
import puppeteer from 'puppeteer-core';

const PROJECT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ASSETS_DIR = path.join(PROJECT_DIR, 'assets');
const DIST_DIR = path.join(PROJECT_DIR, 'dist');
fs.mkdirSync(DIST_DIR, { recursive: true });

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml'
};

function startStaticServer(rootDir) {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const cleanUrl = (req.url || '/').split('?')[0];
      const rel = cleanUrl === '/' ? 'scene/index.html' : cleanUrl.replace(/^\/+/, '');
      const fullPath = path.join(rootDir, rel);
      if (!fullPath.startsWith(rootDir) || !fs.existsSync(fullPath) || fs.statSync(fullPath).isDirectory()) {
        res.writeHead(404);
        res.end('Not found');
        return;
      }
      const ext = path.extname(fullPath).toLowerCase();
      res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
      fs.createReadStream(fullPath).pipe(res);
    });
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      resolve({ server, url: `http://127.0.0.1:${port}` });
    });
  });
}

function findChrome() {
  const candidates = [
    process.env.CHROME_PATH,
    '/usr/bin/google-chrome',
    '/usr/bin/google-chrome-stable',
    '/usr/bin/chromium-browser',
    '/usr/bin/chromium',
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'
  ].filter(Boolean);

  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  throw new Error('No Chrome/Chromium/Edge browser found.');
}

function mixAudioMaster() {
  const voicePath = path.join(ASSETS_DIR, 'narration.wav');
  const bgmPath = path.join(ASSETS_DIR, 'bgm.wav');
  const sfxPath = path.join(ASSETS_DIR, 'sfx.wav');
  const masterPath = path.join(ASSETS_DIR, 'master_audio.wav');

  console.log('[render-video] Mixing master audio...');
  execFileSync(
    ffmpegPath,
    [
      '-y',
      '-i', voicePath,
      '-i', bgmPath,
      '-i', sfxPath,
      '-filter_complex',
      [
        '[0:a]volume=1.18,asplit=2[voice_main][voice_sc]',
        '[1:a]volume=0.22[bgm_lvl]',
        '[bgm_lvl][voice_sc]sidechaincompress=threshold=0.03:ratio=4.5:attack=18:release=260[bgm_ducked]',
        '[2:a]volume=0.55[sfx_lvl]',
        '[voice_main][bgm_ducked][sfx_lvl]amix=inputs=3:duration=first:dropout_transition=2:normalize=0,alimiter=limit=0.95[mix]'
      ].join(';'),
      '-map', '[mix]',
      '-ar', '48000',
      '-ac', '2',
      '-c:a', 'pcm_s16le',
      masterPath
    ],
    { stdio: 'inherit' }
  );
  return masterPath;
}

async function main() {
  const episode = JSON.parse(fs.readFileSync(path.join(ASSETS_DIR, 'episode.json'), 'utf8'));
  const timeline = JSON.parse(fs.readFileSync(path.join(ASSETS_DIR, 'timeline.json'), 'utf8'));
  const fps = timeline.fps || 30;
  const totalFrames = timeline.totalFrames;

  const fileName = `${episode.slug}_shorts.mp4`;
  const outputVideo = path.join(DIST_DIR, fileName);

  const masterAudioPath = mixAudioMaster();
  const { server, url } = await startStaticServer(PROJECT_DIR);

  const isLinux = process.platform === 'linux';
  const chromeArgs = [
    '--no-sandbox',
    '--disable-setuid-sandbox',
    '--disable-dev-shm-usage',
    '--enable-webgl',
    '--ignore-gpu-blocklist',
    '--window-size=1080,1920'
  ];
  if (isLinux) {
    chromeArgs.push('--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader');
  } else {
    chromeArgs.push('--use-gl=angle');
  }

  const browser = await puppeteer.launch({
    executablePath: findChrome(),
    headless: 'new',
    args: chromeArgs
  });

  const ff = spawn(
    ffmpegPath,
    [
      '-y',
      '-f', 'image2pipe',
      '-vcodec', 'mjpeg',
      '-r', String(fps),
      '-i', 'pipe:0',
      '-i', masterAudioPath,
      '-c:v', 'libx264',
      '-preset', 'fast',
      '-crf', '20',
      '-pix_fmt', 'yuv420p',
      '-c:a', 'aac',
      '-b:a', '192k',
      '-ar', '48000',
      '-movflags', '+faststart',
      '-shortest',
      outputVideo
    ],
    { stdio: ['pipe', 'inherit', 'inherit'] }
  );

  const ffDone = new Promise((resolve, reject) => {
    ff.on('error', reject);
    ff.on('close', (code) => {
      if (code === 0) resolve();
      else reject(new Error(`FFmpeg exited with code ${code}`));
    });
  });

  const t0 = Date.now();
  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 1080, height: 1920, deviceScaleFactor: 1 });
    page.on('pageerror', (err) => console.error('[pageerror]', err.message));

    await page.goto(`${url}/scene/index.html`, { waitUntil: 'networkidle0' });
    await page.waitForFunction(() => window.__READY__ === true, { timeout: 25000 });

    console.log(`[render-video] Rendering ${totalFrames} frames (${timeline.totalDuration.toFixed(2)}s @ ${fps}fps)...`);

    for (let f = 0; f < totalFrames; f++) {
      const timeSec = f / fps;
      await page.evaluate((t) => window.seekTo(t), timeSec);
      const buf = await page.screenshot({ type: 'jpeg', quality: 90 });

      if (!ff.stdin.write(buf)) {
        await new Promise((r) => ff.stdin.once('drain', r));
      }

      if (f % 150 === 0 || f === totalFrames - 1) {
        const pct = (((f + 1) / totalFrames) * 100).toFixed(1);
        const elapsed = ((Date.now() - t0) / 1000).toFixed(1);
        console.log(`  Frame ${f + 1}/${totalFrames} (${pct}%) - ${elapsed}s`);
      }
    }

    ff.stdin.end();
    await ffDone;

    const sizeMb = (fs.statSync(outputVideo).size / (1024 * 1024)).toFixed(2);
    console.log(`[render-video] SUCCESS: ${outputVideo} (${sizeMb} MB) in ${((Date.now() - t0) / 1000).toFixed(1)}s`);

    const metadata = {
      slug: episode.slug,
      date: episode.date,
      topic: episode.topic,
      fileName,
      filePath: outputVideo,
      title: episode.youtubeTitle,
      description: episode.youtubeDescription,
      tagsCsv: (episode.tags || []).join(', ')
    };
    fs.writeFileSync(path.join(DIST_DIR, 'metadata.json'), JSON.stringify(metadata, null, 2));
  } finally {
    await browser.close();
    server.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
