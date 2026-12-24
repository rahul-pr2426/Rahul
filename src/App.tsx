import { useEffect, useMemo, useRef, useState } from 'react';
import { defaultBirthdayConfig } from './config/birthdayConfig';
import { BirthdayConfig, MemoryCategory, MemoryItem } from './types/birthday';
import {
  cleanUploadedCaption,
  clearStoredConfig,
  fileToOptimizedPhoto,
  loadConfigFromStorage,
  loadManifestMemories,
  loadSiteConfigSnapshot,
  mergeWithDefaults,
  saveConfigToStorage,
} from './utils/storage';
import { applySectionSlotSrc } from './utils/photoEnhancer';
import {
  destroyCinemaScroll,
  initCinemaScroll,
  refreshCinemaTriggers,
  setCinemaScrollPaused,
  smoothScrollTo,
} from './utils/cinemaScroll';
import { romanticAudio } from './utils/romanticAudio';
import { syncLocalhostToProject } from './utils/projectSync';
import { Preloader } from './components/ui/Preloader';
import { TopNavBar } from './components/ui/TopNavBar';
import { AdminPage, AdminTab } from './components/ui/AdminPage';
import { PhotoQuickMenuProvider } from './components/ui/PhotoContextMenu';
import { PhotoLightbox } from './components/ui/PhotoLightbox';
import { WelcomeSection } from './components/sections/WelcomeSection';
import { HeroSection } from './components/sections/HeroSection';
import { MemoriesGallerySection } from './components/sections/MemoriesGallerySection';
import GalaxyGlobeGallery, {
  CUTE_MEMORY_TITLES,
  GalaxyCardInput,
} from './components/three/GalaxyGlobeGallery';
import { OurStorySection } from './components/sections/OurStorySection';
import { LoveLetterSection } from './components/sections/LoveLetterSection';
import { ReasonsSection } from './components/sections/ReasonsSection';
import { SurpriseSection } from './components/sections/SurpriseSection';
import { FinaleSection } from './components/sections/FinaleSection';

function hasAdminUrlFlag(): boolean {
  if (typeof window === 'undefined') return false;
  const normalizedPath = window.location.pathname.replace(/\/+$/, '').toLowerCase();
  return (
    normalizedPath === '/admin' ||
    normalizedPath.endsWith('/admin') ||
    window.location.hash.toLowerCase().includes('admin') ||
    new URLSearchParams(window.location.search).get('admin') === '1'
  );
}

export function App() {
  const [config, setConfig] = useState<BirthdayConfig>(() => structuredClone(defaultBirthdayConfig));
  const [loading, setLoading] = useState(true);
  const [loadProgress, setLoadProgress] = useState(15);
  const [entered, setEntered] = useState(false);
  const [entering, setEntering] = useState(false);
  const [musicPlaying, setMusicPlaying] = useState(false);
  const [isAdmin, setIsAdmin] = useState<boolean>(() => hasAdminUrlFlag());
  const [adminOpen, setAdminOpen] = useState<boolean>(() => hasAdminUrlFlag());
  const [adminTab, setAdminTab] = useState<AdminTab>('welcome');
  const [lightboxState, setLightboxState] = useState<{
    items: MemoryItem[];
    index: number;
  } | null>(null);
  const [storyKey, setStoryKey] = useState(0);
  const [hasLocalEdits, setHasLocalEdits] = useState(false);
  const [devSyncing, setDevSyncing] = useState(false);
  const [devSyncFeedback, setDevSyncFeedback] = useState<string | null>(null);
  const [devBannerHidden, setDevBannerHidden] = useState(false);
  const saveTimerRef = useRef<number | null>(null);

  useEffect(() => {
    let active = true;
    const progressTimer = window.setInterval(() => {
      setLoadProgress((p) => (p < 92 ? p + Math.random() * 18 : p));
    }, 110);

    (async () => {
      const [stored, siteSnapshot, manifestItems] = await Promise.all([
        loadConfigFromStorage(),
        loadSiteConfigSnapshot(),
        loadManifestMemories(),
      ]);
      if (!active) return;
      if (stored) {
        setHasLocalEdits(true);
      }
      const activeConfig = stored || siteSnapshot;
      const merged = mergeWithDefaults(activeConfig);
      if (!activeConfig?.memoriesCustomized) {
        merged.memoriesSection.items = manifestItems?.length
          ? manifestItems
          : structuredClone(defaultBirthdayConfig.memoriesSection.items);
        merged.welcome.image = defaultBirthdayConfig.welcome.image;
        merged.hero.primaryImage = defaultBirthdayConfig.hero.primaryImage;
        merged.hero.secondaryImage = defaultBirthdayConfig.hero.secondaryImage;
        merged.storySection.chapters = defaultBirthdayConfig.storySection.chapters.map(
          (defChap, idx) => ({
            ...(merged.storySection.chapters[idx] || defChap),
            image: defChap.image,
          })
        );
        merged.reasonsSection.reasons = defaultBirthdayConfig.reasonsSection.reasons.map(
          (defReason, idx) => ({
            ...(merged.reasonsSection.reasons[idx] || defReason),
            image: defReason.image,
          })
        );
        merged.reasonsSection.featuredImages = defaultBirthdayConfig.reasonsSection.featuredImages;
        merged.finaleSection.image = defaultBirthdayConfig.finaleSection.image;
      }

      if (!merged.music.customAudioUrl) {
        try {
          const res = await fetch('/music/our-song.mp3', { method: 'HEAD' });
          const ct = res.headers.get('content-type') || '';
          if (res.ok && ct.includes('audio')) {
            merged.music.customAudioUrl = '/music/our-song.mp3';
            merged.music.trackTitle = 'Our Song';
          }
        } catch {
          // Optional file absent
        }
      }

      setConfig(merged);
      if (stored) {
        void saveConfigToStorage(merged);
      }
      setLoadProgress(100);
      window.setTimeout(() => {
        if (active) setLoading(false);
      }, 320);
    })();

    return () => {
      active = false;
      window.clearInterval(progressTimer);
    };
  }, []);

  useEffect(() => {
    romanticAudio.setCustomTrack(config.music.customAudioUrl || undefined);
  }, [config.music.customAudioUrl]);

  useEffect(() => {
    if (!entered || loading) return;
    initCinemaScroll();
    const timer = window.setTimeout(() => refreshCinemaTriggers(), 180);
    return () => {
      window.clearTimeout(timer);
      destroyCinemaScroll();
    };
  }, [entered, loading, storyKey]);

  useEffect(() => {
    setCinemaScrollPaused(!entered || adminOpen || lightboxState !== null);
  }, [entered, adminOpen, lightboxState]);

  useEffect(() => {
    if (!entered) return;
    const timer = window.setTimeout(() => refreshCinemaTriggers(), 160);
    return () => window.clearTimeout(timer);
  }, [entered, config.memoriesSection.items.length, config.storySection.chapters.length]);

  const handleUpdateConfig = (next: BirthdayConfig) => {
    setConfig(next);
    setHasLocalEdits(true);
    setDevSyncFeedback(null);
    if (saveTimerRef.current !== null) {
      window.clearTimeout(saveTimerRef.current);
    }
    saveTimerRef.current = window.setTimeout(() => {
      void saveConfigToStorage(next);
    }, 180);
  };

  const handleResetConfig = async () => {
    if (saveTimerRef.current !== null) {
      window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
    await clearStoredConfig();
    setHasLocalEdits(false);
    setDevSyncFeedback(null);
    const manifestItems = await loadManifestMemories();
    const fresh = structuredClone(defaultBirthdayConfig);
    if (manifestItems?.length) {
      fresh.memoriesSection.items = manifestItems;
    }
    setConfig(fresh);
  };

  useEffect(() => {
    const syncAdminFromUrl = () => {
      const active = hasAdminUrlFlag();
      setIsAdmin(active);
      setAdminOpen(active);
    };
    window.addEventListener('popstate', syncAdminFromUrl);
    window.addEventListener('hashchange', syncAdminFromUrl);
    return () => {
      window.removeEventListener('popstate', syncAdminFromUrl);
      window.removeEventListener('hashchange', syncAdminFromUrl);
    };
  }, []);

  const handleOpenAdmin = (preferredTab?: AdminTab) => {
    setIsAdmin(true);
    if (preferredTab) setAdminTab(preferredTab);
    setAdminOpen(true);
  };

  const handleExitAdmin = () => {
    setAdminOpen(false);
    setIsAdmin(false);
    if (typeof window !== 'undefined' && hasAdminUrlFlag()) {
      window.history.replaceState(null, '', '/');
    }
  };

  const handleJumpSection = (sectionId: string) => {
    setAdminOpen(false);
    if (!entered) {
      setEntered(true);
      window.setTimeout(() => {
        smoothScrollTo(sectionId, { offset: isAdmin ? -56 : 0 });
      }, 220);
    } else {
      window.setTimeout(() => {
        smoothScrollTo(sectionId, { offset: isAdmin ? -56 : 0 });
      }, 100);
    }
  };

  const handleReplaceWelcomeCover = async (file: File) => {
    try {
      const photo = await fileToOptimizedPhoto(file);
      handleUpdateConfig(applySectionSlotSrc(config, { type: 'welcome' }, photo.src));
    } catch {
      // Unreadable file fallback handled silently on inline drop
    }
  };

  const handleEnterSurprise = async () => {
    setEntering(true);
    if (romanticAudio.hasLoadedTrack()) {
      const started = await romanticAudio.play();
      setMusicPlaying(started);
    }
    window.setTimeout(() => {
      setEntered(true);
      setEntering(false);
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    }, 700);
  };

  const handleToggleMusic = async () => {
    const playing = await romanticAudio.toggle();
    setMusicPlaying(playing);
  };

  const handleOpenPhoto = (src: string, fallbackCaption?: string) => {
    const idx = config.memoriesSection.items.findIndex((m) => m.src === src);
    if (idx >= 0) {
      setLightboxState({ items: config.memoriesSection.items, index: idx });
      return;
    }
    setLightboxState({
      items: [
        {
          id: `preview-${Date.now()}`,
          src,
          caption: fallbackCaption || '',
          dateLabel: '',
          category: 'Milestones',
          layout: 'portrait',
        },
      ],
      index: 0,
    });
  };

  const handleAddFilmstripPhotos = async (files: File[]): Promise<number> => {
    const cats: MemoryCategory[] = ['Milestones', 'Cozy Dates', 'Adventures', 'Little Moments'];
    const uploaded: MemoryItem[] = [];
    for (let i = 0; i < files.length; i++) {
      try {
        const photo = await fileToOptimizedPhoto(files[i]);
        uploaded.push({
          id: `custom-${Date.now()}-${i}`,
          src: photo.src,
          caption: cleanUploadedCaption(files[i].name),
          dateLabel: '',
          category: cats[i % cats.length],
          layout: photo.layout,
          width: photo.width,
          height: photo.height,
          aspectRatio: photo.aspectRatio,
          focusX: photo.focusX,
          focusY: photo.focusY,
          favorite: true,
        });
      } catch {
        // Ignore unreadable non-image files
      }
    }
    if (uploaded.length > 0) {
      handleUpdateConfig({
        ...config,
        memoriesCustomized: true,
        memoriesSection: {
          ...config.memoriesSection,
          items: [...uploaded, ...config.memoriesSection.items],
        },
      });
    }
    return uploaded.length;
  };

  const handleReplay = () => {
    smoothScrollTo(0);
    window.setTimeout(() => {
      setEntered(false);
      setEntering(false);
      setStoryKey((k) => k + 1);
    }, 550);
  };

  const galaxyCards = useMemo<GalaxyCardInput[]>(
    () =>
      config.memoriesSection.items.map((item, idx) => {
        const cleanTitle = cleanUploadedCaption(item.caption || '');
        const isGenericOrCamera =
          !cleanTitle ||
          /^(af\d+[a-z0-9]*|cps\s*\d+|memory\s*\d+)$/i.test(cleanTitle);
        const friendlyTitle = isGenericOrCamera
          ? CUTE_MEMORY_TITLES[idx % CUTE_MEMORY_TITLES.length]
          : cleanTitle;
        return {
          id: item.id || `memory-${idx + 1}`,
          imageUrl: item.src,
          title: friendlyTitle,
          alt: friendlyTitle,
        };
      }),
    [config.memoriesSection.items]
  );

  return (
    <PhotoQuickMenuProvider
      config={config}
      enabled={isAdmin}
      onUpdate={handleUpdateConfig}
      onOpenPhotoStudio={() => handleOpenAdmin('memories')}
    >
      <div className="relative min-h-screen bg-[#F7F4EF] text-[#181615]">
        <Preloader visible={loading} progress={loadProgress} herName={config.herName} />

        {!entered && !loading && (
          <WelcomeSection
            config={config.welcome}
            herName={config.herName}
            memories={config.memoriesSection.items}
            photoMood={config.photoMood}
            entering={entering}
            isAdmin={isAdmin}
            onEnter={handleEnterSurprise}
            onOpenAdmin={() => handleOpenAdmin('welcome')}
            onExitAdmin={handleExitAdmin}
            onReplaceCoverPhoto={handleReplaceWelcomeCover}
          />
        )}

        {entered && (
          <>
            <TopNavBar
              headerConfig={config.header}
              trackTitle={config.music.trackTitle}
              hasSong={Boolean(config.music.customAudioUrl)}
              isPlaying={musicPlaying}
              isAdmin={isAdmin}
              onToggleMusic={handleToggleMusic}
              onUploadSong={(title, dataUrl) => {
                handleUpdateConfig({
                  ...config,
                  music: { trackTitle: title, customAudioUrl: dataUrl },
                });
                romanticAudio.setCustomTrack(dataUrl);
                void romanticAudio.play().then((ok) => setMusicPlaying(ok));
              }}
              onOpenAdmin={() => handleOpenAdmin(isAdmin ? adminTab : 'overview')}
              onExitAdmin={handleExitAdmin}
            />

            <main key={storyKey} className="relative z-10">
              <HeroSection
                config={config.hero}
                herName={config.herName}
                memories={config.memoriesSection.items}
                photoMood={config.photoMood}
                isAdmin={isAdmin}
                onOpenFilmstripPhoto={(idx) =>
                  setLightboxState({ items: config.memoriesSection.items, index: idx })
                }
                onOpenPhoto={handleOpenPhoto}
                onAddFilmstripPhotos={handleAddFilmstripPhotos}
              />

              <MemoriesGallerySection
                config={config.memoriesSection}
                photoMood={config.photoMood}
                onOpenPhotosManager={
                  isAdmin ? () => handleOpenAdmin('memories') : undefined
                }
              />

              <section
                id="memory-galaxy-section"
                className="relative w-full h-screen overflow-hidden border-b border-[#181615]/10 bg-black"
              >
                <GalaxyGlobeGallery cards={galaxyCards} />
              </section>

              <OurStorySection
                config={config.storySection}
                memories={config.memoriesSection.items}
                photoMood={config.photoMood}
                onOpenPhoto={handleOpenPhoto}
              />

              <LoveLetterSection config={config.letterSection} senderName={config.senderName} />

              <ReasonsSection
                config={config.reasonsSection}
                memories={config.memoriesSection.items}
                photoMood={config.photoMood}
                onOpenPhoto={handleOpenPhoto}
              />

              <SurpriseSection
                config={config.surpriseSection}
                backdropImage={
                  config.memoriesSection.items[3]?.src || config.memoriesSection.items[0]?.src
                }
              />

              <FinaleSection
                config={config.finaleSection}
                senderName={config.senderName}
                memories={config.memoriesSection.items}
                photoMood={config.photoMood}
                onReplay={handleReplay}
                onOpenPhoto={handleOpenPhoto}
              />
            </main>

            <PhotoLightbox
              items={lightboxState?.items || []}
              activeIndex={lightboxState?.index ?? null}
              photoMood={config.photoMood}
              onChangeIndex={(nextIdx) =>
                setLightboxState((prev) => (prev ? { ...prev, index: nextIdx } : null))
              }
              onClose={() => setLightboxState(null)}
            />
          </>
        )}

        <AdminPage
          config={config}
          open={adminOpen}
          activeTab={adminTab}
          onTabChange={setAdminTab}
          hasSong={Boolean(config.music.customAudioUrl)}
          isPlaying={musicPlaying}
          onToggleMusic={handleToggleMusic}
          onCloseOverlay={() => setAdminOpen(false)}
          onExitAdmin={handleExitAdmin}
          onJumpSection={handleJumpSection}
          onUpdate={handleUpdateConfig}
          onReset={handleResetConfig}
        />

        {import.meta.env.DEV && !loading && hasLocalEdits && !adminOpen && !devBannerHidden && (
          <div className="fixed bottom-4 left-4 z-[85] flex max-w-md flex-wrap items-center gap-2.5 border border-[#181615]/20 bg-[#181615]/95 px-3.5 py-2.5 text-xs text-[#F7F4EF] shadow-xl backdrop-blur-md">
            <span className="text-[11px] text-[#E7DFD3]">
              {devSyncFeedback || 'Localhost photos/edits ready to replace project files'}
            </span>
            <button
              type="button"
              disabled={devSyncing}
              onClick={async () => {
                setDevSyncing(true);
                setDevSyncFeedback(null);
                try {
                  const res = await syncLocalhostToProject(config);
                  setDevSyncFeedback(
                    `Saved ${res.imageCount} photo(s) into public/ (removed ${res.cleanedOldFiles} old). Tell AI: "push"`
                  );
                } catch (err) {
                  setDevSyncFeedback(err instanceof Error ? err.message : 'Sync failed');
                } finally {
                  setDevSyncing(false);
                }
              }}
              className="bg-[#C99B6B] px-3 py-1.5 text-[11px] font-semibold text-[#181615] transition-colors hover:bg-[#DFB689] disabled:opacity-60"
            >
              {devSyncing ? 'Syncing...' : 'Sync Localhost Pics → Project'}
            </button>
            <button
              type="button"
              onClick={() => setDevBannerHidden(true)}
              aria-label="Hide sync bar"
              className="px-1 text-[#A9A29A] hover:text-white"
            >
              ✕
            </button>
          </div>
        )}
      </div>
    </PhotoQuickMenuProvider>
  );
}

export default App;
