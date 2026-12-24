import { BirthdayConfig, MemoryItem, MemoryLayout } from '../types/birthday';
import { defaultBirthdayConfig } from '../config/birthdayConfig';
import { detectPhotoFocus } from './photoEnhancer';

const DB_NAME = 'birthday_story_db_v1';
const STORE_NAME = 'customizations';
const CONFIG_KEY = 'custom_config';
const AUDIO_KEY = 'custom_audio_data';

/**
 * Broad image accept filter covering mobile (HEIC/HEIF/AVIF/WebP/JXL),
 * web/desktop (JPG/JFIF/PNG/GIF/BMP/SVG/ICO/TIFF), and camera RAW containers.
 */
export const ACCEPTED_IMAGE_FORMATS =
  'image/*,.heic,.heif,.heics,.heifs,.hif,.avci,.avcs,.avif,.avifs,.jxl,.webp,.png,.jpg,.jpeg,.jfif,.pjpeg,.pjp,.gif,.bmp,.dib,.svg,.tif,.tiff,.ico,.cur,.apng,.tga,.jp2,.dng,.cr2,.cr3,.nef,.arw,.rw2,.orf,.raf';

const IMAGE_EXTENSIONS = new Set([
  'jpg',
  'jpeg',
  'jpe',
  'jfif',
  'pjpeg',
  'pjp',
  'png',
  'apng',
  'webp',
  'gif',
  'bmp',
  'dib',
  'svg',
  'svgz',
  'heic',
  'heif',
  'heics',
  'heifs',
  'hif',
  'avci',
  'avcs',
  'avif',
  'avifs',
  'jxl',
  'tif',
  'tiff',
  'ico',
  'cur',
  'tga',
  'jp2',
  'j2k',
  'dng',
  'cr2',
  'cr3',
  'nef',
  'arw',
  'rw2',
  'orf',
  'raf',
  'img',
]);

const NON_IMAGE_EXTENSIONS = new Set([
  'mp3',
  'wav',
  'm4a',
  'aac',
  'ogg',
  'flac',
  'mp4',
  'mov',
  'avi',
  'mkv',
  'webm',
  'pdf',
  'zip',
  'rar',
  '7z',
  'txt',
  'json',
  'doc',
  'docx',
]);

function getExtension(name: string): string {
  const clean = name.split('?')[0].split('#')[0].trim().toLowerCase();
  const lastDot = clean.lastIndexOf('.');
  if (lastDot < 0) return '';
  return clean.slice(lastDot + 1).replace(/_(large|orig|small|medium)$/i, '');
}

export function isLikelyImageFile(file: File): boolean {
  if (file.type.startsWith('image/')) return true;
  const ext = getExtension(file.name);
  if (IMAGE_EXTENSIONS.has(ext)) return true;
  if (NON_IMAGE_EXTENSIONS.has(ext)) return false;
  // Many chat exports / cloud downloads arrive with empty or octet-stream MIME type
  return !file.type || file.type === 'application/octet-stream';
}

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function saveConfigToStorage(config: BirthdayConfig): Promise<void> {
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(config, CONFIG_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    try {
      localStorage.setItem(CONFIG_KEY, JSON.stringify(config));
    } catch {
      // Ignore quota fallback error cleanly
    }
  }
}

export async function loadConfigFromStorage(): Promise<BirthdayConfig | null> {
  try {
    const db = await openDB();
    const result = await new Promise<BirthdayConfig | null>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(CONFIG_KEY);
      req.onsuccess = () => resolve((req.result as BirthdayConfig) || null);
      req.onerror = () => reject(req.error);
    });
    db.close();
    if (result) return result;
  } catch {
    // Fallback to localStorage
  }
  try {
    const raw = localStorage.getItem(CONFIG_KEY);
    return raw ? (JSON.parse(raw) as BirthdayConfig) : null;
  } catch {
    return null;
  }
}

export async function clearStoredConfig(): Promise<void> {
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(CONFIG_KEY);
      tx.objectStore(STORE_NAME).delete(AUDIO_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Ignore
  }
  localStorage.removeItem(CONFIG_KEY);
}

/**
 * Also checks `/images/memories/manifest.json` so dropping photos + updating manifest
 * in `public/images/memories/` works without editing TypeScript source files.
 */
export async function loadManifestMemories(): Promise<MemoryItem[] | null> {
  try {
    const res = await fetch('/images/memories/manifest.json', { cache: 'no-store' });
    if (!res.ok) return null;
    const data = await res.json();
    if (Array.isArray(data) && data.length > 0) {
      return data as MemoryItem[];
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Loads an exported Admin configuration placed at `/public/birthday-config.json`
 * so hosted deployments show the creator's exact photos, music, and text to all visitors.
 */
export async function loadSiteConfigSnapshot(): Promise<Partial<BirthdayConfig> | null> {
  try {
    const res = await fetch('/birthday-config.json', { cache: 'no-store' });
    if (!res.ok) return null;
    const ct = res.headers.get('content-type') || '';
    if (!ct.includes('json')) return null;
    const data = (await res.json()) as Partial<BirthdayConfig>;
    if (!data || typeof data !== 'object' || !data.memoriesSection) return null;
    return data;
  } catch {
    return null;
  }
}

export function cleanUploadedCaption(raw: string): string {
  const cleaned = raw.replace(/\.[^/.]+$/, '').replace(/[-_]+/g, ' ').trim();
  if (!cleaned) return '';
  if (
    /(^|\b)(img|pxl|dsc|dscn|dscf|cps|mvimg|vid|whatsapp|screenshot|snapchat|received|fb_img|photo|image|dcim|cam|raw|wa\d+)(\b|[\s_-]|\d)/i.test(
      cleaned
    ) ||
    /\b(?=[A-Za-z0-9]*[A-Za-z])(?=[A-Za-z0-9]*\d)[A-Za-z0-9]{4,}\b/.test(cleaned) ||
    /^[A-Za-z]{1,6}[\s_-]*\d{3,}$/.test(cleaned) ||
    /\d{5,}/.test(cleaned) ||
    /\b\d{4}[\s_-]\d{2}[\s_-]\d{2}\b/.test(cleaned) ||
    !/[a-zA-Z]{2,}/.test(cleaned)
  ) {
    return '';
  }
  return cleaned;
}

export function mergeWithDefaults(partial: Partial<BirthdayConfig> | null): BirthdayConfig {
  if (!partial) return structuredClone(defaultBirthdayConfig);
  const rawItems = partial.memoriesSection?.items?.length
    ? partial.memoriesSection.items
    : defaultBirthdayConfig.memoriesSection.items;
  const sanitizedItems = rawItems.map((item) => ({
    ...item,
    caption: cleanUploadedCaption(item.caption || ''),
    dateLabel:
      !item.dateLabel || item.dateLabel === 'Archive' || cleanUploadedCaption(item.dateLabel) === ''
        ? ''
        : item.dateLabel,
  }));
  const defaultHeader = defaultBirthdayConfig.header!;
  return {
    ...defaultBirthdayConfig,
    ...partial,
    welcome: { ...defaultBirthdayConfig.welcome, ...(partial.welcome || {}) },
    header: {
      brandLabel: partial.header?.brandLabel ?? defaultHeader.brandLabel,
      navLabels: {
        ...defaultHeader.navLabels,
        ...(partial.header?.navLabels || {}),
      },
    },
    hero: { ...defaultBirthdayConfig.hero, ...(partial.hero || {}) },
    memoriesSection: {
      ...defaultBirthdayConfig.memoriesSection,
      ...(partial.memoriesSection || {}),
      items: sanitizedItems,
    },
    storySection: {
      ...defaultBirthdayConfig.storySection,
      ...(partial.storySection || {}),
      chapters: partial.storySection?.chapters?.length
        ? partial.storySection.chapters
        : defaultBirthdayConfig.storySection.chapters,
    },
    letterSection: {
      ...defaultBirthdayConfig.letterSection,
      ...(partial.letterSection || {}),
      paragraphs: partial.letterSection?.paragraphs?.length
        ? partial.letterSection.paragraphs
        : defaultBirthdayConfig.letterSection.paragraphs,
    },
    reasonsSection: {
      ...defaultBirthdayConfig.reasonsSection,
      ...(partial.reasonsSection || {}),
      reasons: partial.reasonsSection?.reasons?.length
        ? partial.reasonsSection.reasons
        : defaultBirthdayConfig.reasonsSection.reasons,
    },
    surpriseSection: { ...defaultBirthdayConfig.surpriseSection, ...(partial.surpriseSection || {}) },
    finaleSection: { ...defaultBirthdayConfig.finaleSection, ...(partial.finaleSection || {}) },
    music: { ...defaultBirthdayConfig.music, ...(partial.music || {}) },
  };
}

export function classifyMemoryLayout(ratio: number): MemoryLayout {
  if (!Number.isFinite(ratio) || ratio <= 0) return 'square';
  if (ratio >= 1.5) return 'wide';
  if (ratio >= 1.1) return 'landscape';
  if (ratio <= 0.85) return 'portrait';
  return 'square';
}

export function clampAspectRatio(ratio: number | undefined, min = 0.62, max = 1.85): number {
  if (!ratio || !Number.isFinite(ratio) || ratio <= 0) return 1;
  return Math.min(max, Math.max(min, ratio));
}

export function fallbackRatioForLayout(layout: MemoryLayout): number {
  if (layout === 'wide') return 1.6;
  if (layout === 'landscape') return 1.333;
  if (layout === 'portrait') return 0.75;
  return 1;
}

export interface OptimizedPhotoResult {
  src: string;
  width: number;
  height: number;
  aspectRatio: number;
  layout: MemoryLayout;
  focusX: number;
  focusY: number;
}

function asciiAt(bytes: Uint8Array, start: number, len: number): string {
  let out = '';
  const end = Math.min(bytes.length, start + len);
  for (let i = start; i < end; i++) {
    out += String.fromCharCode(bytes[i]);
  }
  return out;
}

function detectSignature(head: Uint8Array, file: File): 'heic' | 'tiff' | 'svg' | 'raster' {
  const mime = file.type.toLowerCase();
  const ext = getExtension(file.name);

  if (head.length >= 12 && asciiAt(head, 4, 4) === 'ftyp') {
    const brand = asciiAt(head, 8, 4).toLowerCase();
    if (
      ['heic', 'heix', 'hevc', 'hevx', 'mif1', 'msf1', 'heim', 'heis', 'hevm', 'hevs', 'avci', 'avcs'].includes(
        brand
      )
    ) {
      return 'heic';
    }
  }
  if (
    mime.includes('heic') ||
    mime.includes('heif') ||
    ['heic', 'heif', 'heics', 'heifs', 'hif', 'avci', 'avcs'].includes(ext)
  ) {
    return 'heic';
  }

  if (
    (head.length >= 4 &&
      ((head[0] === 0x49 && head[1] === 0x49 && head[2] === 0x2a && head[3] === 0x00) ||
        (head[0] === 0x4d && head[1] === 0x4d && head[2] === 0x00 && head[3] === 0x2a))) ||
    mime.includes('tiff') ||
    ['tif', 'tiff', 'dng', 'cr2', 'nef', 'arw', 'rw2', 'orf'].includes(ext)
  ) {
    return 'tiff';
  }

  const headText = asciiAt(head, 0, Math.min(head.length, 48)).trimStart().toLowerCase();
  if (
    mime.includes('svg') ||
    ext === 'svg' ||
    ext === 'svgz' ||
    headText.startsWith('<svg') ||
    headText.startsWith('<?xml')
  ) {
    return 'svg';
  }

  return 'raster';
}

function readAsDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error || new Error('FileReader failed'));
    reader.readAsDataURL(blob);
  });
}

async function decodeViaHtmlImage(blob: Blob, svgHint?: { width: number; height: number }): Promise<HTMLCanvasElement> {
  const tryLoad = (srcUrl: string) =>
    new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('HTMLImageElement decode failed'));
      el.src = srcUrl;
    });

  let img: HTMLImageElement;
  const objUrl = URL.createObjectURL(blob);
  try {
    try {
      img = await tryLoad(objUrl);
    } catch {
      const dataUrl = await readAsDataUrl(blob);
      img = await tryLoad(dataUrl);
    }
    if (typeof img.decode === 'function') {
      await img.decode().catch(() => {});
    }
  } finally {
    URL.revokeObjectURL(objUrl);
  }

  const naturalW = img.naturalWidth || img.width || svgHint?.width || 0;
  const naturalH = img.naturalHeight || img.height || svgHint?.height || 0;
  if (naturalW <= 0 || naturalH <= 0) {
    throw new Error('Decoded image has zero dimensions');
  }

  const canvas = document.createElement('canvas');
  canvas.width = naturalW;
  canvas.height = naturalH;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Could not obtain 2D canvas context');
  ctx.fillStyle = '#F7F4EF';
  ctx.fillRect(0, 0, naturalW, naturalH);
  ctx.drawImage(img, 0, 0, naturalW, naturalH);
  return canvas;
}

async function decodeNativeBitmapOrImg(
  blob: Blob,
  maxDim: number,
  svgHint?: { width: number; height: number }
): Promise<{ canvas: HTMLCanvasElement; naturalW: number; naturalH: number }> {
  if (typeof createImageBitmap === 'function' && !svgHint) {
    try {
      const bitmap = await createImageBitmap(blob, { imageOrientation: 'from-image' }).catch(() =>
        createImageBitmap(blob)
      );
      if (bitmap && bitmap.width > 0 && bitmap.height > 0) {
        const naturalW = bitmap.width;
        const naturalH = bitmap.height;
        const scale = Math.min(1, maxDim / Math.max(naturalW, naturalH));
        const w = Math.max(1, Math.round(naturalW * scale));
        const h = Math.max(1, Math.round(naturalH * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          bitmap.close();
          throw new Error('2D context unavailable');
        }
        ctx.fillStyle = '#F7F4EF';
        ctx.fillRect(0, 0, w, h);
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(bitmap, 0, 0, w, h);
        bitmap.close();
        return { canvas, naturalW, naturalH };
      }
      bitmap?.close();
    } catch {
      // Fall through to HTMLImageElement
    }
  }

  const rawCanvas = await decodeViaHtmlImage(blob, svgHint);
  const naturalW = rawCanvas.width;
  const naturalH = rawCanvas.height;
  const scale = Math.min(1, maxDim / Math.max(naturalW, naturalH));
  if (scale >= 0.999) {
    return { canvas: rawCanvas, naturalW, naturalH };
  }
  const w = Math.max(1, Math.round(naturalW * scale));
  const h = Math.max(1, Math.round(naturalH * scale));
  const resized = document.createElement('canvas');
  resized.width = w;
  resized.height = h;
  const ctx = resized.getContext('2d')!;
  ctx.fillStyle = '#F7F4EF';
  ctx.fillRect(0, 0, w, h);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(rawCanvas, 0, 0, w, h);
  return { canvas: resized, naturalW, naturalH };
}

async function parseSvgDimensions(blob: Blob): Promise<{ width: number; height: number }> {
  try {
    const text = await blob.slice(0, 4096).text();
    const vbMatch = text.match(/viewBox=["'][\d.\-eE]+[\s,]+[\d.\-eE]+[\s,]+([\d.eE]+)[\s,]+([\d.eE]+)["']/i);
    if (vbMatch) {
      const w = parseFloat(vbMatch[1]);
      const h = parseFloat(vbMatch[2]);
      if (w > 0 && h > 0) return { width: Math.round(w), height: Math.round(h) };
    }
  } catch {
    // Ignore
  }
  return { width: 1200, height: 1200 };
}

function bitmapToCanvas(
  bitmap: ImageBitmap,
  maxDim: number
): { canvas: HTMLCanvasElement; naturalW: number; naturalH: number } {
  const naturalW = bitmap.width;
  const naturalH = bitmap.height;
  const scale = Math.min(1, maxDim / Math.max(naturalW, naturalH));
  const w = Math.max(1, Math.round(naturalW * scale));
  const h = Math.max(1, Math.round(naturalH * scale));
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    bitmap.close();
    throw new Error('2D context unavailable');
  }
  ctx.fillStyle = '#F7F4EF';
  ctx.fillRect(0, 0, w, h);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(bitmap, 0, 0, w, h);
  bitmap.close();
  return { canvas, naturalW, naturalH };
}

async function decodeHeicMultiEngine(
  file: File,
  maxDim: number
): Promise<{ canvas: HTMLCanvasElement; naturalW: number; naturalH: number }> {
  // 1. Native browser decode first (Safari 17+ / macOS / supported Chrome platforms)
  if (typeof createImageBitmap === 'function') {
    try {
      const nativeBitmap = await createImageBitmap(file, { imageOrientation: 'from-image' }).catch(() =>
        createImageBitmap(file)
      );
      if (nativeBitmap && nativeBitmap.width > 0 && nativeBitmap.height > 0) {
        return bitmapToCanvas(nativeBitmap, maxDim);
      }
      nativeBitmap?.close();
    } catch {
      // Fall back to WASM decoders
    }
  }

  // 2. Modern heic-to (libheif 1.18+/1.19+: handles iOS 17/18/19 10-bit & HDR IMG_*.heic)
  for (const loader of [
    () => import('heic-to'),
    () => import('heic-to/csp'),
  ]) {
    try {
      const mod = await loader();
      const heicTo = mod.heicTo;
      if (typeof heicTo === 'function') {
        try {
          const bmp = await heicTo({ blob: file, type: 'bitmap' });
          if (bmp && bmp.width > 0 && bmp.height > 0) {
            return bitmapToCanvas(bmp, maxDim);
          }
          bmp?.close();
        } catch {
          const jpegBlob = await heicTo({ blob: file, type: 'image/jpeg', quality: 0.92 });
          return await decodeNativeBitmapOrImg(jpegBlob, maxDim);
        }
      }
    } catch {
      // Try CSP variant or fallback decoder
    }
  }

  // 3. Embedded EXIF/preview JPEG extraction fallback inside HEIF/ISOBMFF bytes
  const bytes = new Uint8Array(await file.arrayBuffer());
  const embedded = extractLargestEmbeddedJpeg(bytes);
  if (embedded) {
    return decodeNativeBitmapOrImg(embedded, maxDim);
  }

  throw new Error(`Could not decode HEIC image: ${file.name}`);
}

function extractLargestEmbeddedJpeg(bytes: Uint8Array): Blob | null {
  let bestStart = -1;
  let bestEnd = -1;
  let bestLen = 512;

  for (let i = 0; i < bytes.length - 3; i++) {
    if (bytes[i] === 0xff && bytes[i + 1] === 0xd8 && bytes[i + 2] === 0xff) {
      for (let j = i + 4; j < bytes.length - 1; j++) {
        if (bytes[j] === 0xff && bytes[j + 1] === 0xd9) {
          const segLen = j + 2 - i;
          if (segLen > bestLen) {
            bestLen = segLen;
            bestStart = i;
            bestEnd = j + 2;
          }
          if (segLen > 16384) {
            i = j;
            break;
          }
        }
      }
    }
  }

  if (bestStart >= 0 && bestEnd > bestStart) {
    return new Blob([bytes.slice(bestStart, bestEnd)], { type: 'image/jpeg' });
  }
  return null;
}

async function decodeViaUtifOrEmbeddedJpeg(
  file: File,
  maxDim: number
): Promise<{ canvas: HTMLCanvasElement; naturalW: number; naturalH: number } | null> {
  const buf = await file.arrayBuffer();
  try {
    const utifMod = await import('utif');
    const UTIF = (utifMod as unknown as { default?: typeof utifMod }).default || utifMod;
    const ifds = UTIF.decode(buf);
    const candidates = ifds.filter(
      (ifd) => Number(ifd['t256']?.[0] || 0) >= 64 && Number(ifd['t257']?.[0] || 0) >= 64
    );
    candidates.sort(
      (a, b) =>
        Number(b['t256']?.[0] || 0) * Number(b['t257']?.[0] || 0) -
        Number(a['t256']?.[0] || 0) * Number(a['t257']?.[0] || 0)
    );

    for (const ifd of candidates) {
      try {
        UTIF.decodeImage(buf, ifd, ifds);
        if (!ifd.width || !ifd.height || !ifd.data?.length) continue;
        const rgba = UTIF.toRGBA8(ifd);
        const srcCanvas = document.createElement('canvas');
        srcCanvas.width = ifd.width;
        srcCanvas.height = ifd.height;
        const srcCtx = srcCanvas.getContext('2d');
        if (!srcCtx) continue;
        const imgData = srcCtx.createImageData(ifd.width, ifd.height);
        imgData.data.set(rgba);
        srcCtx.putImageData(imgData, 0, 0);

        const scale = Math.min(1, maxDim / Math.max(ifd.width, ifd.height));
        const w = Math.max(1, Math.round(ifd.width * scale));
        const h = Math.max(1, Math.round(ifd.height * scale));
        const dstCanvas = document.createElement('canvas');
        dstCanvas.width = w;
        dstCanvas.height = h;
        const dstCtx = dstCanvas.getContext('2d')!;
        dstCtx.fillStyle = '#F7F4EF';
        dstCtx.fillRect(0, 0, w, h);
        dstCtx.imageSmoothingEnabled = true;
        dstCtx.imageSmoothingQuality = 'high';
        dstCtx.drawImage(srcCanvas, 0, 0, w, h);
        return { canvas: dstCanvas, naturalW: ifd.width, naturalH: ifd.height };
      } catch {
        // Try next IFD or fall back to embedded JPEG preview
      }
    }
  } catch {
    // Ignore UTIF parse failure on non-TIFF RAW formats (CR3/RAF)
  }

  const embedded = extractLargestEmbeddedJpeg(new Uint8Array(buf));
  if (embedded) {
    return decodeNativeBitmapOrImg(embedded, maxDim);
  }
  return null;
}

export async function fileToOptimizedPhoto(
  file: File,
  maxDim = 1280,
  quality = 0.87
): Promise<OptimizedPhotoResult> {
  const head = new Uint8Array(await file.slice(0, 64).arrayBuffer());
  const kind = detectSignature(head, file);

  let decoded: { canvas: HTMLCanvasElement; naturalW: number; naturalH: number } | null = null;

  if (kind === 'heic') {
    decoded = await decodeHeicMultiEngine(file, maxDim);
  } else if (kind === 'svg') {
    const svgBlob = file.type ? file : new Blob([file], { type: 'image/svg+xml' });
    const svgDims = await parseSvgDimensions(svgBlob);
    decoded = await decodeNativeBitmapOrImg(svgBlob, maxDim, svgDims);
  } else if (kind === 'tiff') {
    decoded = await decodeViaUtifOrEmbeddedJpeg(file, maxDim);
    if (!decoded) {
      decoded = await decodeNativeBitmapOrImg(file, maxDim);
    }
  } else {
    try {
      decoded = await decodeNativeBitmapOrImg(file, maxDim);
    } catch {
      try {
        decoded = await decodeHeicMultiEngine(file, maxDim);
      } catch {
        decoded = await decodeViaUtifOrEmbeddedJpeg(file, maxDim);
      }
    }
  }

  if (!decoded) {
    throw new Error(`Unsupported or unreadable image format: ${file.name}`);
  }

  const { canvas, naturalW, naturalH } = decoded;
  const aspectRatio = naturalW / naturalH;
  const layout = classifyMemoryLayout(aspectRatio);
  const focus = await detectPhotoFocus(canvas);

  return {
    src: canvas.toDataURL('image/jpeg', quality),
    width: canvas.width,
    height: canvas.height,
    aspectRatio,
    layout,
    focusX: focus.focusX,
    focusY: focus.focusY,
  };
}

export async function fileToOptimizedDataUrl(file: File, maxDim = 1280, quality = 0.85): Promise<string> {
  const res = await fileToOptimizedPhoto(file, maxDim, quality);
  return res.src;
}
