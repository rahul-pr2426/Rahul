import { useEffect, useMemo, useRef, useState, PointerEvent } from 'react';
import { motion } from 'framer-motion';
import {
  ChevronLeft,
  ChevronRight,
  Globe,
  ImagePlus,
  Layers,
  LayoutGrid,
  Orbit,
  ZoomIn,
} from 'lucide-react';
import { BirthdayConfig, MemoryItem, PhotoMood } from '../../types/birthday';
import { gsap, prefersReducedMotion, smoothScrollTo } from '../../utils/cinemaScroll';
import { getPhotoMoodPreset } from '../../utils/photoEnhancer';
import { clampAspectRatio, cleanUploadedCaption, fallbackRatioForLayout } from '../../utils/storage';
import { DraggablePhotoCard } from '../ui/DraggablePhotoCard';
import { EditorialPhoto } from '../ui/EditorialPhoto';
import { usePhotoQuickMenu } from '../ui/PhotoContextMenu';
import { PhotoLightbox } from '../ui/PhotoLightbox';

interface MemoriesGallerySectionProps {
  config: BirthdayConfig['memoriesSection'];
  photoMood?: PhotoMood;
  onOpenPhotosManager?: () => void;
}

function TiltMemoryCard({
  item,
  index,
  photoMood,
  onSelect,
}: {
  item: MemoryItem;
  index: number;
  photoMood?: PhotoMood;
  onSelect: () => void;
}) {
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, hovered: false });
  const { openPhotoMenu } = usePhotoQuickMenu();
  const displayCaption = cleanUploadedCaption(item.caption || '');

  const handleMove = (e: PointerEvent<HTMLButtonElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    setTilt({
      rx: (0.5 - py) * 6,
      ry: (px - 0.5) * 8,
      hovered: true,
    });
  };

  const resetTilt = () => {
    setTilt({ rx: 0, ry: 0, hovered: false });
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-40px' }}
      transition={{ duration: 0.55, delay: (index % 4) * 0.04 }}
      className="mb-5 break-inside-avoid perspective-1200"
    >
      <button
        type="button"
        onClick={onSelect}
        onContextMenu={(e) =>
          openPhotoMenu(e, {
            type: 'memory',
            memoryId: item.id,
            src: item.src,
            label: `Gallery Photo`,
          })
        }
        onPointerMove={handleMove}
        onPointerLeave={resetTilt}
        style={{
          transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) scale(${tilt.hovered ? 1.01 : 1})`,
          transition: tilt.hovered ? 'transform 0.12s ease-out' : 'transform 0.45s ease-out',
        }}
        className="group relative flex w-full flex-col overflow-hidden bg-white text-left border border-[#181615]/10 shadow-[0_12px_35px_rgba(24,22,21,0.06)] transition-shadow hover:shadow-[0_20px_50px_rgba(24,22,21,0.12)] focus:outline-none"
      >
        <div className="relative w-full">
          <EditorialPhoto
            src={item.src}
            alt={displayCaption}
            mood={photoMood}
            focusX={item.focusX}
            focusY={item.focusY}
            fallbackRatio={item.aspectRatio || fallbackRatioForLayout(item.layout)}
            orientLock={item.orientLock}
            minRatio={0.58}
            maxRatio={1.9}
            imgClassName="group-hover:scale-[1.03]"
          />
          <span className="absolute right-3 top-3 flex h-7 w-7 items-center justify-center bg-white/90 text-[#181615] opacity-0 transition-opacity group-hover:opacity-100 shadow-sm">
            <ZoomIn className="h-3.5 w-3.5" />
          </span>
        </div>

        {displayCaption && (
          <div className="border-t border-[#181615]/10 bg-white px-4 py-3.5">
            <p className="font-serif text-sm sm:text-base leading-snug text-[#181615] line-clamp-2">
              {displayCaption}
            </p>
          </div>
        )}
      </button>
    </motion.div>
  );
}

function OrbitCarousel3D({
  items,
  photoMood,
  onSelect,
}: {
  items: MemoryItem[];
  photoMood?: PhotoMood;
  onSelect: (idx: number) => void;
}) {
  const [rotationOffset, setRotationOffset] = useState(0);
  const [ratios, setRatios] = useState<Record<string, number>>({});
  const displayItems = items.slice(0, 10);
  const radius = typeof window !== 'undefined' && window.innerWidth < 640 ? 235 : 430;
  const moodPreset = getPhotoMoodPreset(photoMood);
  const { openPhotoMenu } = usePhotoQuickMenu();

  return (
    <div className="relative flex flex-col items-center py-6">
      <div className="relative h-[340px] sm:h-[420px] w-full flex items-center justify-center overflow-hidden perspective-1200">
        <div
          className="relative h-[240px] w-[150px] sm:h-[310px] sm:w-[220px] preserve-3d transition-transform duration-700 ease-out"
          style={{
            transform: `rotateX(-4deg) rotateY(${rotationOffset}deg)`,
          }}
        >
          {displayItems.map((item, idx) => {
            const angle = (idx / displayItems.length) * 360;
            const itemRatio =
              item.orientLock === 'portrait'
                ? 0.75
                : item.orientLock === 'landscape'
                  ? 1.35
                  : ratios[item.id] ??
                    clampAspectRatio(
                      item.aspectRatio || fallbackRatioForLayout(item.layout),
                      0.72,
                      1.45
                    );
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelect(idx)}
                onContextMenu={(e) =>
                  openPhotoMenu(e, {
                    type: 'memory',
                    memoryId: item.id,
                    src: item.src,
                    label: `3D Orbit Photo`,
                  })
                }
                style={{
                  transform: `translateY(-50%) rotateY(${angle}deg) translateZ(${radius}px)`,
                  aspectRatio: String(itemRatio),
                }}
                className="group absolute inset-x-0 top-1/2 max-h-[240px] sm:max-h-[300px] w-full overflow-hidden border border-[#181615]/15 bg-white shadow-[0_20px_50px_rgba(24,22,21,0.16)]"
              >
                <img
                  src={item.src}
                  alt={cleanUploadedCaption(item.caption || '')}
                  onLoad={(e) => {
                    const img = e.currentTarget;
                    if (img.naturalWidth && img.naturalHeight) {
                      const next = clampAspectRatio(img.naturalWidth / img.naturalHeight, 0.72, 1.45);
                      setRatios((prev) =>
                        prev[item.id] === next ? prev : { ...prev, [item.id]: next }
                      );
                    }
                  }}
                  style={{
                    objectPosition: `${item.focusX ?? 50}% ${item.focusY ?? 24}%`,
                    filter: moodPreset.cssFilter === 'none' ? undefined : moodPreset.cssFilter,
                  }}
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                {cleanUploadedCaption(item.caption || '') && (
                  <>
                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
                    <div className="absolute bottom-2.5 left-3 right-3 text-left">
                      <p className="font-serif text-xs text-white line-clamp-2">
                        {cleanUploadedCaption(item.caption || '')}
                      </p>
                    </div>
                  </>
                )}
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-4 flex items-center gap-4">
        <button
          type="button"
          onClick={() => setRotationOffset((r) => r + 360 / displayItems.length)}
          className="btn-secondary-editorial flex items-center gap-2 px-5 py-2 text-[11px] uppercase tracking-widest"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
          <span>Previous</span>
        </button>
        <span className="text-xs text-[#6E6761]">Select any frame to expand</span>
        <button
          type="button"
          onClick={() => setRotationOffset((r) => r - 360 / displayItems.length)}
          className="btn-secondary-editorial flex items-center gap-2 px-5 py-2 text-[11px] uppercase tracking-widest"
        >
          <span>Next</span>
          <ChevronRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}

const TABLE_OFFSETS = [
  { pos: 'top-[6%] left-[4%] sm:left-[8%]', rot: -6 },
  { pos: 'top-[10%] left-[32%] sm:left-[35%]', rot: 4 },
  { pos: 'top-[8%] right-[4%] sm:right-[10%]', rot: -4 },
  { pos: 'top-[36%] left-[8%] sm:left-[15%]', rot: 6 },
  { pos: 'top-[34%] left-[40%]', rot: -3 },
  { pos: 'top-[35%] right-[6%] sm:right-[14%]', rot: 7 },
  { pos: 'bottom-[8%] left-[10%] sm:left-[18%]', rot: -5 },
  { pos: 'bottom-[10%] left-[42%]', rot: 3 },
  { pos: 'bottom-[8%] right-[8%] sm:right-[16%]', rot: -6 },
];

function TabletopPrintCard({
  item,
  slot,
  photoMood,
  deskRef,
  onSelect,
}: {
  item: MemoryItem;
  slot: { pos: string; rot: number };
  photoMood?: PhotoMood;
  deskRef: React.RefObject<HTMLDivElement | null>;
  onSelect: () => void;
}) {
  const { openPhotoMenu } = usePhotoQuickMenu();
  const effectiveRatio =
    item.orientLock === 'portrait'
      ? 0.75
      : item.orientLock === 'landscape'
        ? 1.35
        : clampAspectRatio(item.aspectRatio || fallbackRatioForLayout(item.layout), 0.65, 1.75);

  const widthClass =
    effectiveRatio < 0.88 ? 'w-36 sm:w-44' : effectiveRatio > 1.3 ? 'w-48 sm:w-56' : 'w-44 sm:w-52';

  return (
    <DraggablePhotoCard
      constraintsRef={deskRef}
      initialRotate={slot.rot}
      onClick={onSelect}
      className={`group absolute ${slot.pos} ${widthClass} bg-white p-2.5 pb-4 border border-[#181615]/10 shadow-[0_18px_40px_rgba(24,22,21,0.14)]`}
    >
      <div
        onDoubleClick={onSelect}
        onContextMenu={(e) =>
          openPhotoMenu(e, {
            type: 'memory',
            memoryId: item.id,
            src: item.src,
            label: `Tabletop Photo`,
          })
        }
        className="relative"
      >
        <EditorialPhoto
          src={item.src}
          alt={item.caption}
          mood={photoMood}
          focusX={item.focusX}
          focusY={item.focusY}
          fallbackRatio={item.aspectRatio || fallbackRatioForLayout(item.layout)}
          orientLock={item.orientLock}
          minRatio={0.65}
          maxRatio={1.75}
          draggable={false}
          imgClassName="pointer-events-none"
        />
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onSelect();
          }}
          aria-label="Open photograph"
          className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center bg-white/90 text-[#181615] opacity-0 transition-opacity group-hover:opacity-100 shadow-sm"
        >
          <ZoomIn className="h-3.5 w-3.5" />
        </button>
        {cleanUploadedCaption(item.caption || '') && (
          <p className="pt-2.5 font-serif text-xs leading-snug text-[#181615] line-clamp-1">
            {cleanUploadedCaption(item.caption || '')}
          </p>
        )}
      </div>
    </DraggablePhotoCard>
  );
}

function InteractiveTabletopView({
  items,
  photoMood,
  onSelect,
}: {
  items: MemoryItem[];
  photoMood?: PhotoMood;
  onSelect: (idx: number) => void;
}) {
  const deskRef = useRef<HTMLDivElement>(null);
  const prints = items.slice(0, TABLE_OFFSETS.length);

  return (
    <div className="border border-[#181615]/12 bg-[#EFEAE2]">
      <div className="border-b border-[#181615]/10 bg-[#F7F4EF]/80 px-4 py-2.5 text-[10px] uppercase tracking-[0.22em] text-[#6E6761]">
        Studio Light Table &middot; Drag prints to rearrange &middot; Double-click to open
      </div>
      <div
        ref={deskRef}
        className="relative h-[580px] sm:h-[640px] w-full overflow-hidden"
        style={{
          backgroundImage:
            'linear-gradient(rgba(24,22,21,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(24,22,21,0.06) 1px, transparent 1px)',
          backgroundSize: '40px 40px',
        }}
      >
        {prints.map((item, idx) => (
          <TabletopPrintCard
            key={item.id}
            item={item}
            slot={TABLE_OFFSETS[idx]}
            photoMood={photoMood}
            deskRef={deskRef}
            onSelect={() => onSelect(idx)}
          />
        ))}
      </div>
    </div>
  );
}

export function MemoriesGallerySection({
  config,
  photoMood,
  onOpenPhotosManager,
}: MemoriesGallerySectionProps) {
  const [filter, setFilter] = useState<string>('All');
  const [viewMode, setViewMode] = useState<'wall' | 'orbit' | 'tabletop'>('wall');
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (prefersReducedMotion() || !sectionRef.current) return;
    const ctx = gsap.context(() => {
      gsap.from('.memories-header-wrap', {
        y: 20,
        duration: 0.75,
        ease: 'power3.out',
        clearProps: 'transform',
        scrollTrigger: {
          trigger: sectionRef.current,
          start: 'top 90%',
          once: true,
        },
      });
    }, sectionRef);
    return () => ctx.revert();
  }, []);

  const categories = ['All', 'Favorites', 'Milestones', 'Cozy Dates', 'Adventures', 'Little Moments'];

  const filteredItems = useMemo(() => {
    if (filter === 'All') return config.items;
    if (filter === 'Favorites') return config.items.filter((i) => i.favorite);
    return config.items.filter((i) => i.category === filter);
  }, [config.items, filter]);

  return (
    <section
      id="memories-section"
      ref={sectionRef}
      className="relative py-24 px-4 sm:px-8 border-b border-[#181615]/10"
    >
      <div className="mx-auto max-w-7xl">
        {/* Header */}
        <div className="memories-header-wrap flex flex-col gap-4 md:flex-row md:items-end md:justify-between border-b border-[#181615]/10 pb-8">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.26em] text-[#6D2932]">
              02 — Photography Archive ({config.items.length})
            </p>
            <h2 className="mt-3 font-serif text-4xl font-normal text-[#181615] sm:text-5xl">
              {config.title}
            </h2>
          </div>
          <p className="max-w-md text-sm text-[#6E6761] leading-relaxed">
            {config.subtitle}
          </p>
        </div>

        {/* Filters & View Modes */}
        <div className="mt-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  setFilter(cat);
                  setLightboxIdx(null);
                }}
                className={`px-3.5 py-1.5 text-xs font-medium transition-all ${
                  filter === cat
                    ? 'bg-[#181615] text-[#F7F4EF]'
                    : 'border border-[#181615]/15 text-[#6E6761] hover:border-[#181615] hover:text-[#181615]'
                }`}
              >
                {cat === 'All' ? `All (${config.items.length})` : cat}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setViewMode('wall')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium transition-all ${
                viewMode === 'wall'
                  ? 'bg-[#181615] text-[#F7F4EF]'
                  : 'border border-[#181615]/15 text-[#6E6761] hover:text-[#181615]'
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              <span>Archive Wall</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('orbit')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium transition-all ${
                viewMode === 'orbit'
                  ? 'bg-[#181615] text-[#F7F4EF]'
                  : 'border border-[#181615]/15 text-[#6E6761] hover:text-[#181615]'
              }`}
            >
              <Orbit className="h-3.5 w-3.5" />
              <span>3D Orbit</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('tabletop')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium transition-all ${
                viewMode === 'tabletop'
                  ? 'bg-[#181615] text-[#F7F4EF]'
                  : 'border border-[#181615]/15 text-[#6E6761] hover:text-[#181615]'
              }`}
            >
              <Layers className="h-3.5 w-3.5" />
              <span>Tabletop</span>
            </button>
            <button
              type="button"
              onClick={() => smoothScrollTo('memory-galaxy-section')}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium border border-[#31b8c6]/40 bg-[#0d1921] text-[#8ef0f9] hover:bg-[#132632] transition-all"
            >
              <Globe className="h-3.5 w-3.5" />
              <span>3D Galaxy</span>
            </button>
            {onOpenPhotosManager && (
              <button
                type="button"
                onClick={onOpenPhotosManager}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium border border-[#6D2932]/40 text-[#6D2932] hover:bg-[#6D2932] hover:text-white transition-all"
              >
                <ImagePlus className="h-3.5 w-3.5" />
                <span>Replace / Upload Photos</span>
              </button>
            )}
          </div>
        </div>

        {/* Gallery Body */}
        <div className="mt-10">
          {viewMode === 'wall' ? (
            <div
              className={
                filteredItems.length <= 4
                  ? 'columns-1 sm:columns-2 gap-5'
                  : 'columns-1 sm:columns-2 lg:columns-3 gap-5'
              }
            >
              {filteredItems.map((item, idx) => (
                <TiltMemoryCard
                  key={item.id}
                  item={item}
                  index={idx}
                  photoMood={photoMood}
                  onSelect={() => setLightboxIdx(idx)}
                />
              ))}
            </div>
          ) : viewMode === 'orbit' ? (
            <OrbitCarousel3D
              items={filteredItems}
              photoMood={photoMood}
              onSelect={(idx) => setLightboxIdx(idx)}
            />
          ) : (
            <InteractiveTabletopView
              items={filteredItems}
              photoMood={photoMood}
              onSelect={(idx) => setLightboxIdx(idx)}
            />
          )}
        </div>
      </div>

      <PhotoLightbox
        items={filteredItems}
        activeIndex={lightboxIdx}
        photoMood={photoMood}
        onChangeIndex={setLightboxIdx}
        onClose={() => setLightboxIdx(null)}
      />
    </section>
  );
}
