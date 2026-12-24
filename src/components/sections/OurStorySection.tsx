import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { BirthdayConfig, MemoryItem, PhotoMood } from '../../types/birthday';
import { gsap, prefersReducedMotion, smoothScrollTo } from '../../utils/cinemaScroll';
import { fallbackRatioForLayout } from '../../utils/storage';
import { EditorialPhoto } from '../ui/EditorialPhoto';
import { usePhotoQuickMenu } from '../ui/PhotoContextMenu';

interface OurStorySectionProps {
  config: BirthdayConfig['storySection'];
  memories?: MemoryItem[];
  photoMood?: PhotoMood;
  onOpenPhoto?: (src: string, caption?: string) => void;
}

export function OurStorySection({ config, memories, photoMood, onOpenPhoto }: OurStorySectionProps) {
  const [activeChapter, setActiveChapter] = useState(0);
  const [highlightedChapter, setHighlightedChapter] = useState<number | null>(null);
  const sectionRef = useRef<HTMLElement>(null);
  const manualLockUntilRef = useRef(0);
  const highlightTimerRef = useRef<number | null>(null);
  const { openPhotoMenu } = usePhotoQuickMenu();

  const handleJumpToChapterPhoto = (idx: number) => {
    setActiveChapter(idx);
    setHighlightedChapter(idx);
    manualLockUntilRef.current = Date.now() + 1250;
    if (highlightTimerRef.current !== null) {
      window.clearTimeout(highlightTimerRef.current);
    }
    highlightTimerRef.current = window.setTimeout(() => {
      setHighlightedChapter(null);
    }, 1500);
    const photoEl = document.getElementById(`story-photo-${idx}`);
    const chapterEl = document.getElementById(`story-chapter-${idx}`);
    smoothScrollTo(photoEl || chapterEl || `story-photo-${idx}`, { offset: -110 });
  };

  useEffect(() => {
    return () => {
      if (highlightTimerRef.current !== null) {
        window.clearTimeout(highlightTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!sectionRef.current || typeof IntersectionObserver === 'undefined') return;
    const articles = Array.from(
      sectionRef.current.querySelectorAll<HTMLElement>('[data-story-chapter]')
    );
    if (articles.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (Date.now() < manualLockUntilRef.current) return;
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const idx = Number(entry.target.getAttribute('data-story-chapter'));
            if (!Number.isNaN(idx)) setActiveChapter(idx);
          }
        }
      },
      { threshold: 0.45, rootMargin: '-80px 0px -15% 0px' }
    );

    articles.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [config.chapters.length]);

  useEffect(() => {
    if (prefersReducedMotion() || !sectionRef.current) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        '.story-progress-line',
        { scaleY: 0 },
        {
          scaleY: 1,
          ease: 'none',
          scrollTrigger: {
            trigger: sectionRef.current,
            start: 'top 55%',
            end: 'bottom 80%',
            scrub: true,
          },
        }
      );

      gsap.utils.toArray<HTMLElement>('.story-photo-parallax').forEach((el) => {
        gsap.fromTo(
          el,
          { yPercent: -4, scale: 1.05 },
          {
            yPercent: 4,
            scale: 1,
            ease: 'none',
            scrollTrigger: {
              trigger: el,
              start: 'top bottom',
              end: 'bottom top',
              scrub: 1.1,
            },
          }
        );
      });
    }, sectionRef);
    return () => ctx.revert();
  }, [config.chapters.length]);

  return (
    <section
      id="story-section"
      ref={sectionRef}
      className="relative py-28 px-4 sm:px-8 border-b border-[#181615]/10"
    >
      <div className="mx-auto max-w-7xl">
        <div className="grid grid-cols-1 gap-14 lg:grid-cols-12">
          {/* Left Sticky Editorial Index */}
          <div className="lg:col-span-4">
            <div className="lg:sticky lg:top-24">
              <p className="text-xs font-medium uppercase tracking-[0.26em] text-[#6D2932]">
                03 — Chronicle
              </p>
              <h2 className="mt-3 font-serif text-4xl font-normal text-[#181615] sm:text-5xl">
                {config.title}
              </h2>
              <p className="mt-4 text-sm text-[#6E6761] leading-relaxed max-w-sm">
                {config.subtitle}
              </p>

              <div className="relative mt-8 flex flex-col border-t border-[#181615]/10 pl-3.5">
                <div className="pointer-events-none absolute left-0 top-0 bottom-0 w-[2px] bg-[#181615]/10">
                  <div className="story-progress-line h-full w-full origin-top bg-[#6D2932]" />
                </div>
                {config.chapters.map((chap, idx) => (
                  <button
                    key={chap.id || `chapter-nav-${idx}`}
                    type="button"
                    onClick={() => handleJumpToChapterPhoto(idx)}
                    className={`flex items-center justify-between border-b border-[#181615]/10 py-3.5 text-left text-xs transition-colors cursor-pointer ${
                      activeChapter === idx
                        ? 'text-[#181615] font-semibold'
                        : 'text-[#6E6761] hover:text-[#181615]'
                    }`}
                  >
                    <span>
                      {String(idx + 1).padStart(2, '0')} &mdash; {chap.title}
                    </span>
                    {activeChapter === idx && (
                      <span className="h-1.5 w-1.5 rounded-full bg-[#6D2932]" />
                    )}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Right Scrolling Story Chapters */}
          <div className="lg:col-span-8 space-y-20">
            {config.chapters.map((chapter, idx) => {
              const matched = memories?.find((m) => m.src === chapter.image);
              const isHighlighted = highlightedChapter === idx;
              return (
                <motion.article
                  id={chapter.id || `story-chapter-${idx}`}
                  data-story-chapter={idx}
                  key={chapter.id || `chapter-${idx}`}
                  initial={{ opacity: 0, y: 24 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: '-80px' }}
                  transition={{ duration: 0.7 }}
                  className="grid grid-cols-1 gap-8 md:grid-cols-12 items-center border-b border-[#181615]/10 pb-16 last:border-b-0 last:pb-0"
                >
                  <div
                    id={`story-photo-${idx}`}
                    onClick={() => onOpenPhoto?.(chapter.image, `${chapter.chapterNumber}: ${chapter.title}`)}
                    onContextMenu={(e) =>
                      openPhotoMenu(e, {
                        type: 'chapter',
                        index: idx,
                        src: chapter.image,
                        label: `${chapter.chapterNumber}: ${chapter.title}`,
                        momentText: `${chapter.title} ${chapter.dateOrMood} ${chapter.narrative} ${chapter.quote}`,
                      })
                    }
                    className={`md:col-span-6 cursor-pointer overflow-hidden bg-[#EAE4DC] transition-all duration-500 ${
                      isHighlighted
                        ? 'ring-2 ring-[#6D2932] ring-offset-4 ring-offset-[#F7F4EF] shadow-[0_22px_55px_rgba(109,41,50,0.22)]'
                        : 'shadow-[0_16px_45px_rgba(24,22,21,0.08)]'
                    }`}
                  >
                    <div className="story-photo-parallax">
                      <EditorialPhoto
                        src={chapter.image}
                        alt={chapter.title}
                        mood={photoMood}
                        focusX={matched?.focusX}
                        focusY={matched?.focusY}
                        fallbackRatio={
                          matched?.aspectRatio ||
                          (matched ? fallbackRatioForLayout(matched.layout) : 0.75)
                        }
                        orientLock={matched?.orientLock}
                        minRatio={0.68}
                        maxRatio={1.55}
                        imgClassName="hover:scale-[1.03]"
                      />
                    </div>
                  </div>

                  <div className="md:col-span-6">
                    <span className="text-[11px] font-medium uppercase tracking-[0.22em] text-[#6D2932]">
                      {chapter.chapterNumber} &middot; {chapter.dateOrMood}
                    </span>
                    <h3 className="mt-2 font-serif text-3xl font-normal text-[#181615]">
                      {chapter.title}
                    </h3>
                    <p className="mt-4 text-sm sm:text-base leading-relaxed text-[#47423E]">
                      {chapter.narrative}
                    </p>
                    <blockquote className="mt-5 border-l-2 border-[#6D2932]/40 pl-4 font-serif text-base italic text-[#6E6761]">
                      &ldquo;{chapter.quote}&rdquo;
                    </blockquote>
                  </div>
                </motion.article>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
