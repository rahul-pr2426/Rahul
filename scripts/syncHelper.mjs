import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const MEMORY_PREFIX = '/images/memories/';
const IMAGE_FILE_EXT_RE = /\.(jpg|jpeg|png|webp|gif|svg|avif|heic|heif|bmp|tif|tiff)$/i;

/**
 * Unpacks an exported or live IndexedDB BirthdayConfig into static files under `public/`,
 * removes leftover placeholder images that are no longer referenced, and updates
 * `public/images/memories/manifest.json` + `public/birthday-config.json`.
 */
export function syncBirthdayConfigToPublic(rawConfig, projectRoot = process.cwd()) {
  if (!rawConfig || typeof rawConfig !== 'object') {
    throw new Error('Invalid configuration payload.');
  }

  const config = JSON.parse(JSON.stringify(rawConfig));
  config.memoriesCustomized = true;

  const publicDir = path.join(projectRoot, 'public');
  const memoriesDir = path.join(publicDir, 'images', 'memories');
  const musicDir = path.join(publicDir, 'music');
  fs.mkdirSync(memoriesDir, { recursive: true });
  fs.mkdirSync(musicDir, { recursive: true });

  const dataUrlMap = new Map();
  let imageCount = 0;

  function extractImageDataUrl(value, hint = 'photo') {
    if (typeof value !== 'string' || !value.startsWith('data:image/')) {
      return value;
    }
    if (dataUrlMap.has(value)) {
      return dataUrlMap.get(value);
    }
    const match = value.match(/^data:image\/([a-zA-Z0-9.+-]+);base64,(.+)$/);
    if (!match) return value;

    const rawExt = match[1].toLowerCase().replace('jpeg', 'jpg').replace('svg+xml', 'svg');
    const ext = ['jpg', 'png', 'webp', 'gif', 'svg', 'avif'].includes(rawExt) ? rawExt : 'jpg';
    const buffer = Buffer.from(match[2], 'base64');
    const hash = crypto.createHash('sha1').update(buffer).digest('hex').slice(0, 8);
    const fileName = `${hint}-${hash}.${ext}`;
    fs.writeFileSync(path.join(memoriesDir, fileName), buffer);
    const publicUrl = `${MEMORY_PREFIX}${fileName}`;
    dataUrlMap.set(value, publicUrl);
    imageCount += 1;
    return publicUrl;
  }

  if (Array.isArray(config.memoriesSection?.items)) {
    config.memoriesSection.items = config.memoriesSection.items.map((item, idx) => ({
      ...item,
      src: extractImageDataUrl(item.src, `photo-${String(idx + 1).padStart(2, '0')}`),
    }));
  }

  if (config.welcome?.image) {
    config.welcome.image = extractImageDataUrl(config.welcome.image, 'welcome');
  }
  if (config.hero?.primaryImage) {
    config.hero.primaryImage = extractImageDataUrl(config.hero.primaryImage, 'hero-1');
  }
  if (config.hero?.secondaryImage) {
    config.hero.secondaryImage = extractImageDataUrl(config.hero.secondaryImage, 'hero-2');
  }
  if (Array.isArray(config.storySection?.chapters)) {
    config.storySection.chapters = config.storySection.chapters.map((ch, idx) => ({
      ...ch,
      image: extractImageDataUrl(ch.image, `story-${idx + 1}`),
    }));
  }
  if (Array.isArray(config.reasonsSection?.reasons)) {
    config.reasonsSection.reasons = config.reasonsSection.reasons.map((r, idx) => ({
      ...r,
      image: r.image ? extractImageDataUrl(r.image, `reason-${idx + 1}`) : r.image,
    }));
  }
  if (Array.isArray(config.reasonsSection?.featuredImages)) {
    config.reasonsSection.featuredImages = config.reasonsSection.featuredImages.map((src, idx) =>
      extractImageDataUrl(src, `reason-feat-${idx + 1}`)
    );
  }
  if (config.finaleSection?.image) {
    config.finaleSection.image = extractImageDataUrl(config.finaleSection.image, 'finale');
  }

  let audioSaved = false;
  if (
    typeof config.music?.customAudioUrl === 'string' &&
    config.music.customAudioUrl.startsWith('data:audio/')
  ) {
    const audioMatch = config.music.customAudioUrl.match(/^data:audio\/([a-zA-Z0-9.+-]+);base64,(.+)$/);
    if (audioMatch) {
      const ext = audioMatch[1].toLowerCase().includes('mpeg')
        ? 'mp3'
        : audioMatch[1].toLowerCase().replace(/[^a-z0-9]/g, '') || 'mp3';
      const audioBuffer = Buffer.from(audioMatch[2], 'base64');
      const audioHash = crypto.createHash('sha1').update(audioBuffer).digest('hex').slice(0, 8);
      const songName = `our-song-${audioHash}.${ext}`;
      for (const existing of fs.readdirSync(musicDir)) {
        if (existing.startsWith('our-song') && existing !== songName) {
          fs.unlinkSync(path.join(musicDir, existing));
        }
      }
      fs.writeFileSync(path.join(musicDir, songName), audioBuffer);
      config.music.customAudioUrl = `/music/${songName}`;
      audioSaved = true;
    }
  }

  // Collect all image basenames still referenced so old placeholder files can be cleaned up safely
  const referencedNames = new Set();
  const trackUrl = (url) => {
    if (typeof url !== 'string' || !url.startsWith(MEMORY_PREFIX)) return;
    const clean = url.split('?')[0].split('#')[0].slice(MEMORY_PREFIX.length);
    if (clean && !clean.includes('/') && !clean.includes('..')) {
      referencedNames.add(clean);
    }
  };

  for (const item of config.memoriesSection?.items || []) trackUrl(item?.src);
  trackUrl(config.welcome?.image);
  trackUrl(config.hero?.primaryImage);
  trackUrl(config.hero?.secondaryImage);
  for (const ch of config.storySection?.chapters || []) trackUrl(ch?.image);
  for (const r of config.reasonsSection?.reasons || []) trackUrl(r?.image);
  for (const src of config.reasonsSection?.featuredImages || []) trackUrl(src);
  trackUrl(config.finaleSection?.image);

  let cleanedOldFiles = 0;
  for (const entry of fs.readdirSync(memoriesDir)) {
    if (!IMAGE_FILE_EXT_RE.test(entry)) continue;
    if (!referencedNames.has(entry)) {
      fs.unlinkSync(path.join(memoriesDir, entry));
      cleanedOldFiles += 1;
    }
  }

  if (Array.isArray(config.memoriesSection?.items)) {
    fs.writeFileSync(
      path.join(memoriesDir, 'manifest.json'),
      JSON.stringify(config.memoriesSection.items, null, 2)
    );
  }
  fs.writeFileSync(path.join(publicDir, 'birthday-config.json'), JSON.stringify(config, null, 2));

  return {
    ok: true,
    imageCount,
    totalGalleryCount: Array.isArray(config.memoriesSection?.items) ? config.memoriesSection.items.length : 0,
    audioSaved,
    cleanedOldFiles,
  };
}
