import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowUpRight, RotateCcw } from 'lucide-react';
import { BirthdayConfig } from '../../types/birthday';
import { gsap, prefersReducedMotion, refreshCinemaTriggers } from '../../utils/cinemaScroll';
import { renderRomanticHeading } from '../ui/RomanticText';

interface LoveLetterSectionProps {
  config: BirthdayConfig['letterSection'];
  senderName: string;
}

export function LoveLetterSection({ config, senderName }: LoveLetterSectionProps) {
  const [opened, setOpened] = useState(false);
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (prefersReducedMotion() || !sectionRef.current) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        '.letter-folio-parallax',
        { y: 14 },
        {
          y: -14,
          ease: 'none',
          scrollTrigger: {
            trigger: sectionRef.current,
            start: 'top bottom',
            end: 'bottom top',
            scrub: 1.2,
          },
        }
      );
    }, sectionRef);
    return () => ctx.revert();
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => refreshCinemaTriggers(), 260);
    return () => window.clearTimeout(timer);
  }, [opened]);

  return (
    <section
      id="letter-section"
      ref={sectionRef}
      className="relative py-28 px-4 sm:px-8 border-b border-[#181615]/10 bg-[#EFEAE2]"
    >
      <div className="mx-auto max-w-4xl">
        <div className="text-center max-w-xl mx-auto">
          <p className="text-xs font-medium uppercase tracking-[0.26em] text-[#6D2932]">
            04 — Personal Note
          </p>
          <h2 className="mt-3 font-serif text-4xl font-normal text-[#181615] sm:text-5xl">
            {config.title}
          </h2>
        </div>

        {/* Fine Cotton Stationery Card */}
        <div className="letter-folio-parallax mt-12">
          <AnimatePresence mode="wait">
            {!opened ? (
              <motion.div
                key="sealed-folio"
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10, transition: { duration: 0.2 } }}
                className="mx-auto max-w-xl bg-white border border-[#181615]/12 p-10 sm:p-14 text-center shadow-[0_24px_65px_rgba(24,22,21,0.08)]"
              >
                <div className="border border-[#181615]/10 p-8 sm:p-10">
                  <p className="text-[11px] uppercase tracking-[0.28em] text-[#6E6761]">
                    Private Correspondence
                  </p>
                  <p className="mt-4 font-serif text-2xl sm:text-3xl italic text-[#181615]">
                    {config.greeting}
                  </p>
                  <div className="mx-auto my-6 h-[1px] w-16 bg-[#6D2932]/40" />
                  <button
                    type="button"
                    onClick={() => setOpened(true)}
                    className="btn-primary-editorial inline-flex items-center gap-2.5 px-7 py-3.5 text-xs font-semibold uppercase tracking-[0.22em]"
                  >
                    <span>Open Letter</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </motion.div>
            ) : (
              <motion.div
                key="opened-letter"
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
                className="mx-auto max-w-3xl bg-white border border-[#181615]/12 p-8 sm:p-14 shadow-[0_28px_80px_rgba(24,22,21,0.1)]"
              >
                <div className="flex items-center justify-between border-b border-[#181615]/10 pb-5 mb-8">
                  <span className="text-[11px] uppercase tracking-[0.24em] text-[#6E6761]">
                    Personal Letter &middot; December 2026
                  </span>
                  <button
                    type="button"
                    onClick={() => setOpened(false)}
                    className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.18em] text-[#6E6761] hover:text-[#181615] transition-colors"
                  >
                    <RotateCcw className="h-3 w-3" />
                    <span>Close</span>
                  </button>
                </div>

                <div className="space-y-5 font-serif text-lg sm:text-xl leading-relaxed text-[#292524]">
                  <p className="text-2xl italic text-[#6D2932]">{config.greeting}</p>

                  {config.paragraphs.map((para, index) => (
                    <motion.p
                      key={index}
                      initial={{ opacity: 0, y: 10, filter: 'blur(4px)' }}
                      animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                      transition={{
                        duration: 0.45,
                        delay: Math.min(0.55, 0.05 + index * 0.015),
                        ease: [0.22, 1, 0.36, 1],
                      }}
                    >
                      {para}
                    </motion.p>
                  ))}

                  <p className="pt-2 text-xl sm:text-2xl font-medium text-[#181615]">
                    {renderRomanticHeading(config.closing)}
                  </p>

                  <div className="border-t border-[#181615]/10 pt-6 flex items-center justify-between text-xs uppercase tracking-[0.22em] text-[#6E6761]">
                    <span>{config.signature}</span>
                    {senderName && senderName !== 'Always Yours' && <span>{senderName}</span>}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
