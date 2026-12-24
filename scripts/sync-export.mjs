import fs from 'node:fs';
import path from 'node:path';

/**
 * Converts a `birthday-config.json` exported from http://localhost:5173/ (Admin -> Export Config)
 * into clean static files under `public/` so GitHub & Vercel host all photos, song, and edits for everyone.
 *
 * Usage:
 *   node scripts/sync-export.mjs [path/to/birthday-config.json]
 */
const inputArg = process.argv[2] || 'birthday-config.json';
const inputPath = path.resolve(process.cwd(), inputArg);

if (!fs.existsSync(inputPath)) {
  console.error(`File not found: ${inputPath}`);
  process.exit(1);
}

const config = JSON.parse(fs.readFileSync(inputPath, 'utf8'));
const publicDir = path.resolve(process.cwd(), 'public');
const memoriesDir = path.join(publicDir, 'images', 'memories');
const musicDir = path.join(publicDir, 'music');
fs.mkdirSync(memoriesDir, { recursive: true });
fs.mkdirSync(musicDir, { recursive: true });

const dataUrlMap = new Map();
let imgCounter = 1;

function extractImageDataUrl(value, hint = 'custom') {
  if (typeof value !== 'string' || !value.startsWith('data:image/')) {
    return value;
  }
  if (dataUrlMap.has(value)) {
    return dataUrlMap.get(value);
  }
  const match = value.match(/^data:image\/([a-zA-Z0-9.+-]+);base64,(.+)$/);
  if (!match) return value;

  const rawExt = match[1].toLowerCase().replace('jpeg', 'jpg').replace('svg+xml', 'svg');
  const ext = ['jpg', 'png', 'webp', 'gif', 'svg'].includes(rawExt) ? rawExt : 'jpg';
  const fileName = `${hint}-${String(imgCounter++).padStart(2, '0')}.${ext}`;
  fs.writeFileSync(path.join(memoriesDir, fileName), Buffer.from(match[2], 'base64'));
  const publicUrl = `/images/memories/${fileName}`;
  dataUrlMap.set(value, publicUrl);
  return publicUrl;
}

if (Array.isArray(config.memoriesSection?.items)) {
  config.memoriesSection.items = config.memoriesSection.items.map((item, idx) => ({
    ...item,
    src: extractImageDataUrl(item.src, `published-memory-${String(idx + 1).padStart(2, '0')}`),
  }));
  fs.writeFileSync(
    path.join(memoriesDir, 'manifest.json'),
    JSON.stringify(config.memoriesSection.items, null, 2)
  );
}

if (config.welcome?.image) {
  config.welcome.image = extractImageDataUrl(config.welcome.image, 'published-welcome');
}
if (config.hero?.primaryImage) {
  config.hero.primaryImage = extractImageDataUrl(config.hero.primaryImage, 'published-hero-1');
}
if (config.hero?.secondaryImage) {
  config.hero.secondaryImage = extractImageDataUrl(config.hero.secondaryImage, 'published-hero-2');
}
if (Array.isArray(config.storySection?.chapters)) {
  config.storySection.chapters = config.storySection.chapters.map((ch, idx) => ({
    ...ch,
    image: extractImageDataUrl(ch.image, `published-story-${idx + 1}`),
  }));
}
if (Array.isArray(config.reasonsSection?.reasons)) {
  config.reasonsSection.reasons = config.reasonsSection.reasons.map((r, idx) => ({
    ...r,
    image: r.image ? extractImageDataUrl(r.image, `published-reason-${idx + 1}`) : r.image,
  }));
}
if (Array.isArray(config.reasonsSection?.featuredImages)) {
  config.reasonsSection.featuredImages = config.reasonsSection.featuredImages.map((src, idx) =>
    extractImageDataUrl(src, `published-reason-feat-${idx + 1}`)
  );
}
if (config.finaleSection?.image) {
  config.finaleSection.image = extractImageDataUrl(config.finaleSection.image, 'published-finale');
}

if (typeof config.music?.customAudioUrl === 'string' && config.music.customAudioUrl.startsWith('data:audio/')) {
  const audioMatch = config.music.customAudioUrl.match(/^data:audio\/([a-zA-Z0-9.+-]+);base64,(.+)$/);
  if (audioMatch) {
    const ext = audioMatch[1].toLowerCase().includes('mpeg') ? 'mp3' : audioMatch[1].toLowerCase().replace(/[^a-z0-9]/g, '') || 'mp3';
    const songName = `our-song.${ext}`;
    fs.writeFileSync(path.join(musicDir, songName), Buffer.from(audioMatch[2], 'base64'));
    config.music.customAudioUrl = `/music/${songName}`;
  }
}

fs.writeFileSync(path.join(publicDir, 'birthday-config.json'), JSON.stringify(config, null, 2));
console.log(
  `Synced ${imgCounter - 1} uploaded image(s) into public/images/memories/ and wrote public/birthday-config.json cleanly.`
);
