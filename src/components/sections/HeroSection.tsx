import { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowDown, ImagePlus, Move } from 'lucide-react';
import { BirthdayConfig, MemoryItem, PhotoMood } from '../../types/birthday';
import { gsap, prefersReducedMotion, smoothScrollTo } from '../../utils/cinemaScroll';
import { getPhotoMoodPreset } from '../../utils/photoEnhancer';
import {
  ACCEPTED_IMAGE_FORMATS,
  clampAspectRatio,
  fallbackRatioForLayout,
  isLikelyImageFile,
} from '../../utils/storage';
import { ShaderPhoto3D } from '../three/ShaderPhoto3D';
import { CurvedPhotoMarquee } from '../ui/CurvedPhotoMarquee';
import { DraggablePhotoCard } from '../ui/DraggablePhotoCard';
import { EditorialPhoto } from '../ui/EditorialPhoto';
import { usePhotoQuickMenu } from '../ui/PhotoContextMenu';
import { renderRomanticHeading } from '../ui/RomanticText';

interface HeroSectionProps {
  config: BirthdayConfig['hero'];
  herName: string;
  memories: MemoryItem[];
  photoMood?: PhotoMood;
  isAdmin?: boolean;
  onOpenFilmstripPhoto?: (index: number) => void;
  onOpenPhoto?: (src: string, caption?: string) => void;
  onAddFilmstripPhotos?: (files: File[]) => Promise<number>;
}

const FILMSTRIP_DRAG_SLOTS = [
  { pos: 'top-[10%] left-[3%] sm:left-[4%]', rot: -6 },
  { pos: 'top-[32%] left-[15%] sm:left-[13%]', rot: 4 },
  { pos: 'top-[8%] left-[30%] sm:left-[23%]', rot: -3 },
  { pos: 'top-[38%] left-[44%] sm:left-[33%]', rot: 5 },
  { pos: 'top-[12%] left-[58%] sm:left-[44%]', rot: -4 },
  { pos: 'top-[34%] right-[8%] sm:right-[36%]', rot: 3 },
  { pos: 'top-[10%] right-[16%] sm:right-[24%]', rot: -5 },
  { pos: 'top-[36%] right-[4%] sm:right-[13%]', rot: 6 },
  { pos: 'top-[14%] right-[2%] sm:right-[4%]', rot: -4 },
  { pos: 'bottom-[10%] left-[8%] sm:left-[28%]', rot: 4 },
  { pos: 'bottom-[8%] right-[22%] sm:right-[28%]', rot: -5 },
  { pos: 'bottom-[12%] right-[6%] sm:right-[8%]', rot: 3 },
];

const DEFAULT_RIBBON_PHOTOS: MemoryItem[] = Array.from({ length: 30 }, (_, i) => {
  const num = String(i + 1).padStart(2, '0');
  return {
    id: `ribbon-${num}`,
    src: `/images/memories/memory-${num}.jpg`,
    caption: `Frame ${i + 1}`,
    dateLabel: '',
    category: 'Milestones',
    layout: 'portrait',
    focusX: 50,
    focusY: 26,
  };
});

const CURVE_PATH =
  'M1 294.434C58.5872 340.935 387.926 410.938 482.583 294.434C600.905 148.8051 525.516 41.7789 427.332 104.9613C329.149 168.1436 352.902 327.723 515.041 352.302C644.752 371.966 943.56 266.94 995 241.5';

export function HeroSection({
  config,
  herName,
  memories,
  photoMood,
  isAdmin = false,
  onOpenFilmstripPhoto,
  onOpenPhoto,
  onAddFilmstripPhotos,
}: HeroSectionProps) {
  const [wishedOnce, setWishedOnce] = useState(false);
  const [filmstripMode, setFilmstripMode] = useState<'ribbon' | 'drag'>('ribbon');
  const [isFileHover, setIsFileHover] = useState(false);
  const [dropMessage, setDropMessage] = useState<string | null>(null);
  const dragStageRef = useRef<HTMLDivElement>(null);
  const sectionRef = useRef<HTMLElement>(null);
  const { openPhotoMenu } = usePhotoQuickMenu();

  useEffect(() => {
    if (prefersReducedMotion() || !sectionRef.current) return;
    const ctx = gsap.context(() => {
      gsap.from('.hero-meta-bar', {
        y: -10,
        opacity: 0,
        duration: 0.7,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
      });
      gsap.to('.hero-diptych-primary', {
        yPercent: -5,
        ease: 'none',
        scrollTrigger: {
          trigger: sectionRef.current,
          start: 'top top',
          end: 'bottom top',
          scrub: 1.1,
        },
      });
      gsap.to('.hero-diptych-secondary', {
        yPercent: 5,
        ease: 'none',
        scrollTrigger: {
          trigger: sectionRef.current,
          start: 'top top',
          end: 'bottom top',
          scrub: 1.1,
        },
      });
      gsap.from('.hero-filmstrip-wrap', {
        y: 22,
        duration: 0.8,
        ease: 'power3.out',
        clearProps: 'transform',
        scrollTrigger: {
          trigger: '.hero-filmstrip-wrap',
          start: 'top 92%',
          once: true,
        },
      });
    }, sectionRef);
    return () => ctx.revert();
  }, []);

  const primarySrc = config.primaryImage || memories[0]?.src || '/images/memories/memory-09.jpg';
  const secondarySrc =
    config.secondaryImage || memories[1]?.src || memories[0]?.src || '/images/memories/memory-02.jpg';

  const primaryMeta = memories.find((m) => m.src === primarySrc);
  const secondaryMeta = memories.find((m) => m.src === secondarySrc);

  const [primaryRatio, setPrimaryRatio] = useState(() =>
    clampAspectRatio(
      primaryMeta?.aspectRatio || (primaryMeta ? fallbackRatioForLayout(primaryMeta.layout) : 0.75),
      0.65,
      1.55
    )
  );

  const { ribbonFrames, repeatCount, tileW, tileH } = useMemo(() => {
    const source = memories.length > 0 ? memories : DEFAULT_RIBBON_PHOTOS;
    const rep = source.length >= 18 ? 1 : source.length >= 9 ? 2 : 3;
    const totalSlots = source.length * rep;
    const width = Math.max(40, Math.min(62, Math.floor((1660 - totalSlots * 3) / totalSlots)));
    const height = Math.round(width * 1.42);
    return {
      ribbonFrames: source,
      repeatCount: rep,
      tileW: width,
      tileH: height,
    };
  }, [memories]);

  const filmstripLine1 = config.filmstripLine1 || 'Happy';
  const filmstripLine2 = config.filmstripLine2 || 'Birthday';
  const filmstripAccent = config.filmstripAccent || 'Sweety';
  const filmstripLoveMessage =
    config.filmstripLoveMessage ||
    'In every quiet laugh, every stolen glance, and every ordinary day beside you, you make my whole world feel effortlessly magical. Happy Birthday, my love.';

  const moodPreset = getPhotoMoodPreset(photoMood);

  const displayTitle =
    herName && herName !== 'My Love'
      ? config.title.replace('My Love', herName)
      : config.title;

  return (
    <section
      id="hero-section"
      ref={sectionRef}
      className="relative pt-28 pb-20 sm:pb-28 px-4 sm:px-8 border-b border-[#181615]/10 overflow-hidden"
    >
      <div className="mx-auto max-w-7xl">
        {/* Top Editorial Meta Row */}
        <div className="hero-meta-bar flex flex-wrap items-center justify-between gap-4 border-b border-[#181615]/10 pb-5 text-xs uppercase tracking-[0.22em] text-[#6E6761]">
          <span>01 — {config.badge}</span>
          <span>{memories.length} Photographs &middot; 6 Chapters</span>
        </div>

        <div className="mt-12 grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
          {/* Left Editorial Headline */}
          <div className="lg:col-span-6">
            <motion.h1
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.8 }}
              className="font-serif text-5xl font-normal leading-[1.04] tracking-tight text-[#181615] sm:text-6xl xl:text-[4.5rem]"
            >
              {renderRomanticHeading(displayTitle)}
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.8, delay: 0.12 }}
              className="mt-6 max-w-lg font-serif text-xl italic leading-relaxed text-[#6E6761] sm:text-2xl"
            >
              {config.subtitle}
            </motion.p>

            <div className="mt-10 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => setWishedOnce(true)}
                className="btn-primary-editorial px-7 py-3.5 text-xs font-semibold uppercase tracking-[0.2em]"
              >
                {wishedOnce ? 'Birthday Wish Noted' : 'Make a Birthday Wish'}
              </button>

              <button
                type="button"
                onClick={() => smoothScrollTo('memories-section')}
                className="btn-secondary-editorial inline-flex items-center gap-2 px-6 py-3.5 text-xs font-medium uppercase tracking-[0.2em]"
              >
                <span>Browse Gallery</span>
                <ArrowDown className="h-3.5 w-3.5" />
              </button>
            </div>

            <AnimatePresence>
              {wishedOnce && (
                <motion.p
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mt-4 text-xs uppercase tracking-[0.18em] text-[#6D2932]"
                >
                  {config.wishedMessage ||
                    'Wishing you a year filled with calm mornings, new places, and everything you hope for.'}
                </motion.p>
              )}
            </AnimatePresence>
          </div>

          {/* Right Editorial Diptych with Live WebGL Silk Shader */}
          <div className="lg:col-span-6 grid grid-cols-12 gap-4 items-end">
            <div
              onClick={() => onOpenPhoto?.(primarySrc, primaryMeta?.caption)}
              onContextMenu={(e) =>
                openPhotoMenu(e, {
                  type: 'heroPrimary',
                  src: primarySrc,
                  label: 'Hero Main Photo',
                  momentText: `${config.badge} ${config.title} ${config.subtitle} celebration smile`,
                })
              }
              className="hero-diptych-primary col-span-7 cursor-pointer overflow-hidden bg-[#EAE4DC] shadow-[0_24px_60px_rgba(24,22,21,0.1)]"
            >
              <div style={{ aspectRatio: String(primaryRatio) }} className="w-full transition-[aspect-ratio] duration-300">
                <ShaderPhoto3D
                  imageUrl={primarySrc}
                  focusX={primaryMeta?.focusX}
                  focusY={primaryMeta?.focusY}
                  mood={photoMood}
                  onDimensions={(w, h) => setPrimaryRatio(clampAspectRatio(w / h, 0.65, 1.55))}
                  className="h-full w-full"
                />
              </div>
            </div>

            <div
              onClick={() => onOpenPhoto?.(secondarySrc, secondaryMeta?.caption)}
              onContextMenu={(e) =>
                openPhotoMenu(e, {
                  type: 'heroSecondary',
                  src: secondarySrc,
                  label: 'Hero Second Photo',
                  momentText: `${config.subtitle} evening celebration romantic couple`,
                })
              }
              className="hero-diptych-secondary col-span-5 cursor-pointer overflow-hidden bg-[#EAE4DC] shadow-[0_20px_50px_rgba(24,22,21,0.08)]"
            >
              <EditorialPhoto
                src={secondarySrc}
                alt={secondaryMeta?.caption || 'Evening celebration'}
                mood={photoMood}
                focusX={secondaryMeta?.focusX}
                focusY={secondaryMeta?.focusY}
                fallbackRatio={
                  secondaryMeta?.aspectRatio ||
                  (secondaryMeta ? fallbackRatioForLayout(secondaryMeta.layout) : 0.75)
                }
                orientLock={secondaryMeta?.orientLock}
                minRatio={0.65}
                maxRatio={1.55}
                loading="eager"
                className="w-full transition-[aspect-ratio] duration-300"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Interactive Filmstrip (Loop Scrubbing + Free Drag + Click to Open + Drag & Drop Upload) */}
      <div
        className="hero-filmstrip-wrap mt-16 sm:mt-20"
        onDragOver={(e) => {
          if (isAdmin && e.dataTransfer?.types?.includes('Files')) {
            e.preventDefault();
            setIsFileHover(true);
          }
        }}
        onDragLeave={() => setIsFileHover(false)}
        onDrop={async (e) => {
          if (!isAdmin || !e.dataTransfer?.files?.length) return;
          e.preventDefault();
          setIsFileHover(false);
          const imageFiles = Array.from(e.dataTransfer.files).filter(isLikelyImageFile);
          if (imageFiles.length > 0 && onAddFilmstripPhotos) {
            const added = await onAddFilmstripPhotos(imageFiles);
            if (added > 0) {
              setDropMessage(`Added ${added} photo${added === 1 ? '' : 's'} to Filmstrip & Gallery`);
              window.setTimeout(() => setDropMessage(null), 3500);
            }
          }
        }}
      >
        <div className="mx-auto max-w-7xl mb-4 flex flex-wrap items-center justify-between gap-3 text-[10px] uppercase tracking-[0.22em] text-[#6E6761]">
          <div className="flex items-center gap-3">
            <span>Interactive Filmstrip</span>
            <span className="hidden sm:inline text-[#6E6761]/70">
              {filmstripMode === 'ribbon'
                ? 'Drag to scrub · Click any photo to open'
                : 'Drag prints freely · Click any photo to open'}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setFilmstripMode('ribbon')}
              className={`px-2.5 py-1 border transition-colors ${
                filmstripMode === 'ribbon'
                  ? 'border-[#181615] bg-[#181615] text-[#F7F4EF]'
                  : 'border-[#181615]/15 bg-white text-[#6E6761] hover:text-[#181615]'
              }`}
            >
              Loop Ribbon
            </button>
            <button
              type="button"
              onClick={() => setFilmstripMode('drag')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 border transition-colors ${
                filmstripMode === 'drag'
                  ? 'border-[#181615] bg-[#181615] text-[#F7F4EF]'
                  : 'border-[#181615]/15 bg-white text-[#6E6761] hover:text-[#181615]'
              }`}
            >
              <Move className="h-3 w-3" />
              <span>Drag Photos</span>
            </button>
            {isAdmin && onAddFilmstripPhotos && (
              <label className="cursor-pointer inline-flex items-center gap-1 px-2.5 py-1 border border-[#6D2932]/35 bg-white text-[#6D2932] hover:bg-[#6D2932] hover:text-white transition-colors">
                <ImagePlus className="h-3 w-3" />
                <span>Add / Drop Photos</span>
                <input
                  type="file"
                  accept={ACCEPTED_IMAGE_FORMATS}
                  multiple
                  onChange={async (e) => {
                    const files = Array.from(e.target.files || []);
                    e.target.value = '';
                    if (files.length === 0) return;
                    const added = await onAddFilmstripPhotos(files);
                    if (added > 0) {
                      setDropMessage(
                        `Added ${added} photo${added === 1 ? '' : 's'} to Filmstrip & Gallery`
                      );
                      window.setTimeout(() => setDropMessage(null), 3500);
                    }
                  }}
                  className="hidden"
                />
              </label>
            )}
          </div>
        </div>

        {(isFileHover || dropMessage) && (
          <div className="mx-auto max-w-7xl mb-3 border border-dashed border-[#6D2932]/50 bg-white px-4 py-2 text-center text-xs text-[#6D2932]">
            {isFileHover ? 'Release to add photos directly onto Interactive Filmstrip' : dropMessage}
          </div>
        )}

        {filmstripMode === 'ribbon' ? (
          <div className="relative left-1/2 mt-4 w-screen -translate-x-1/2 border-y border-[#181615]/10 bg-[#FAF8F4] overflow-hidden min-h-[600px] sm:min-h-[700px] lg:min-h-[860px] flex flex-col justify-between sm:block">
            {/* Left Editorial Title & Love Message Overlay */}
            <div className="relative z-20 pointer-events-none mx-auto w-full max-w-7xl px-6 sm:px-12 pt-8 sm:pt-20 lg:pt-28">
              <div className="max-w-[300px] sm:max-w-[350px] bg-[#FAF8F4]/80 sm:bg-transparent backdrop-blur-[2px] sm:backdrop-blur-none p-2 sm:p-0">
                <h2 className="font-sans tracking-[-0.03em] leading-[0.95] text-[3.1rem] sm:text-[4.1rem] lg:text-[4.85rem]">
                  <span className="block font-light text-[#181615]">{filmstripLine1}</span>
                  <span className="block font-bold text-[#181615]">{filmstripLine2}</span>
                  <span className="block font-bold text-[#F28C00]">{filmstripAccent}</span>
                </h2>
                <div className="my-5 h-[1.5px] w-11 bg-[#C68B3C]" />
                <p className="text-sm sm:text-[15px] leading-[1.68] text-[#4E4741]">
                  {filmstripLoveMessage}
                </p>
              </div>
            </div>

            {/* Large Full-Width Curved Filmstrip Showcase */}
            <div className="relative z-10 sm:absolute sm:inset-0 flex items-center justify-center pb-6 sm:pb-0">
              <div className="w-[185vw] sm:w-[122vw] lg:w-[112vw] max-w-[1840px] shrink-0 -rotate-[8deg] sm:translate-x-[5%] sm:translate-y-2">
                <CurvedPhotoMarquee
                  path={CURVE_PATH}
                  viewBox="0 0 996 460"
                  baseVelocity={5}
                  slowdownOnHover={true}
                  draggable={true}
                  repeat={repeatCount}
                  dragSensitivity={0.08}
                  dragVelocityDecay={0.98}
                  slowDownFactor={0.05}
                  slowDownSpringConfig={{ damping: 60, stiffness: 300 }}
                  showPath={false}
                  grabCursor={true}
                  className="w-full aspect-[996/460]"
                >
                  {ribbonFrames.map((frame, i) => (
                    <button
                      key={`${i}-${frame.id}`}
                      type="button"
                      onClick={() => onOpenFilmstripPhoto?.(i % ribbonFrames.length)}
                      onContextMenu={(e) =>
                        openPhotoMenu(e, {
                          type: 'memory',
                          memoryId: frame.id,
                          src: frame.src,
                          label: `Filmstrip Photo`,
                        })
                      }
                      style={{
                        width: `${tileW}px`,
                        height: `${tileH}px`,
                        filter: moodPreset.cssFilter === 'none' ? undefined : moodPreset.cssFilter,
                      }}
                      aria-label="Open filmstrip photograph"
                      className="cursor-pointer overflow-hidden border border-[#181615]/15 bg-white p-0 shadow-[0_6px_18px_rgba(24,22,21,0.1)] transition-transform duration-300 ease-out hover:scale-105 focus:outline-none"
                    >
                      <img
                        src={frame.src}
                        alt={frame.caption || `Frame ${i + 1}`}
                        draggable={false}
                        style={{
                          objectPosition: `${frame.focusX ?? 50}% ${frame.focusY ?? 24}%`,
                        }}
                        className="h-full w-full object-cover grayscale transition-[filter] duration-300 ease-out hover:grayscale-0"
                      />
                    </button>
                  ))}
                </CurvedPhotoMarquee>
              </div>
            </div>
          </div>
        ) : (
          <div
            ref={dragStageRef}
            className="mx-auto max-w-7xl relative h-[520px] sm:h-[640px] lg:h-[720px] w-full overflow-hidden border border-[#181615]/12 bg-[#FAF8F4]"
            style={{
              backgroundImage:
                'linear-gradient(rgba(24,22,21,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(24,22,21,0.04) 1px, transparent 1px)',
              backgroundSize: '36px 36px',
            }}
          >
            <div className="pointer-events-none relative z-10 p-6 sm:p-10 max-w-[300px]">
              <h2 className="font-sans tracking-[-0.03em] leading-[0.95] text-4xl sm:text-5xl">
                <span className="block font-light text-[#181615]">{filmstripLine1}</span>
                <span className="block font-bold text-[#181615]">{filmstripLine2}</span>
                <span className="block font-bold text-[#F28C00]">{filmstripAccent}</span>
              </h2>
              <div className="my-4 h-[1.5px] w-10 bg-[#C68B3C]" />
              <p className="text-xs sm:text-sm leading-relaxed text-[#4E4741]">{filmstripLoveMessage}</p>
            </div>
            {ribbonFrames.slice(0, FILMSTRIP_DRAG_SLOTS.length).map((frame, i) => {
              const slot = FILMSTRIP_DRAG_SLOTS[i];
              return (
                <DraggablePhotoCard
                  key={`drag-${frame.id}`}
                  constraintsRef={dragStageRef}
                  initialRotate={slot.rot}
                  onClick={() => onOpenFilmstripPhoto?.(i)}
                  className={`group absolute ${slot.pos} w-32 sm:w-44 bg-white p-1.5 border border-[#181615]/12 shadow-[0_12px_30px_rgba(24,22,21,0.14)]`}
                >
                  <div
                    onContextMenu={(e) =>
                      openPhotoMenu(e, {
                        type: 'memory',
                        memoryId: frame.id,
                        src: frame.src,
                        label: `Filmstrip Photo`,
                      })
                    }
                    className="aspect-[3/4] overflow-hidden bg-[#EAE4DC]"
                  >
                    <img
                      src={frame.src}
                      alt={frame.caption || `Frame ${i + 1}`}
                      draggable={false}
                      style={{
                        objectPosition: `${frame.focusX ?? 50}% ${frame.focusY ?? 24}%`,
                        filter: moodPreset.cssFilter === 'none' ? undefined : moodPreset.cssFilter,
                      }}
                      className="h-full w-full object-cover grayscale transition-[filter] duration-300 ease-out group-hover:grayscale-0 pointer-events-none"
                    />
                  </div>
                </DraggablePhotoCard>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
