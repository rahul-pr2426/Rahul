import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { MemoryItem, PhotoMood } from '../../types/birthday';
import { getPhotoMoodPreset } from '../../utils/photoEnhancer';
import { cleanUploadedCaption } from '../../utils/storage';
import { usePhotoQuickMenu } from './PhotoContextMenu';

interface PhotoLightboxProps {
  items: MemoryItem[];
  activeIndex: number | null;
  photoMood?: PhotoMood;
  onChangeIndex: (nextIndex: number) => void;
  onClose: () => void;
}

export function PhotoLightbox({
  items,
  activeIndex,
  photoMood,
  onChangeIndex,
  onClose,
}: PhotoLightboxProps) {
  const { openPhotoMenu } = usePhotoQuickMenu();
  const activePhoto =
    activeIndex !== null && items[activeIndex] ? items[activeIndex] : null;

  useEffect(() => {
    if (activeIndex === null || items.length === 0) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') {
        onChangeIndex((activeIndex + 1) % items.length);
      }
      if (e.key === 'ArrowLeft') {
        onChangeIndex((activeIndex - 1 + items.length) % items.length);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeIndex, items.length, onChangeIndex, onClose]);

  if (typeof document === 'undefined') return null;

  const moodFilter = getPhotoMoodPreset(photoMood).cssFilter;
  const activeCaption = activePhoto ? cleanUploadedCaption(activePhoto.caption || '') : '';

  return createPortal(
    <AnimatePresence>
      {activePhoto && activeIndex !== null && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
          onClick={onClose}
          data-lenis-prevent
          className="fixed inset-0 z-[95] flex items-center justify-center bg-[#181615]/94 p-4 sm:p-8 backdrop-blur-md"
        >
          <button
            type="button"
            onClick={onClose}
            aria-label="Close photo viewer"
            className="absolute right-4 top-4 sm:right-6 sm:top-6 z-10 flex h-10 w-10 items-center justify-center border border-white/25 bg-black/40 text-white hover:bg-white hover:text-[#181615] transition-colors"
          >
            <X className="h-4 w-4" />
          </button>

          {items.length > 1 && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onChangeIndex((activeIndex - 1 + items.length) % items.length);
              }}
              aria-label="Previous memory"
              className="absolute left-3 sm:left-6 z-10 flex h-10 w-10 items-center justify-center border border-white/25 bg-black/40 text-white hover:bg-white hover:text-[#181615] transition-colors"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
          )}

          <motion.div
            key={activePhoto.id}
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.97, transition: { duration: 0.14 } }}
            transition={{ duration: 0.25 }}
            onClick={(e) => e.stopPropagation()}
            onContextMenu={(e) =>
              openPhotoMenu(e, {
                type: 'memory',
                memoryId: activePhoto.id,
                src: activePhoto.src,
                label: 'Fullscreen Photo',
              })
            }
            className="relative max-h-[88vh] max-w-4xl overflow-hidden bg-white shadow-2xl"
          >
            <img
              src={activePhoto.src}
              alt={activeCaption}
              style={{
                filter: moodFilter === 'none' ? undefined : moodFilter,
              }}
              className="max-h-[82vh] w-full object-contain bg-[#141210]"
            />
            {activeCaption && (
              <div className="px-6 py-4 text-center text-[#181615]">
                <p className="font-serif text-lg sm:text-xl text-[#181615]">
                  {activeCaption}
                </p>
              </div>
            )}
          </motion.div>

          {items.length > 1 && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onChangeIndex((activeIndex + 1) % items.length);
              }}
              aria-label="Next memory"
              className="absolute right-3 sm:right-6 z-10 flex h-10 w-10 items-center justify-center border border-white/25 bg-black/40 text-white hover:bg-white hover:text-[#181615] transition-colors"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          )}
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}
