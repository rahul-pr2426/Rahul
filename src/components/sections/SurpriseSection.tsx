import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { BirthdayConfig } from '../../types/birthday';
import { gsap, prefersReducedMotion } from '../../utils/cinemaScroll';
import { FireworksSky3D } from '../three/FireworksSky3D';
import { renderRomanticHeading } from '../ui/RomanticText';

interface SurpriseSectionProps {
  config: BirthdayConfig['surpriseSection'];
  backdropImage?: string;
}

export function SurpriseSection({ config, backdropImage }: SurpriseSectionProps) {
  const [opened, setOpened] = useState(false);
  const [fireworkTrigger, setFireworkTrigger] = useState(0);
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (prefersReducedMotion() || !sectionRef.current) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        '.surprise-backdrop-img',
        { yPercent: -6 },
        {
          yPercent: 6,
          ease: 'none',
          scrollTrigger: {
            trigger: sectionRef.current,
            start: 'top bottom',
            end: 'bottom top',
            scrub: true,
          },
        }
      );
    }, sectionRef);
    return () => ctx.revert();
  }, []);

  const handleReveal = () => {
    setOpened(true);
    setFireworkTrigger((t) => t + 1);
  };

  return (
    <section
      id="surprise-section"
      ref={sectionRef}
      className="relative min-h-[85vh] flex flex-col items-center justify-center bg-[#141210] text-[#F7F4EF] py-28 px-4 sm:px-8 overflow-hidden"
    >
      <div className="surprise-backdrop-img pointer-events-none absolute inset-0 overflow-hidden">
        <motion.img
          src={backdropImage || '/images/memories/memory-04.jpg'}
          alt=""
          initial={{ opacity: 0.08, scale: 1.06 }}
          animate={{ opacity: opened ? 0.32 : 0.1, scale: opened ? 1.02 : 1.06 }}
          transition={{ duration: 1.5, ease: 'easeOut' }}
          className="h-full w-full object-cover"
        />
      </div>
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(20,18,16,0.45)_0%,rgba(20,18,16,0.92)_82%)]" />

      {opened && (
        <div className="pointer-events-none absolute inset-0 z-10">
          <FireworksSky3D trigger={fireworkTrigger} />
        </div>
      )}

      <div className="relative z-20 mx-auto max-w-4xl w-full text-center">
        <p className="text-[11px] uppercase tracking-[0.28em] text-[#D8C5A8]">
          06 — Closing Note
        </p>

        <h2 className="mt-4 font-serif text-3xl font-normal text-[#F7F4EF] sm:text-5xl md:text-6xl">
          {opened ? 'One Promise' : config.teaserTitle}
        </h2>

        <AnimatePresence mode="wait">
          {!opened ? (
            <motion.div
              key="closed"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10, transition: { duration: 0.2 } }}
              className="mt-12 flex flex-col items-center"
            >
              <button
                type="button"
                onClick={handleReveal}
                className="group inline-flex items-center gap-3 bg-[#F7F4EF] px-8 py-4 text-xs font-semibold uppercase tracking-[0.22em] text-[#181615] transition-colors hover:bg-[#E7E0D6]"
              >
                <span>Reveal Final Message</span>
                <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
              </button>
            </motion.div>
          ) : (
            <motion.div
              key="opened"
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7 }}
              className="mt-10 border border-white/15 bg-[#141210]/75 backdrop-blur-md p-8 sm:p-14"
            >
              <p className="font-serif text-2xl sm:text-3xl md:text-4xl font-normal leading-relaxed text-[#F7F4EF]">
                &ldquo;{config.mainMessage}&rdquo;
              </p>

              <h3 className="mt-8 font-serif text-2xl sm:text-3xl font-normal italic text-[#D8C5A8]">
                {renderRomanticHeading(config.closingHeadline)}
              </h3>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
}
