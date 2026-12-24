import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';

export interface ChapterAnchor {
  id: string;
  label: string;
}

const CHAPTERS: ChapterAnchor[] = [
  { id: 'hero-section', label: 'Birthday' },
  { id: 'memories-section', label: 'Memories' },
  { id: 'story-section', label: 'Our Story' },
  { id: 'letter-section', label: 'Love Letter' },
  { id: 'reasons-section', label: 'Reasons' },
  { id: 'surprise-section', label: 'Surprise' },
  { id: 'finale-section', label: 'Always' },
];

export function ChapterNav() {
  const [activeId, setActiveId] = useState(CHAPTERS[0].id);
  const [scrollProgress, setScrollProgress] = useState(0);

  useEffect(() => {
    const handleScroll = () => {
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      setScrollProgress(Math.min(1, Math.max(0, window.scrollY / maxScroll)));

      const viewportCenter = window.scrollY + window.innerHeight * 0.42;
      for (let i = CHAPTERS.length - 1; i >= 0; i--) {
        const el = document.getElementById(CHAPTERS[i].id);
        if (el && el.offsetTop <= viewportCenter) {
          setActiveId(CHAPTERS[i].id);
          break;
        }
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const jumpTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <>
      {/* Top hairline cinematic progress bar */}
      <div className="pointer-events-none fixed left-0 right-0 top-0 z-40 h-[2px] bg-white/5">
        <motion.div
          className="h-full bg-gradient-to-r from-[#e6c39c] via-[#c97b84] to-[#e6c39c]"
          style={{ width: `${scrollProgress * 100}%` }}
        />
      </div>

      {/* Desktop right-side chapter dots */}
      <nav
        aria-label="Story chapters"
        className="fixed right-5 top-1/2 z-40 hidden -translate-y-1/2 lg:flex flex-col items-end gap-3.5"
      >
        {CHAPTERS.map((chap) => {
          const isActive = activeId === chap.id;
          return (
            <button
              key={chap.id}
              type="button"
              onClick={() => jumpTo(chap.id)}
              className="group flex items-center gap-3 focus:outline-none"
              aria-label={`Jump to ${chap.label}`}
            >
              <span
                className={`text-[11px] uppercase tracking-[0.2em] transition-all duration-300 ${
                  isActive
                    ? 'opacity-100 text-rosegold-200 translate-x-0'
                    : 'opacity-0 translate-x-2 text-rose-200/60 group-hover:opacity-100 group-hover:translate-x-0'
                }`}
              >
                {chap.label}
              </span>
              <span
                className={`block rounded-full transition-all duration-300 ${
                  isActive
                    ? 'h-2.5 w-2.5 bg-[#e8c5b0] shadow-[0_0_14px_rgba(232,197,176,0.75)]'
                    : 'h-1.5 w-1.5 bg-[#e8c5b0]/30 group-hover:bg-[#e8c5b0]/75'
                }`}
              />
            </button>
          );
        })}
      </nav>

      {/* Mobile compact floating top pill nav */}
      <nav
        aria-label="Mobile chapters"
        className="fixed top-3 left-1/2 z-40 flex -translate-x-1/2 items-center gap-1 rounded-full glass-panel px-2.5 py-1.5 lg:hidden max-w-[92vw] overflow-x-auto"
      >
        {CHAPTERS.map((chap) => {
          const isActive = activeId === chap.id;
          return (
            <button
              key={chap.id}
              type="button"
              onClick={() => jumpTo(chap.id)}
              className={`whitespace-nowrap rounded-full px-2.5 py-1 text-[10px] font-medium tracking-wider uppercase transition-all ${
                isActive
                  ? 'bg-[#e8c5b0] text-[#160e19] font-semibold shadow'
                  : 'text-[#e8c5b0]/65 hover:text-[#faf6f2]'
              }`}
            >
              {chap.label}
            </button>
          );
        })}
      </nav>
    </>
  );
}
