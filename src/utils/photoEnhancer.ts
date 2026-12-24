import { BirthdayConfig, MemoryItem, PhotoMood, StoryChapter } from '../types/birthday';

export interface PhotoMoodPreset {
  id: PhotoMood;
  label: string;
  description: string;
  cssFilter: string;
  shaderLift: number;
  shaderWarmth: number;
  shaderContrast: number;
}

export const PHOTO_MOOD_PRESETS: Record<PhotoMood, PhotoMoodPreset> = {
  'warm-cinema': {
    id: 'warm-cinema',
    label: 'Warm Cinema',
    description: 'Lifted shadows, warm skin tones & crisp clarity',
    cssFilter: 'brightness(1.06) contrast(1.05) saturate(1.08)',
    shaderLift: 0.11,
    shaderWarmth: 0.04,
    shaderContrast: 1.06,
  },
  'golden-hour': {
    id: 'golden-hour',
    label: 'Golden Hour',
    description: 'Sunlit amber warmth & joyful luminous glow',
    cssFilter: 'brightness(1.07) contrast(1.04) saturate(1.12) sepia(0.08)',
    shaderLift: 0.12,
    shaderWarmth: 0.08,
    shaderContrast: 1.05,
  },
  'soft-film': {
    id: 'soft-film',
    label: 'Soft Film',
    description: 'Airy cotton print highlights & gentle contrast',
    cssFilter: 'brightness(1.08) contrast(0.99) saturate(1.04)',
    shaderLift: 0.14,
    shaderWarmth: 0.03,
    shaderContrast: 1.0,
  },
  natural: {
    id: 'natural',
    label: 'Natural Original',
    description: 'True ungraded original camera tones',
    cssFilter: 'none',
    shaderLift: 0.0,
    shaderWarmth: 0.0,
    shaderContrast: 1.0,
  },
};

export function getPhotoMoodPreset(mood?: PhotoMood): PhotoMoodPreset {
  return PHOTO_MOOD_PRESETS[mood || 'warm-cinema'] || PHOTO_MOOD_PRESETS['warm-cinema'];
}

export interface DetectedFocus {
  focusX: number;
  focusY: number;
  hasFace: boolean;
}

/**
 * Estimates the ideal face/head focal percentage (focusX, focusY) from an image source
 * using browser FaceDetector when available, falling back cleanly to a fast canvas
 * skin-tone & upper-portrait saliency scan so faces stay properly framed and never cropped.
 */
export async function detectPhotoFocus(
  source: HTMLImageElement | HTMLCanvasElement
): Promise<DetectedFocus> {
  // Attempt Chromium native FaceDetector if exposed
  try {
    const Win = window as unknown as {
      FaceDetector?: new (opts?: { fastMode?: boolean; maxDetectedFaces?: number }) => {
        detect: (el: HTMLImageElement | HTMLCanvasElement) => Promise<
          Array<{ boundingBox: { x: number; y: number; width: number; height: number } }>
        >;
      };
    };
    const w = source instanceof HTMLImageElement ? source.naturalWidth || source.width : source.width;
    const h = source instanceof HTMLImageElement ? source.naturalHeight || source.height : source.height;
    if (Win.FaceDetector && w > 0 && h > 0) {
      const detector = new Win.FaceDetector({ fastMode: true, maxDetectedFaces: 3 });
      const faces = await detector.detect(source);
      if (faces.length > 0) {
        let sumX = 0;
        let sumY = 0;
        for (const f of faces) {
          const b = f.boundingBox;
          sumX += ((b.x + b.width * 0.5) / w) * 100;
          sumY += ((b.y + b.height * 0.36) / h) * 100;
        }
        return {
          focusX: Math.min(78, Math.max(22, Math.round(sumX / faces.length))),
          focusY: Math.min(48, Math.max(14, Math.round(sumY / faces.length))),
          hasFace: true,
        };
      }
    }
  } catch {
    // Fallback below cleanly
  }

  try {
    const sampleSize = 48;
    const canvas = document.createElement('canvas');
    canvas.width = sampleSize;
    canvas.height = sampleSize;
    const ctx = canvas.getContext('2d');
    if (!ctx) return { focusX: 50, focusY: 26, hasFace: false };

    ctx.drawImage(source, 0, 0, sampleSize, sampleSize);
    const { data } = ctx.getImageData(0, 0, sampleSize, sampleSize);

    let skinWeight = 0;
    let skinX = 0;
    let skinY = 0;

    let lumaWeight = 0;
    let lumaX = 0;
    let lumaY = 0;

    for (let py = 0; py < sampleSize; py++) {
      // Favor upper portrait region (y in 8%..62%) where faces sit
      const upperBias = py >= 4 && py <= 30 ? 1.55 : py < 38 ? 1.0 : 0.45;
      for (let px = 0; px < sampleSize; px++) {
        const idx = (py * sampleSize + px) * 4;
        const r = data[idx];
        const g = data[idx + 1];
        const b = data[idx + 2];

        const luma = 0.299 * r + 0.587 * g + 0.114 * b;
        // Broad natural human skin chromatic heuristic
        const yCbCr_cr = 128 + 0.5 * r - 0.418688 * g - 0.081312 * b;
        const yCbCr_cb = 128 - 0.168736 * r - 0.331264 * g + 0.5 * b;
        const isSkin =
          r > 52 &&
          luma > 38 &&
          luma < 245 &&
          r >= g - 4 &&
          r > b &&
          yCbCr_cr >= 132 &&
          yCbCr_cr <= 176 &&
          yCbCr_cb >= 76 &&
          yCbCr_cb <= 130;

        if (isSkin) {
          const w = upperBias;
          skinWeight += w;
          skinX += px * w;
          skinY += py * w;
        }

        const warmGlow = luma > 70 ? (luma / 255) * upperBias : 0;
        lumaWeight += warmGlow;
        lumaX += px * warmGlow;
        lumaY += py * warmGlow;
      }
    }

    if (skinWeight >= 18) {
      const fx = Math.round(((skinX / skinWeight) / (sampleSize - 1)) * 100);
      // Slight upward bias (~5%) keeps foreheads & hair framed cleanly
      const fy = Math.round(((skinY / skinWeight) / (sampleSize - 1)) * 100) - 5;
      return {
        focusX: Math.min(76, Math.max(24, fx)),
        focusY: Math.min(44, Math.max(14, fy)),
        hasFace: true,
      };
    }

    if (lumaWeight > 0) {
      const fx = Math.round(((lumaX / lumaWeight) / (sampleSize - 1)) * 100);
      const fy = Math.round(((lumaY / lumaWeight) / (sampleSize - 1)) * 100);
      return {
        focusX: Math.min(74, Math.max(26, fx)),
        focusY: Math.min(45, Math.max(18, fy)),
        hasFace: false,
      };
    }
  } catch {
    // Ignore CORS/canvas taint cleanly
  }

  return { focusX: 50, focusY: 24, hasFace: false };
}

const CONCEPT_CLUSTERS: string[][] = [
  ['beginning', 'first', 'stepped', 'prelude', 'walk', 'garden', 'rose', 'roses', 'blossom', 'petal', 'morning', 'destiny', 'meet', 'floral', 'path'],
  ['conversation', 'talk', 'talking', 'word', 'words', 'voice', 'cafe', 'coffee', 'latte', 'croissant', 'rain', 'rainy', 'window', 'hours', 'seconds', 'laugh', 'laughter', 'effortless', 'listen', 'tea'],
  ['moment', 'moments', 'ordinary', 'warm', 'quiet', 'forehead', 'umbrella', 'stroll', 'cobblestone', 'home', 'safe', 'silence', 'comfort', 'care', 'picnic', 'cocoa', 'blanket', 'soft', 'gentle'],
  ['unforgettable', 'adventure', 'lantern', 'lanterns', 'sky', 'stars', 'star', 'starlit', 'twilight', 'sparkler', 'spark', 'toast', 'dinner', 'candle', 'candlelight', 'balcony', 'rooftop', 'ferris', 'carnival', 'night', 'celebrate', 'birthday', 'wish', 'cinema'],
  ['smile', 'smiling', 'eyes', 'face', 'lights', 'happy', 'happiness', 'cute', 'expression', 'expressions', 'radiant', 'sparkle', 'sunlit', 'shine', 'sunlight', 'gaze', 'inspire', 'simply', 'beautiful', 'bloom'],
  ['hand', 'hands', 'intertwined', 'hold', 'holding', 'fingers', 'touch', 'close', 'knit', 'always', 'safest'],
  ['journey', 'ahead', 'tomorrow', 'tomorrows', 'future', 'forever', 'horizon', 'shore', 'beach', 'ocean', 'waves', 'sunset', 'sunsets', 'embrace', 'beside', 'coast', 'coastal', 'drive', 'car', 'road'],
  ['dance', 'dancing', 'slow', 'barefoot', 'terrace', 'fairy', 'bay', 'moonlit', 'music', 'sway'],
];

const STOP_WORDS = new Set([
  'that', 'with', 'this', 'from', 'your', 'when', 'where', 'have', 'into', 'every', 'little', 'very',
  'just', 'like', 'been', 'felt', 'make', 'makes', 'made', 'they', 'them', 'their', 'about', 'what',
  'more', 'only', 'than', 'even', 'would', 'could', 'there', 'were', 'still',
]);

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !STOP_WORDS.has(w));
}

function tokensShareRoot(a: string, b: string): boolean {
  if (a === b) return true;
  if (a.length >= 4 && b.length >= 4) {
    return a.startsWith(b.slice(0, 4)) || b.startsWith(a.slice(0, 4));
  }
  return false;
}

export function scorePhotoForMoment(
  momentText: string,
  item: MemoryItem,
  preferPortrait = false
): number {
  const targetTokens = tokenize(momentText);
  const photoText = `${item.caption} ${item.dateLabel} ${item.category} ${item.id}`;
  const photoTokens = tokenize(photoText);

  let score = 0;

  // 1. Direct & root word overlap between what is written and the photo's description
  for (const tw of targetTokens) {
    for (const pw of photoTokens) {
      if (tw === pw) {
        score += 18;
        break;
      } else if (tokensShareRoot(tw, pw)) {
        score += 10;
        break;
      }
    }
  }

  // 2. Semantic romantic cluster overlap
  for (const cluster of CONCEPT_CLUSTERS) {
    const targetHits = targetTokens.filter((t) => cluster.some((c) => tokensShareRoot(t, c))).length;
    if (targetHits === 0) continue;
    const photoHits = photoTokens.filter((p) => cluster.some((c) => tokensShareRoot(p, c))).length;
    if (photoHits > 0) {
      score += Math.min(24, targetHits * photoHits * 6);
    }
  }

  // 3. Orientation & curation tie-breakers
  const ratio = item.aspectRatio ?? (item.layout === 'portrait' ? 0.75 : item.layout === 'wide' ? 1.6 : 1.1);
  if (preferPortrait && ratio <= 0.95) score += 4;
  if (!preferPortrait && ratio >= 1.15) score += 2;
  if (item.favorite) score += 1.5;

  return score;
}

function rankGalleryForMoment(
  momentText: string,
  items: MemoryItem[],
  preferPortrait: boolean
): MemoryItem[] {
  return [...items].sort((a, b) => {
    const diff = scorePhotoForMoment(momentText, b, preferPortrait) - scorePhotoForMoment(momentText, a, preferPortrait);
    if (diff !== 0) return diff;
    return a.id.localeCompare(b.id);
  });
}

export function findBestPhotoForMoment(
  momentText: string,
  items: MemoryItem[],
  excludeSrcs: Set<string>,
  preferPortrait = true,
  pickOffset = 0
): MemoryItem | undefined {
  if (items.length === 0) return undefined;
  const ranked = rankGalleryForMoment(momentText, items, preferPortrait);
  const unused = ranked.filter((m) => !excludeSrcs.has(m.src));
  const pool = unused.length > 0 ? unused : ranked;
  return pool[pickOffset % Math.min(pool.length, 3)] || pool[0];
}

/**
 * Matches uploaded/selected gallery memories semantically across Welcome, Hero, Our Story, Reasons,
 * and Finale based on what is written in each moment and each photo's caption/mood/orientation.
 */
export function autoMatchStoryAndFeaturedPhotos(config: BirthdayConfig): BirthdayConfig {
  const items = config.memoriesSection.items;
  if (items.length === 0) return config;

  const runPass = (pickOffset: number): BirthdayConfig => {
    const used = new Set<string>();
    const choose = (text: string, preferPortrait: boolean, fallbackIdx: number) => {
      const found = findBestPhotoForMoment(text, items, used, preferPortrait, pickOffset);
      const picked = found || items[fallbackIdx % items.length];
      used.add(picked.src);
      return picked.src;
    };

    const welcomeSrc = choose(
      `${config.welcome.eyebrow} ${config.welcome.headline} ${config.welcome.subheadline} quiet intimate evening glow forehead love`,
      true,
      0
    );
    const heroPrimarySrc = choose(
      `${config.hero.badge} ${config.hero.title} ${config.hero.subtitle} radiant celebration smile sparkler bright birthday joy`,
      true,
      1
    );
    const heroSecondarySrc = choose(
      `evening celebration romantic balcony toast dinner twilight together smile`,
      true,
      2
    );

    const chapters: StoryChapter[] = config.storySection.chapters.map((ch, idx) => ({
      ...ch,
      image: choose(
        `${ch.title} ${ch.dateOrMood} ${ch.narrative} ${ch.quote}`,
        true,
        idx
      ),
    }));

    const finaleSrc = choose(
      `${config.finaleSection.headline} ${config.finaleSection.subtext} forever dance night fairy lights evening love always`,
      false,
      Math.max(0, items.length - 1)
    );

    // Reasons 01..12: semantically match each individual reason text while rotating cleanly across the gallery
    const usedReasons = new Set<string>();
    const matchedReasons = config.reasonsSection.reasons.map((r, idx) => {
      const candidate = findBestPhotoForMoment(
        `${r.title} ${r.detail}`,
        items,
        usedReasons,
        true,
        pickOffset
      );
      const picked = candidate || items[idx % items.length];
      usedReasons.add(picked.src);
      if (usedReasons.size >= items.length) {
        usedReasons.clear();
      }
      return {
        ...r,
        image: picked.src,
      };
    });

    return {
      ...config,
      welcome: { ...config.welcome, image: welcomeSrc },
      hero: {
        ...config.hero,
        primaryImage: heroPrimarySrc,
        secondaryImage: heroSecondarySrc,
      },
      storySection: {
        ...config.storySection,
        chapters,
      },
      reasonsSection: {
        ...config.reasonsSection,
        reasons: matchedReasons,
        featuredImages: matchedReasons.slice(0, 8).map((r) => r.image!).filter(Boolean),
      },
      finaleSection: {
        ...config.finaleSection,
        image: finaleSrc,
      },
    };
  };

  const primaryPass = runPass(0);
  const unchangedMajorSlots =
    primaryPass.welcome.image === config.welcome.image &&
    primaryPass.hero.primaryImage === config.hero.primaryImage &&
    primaryPass.hero.secondaryImage === config.hero.secondaryImage &&
    primaryPass.finaleSection.image === config.finaleSection.image &&
    primaryPass.storySection.chapters.every((c, i) => c.image === config.storySection.chapters[i]?.image);

  return unchangedMajorSlots && items.length > 2 ? runPass(1) : primaryPass;
}

/**
 * Shuffles gallery order (updating Wall, Orbit, Tabletop & Filmstrip) AND redistributes
 * fresh shuffled selections across Welcome, Hero, Our Story, Reasons, and Finale.
 */
export function shufflePhotosAcrossSite(config: BirthdayConfig): BirthdayConfig {
  const items = [...config.memoriesSection.items];
  if (items.length <= 1) return config;

  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }

  const pick = (idx: number) => items[idx % items.length].src;
  const chapters = config.storySection.chapters.map((ch, idx) => ({
    ...ch,
    image: pick(idx + 3),
  }));
  const reasons = config.reasonsSection.reasons.map((r, idx) => ({
    ...r,
    image: pick(idx + 9),
  }));

  return {
    ...config,
    memoriesCustomized: true,
    welcome: { ...config.welcome, image: pick(0) },
    hero: {
      ...config.hero,
      primaryImage: pick(1),
      secondaryImage: pick(2),
    },
    memoriesSection: {
      ...config.memoriesSection,
      items,
    },
    storySection: {
      ...config.storySection,
      chapters,
    },
    reasonsSection: {
      ...config.reasonsSection,
      reasons,
      featuredImages: reasons.slice(0, 8).map((r) => r.image!).filter(Boolean),
    },
    finaleSection: {
      ...config.finaleSection,
      image: pick(items.length - 1),
    },
  };
}

export type SectionPhotoSlot =
  | { type: 'welcome' }
  | { type: 'heroPrimary' }
  | { type: 'heroSecondary' }
  | { type: 'finale' }
  | { type: 'chapter'; index: number }
  | { type: 'reason'; index: number };

export function cascadeImageReplacement(cfg: BirthdayConfig, oldSrc: string, newSrc: string): BirthdayConfig {
  const replaceIfMatch = (val: string | undefined) => (val === oldSrc ? newSrc : val);
  return {
    ...cfg,
    welcome: { ...cfg.welcome, image: replaceIfMatch(cfg.welcome.image) },
    hero: {
      ...cfg.hero,
      primaryImage: replaceIfMatch(cfg.hero.primaryImage),
      secondaryImage: replaceIfMatch(cfg.hero.secondaryImage),
    },
    storySection: {
      ...cfg.storySection,
      chapters: cfg.storySection.chapters.map((ch) => ({
        ...ch,
        image: ch.image === oldSrc ? newSrc : ch.image,
      })),
    },
    reasonsSection: {
      ...cfg.reasonsSection,
      reasons: cfg.reasonsSection.reasons.map((r) => ({
        ...r,
        image: r.image === oldSrc ? newSrc : r.image,
      })),
      featuredImages: cfg.reasonsSection.featuredImages?.map((img) =>
        img === oldSrc ? newSrc : img
      ),
    },
    finaleSection: {
      ...cfg.finaleSection,
      image: replaceIfMatch(cfg.finaleSection.image),
    },
  };
}

export function applySectionSlotSrc(
  config: BirthdayConfig,
  slot: SectionPhotoSlot,
  newSrc: string
): BirthdayConfig {
  if (slot.type === 'welcome') {
    return { ...config, memoriesCustomized: true, welcome: { ...config.welcome, image: newSrc } };
  }
  if (slot.type === 'heroPrimary') {
    return { ...config, memoriesCustomized: true, hero: { ...config.hero, primaryImage: newSrc } };
  }
  if (slot.type === 'heroSecondary') {
    return { ...config, memoriesCustomized: true, hero: { ...config.hero, secondaryImage: newSrc } };
  }
  if (slot.type === 'finale') {
    return {
      ...config,
      memoriesCustomized: true,
      finaleSection: { ...config.finaleSection, image: newSrc },
    };
  }
  if (slot.type === 'chapter') {
    const chapters = [...config.storySection.chapters];
    if (!chapters[slot.index]) return config;
    chapters[slot.index] = { ...chapters[slot.index], image: newSrc };
    return {
      ...config,
      memoriesCustomized: true,
      storySection: { ...config.storySection, chapters },
    };
  }
  const reasons = [...config.reasonsSection.reasons];
  if (!reasons[slot.index]) return config;
  reasons[slot.index] = { ...reasons[slot.index], image: newSrc };
  return {
    ...config,
    memoriesCustomized: true,
    reasonsSection: {
      ...config.reasonsSection,
      reasons,
      featuredImages: reasons.slice(0, 8).map((r) => r.image!).filter(Boolean),
    },
  };
}

export function replaceMemoryPhotoAt(
  config: BirthdayConfig,
  idx: number,
  photo: {
    src: string;
    layout: MemoryItem['layout'];
    width: number;
    height: number;
    aspectRatio: number;
    focusX: number;
    focusY: number;
  }
): BirthdayConfig {
  const current = config.memoriesSection.items[idx];
  if (!current) return config;
  const oldSrc = current.src;
  const nextItems = [...config.memoriesSection.items];
  nextItems[idx] = {
    ...current,
    src: photo.src,
    layout: photo.layout,
    width: photo.width,
    height: photo.height,
    aspectRatio: photo.aspectRatio,
    focusX: photo.focusX,
    focusY: photo.focusY,
  };
  return cascadeImageReplacement(
    {
      ...config,
      memoriesCustomized: true,
      memoriesSection: { ...config.memoriesSection, items: nextItems },
    },
    oldSrc,
    photo.src
  );
}
