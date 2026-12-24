import { ChangeEvent, useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Music, Pause, Play, Upload, Volume2, VolumeX } from 'lucide-react';
import { romanticAudio } from '../../utils/romanticAudio';

interface MusicPlayerProps {
  trackTitle: string;
  hasSong: boolean;
  isPlaying: boolean;
  onToggle: () => void;
  onUploadSong: (title: string, dataUrl: string) => void;
}

export function MusicPlayer({
  trackTitle,
  hasSong,
  isPlaying,
  onToggle,
  onUploadSong,
}: MusicPlayerProps) {
  const [expanded, setExpanded] = useState(false);
  const [volume, setVolume] = useState(() => romanticAudio.getVolume());
  const [muted, setMuted] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    romanticAudio.setVolume(muted ? 0 : volume);
  }, [volume, muted]);

  const handleSongFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      onUploadSong(file.name.replace(/\.[^/.]+$/, ''), reader.result as string);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handlePrimaryClick = () => {
    if (!hasSong) {
      fileInputRef.current?.click();
      return;
    }
    onToggle();
  };

  return (
    <div
      className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-50 flex flex-col items-end gap-2"
      onMouseEnter={() => setExpanded(true)}
      onMouseLeave={() => setExpanded(false)}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept="audio/*"
        onChange={handleSongFile}
        className="hidden"
      />

      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.94 }}
            className="glass-panel flex flex-col gap-2.5 rounded-2xl px-4 py-3 text-xs text-rose-100"
          >
            {hasSong && (
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setMuted((m) => !m)}
                  className="text-rosegold-300 hover:text-white transition-colors"
                  aria-label={muted ? 'Unmute music' : 'Mute music'}
                >
                  {muted || volume === 0 ? (
                    <VolumeX className="h-4 w-4" />
                  ) : (
                    <Volume2 className="h-4 w-4" />
                  )}
                </button>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={muted ? 0 : volume}
                  onChange={(e) => {
                    const v = parseFloat(e.target.value);
                    setVolume(v);
                    if (v > 0 && muted) setMuted(false);
                  }}
                  aria-label="Music volume"
                  className="h-1.5 w-28 cursor-pointer accent-[#c97b84]"
                />
              </div>
            )}

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-rosegold-300/30 bg-white/[0.05] px-3 py-1.5 text-[11px] text-rosegold-200 hover:bg-white/10 transition-colors"
            >
              <Upload className="h-3 w-3" />
              <span>{hasSong ? 'Change Song (.mp3)' : 'Choose Your Song (.mp3)'}</span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="glass-panel flex items-center gap-3 rounded-full p-1.5 pr-4 shadow-[0_12px_40px_rgba(0,0,0,0.45)]">
        <button
          type="button"
          onClick={handlePrimaryClick}
          className="btn-luxury relative flex h-10 w-10 items-center justify-center rounded-full"
          aria-label={
            !hasSong ? 'Select romantic song' : isPlaying ? 'Pause music' : 'Play music'
          }
        >
          {isPlaying && (
            <span className="absolute inset-0 animate-ping rounded-full bg-[#c97b84]/35" />
          )}
          {!hasSong ? (
            <Music className="h-4 w-4" />
          ) : isPlaying ? (
            <Pause className="h-4 w-4" />
          ) : (
            <Play className="h-4 w-4 ml-0.5" />
          )}
        </button>

        <button
          type="button"
          onClick={() => setExpanded((e) => !e)}
          className="flex items-center gap-2.5 text-left"
        >
          <div className="flex items-end gap-[2.5px] h-3.5" aria-hidden="true">
            {[0, 1, 2, 3].map((bar) => (
              <motion.span
                key={bar}
                animate={
                  isPlaying
                    ? { height: ['4px', `${10 + (bar % 2) * 5}px`, '5px'] }
                    : { height: '4px' }
                }
                transition={{
                  duration: 0.7 + bar * 0.14,
                  repeat: Infinity,
                  ease: 'easeInOut',
                }}
                className="w-[2.5px] rounded-full bg-gradient-to-t from-[#c97b84] to-[#e6c39c]"
              />
            ))}
          </div>
          <div className="hidden sm:block">
            <p className="text-[11px] font-medium tracking-wide text-rose-100 leading-tight max-w-[140px] truncate">
              {hasSong ? trackTitle : 'Add Our Song (.mp3)'}
            </p>
            <p className="text-[10px] text-rose-200/60 leading-tight">
              {!hasSong ? 'Tap to pick music' : isPlaying ? 'Playing softly' : 'Paused'}
            </p>
          </div>
        </button>
      </div>
    </div>
  );
}
