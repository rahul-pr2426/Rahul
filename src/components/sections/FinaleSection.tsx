import { useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { RotateCcw } from 'lucide-react';
import { BirthdayConfig, MemoryItem, PhotoMood } from '../../types/birthday';
import { gsap, prefersReducedMotion } from '../../utils/cinemaScroll';
import { fallbackRatioForLayout } from '../../utils/storage';
import { EditorialPhoto } from '../ui/EditorialPhoto';
import { usePhotoQuickMenu } from '../ui/PhotoContextMenu';
import { renderRomanticHeading } from '../ui/RomanticText';

interface FinaleSectionProps {
  config: BirthdayConfig['finaleSection'];
  senderName: string;
  memories?: MemoryItem[];
  photoMood?: PhotoMood;
  onReplay: () => void;
  onOpenPhoto?: (src: string, caption?: string) => void;
}

export function FinaleSection({
  config,
  senderName,
  memories,
  photoMood,
  onReplay,
  onOpenPhoto,
}: FinaleSectionProps) {
  const src = config.image || '/images/memories/memory-11.jpg';
  const matched = memories?.find((m) => m.src === src);
  const sectionRef = useRef<HTMLElement>(null);
  const { openPhotoMenu } = usePhotoQuickMenu();

  useEffect(() => {
    if (prefersReducedMotion() || !sectionRef.current) return;
    const ctx = gsap.context(() => {
      gsap.from('.finale-frame-settle', {
        scale: 1.04,
        y: 18,
        duration: 0.9,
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

  return (
    <section
      id="finale-section"
      ref={sectionRef}
      className="relative bg-[#141210] text-[#F7F4EF] border-t border-white/10 py-24 px-4 sm:px-8"
    >
      <div className="mx-auto max-w-4xl text-center">
        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.7 }}
          className="mx-auto mb-10 max-w-md"
        >
          <div
            onClick={() => onOpenPhoto?.(src, config.headline)}
            onContextMenu={(e) =>
              openPhotoMenu(e, {
                type: 'finale',
                src,
                label: 'Finale Photo',
                momentText: `${config.headline} ${config.subtext} forever dance night fairy lights love`,
              })
            }
            className="finale-frame-settle cursor-pointer overflow-hidden border border-white/15 p-1.5"
          >
            <EditorialPhoto
              src={src}
              alt="Terrace evening"
              mood={photoMood}
              focusX={matched?.focusX}
              focusY={matched?.focusY}
              fallbackRatio={
                matched?.aspectRatio || (matched ? fallbackRatioForLayout(matched.layout) : 1.6)
              }
              orientLock={matched?.orientLock}
              minRatio={0.72}
              maxRatio={1.8}
            />
          </div>
        </motion.div>

        <h2 className="font-serif text-4xl font-normal text-[#F7F4EF] sm:text-6xl">
          {renderRomanticHeading(config.headline)}
        </h2>

        <p className="mx-auto mt-5 max-w-xl font-serif text-lg italic text-white/75 sm:text-2xl">
          {config.subtext}
        </p>

        {senderName && (
          <p className="mt-6 text-xs uppercase tracking-[0.28em] text-[#D8C5A8]">
            &mdash; {senderName}
          </p>
        )}

        <div className="mt-10">
          <button
            type="button"
            onClick={onReplay}
            className="group inline-flex items-center gap-3 border border-white/25 px-8 py-3.5 text-xs font-medium uppercase tracking-[0.22em] text-[#F7F4EF] transition-colors hover:bg-[#F7F4EF] hover:text-[#181615]"
          >
            <RotateCcw className="h-3.5 w-3.5 transition-transform duration-500 group-hover:-rotate-180" />
            <span>{config.replayLabel}</span>
          </button>
        </div>
      </div>
    </section>
  );
}
