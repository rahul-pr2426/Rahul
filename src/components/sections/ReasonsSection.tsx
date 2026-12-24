import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { BirthdayConfig, MemoryItem, PhotoMood } from '../../types/birthday';
import { gsap, prefersReducedMotion } from '../../utils/cinemaScroll';
import { clampAspectRatio, fallbackRatioForLayout } from '../../utils/storage';
import { ShaderPhoto3D } from '../three/ShaderPhoto3D';
import { usePhotoQuickMenu } from '../ui/PhotoContextMenu';

interface ReasonsSectionProps {
  config: BirthdayConfig['reasonsSection'];
  memories?: MemoryItem[];
  photoMood?: PhotoMood;
  onOpenPhoto?: (src: string, caption?: string) => void;
}

const DEFAULT_FEATURED_PHOTOS = [
  '/images/memories/memory-09.jpg',
  '/images/memories/memory-14.jpg',
  '/images/memories/memory-12.jpg',
  '/images/memories/memory-16.jpg',
  '/images/memories/memory-05.jpg',
  '/images/memories/memory-06.jpg',
  '/images/memories/memory-15.jpg',
  '/images/memories/memory-13.jpg',
];

export function ReasonsSection({ config, memories, photoMood, onOpenPhoto }: ReasonsSectionProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [frameRatio, setFrameRatio] = useState(0.75);
  const sectionRef = useRef<HTMLElement>(null);
  const { openPhotoMenu } = usePhotoQuickMenu();

  useEffect(() => {
    if (prefersReducedMotion() || !sectionRef.current) return;
    const ctx = gsap.context(() => {
      gsap.from('.reason-index-row', {
        y: 16,
        stagger: 0.04,
        duration: 0.55,
        ease: 'power2.out',
        clearProps: 'transform',
        scrollTrigger: {
          trigger: '.reasons-list-wrap',
          start: 'top 92%',
          once: true,
        },
      });
    }, sectionRef);
    return () => ctx.revert();
  }, [config.reasons.length]);
  const activeReason = config.reasons[activeIndex] || config.reasons[0];
  const photos =
    config.featuredImages && config.featuredImages.length > 0
      ? config.featuredImages
      : DEFAULT_FEATURED_PHOTOS;
  const photoUrl = activeReason.image || photos[activeIndex % photos.length];
  const matchedMemory = memories?.find((m) => m.src === photoUrl);

  const handleNext = () => {
    setActiveIndex((prev) => (prev + 1) % config.reasons.length);
  };

  return (
    <section
      id="reasons-section"
      ref={sectionRef}
      className="relative py-28 px-4 sm:px-8 border-b border-[#181615]/10"
    >
      <div className="mx-auto max-w-7xl">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between border-b border-[#181615]/10 pb-8">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.26em] text-[#6D2932]">
              05 — In Detail
            </p>
            <h2 className="mt-3 font-serif text-4xl font-normal text-[#181615] sm:text-5xl">
              {config.title}
            </h2>
          </div>
          <p className="max-w-md text-sm text-[#6E6761] leading-relaxed">
            {config.subtitle || 'Twelve quiet details worth putting into words.'}
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-12 lg:grid-cols-12 items-start">
          {/* Left Featured WebGL Shader Frame + Selected Statement */}
          <div className="lg:col-span-6 lg:sticky lg:top-24">
            <div
              onClick={() => onOpenPhoto?.(photoUrl, activeReason.title)}
              onContextMenu={(e) =>
                openPhotoMenu(e, {
                  type: 'reason',
                  index: activeIndex,
                  src: photoUrl,
                  label: `Note ${String(activeIndex + 1).padStart(2, '0')}: ${activeReason.title}`,
                  momentText: `${activeReason.title} ${activeReason.detail}`,
                })
              }
              className="cursor-pointer overflow-hidden bg-[#EAE4DC] shadow-[0_24px_60px_rgba(24,22,21,0.08)]"
            >
              <div
                style={{
                  aspectRatio: String(
                    matchedMemory?.aspectRatio
                      ? clampAspectRatio(matchedMemory.aspectRatio, 0.72, 1.55)
                      : matchedMemory
                        ? fallbackRatioForLayout(matchedMemory.layout)
                        : frameRatio
                  ),
                }}
                className="w-full transition-[aspect-ratio] duration-300"
              >
                <ShaderPhoto3D
                  imageUrl={photoUrl}
                  focusX={matchedMemory?.focusX}
                  focusY={matchedMemory?.focusY}
                  mood={photoMood}
                  onDimensions={(w, h) => setFrameRatio(clampAspectRatio(w / h, 0.72, 1.55))}
                  className="h-full w-full"
                />
              </div>
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={activeReason.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.3 }}
                className="mt-6 border-t border-[#181615]/15 pt-6"
              >
                <div className="flex items-center justify-between text-xs uppercase tracking-[0.2em] text-[#6E6761]">
                  <span>
                    {String(activeIndex + 1).padStart(2, '0')} /{' '}
                    {String(config.reasons.length).padStart(2, '0')}
                  </span>
                  <button
                    type="button"
                    onClick={handleNext}
                    className="inline-flex items-center gap-1.5 font-semibold text-[#181615] hover:text-[#6D2932] transition-colors"
                  >
                    <span>Next</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>

                <h3 className="mt-3 font-serif text-3xl sm:text-4xl font-normal text-[#181615]">
                  {activeReason.title}
                </h3>
                <p className="mt-3 text-base text-[#6E6761] leading-relaxed">
                  {activeReason.detail}
                </p>
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Right Architectural Index List */}
          <div className="reasons-list-wrap lg:col-span-6 border-t border-[#181615]/10">
            {config.reasons.map((r, idx) => {
              const selected = idx === activeIndex;
              return (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  className={`reason-index-row group flex w-full items-baseline justify-between gap-4 border-b border-[#181615]/10 py-4 text-left transition-colors ${
                    selected ? 'bg-[#EFEAE2]/75 px-4' : 'hover:bg-[#EFEAE2]/40 px-2'
                  }`}
                >
                  <div className="flex items-baseline gap-5">
                    <span
                      className={`text-xs tracking-[0.2em] ${
                        selected ? 'font-semibold text-[#6D2932]' : 'text-[#6E6761]'
                      }`}
                    >
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <span
                      className={`font-serif text-xl sm:text-2xl ${
                        selected ? 'text-[#181615] font-medium' : 'text-[#181615]/80'
                      }`}
                    >
                      {r.title}
                    </span>
                  </div>
                  <ArrowRight
                    className={`h-3.5 w-3.5 shrink-0 transition-transform ${
                      selected
                        ? 'text-[#6D2932] translate-x-0'
                        : 'text-[#6E6761] opacity-0 group-hover:opacity-100'
                    }`}
                  />
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
