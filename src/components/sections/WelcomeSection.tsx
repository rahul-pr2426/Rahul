import { ChangeEvent, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, Lock, Shield, Upload } from 'lucide-react';
import { BirthdayConfig, MemoryItem, PhotoMood } from '../../types/birthday';
import { ACCEPTED_IMAGE_FORMATS, isLikelyImageFile } from '../../utils/storage';
import { ShaderPhoto3D } from '../three/ShaderPhoto3D';
import { usePhotoQuickMenu } from '../ui/PhotoContextMenu';
import { renderRomanticHeading } from '../ui/RomanticText';

interface WelcomeSectionProps {
  config: BirthdayConfig['welcome'];
  herName: string;
  memories?: MemoryItem[];
  photoMood?: PhotoMood;
  entering: boolean;
  isAdmin?: boolean;
  onEnter: () => void;
  onOpenAdmin?: () => void;
  onExitAdmin?: () => void;
  onReplaceCoverPhoto?: (file: File) => Promise<void> | void;
}

export function WelcomeSection({
  config,
  herName,
  memories,
  photoMood,
  entering,
  isAdmin = false,
  onEnter,
  onOpenAdmin,
  onExitAdmin,
  onReplaceCoverPhoto,
}: WelcomeSectionProps) {
  const imageUrl = config.image || '/images/memories/memory-05.jpg';
  const matchedMemory = memories?.find((m) => m.src === imageUrl);
  const { openPhotoMenu } = usePhotoQuickMenu();
  const [draggingCover, setDraggingCover] = useState(false);

  const editionText =
    config.editionLabel && config.editionLabel !== 'Birthday Edition'
      ? config.editionLabel
      : herName && herName !== 'My Love'
        ? `Edition — ${herName}`
        : config.editionLabel || 'Birthday Edition';

  const handleCoverInput = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file && onReplaceCoverPhoto) {
      void onReplaceCoverPhoto(file);
    }
  };

  return (
    <motion.section
      initial={{ opacity: 1 }}
      animate={entering ? { opacity: 0, y: -12 } : { opacity: 1, y: 0 }}
      transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
      className="fixed inset-0 z-50 grid grid-cols-1 lg:grid-cols-12 overflow-y-auto lg:overflow-hidden bg-[#F7F4EF] text-[#181615]"
    >
      {/* Left Editorial Typography Cover */}
      <div className="lg:col-span-6 flex flex-col justify-between px-6 py-8 sm:px-14 sm:py-14 lg:px-20">
        <div className="flex flex-wrap items-center justify-between gap-3 text-[11px] font-medium uppercase tracking-[0.26em] text-[#6E6761]">
          <span>{editionText}</span>

          <div className="flex items-center gap-3">
            <span>{config.dateLabel || 'December 2026'}</span>
            {isAdmin && onOpenAdmin && (
              <button
                type="button"
                onClick={onOpenAdmin}
                className="inline-flex items-center gap-1.5 border border-[#181615]/15 bg-white/80 px-2.5 py-1 text-[10px] font-medium tracking-[0.2em] text-[#6E6761] hover:border-[#6D2932] hover:text-[#6D2932] transition-colors"
              >
                <Shield className="h-3 w-3" />
                <span>Admin</span>
              </button>
            )}
            {isAdmin && onExitAdmin && (
              <button
                type="button"
                onClick={onExitAdmin}
                title="Exit Admin Mode"
                className="inline-flex items-center gap-1 border border-[#181615] bg-[#181615] px-2.5 py-1 text-[10px] font-medium tracking-[0.18em] text-[#F7F4EF] hover:bg-[#6D2932] hover:border-[#6D2932] transition-colors"
              >
                <Lock className="h-2.5 w-2.5" />
                <span>Lock</span>
              </button>
            )}
          </div>
        </div>

        <div className="my-auto py-8 max-w-xl">
          <motion.p
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.1 }}
            className="text-xs font-medium uppercase tracking-[0.26em] text-[#6D2932] mb-5"
          >
            {config.eyebrow || 'Private Collection'}
          </motion.p>

          <motion.h1
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.85, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="font-serif text-4xl font-normal leading-[1.08] tracking-tight text-[#181615] sm:text-5xl xl:text-[3.85rem]"
          >
            {config.headline}
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.35 }}
            className="mt-5 font-serif text-xl italic text-[#6E6761] sm:text-2xl"
          >
            {config.subheadline}
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.75, delay: 0.5 }}
            className="mt-10"
          >
            <button
              type="button"
              onClick={onEnter}
              disabled={entering}
              className="btn-primary-editorial group inline-flex items-center gap-3 px-8 py-4 text-xs font-semibold uppercase tracking-[0.22em]"
            >
              <span>{renderRomanticHeading(config.buttonLabel)}</span>
              <ArrowRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-1" />
            </button>
          </motion.div>
        </div>

        <div className="border-t border-[#181615]/10 pt-4 text-xs text-[#6E6761]">
          {config.footerNote ||
            'Interactive 3D photographs, personal memories, and a letter written for today.'}
        </div>
      </div>

      {/* Right Full-Bleed 3D WebGL Silk-Shader Portrait */}
      <div
        onContextMenu={(e) => {
          if (!isAdmin) return;
          openPhotoMenu(e, {
            type: 'welcome',
            src: imageUrl,
            label: 'Welcome Cover',
            momentText: `${config.eyebrow} ${config.headline} ${config.subheadline}`,
          });
        }}
        onDragOver={(e) => {
          if (isAdmin && e.dataTransfer?.types?.includes('Files')) {
            e.preventDefault();
            setDraggingCover(true);
          }
        }}
        onDragLeave={() => setDraggingCover(false)}
        onDrop={(e) => {
          if (!isAdmin || !e.dataTransfer?.files?.length) return;
          e.preventDefault();
          setDraggingCover(false);
          const f =
            Array.from(e.dataTransfer.files).find(isLikelyImageFile) || e.dataTransfer.files[0];
          if (f && onReplaceCoverPhoto) void onReplaceCoverPhoto(f);
        }}
        className={`lg:col-span-6 relative h-72 sm:h-96 lg:h-full bg-[#EAE4DC] ${
          draggingCover ? 'ring-2 ring-inset ring-[#6D2932]' : ''
        }`}
      >
        <ShaderPhoto3D
          imageUrl={imageUrl}
          focusX={matchedMemory?.focusX}
          focusY={matchedMemory?.focusY}
          mood={photoMood}
          className="h-full w-full"
        />

        {isAdmin && onReplaceCoverPhoto && (
          <div className="absolute bottom-4 right-4 z-10 flex items-center gap-2">
            <label className="cursor-pointer inline-flex items-center gap-1.5 border border-white/25 bg-[#181615]/80 px-3 py-1.5 text-[11px] font-medium text-[#F7F4EF] backdrop-blur-md hover:bg-[#6D2932] transition-colors">
              <Upload className="h-3.5 w-3.5" />
              <span>Replace Cover Photo</span>
              <input
                type="file"
                accept={ACCEPTED_IMAGE_FORMATS}
                onChange={handleCoverInput}
                className="hidden"
              />
            </label>
          </div>
        )}
      </div>
    </motion.section>
  );
}
