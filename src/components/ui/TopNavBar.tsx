import { ChangeEvent, useEffect, useRef, useState } from 'react';
import { Lock, Music, Pause, Play, Shield } from 'lucide-react';
import { BirthdayConfig } from '../../types/birthday';
import { defaultBirthdayConfig } from '../../config/birthdayConfig';
import { smoothScrollTo } from '../../utils/cinemaScroll';
import { romanticAudio } from '../../utils/romanticAudio';

interface TopNavBarProps {
  headerConfig?: BirthdayConfig['header'];
  trackTitle: string;
  hasSong: boolean;
  isPlaying: boolean;
  isAdmin: boolean;
  onToggleMusic: () => void;
  onUploadSong: (title: string, dataUrl: string) => void;
  onOpenAdmin: () => void;
  onExitAdmin: () => void;
}

export function TopNavBar({
  headerConfig,
  trackTitle,
  hasSong,
  isPlaying,
  isAdmin,
  onToggleMusic,
  onUploadSong,
  onOpenAdmin,
  onExitAdmin,
}: TopNavBarProps) {
  const [activeId, setActiveId] = useState('hero-section');
  const [scrollProgress, setScrollProgress] = useState(0);
  const fileRef = useRef<HTMLInputElement>(null);

  const navLabels = headerConfig?.navLabels || defaultBirthdayConfig.header!.navLabels;
  const brandLabel = headerConfig?.brandLabel || defaultBirthdayConfig.header!.brandLabel;

  const links = [
    { id: 'hero-section', label: navLabels.overview },
    { id: 'memories-section', label: navLabels.memories },
    { id: 'story-section', label: navLabels.story },
    { id: 'letter-section', label: navLabels.letter },
    { id: 'reasons-section', label: navLabels.notes },
    { id: 'surprise-section', label: navLabels.finale },
  ];

  useEffect(() => {
    const onScroll = () => {
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      setScrollProgress(Math.min(1, Math.max(0, window.scrollY / maxScroll)));

      const marker = window.scrollY + window.innerHeight * 0.35;
      for (let i = links.length - 1; i >= 0; i--) {
        const el = document.getElementById(links[i].id);
        if (el && el.offsetTop <= marker) {
          setActiveId(links[i].id);
          break;
        }
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  });

  const handleSongSelect = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      onUploadSong(file.name.replace(/\.[^/.]+$/, ''), reader.result as string);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleAudioClick = () => {
    if (!hasSong) {
      fileRef.current?.click();
      return;
    }
    onToggleMusic();
  };

  // Public Girlfriend View: minimal unobtrusive corner controls (Play/Pause when song exists + subtle Admin trigger)
  if (!isAdmin) {
    return (
      <>
        <div className="fixed left-0 right-0 top-0 z-40 h-[1px] bg-[#181615]/5 pointer-events-none">
          <div
            className="h-full bg-[#6D2932] transition-[width] duration-150"
            style={{ width: `${scrollProgress * 100}%` }}
          />
        </div>

        <div className="fixed right-4 top-3.5 sm:right-8 z-40 flex items-center gap-2.5">
          {hasSong && (
            <div className="flex items-center gap-2.5 border border-[#181615]/15 bg-[#F7F4EF]/85 px-3 py-1.5 backdrop-blur-md">
              <button
                type="button"
                onClick={onToggleMusic}
                className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#181615] hover:text-[#6D2932] transition-colors"
                title={trackTitle}
              >
                {isPlaying ? (
                  <Pause className="h-3.5 w-3.5 text-[#6D2932]" />
                ) : (
                  <Play className="h-3.5 w-3.5 text-[#6D2932]" />
                )}
                <span className="hidden sm:inline">{isPlaying ? 'Pause' : 'Play'}</span>
              </button>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                defaultValue={romanticAudio.getVolume()}
                onChange={(e) => romanticAudio.setVolume(parseFloat(e.target.value))}
                aria-label="Audio volume"
                className="hidden sm:block h-1 w-12 cursor-pointer accent-[#6D2932]"
              />
            </div>
          )}

          <button
            type="button"
            onClick={onOpenAdmin}
            className="inline-flex items-center gap-1.5 border border-[#181615]/15 bg-[#F7F4EF]/85 px-3 py-1.5 text-[10px] font-medium uppercase tracking-[0.2em] text-[#6E6761] backdrop-blur-md hover:border-[#6D2932] hover:text-[#6D2932] transition-colors"
          >
            <Shield className="h-3 w-3" />
            <span>Admin</span>
          </button>
        </div>
      </>
    );
  }

  // Unlocked Admin Mode Header: Personal Edition, Overview..Finale, Add Song, Admin Page, Exit Admin
  return (
    <header className="fixed left-0 right-0 top-0 z-40 border-b border-[#181615]/10 bg-[#F7F4EF]/95 backdrop-blur-md">
      <input
        ref={fileRef}
        type="file"
        accept="audio/*"
        onChange={handleSongSelect}
        className="hidden"
      />

      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4 sm:px-8">
        <button
          type="button"
          onClick={() => smoothScrollTo(0)}
          className="font-serif text-lg font-medium tracking-tight text-[#181615] hover:text-[#6D2932] transition-colors"
        >
          {brandLabel}
        </button>

        <nav aria-label="Primary sections" className="hidden lg:flex items-center gap-7">
          {links.map((link) => {
            const active = activeId === link.id;
            return (
              <button
                key={link.id}
                type="button"
                onClick={() => smoothScrollTo(link.id, { offset: -56 })}
                className={`text-xs font-medium tracking-wide transition-colors ${
                  active ? 'text-[#6D2932]' : 'text-[#6E6761] hover:text-[#181615]'
                }`}
              >
                {link.label}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-3 sm:gap-4">
          <button
            type="button"
            onClick={handleAudioClick}
            onContextMenu={(e) => {
              e.preventDefault();
              fileRef.current?.click();
            }}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#181615]/80 hover:text-[#6D2932] transition-colors"
            title={hasSong ? `${trackTitle} (right-click to replace)` : 'Select MP3 song'}
          >
            {!hasSong ? (
              <Music className="h-3.5 w-3.5 text-[#6D2932]" />
            ) : isPlaying ? (
              <Pause className="h-3.5 w-3.5 text-[#6D2932]" />
            ) : (
              <Play className="h-3.5 w-3.5 text-[#6D2932]" />
            )}
            <span className="hidden sm:inline max-w-[110px] truncate">
              {!hasSong ? 'Add Song' : isPlaying ? 'Pause' : 'Play'}
            </span>
          </button>

          {hasSong && (
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              defaultValue={romanticAudio.getVolume()}
              onChange={(e) => romanticAudio.setVolume(parseFloat(e.target.value))}
              aria-label="Audio volume"
              className="hidden sm:block h-1 w-14 cursor-pointer accent-[#6D2932]"
            />
          )}

          <span className="h-3.5 w-[1px] bg-[#181615]/15" />

          <button
            type="button"
            onClick={onOpenAdmin}
            className="inline-flex items-center gap-1.5 border border-[#6D2932]/30 bg-white px-2.5 py-1 text-xs font-medium text-[#6D2932] hover:bg-[#6D2932] hover:text-white transition-colors"
          >
            <Shield className="h-3.5 w-3.5" />
            <span>Admin Page</span>
          </button>

          <button
            type="button"
            onClick={onExitAdmin}
            title="Switch to clean Girlfriend View"
            className="inline-flex items-center gap-1 bg-[#181615] px-2.5 py-1 text-[11px] font-medium text-[#F7F4EF] hover:bg-[#6D2932] transition-colors"
          >
            <Lock className="h-3 w-3" />
            <span className="hidden sm:inline">Lock</span>
          </button>
        </div>
      </div>

      <div className="h-[1px] w-full bg-[#181615]/5">
        <div
          className="h-full bg-[#6D2932] transition-[width] duration-150"
          style={{ width: `${scrollProgress * 100}%` }}
        />
      </div>
    </header>
  );
}
