import { ChangeEvent, DragEvent, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Download,
  Eye,
  Heart,
  ImagePlus,
  LayoutGrid,
  Lock,
  Mail,
  Music,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  Shield,
  Shuffle,
  Sparkles,
  Trash2,
  Type,
  Upload,
  Wand2,
  X,
} from 'lucide-react';
import {
  BirthdayConfig,
  MemoryCategory,
  MemoryItem,
  PhotoMood,
} from '../../types/birthday';
import { defaultBirthdayConfig } from '../../config/birthdayConfig';
import {
  PHOTO_MOOD_PRESETS,
  SectionPhotoSlot,
  applySectionSlotSrc,
  autoMatchStoryAndFeaturedPhotos,
  findBestPhotoForMoment,
  replaceMemoryPhotoAt,
  shufflePhotosAcrossSite,
} from '../../utils/photoEnhancer';
import {
  ACCEPTED_IMAGE_FORMATS,
  cleanUploadedCaption,
  clearStoredConfig,
  fileToOptimizedPhoto,
  isLikelyImageFile,
  mergeWithDefaults,
} from '../../utils/storage';
import { romanticAudio } from '../../utils/romanticAudio';
import { syncLocalhostToProject } from '../../utils/projectSync';

export type AdminTab =
  | 'welcome'
  | 'overview'
  | 'memories'
  | 'story'
  | 'letter'
  | 'reasons'
  | 'music';

interface AdminPageProps {
  config: BirthdayConfig;
  open: boolean;
  activeTab?: AdminTab;
  onTabChange?: (tab: AdminTab) => void;
  hasSong: boolean;
  isPlaying: boolean;
  onToggleMusic: () => void;
  onCloseOverlay: () => void;
  onExitAdmin: () => void;
  onJumpSection?: (sectionId: string) => void;
  onUpdate: (next: BirthdayConfig) => void;
  onReset?: () => Promise<void> | void;
}

const LAYOUT_LABELS: Record<MemoryItem['layout'], string> = {
  portrait: 'Portrait',
  landscape: 'Landscape',
  wide: 'Wide',
  square: 'Square',
};

const CATEGORIES: MemoryCategory[] = ['Milestones', 'Cozy Dates', 'Adventures', 'Little Moments'];

function PhotoSlotControl({
  label,
  src,
  galleryItems,
  onUploadFile,
  onPickGallery,
  onAutoMatchSlot,
}: {
  label: string;
  src: string;
  galleryItems: MemoryItem[];
  onUploadFile: (file: File) => void;
  onPickGallery: (newSrc: string) => void;
  onAutoMatchSlot?: () => void;
}) {
  const matched = galleryItems.find((m) => m.src === src);
  const [dragging, setDragging] = useState(false);

  const handleFileInput = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file) onUploadFile(file);
  };

  return (
    <div
      onDragOver={(e) => {
        if (e.dataTransfer?.types?.includes('Files')) {
          e.preventDefault();
          setDragging(true);
        }
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(e) => {
        if (!e.dataTransfer?.files?.length) return;
        e.preventDefault();
        setDragging(false);
        const f = Array.from(e.dataTransfer.files).find(isLikelyImageFile) || e.dataTransfer.files[0];
        if (f) onUploadFile(f);
      }}
      className={`space-y-2 border p-2.5 transition-colors ${
        dragging
          ? 'border-[#6D2932] bg-[#6D2932]/5'
          : 'border-[#181615]/10 bg-[#F7F4EF]/70'
      }`}
    >
      <div className="flex items-center gap-2.5">
        <img
          src={src}
          alt=""
          style={{
            objectPosition: `${matched?.focusX ?? 50}% ${matched?.focusY ?? 24}%`,
          }}
          className="h-12 w-11 shrink-0 object-cover bg-[#EAE4DC]"
        />
        <span className="flex-1 min-w-0 truncate text-xs font-medium text-[#181615]">
          {label}
        </span>
        {onAutoMatchSlot && (
          <button
            type="button"
            onClick={onAutoMatchSlot}
            title="Match best photo from gallery to what is written here"
            className="inline-flex items-center gap-1 border border-[#6D2932]/30 bg-white px-2 py-1 text-[10px] font-medium text-[#6D2932] hover:bg-[#6D2932] hover:text-white transition-colors"
          >
            <Wand2 className="h-3 w-3" />
            <span>Match</span>
          </button>
        )}
        <label className="cursor-pointer border border-[#181615]/20 bg-white px-2.5 py-1 text-[11px] font-medium text-[#181615] hover:border-[#6D2932] hover:text-[#6D2932]">
          Upload
          <input
            type="file"
            accept={ACCEPTED_IMAGE_FORMATS}
            onChange={handleFileInput}
            className="hidden"
          />
        </label>
      </div>
      <select
        aria-label={`Pick gallery photo for ${label}`}
        value={matched ? src : ''}
        onChange={(e) => {
          if (e.target.value) onPickGallery(e.target.value);
        }}
        className="w-full border border-[#181615]/15 bg-white px-2.5 py-1 text-[11px] text-[#6E6761]"
      >
        <option value="">Pick from gallery ({galleryItems.length})...</option>
        {galleryItems.map((m, mi) => {
          const desc = [m.dateLabel, m.caption].filter(Boolean).join(' — ');
          return (
            <option key={m.id} value={m.src}>
              {desc ? `${String(mi + 1).padStart(2, '0')} · ${desc.slice(0, 46)}` : `Photo ${mi + 1}`}
            </option>
          );
        })}
      </select>
    </div>
  );
}

export function AdminPage({
  config,
  open,
  activeTab: controlledTab,
  onTabChange,
  hasSong,
  isPlaying,
  onToggleMusic,
  onCloseOverlay,
  onExitAdmin,
  onJumpSection,
  onUpdate,
  onReset,
}: AdminPageProps) {
  const [internalTab, setInternalTab] = useState<AdminTab>('welcome');
  const activeTab = controlledTab ?? internalTab;
  const setActiveTab = (tab: AdminTab) => {
    setInternalTab(tab);
    onTabChange?.(tab);
  };

  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<string | null>(null);
  const [photoStatus, setPhotoStatus] = useState<{ kind: 'ok' | 'warn'; text: string } | null>(null);
  const [syncingProject, setSyncingProject] = useState(false);
  const [syncFeedback, setSyncFeedback] = useState<{ kind: 'ok' | 'warn'; text: string } | null>(null);
  const [dropActive, setDropActive] = useState(false);
  const latestConfigRef = useRef(config);
  latestConfigRef.current = config;
  const resetEpochRef = useRef(0);

  const navLabels = config.header?.navLabels || defaultBirthdayConfig.header!.navLabels;
  const brandLabel = config.header?.brandLabel || defaultBirthdayConfig.header!.brandLabel;

  const processBatch = async (files: File[], startIndex: number) => {
    const uploaded: MemoryItem[] = [];
    const failedNames: string[] = [];

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      setUploadProgress(
        files.length > 1 ? `Importing ${i + 1} of ${files.length}...` : `Importing ${file.name}...`
      );
      try {
        const photo = await fileToOptimizedPhoto(file);
        const cleanCaption = cleanUploadedCaption(file.name);
        uploaded.push({
          id: `custom-${Date.now()}-${startIndex + i}`,
          src: photo.src,
          caption: cleanCaption,
          dateLabel: '',
          category: CATEGORIES[(startIndex + i) % CATEGORIES.length],
          layout: photo.layout,
          width: photo.width,
          height: photo.height,
          aspectRatio: photo.aspectRatio,
          focusX: photo.focusX,
          focusY: photo.focusY,
          favorite: true,
        });
      } catch {
        failedNames.push(file.name);
      }
    }

    setUploadProgress(null);
    return { uploaded, failedNames };
  };

  const handleBulkFiles = async (files: File[], mode: 'replace_all' | 'append') => {
    if (files.length === 0) return;

    const batchEpoch = resetEpochRef.current;
    setUploading(true);
    setPhotoStatus(null);
    try {
      const { uploaded, failedNames } = await processBatch(
        files,
        latestConfigRef.current.memoriesSection.items.length
      );
      if (batchEpoch !== resetEpochRef.current) return;
      if (uploaded.length === 0) {
        setPhotoStatus({
          kind: 'warn',
          text: `Could not decode ${failedNames.join(', ')}. Make sure the file is a valid image.`,
        });
        return;
      }

      const currentCfg = latestConfigRef.current;
      if (mode === 'replace_all') {
        const nextBase: BirthdayConfig = {
          ...currentCfg,
          memoriesCustomized: true,
          memoriesSection: {
            ...currentCfg.memoriesSection,
            items: uploaded,
          },
        };
        onUpdate(autoMatchStoryAndFeaturedPhotos(nextBase));
      } else {
        onUpdate({
          ...currentCfg,
          memoriesCustomized: true,
          memoriesSection: {
            ...currentCfg.memoriesSection,
            items: [...uploaded, ...currentCfg.memoriesSection.items],
          },
        });
      }

      const actionLabel =
        mode === 'replace_all'
          ? `Replaced album & auto-matched Sections 1–5 with ${uploaded.length} photo${uploaded.length === 1 ? '' : 's'}.`
          : `Added ${uploaded.length} photo${uploaded.length === 1 ? '' : 's'} (auto-adjusted to fit).`;

      setPhotoStatus({
        kind: failedNames.length > 0 ? 'warn' : 'ok',
        text:
          failedNames.length > 0
            ? `${actionLabel} Skipped unreadable: ${failedNames.join(', ')}.`
            : actionLabel,
      });
    } finally {
      setUploading(false);
    }
  };

  const handleBulkInput = (e: ChangeEvent<HTMLInputElement>, mode: 'replace_all' | 'append') => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    void handleBulkFiles(files, mode);
  };

  const handleDropOnGallery = (e: DragEvent<HTMLDivElement>) => {
    if (!e.dataTransfer?.files?.length) return;
    e.preventDefault();
    setDropActive(false);
    const files = Array.from(e.dataTransfer.files).filter(isLikelyImageFile);
    if (files.length > 0) {
      void handleBulkFiles(files, 'append');
    }
  };

  const handleReplaceSingleMemory = async (idx: number, e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setUploading(true);
    setPhotoStatus(null);
    try {
      const photo = await fileToOptimizedPhoto(file);
      onUpdate(replaceMemoryPhotoAt(config, idx, photo));
      setPhotoStatus({
        kind: 'ok',
        text: `Replaced photo ${String(idx + 1).padStart(2, '0')} (${LAYOUT_LABELS[photo.layout]} orientation auto-applied).`,
      });
    } catch {
      setPhotoStatus({
        kind: 'warn',
        text: `Could not read ${file.name}. Please choose a valid image file.`,
      });
    } finally {
      setUploading(false);
    }
  };

  const assignSectionSlotSrc = (slot: SectionPhotoSlot, newSrc: string) => {
    onUpdate(applySectionSlotSrc(config, slot, newSrc));
  };

  const handleReplaceSectionSlotFile = async (slot: SectionPhotoSlot, file: File) => {
    setUploading(true);
    setPhotoStatus(null);
    try {
      const photo = await fileToOptimizedPhoto(file);
      assignSectionSlotSrc(slot, photo.src);
      setPhotoStatus({ kind: 'ok', text: `Updated photo with ${file.name}.` });
    } catch {
      setPhotoStatus({
        kind: 'warn',
        text: `Could not read ${file.name}. Please choose a valid image file.`,
      });
    } finally {
      setUploading(false);
    }
  };

  const handleAutoMatchSingleSlot = (
    slot: SectionPhotoSlot,
    momentText: string,
    currentSrc: string,
    preferPortrait = true
  ) => {
    const exclude = new Set([currentSrc]);
    const match =
      findBestPhotoForMoment(momentText, config.memoriesSection.items, exclude, preferPortrait, 0) ||
      findBestPhotoForMoment(momentText, config.memoriesSection.items, new Set(), preferPortrait, 0);
    if (match) {
      assignSectionSlotSrc(slot, match.src);
      setPhotoStatus({
        kind: 'ok',
        text: `Matched best gallery photo to what is written.`,
      });
    }
  };

  const handleMoveMemory = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= config.memoriesSection.items.length) return;
    const next = [...config.memoriesSection.items];
    [next[idx], next[target]] = [next[target], next[idx]];
    onUpdate({
      ...config,
      memoriesCustomized: true,
      memoriesSection: { ...config.memoriesSection, items: next },
    });
  };

  const handleAutoMatchAll = () => {
    const matched = autoMatchStoryAndFeaturedPhotos(config);
    onUpdate({ ...matched, memoriesCustomized: true });
    setPhotoStatus({
      kind: 'ok',
      text: 'Auto-matched Welcome, Hero, Our Story (I–VI), Reasons (01–12), and Finale based on each moment and text.',
    });
  };

  const handleShuffleAll = () => {
    onUpdate(shufflePhotosAcrossSite(config));
    setPhotoStatus({
      kind: 'ok',
      text: 'Shuffled photos across Gallery, Interactive Filmstrip, Story, Reasons, and Hero.',
    });
  };

  const handleMusicUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result as string;
      onUpdate({
        ...config,
        music: {
          trackTitle: file.name.replace(/\.[^/.]+$/, ''),
          customAudioUrl: dataUrl,
        },
      });
      romanticAudio.setCustomTrack(dataUrl);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(config, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'birthday-config.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportJson = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as Partial<BirthdayConfig>;
      onUpdate(mergeWithDefaults(parsed));
      setPhotoStatus({ kind: 'ok', text: `Restored backup configuration from ${file.name}.` });
    } catch {
      setPhotoStatus({ kind: 'warn', text: `Could not parse JSON backup from ${file.name}.` });
    }
  };

  const handleReset = async () => {
    resetEpochRef.current += 1;
    setPhotoStatus(null);
    if (onReset) {
      await onReset();
      return;
    }
    await clearStoredConfig();
    onUpdate(structuredClone(defaultBirthdayConfig));
  };

  const handleSyncToProject = async () => {
    setSyncingProject(true);
    setSyncFeedback(null);
    try {
      const res = await syncLocalhostToProject(latestConfigRef.current);
      setSyncFeedback({
        kind: 'ok',
        text: `Saved ${res.imageCount} photo(s) & ${res.totalGalleryCount} gallery items into public/ (removed ${res.cleanedOldFiles} old file(s)). Say "push" to deploy live.`,
      });
    } catch (err) {
      setSyncFeedback({
        kind: 'warn',
        text: err instanceof Error ? err.message : 'Could not sync localhost changes into project.',
      });
    } finally {
      setSyncingProject(false);
    }
  };

  const TABS: Array<{ key: AdminTab; label: string; icon: typeof Shield }> = [
    { key: 'welcome', label: 'Welcome Cover', icon: Sparkles },
    { key: 'overview', label: 'Overview & Finale', icon: Type },
    { key: 'memories', label: `All Photos (${config.memoriesSection.items.length})`, icon: LayoutGrid },
    { key: 'story', label: 'Story', icon: ImagePlus },
    { key: 'letter', label: 'Letter', icon: Mail },
    { key: 'reasons', label: 'Notes', icon: Heart },
    { key: 'music', label: 'Add Song & Bar', icon: Music },
  ];

  const welcomeSrc = config.welcome.image || '/images/memories/memory-05.jpg';

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          role="dialog"
          aria-modal="true"
          aria-label="Admin Studio Page"
          className="fixed inset-0 z-[95] flex flex-col bg-[#F7F4EF] text-[#181615]"
        >
          {/* Top Admin Studio Bar */}
          <div className="shrink-0 border-b border-[#181615]/10 bg-white/90 backdrop-blur-md">
            <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-8">
              <div className="flex items-center gap-3">
                <span className="inline-flex h-8 w-8 items-center justify-center bg-[#181615] text-[#F7F4EF]">
                  <Shield className="h-4 w-4" />
                </span>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="font-serif text-lg sm:text-xl font-medium text-[#181615]">
                      {brandLabel} — Admin Page
                    </h2>
                  </div>
                  <p className="text-[11px] text-[#6E6761]">
                    Edit text, replace any photo across sections, or manage songs. Changes save automatically.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {onJumpSection && (
                  <nav
                    aria-label="Jump to section"
                    className="hidden xl:flex items-center gap-1 border-r border-[#181615]/10 pr-3 mr-1"
                  >
                    <span className="text-[10px] uppercase tracking-[0.18em] text-[#6E6761] mr-1">
                      Go to:
                    </span>
                    {(
                      [
                        ['hero-section', navLabels.overview],
                        ['memories-section', navLabels.memories],
                        ['story-section', navLabels.story],
                        ['letter-section', navLabels.letter],
                        ['reasons-section', navLabels.notes],
                        ['surprise-section', navLabels.finale],
                      ] as const
                    ).map(([id, lbl]) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => onJumpSection(id)}
                        className="px-2 py-1 text-[11px] font-medium text-[#6E6761] hover:text-[#6D2932] transition-colors"
                      >
                        {lbl}
                      </button>
                    ))}
                  </nav>
                )}

                <button
                  type="button"
                  onClick={onCloseOverlay}
                  className="inline-flex items-center gap-1.5 border border-[#181615]/20 bg-white px-3 py-2 text-xs font-medium text-[#181615] hover:border-[#6D2932] hover:text-[#6D2932] transition-colors"
                >
                  <Eye className="h-3.5 w-3.5" />
                  <span>Edit on Page</span>
                </button>

                <button
                  type="button"
                  onClick={onExitAdmin}
                  className="inline-flex items-center gap-1.5 bg-[#181615] px-3.5 py-2 text-xs font-medium text-[#F7F4EF] hover:bg-[#6D2932] transition-colors"
                >
                  <Lock className="h-3.5 w-3.5" />
                  <span>Girlfriend View</span>
                </button>

                <button
                  type="button"
                  onClick={onExitAdmin}
                  aria-label="Close admin page"
                  className="border border-[#181615]/15 p-2 text-[#6E6761] hover:text-[#181615]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Section Tabs */}
            <div
              role="tablist"
              aria-label="Admin sections"
              className="mx-auto flex max-w-6xl overflow-x-auto border-t border-[#181615]/10 px-4 sm:px-8"
            >
              {TABS.map(({ key, label, icon: Icon }) => {
                const active = activeTab === key;
                return (
                  <button
                    key={key}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setActiveTab(key)}
                    className={`inline-flex shrink-0 items-center gap-2 border-b-2 px-4 py-3 text-xs font-medium transition-colors ${
                      active
                        ? 'border-[#6D2932] text-[#6D2932] bg-[#F7F4EF]'
                        : 'border-transparent text-[#6E6761] hover:text-[#181615]'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Main Admin Workspace Body */}
          <div data-lenis-prevent className="flex-1 overflow-y-auto px-4 py-6 sm:px-8">
            <div className="mx-auto max-w-5xl space-y-6">
              {photoStatus && (
                <div
                  className={`flex items-center justify-between gap-3 border px-4 py-3 text-xs ${
                    photoStatus.kind === 'warn'
                      ? 'border-amber-600/30 bg-amber-50 text-amber-900'
                      : 'border-[#6D2932]/25 bg-white text-[#181615]'
                  }`}
                >
                  <span>{photoStatus.text}</span>
                  <button
                    type="button"
                    onClick={() => setPhotoStatus(null)}
                    className="text-[#6E6761] hover:text-[#181615]"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}

              {/* WELCOME SCREEN TAB */}
              {activeTab === 'welcome' && (
                <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
                  <div className="lg:col-span-5 space-y-4">
                    <div className="border border-[#181615]/10 bg-white p-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#6D2932]">
                          Welcome Screen Cover Photo
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            handleAutoMatchSingleSlot(
                              { type: 'welcome' },
                              `${config.welcome.headline} ${config.welcome.subheadline}`,
                              welcomeSrc
                            )
                          }
                          className="inline-flex items-center gap-1 text-[11px] font-medium text-[#6D2932] hover:underline"
                        >
                          <Wand2 className="h-3 w-3" />
                          <span>Auto-Match</span>
                        </button>
                      </div>

                      <div
                        onDragOver={(e) => {
                          if (e.dataTransfer?.types?.includes('Files')) {
                            e.preventDefault();
                            setDropActive(true);
                          }
                        }}
                        onDragLeave={() => setDropActive(false)}
                        onDrop={(e) => {
                          if (!e.dataTransfer?.files?.length) return;
                          e.preventDefault();
                          setDropActive(false);
                          const f =
                            Array.from(e.dataTransfer.files).find(isLikelyImageFile) ||
                            e.dataTransfer.files[0];
                          if (f) void handleReplaceSectionSlotFile({ type: 'welcome' }, f);
                        }}
                        className={`relative aspect-[4/5] w-full overflow-hidden border transition-all ${
                          dropActive
                            ? 'border-dashed border-[#6D2932] ring-2 ring-[#6D2932]/25'
                            : 'border-[#181615]/10'
                        } bg-[#EAE4DC]`}
                      >
                        <img
                          src={welcomeSrc}
                          alt="Welcome cover preview"
                          className="h-full w-full object-cover"
                        />
                        <div className="absolute inset-x-3 bottom-3 flex flex-wrap items-center justify-between gap-2 bg-[#181615]/80 px-3 py-2 text-[#F7F4EF] backdrop-blur-sm">
                          <span className="text-[11px]">Drop any photo or upload</span>
                          <label className="cursor-pointer bg-[#F7F4EF] px-2.5 py-1 text-[11px] font-semibold text-[#181615] hover:bg-white">
                            {uploading ? 'Importing...' : 'Replace Cover Photo'}
                            <input
                              type="file"
                              accept={ACCEPTED_IMAGE_FORMATS}
                              onChange={(e) => {
                                const f = e.target.files?.[0];
                                e.target.value = '';
                                if (f) void handleReplaceSectionSlotFile({ type: 'welcome' }, f);
                              }}
                              className="hidden"
                            />
                          </label>
                        </div>
                      </div>

                      <div>
                        <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#6E6761]">
                          Or Pick Directly from Your Gallery ({config.memoriesSection.items.length})
                        </p>
                        <div className="grid max-h-40 grid-cols-6 gap-1.5 overflow-y-auto border border-[#181615]/10 bg-[#F7F4EF] p-2">
                          {config.memoriesSection.items.map((item) => {
                            const active = item.src === welcomeSrc;
                            return (
                              <button
                                key={item.id}
                                type="button"
                                onClick={() => assignSectionSlotSrc({ type: 'welcome' }, item.src)}
                                className={`relative aspect-square overflow-hidden border transition-all ${
                                  active
                                    ? 'border-[#6D2932] ring-2 ring-[#6D2932]'
                                    : 'border-transparent hover:border-[#181615]'
                                }`}
                              >
                                <img
                                  src={item.src}
                                  alt=""
                                  style={{
                                    objectPosition: `${item.focusX ?? 50}% ${item.focusY ?? 24}%`,
                                  }}
                                  className="h-full w-full object-cover"
                                />
                                {active && (
                                  <span className="absolute right-0.5 top-0.5 bg-[#6D2932] p-0.5 text-white">
                                    <Check className="h-2.5 w-2.5" />
                                  </span>
                                )}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="lg:col-span-7 border border-[#181615]/10 bg-white p-6 space-y-4 text-sm">
                    <div className="border-b border-[#181615]/10 pb-3">
                      <h3 className="font-serif text-xl text-[#181615]">Welcome Cover Text</h3>
                      <p className="text-xs text-[#6E6761]">
                        Customize every line shown before she clicks Open Your Surprise.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label className="block text-[10px] font-semibold uppercase tracking-[0.2em] text-[#6E6761] mb-1.5">
                          Top-Left Edition Label
                        </label>
                        <input
                          type="text"
                          value={config.welcome.editionLabel ?? 'Birthday Edition'}
                          onChange={(e) =>
                            onUpdate({
                              ...config,
                              welcome: { ...config.welcome, editionLabel: e.target.value },
                            })
                          }
                          className="w-full border border-[#181615]/20 bg-[#F7F4EF]/50 px-3.5 py-2 text-[#181615] focus:border-[#6D2932] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-semibold uppercase tracking-[0.2em] text-[#6E6761] mb-1.5">
                          Top-Right Date Label
                        </label>
                        <input
                          type="text"
                          value={config.welcome.dateLabel ?? 'December 2026'}
                          onChange={(e) =>
                            onUpdate({
                              ...config,
                              welcome: { ...config.welcome, dateLabel: e.target.value },
                            })
                          }
                          className="w-full border border-[#181615]/20 bg-[#F7F4EF]/50 px-3.5 py-2 text-[#181615] focus:border-[#6D2932] focus:outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[10px] font-semibold uppercase tracking-[0.2em] text-[#6E6761] mb-1.5">
                        Collection Eyebrow
                      </label>
                      <input
                        type="text"
                        value={config.welcome.eyebrow}
                        onChange={(e) =>
                          onUpdate({
                            ...config,
                            welcome: { ...config.welcome, eyebrow: e.target.value },
                          })
                        }
                        className="w-full border border-[#181615]/20 bg-[#F7F4EF]/50 px-3.5 py-2 text-[#181615] focus:border-[#6D2932] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] font-semibold uppercase tracking-[0.2em] text-[#6E6761] mb-1.5">
                        Main Headline
                      </label>
                      <input
                        type="text"
                        value={config.welcome.headline}
                        onChange={(e) =>
                          onUpdate({
                            ...config,
                            welcome: { ...config.welcome, headline: e.target.value },
                          })
                        }
                        className="w-full border border-[#181615]/20 bg-[#F7F4EF]/50 px-3.5 py-2 text-[#181615] focus:border-[#6D2932] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] font-semibold uppercase tracking-[0.2em] text-[#6E6761] mb-1.5">
                        Subtitle
                      </label>
                      <input
                        type="text"
                        value={config.welcome.subheadline}
                        onChange={(e) =>
                          onUpdate({
                            ...config,
                            welcome: { ...config.welcome, subheadline: e.target.value },
                          })
                        }
                        className="w-full border border-[#181615]/20 bg-[#F7F4EF]/50 px-3.5 py-2 text-[#181615] focus:border-[#6D2932] focus:outline-none"
                      />
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label className="block text-[10px] font-semibold uppercase tracking-[0.2em] text-[#6E6761] mb-1.5">
                          Open Button Text
                        </label>
                        <input
                          type="text"
                          value={config.welcome.buttonLabel}
                          onChange={(e) =>
                            onUpdate({
                              ...config,
                              welcome: { ...config.welcome, buttonLabel: e.target.value },
                            })
                          }
                          className="w-full border border-[#181615]/20 bg-[#F7F4EF]/50 px-3.5 py-2 text-[#181615] focus:border-[#6D2932] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-semibold uppercase tracking-[0.2em] text-[#6E6761] mb-1.5">
                          Her Name
                        </label>
                        <input
                          type="text"
                          value={config.herName}
                          onChange={(e) => onUpdate({ ...config, herName: e.target.value })}
                          className="w-full border border-[#181615]/20 bg-[#F7F4EF]/50 px-3.5 py-2 text-[#181615] focus:border-[#6D2932] focus:outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[10px] font-semibold uppercase tracking-[0.2em] text-[#6E6761] mb-1.5">
                        Footer Caption
                      </label>
                      <input
                        type="text"
                        value={
                          config.welcome.footerNote ??
                          'Interactive 3D photographs, personal memories, and a letter written for today.'
                        }
                        onChange={(e) =>
                          onUpdate({
                            ...config,
                            welcome: { ...config.welcome, footerNote: e.target.value },
                          })
                        }
                        className="w-full border border-[#181615]/20 bg-[#F7F4EF]/50 px-3.5 py-2 text-[#181615] focus:border-[#6D2932] focus:outline-none"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* OVERVIEW & FINALE TAB */}
              {activeTab === 'overview' && (
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 text-sm">
                  <div className="border border-[#181615]/10 bg-white p-6 space-y-4">
                    <h3 className="font-serif text-xl text-[#181615]">Personal &amp; Hero Details</h3>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label className="block text-[10px] font-semibold uppercase tracking-[0.2em] text-[#6E6761] mb-1.5">
                          Her Name
                        </label>
                        <input
                          type="text"
                          value={config.herName}
                          onChange={(e) => onUpdate({ ...config, herName: e.target.value })}
                          className="w-full border border-[#181615]/20 bg-[#F7F4EF]/50 px-3.5 py-2 text-[#181615]"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-semibold uppercase tracking-[0.2em] text-[#6E6761] mb-1.5">
                          Your Name / Signature
                        </label>
                        <input
                          type="text"
                          value={config.senderName}
                          onChange={(e) => onUpdate({ ...config, senderName: e.target.value })}
                          className="w-full border border-[#181615]/20 bg-[#F7F4EF]/50 px-3.5 py-2 text-[#181615]"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[10px] font-semibold uppercase tracking-[0.2em] text-[#6E6761] mb-1.5">
                        Hero Eyebrow Badge
                      </label>
                      <input
                        type="text"
                        value={config.hero.badge}
                        onChange={(e) =>
                          onUpdate({ ...config, hero: { ...config.hero, badge: e.target.value } })
                        }
                        className="w-full border border-[#181615]/20 bg-[#F7F4EF]/50 px-3.5 py-2 text-[#181615]"
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] font-semibold uppercase tracking-[0.2em] text-[#6E6761] mb-1.5">
                        Hero Main Headline
                      </label>
                      <input
                        type="text"
                        value={config.hero.title}
                        onChange={(e) =>
                          onUpdate({ ...config, hero: { ...config.hero, title: e.target.value } })
                        }
                        className="w-full border border-[#181615]/20 bg-[#F7F4EF]/50 px-3.5 py-2 text-[#181615]"
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] font-semibold uppercase tracking-[0.2em] text-[#6E6761] mb-1.5">
                        Hero Subtitle
                      </label>
                      <textarea
                        rows={2}
                        value={config.hero.subtitle}
                        onChange={(e) =>
                          onUpdate({ ...config, hero: { ...config.hero, subtitle: e.target.value } })
                        }
                        className="w-full border border-[#181615]/20 bg-[#F7F4EF]/50 px-3.5 py-2 text-[#181615]"
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] font-semibold uppercase tracking-[0.2em] text-[#6E6761] mb-1.5">
                        Wish Confirmation Text
                      </label>
                      <input
                        type="text"
                        value={config.hero.wishedMessage}
                        onChange={(e) =>
                          onUpdate({
                            ...config,
                            hero: { ...config.hero, wishedMessage: e.target.value },
                          })
                        }
                        className="w-full border border-[#181615]/20 bg-[#F7F4EF]/50 px-3.5 py-2 text-[#181615]"
                      />
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                      <div>
                        <label className="block text-[10px] font-semibold uppercase tracking-[0.2em] text-[#6E6761] mb-1.5">
                          Filmstrip Line 1
                        </label>
                        <input
                          type="text"
                          value={config.hero.filmstripLine1 ?? 'Happy'}
                          onChange={(e) =>
                            onUpdate({
                              ...config,
                              hero: { ...config.hero, filmstripLine1: e.target.value },
                            })
                          }
                          className="w-full border border-[#181615]/20 bg-[#F7F4EF]/50 px-3.5 py-2 text-[#181615]"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-semibold uppercase tracking-[0.2em] text-[#6E6761] mb-1.5">
                          Filmstrip Line 2
                        </label>
                        <input
                          type="text"
                          value={config.hero.filmstripLine2 ?? 'Birthday'}
                          onChange={(e) =>
                            onUpdate({
                              ...config,
                              hero: { ...config.hero, filmstripLine2: e.target.value },
                            })
                          }
                          className="w-full border border-[#181615]/20 bg-[#F7F4EF]/50 px-3.5 py-2 text-[#181615]"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-semibold uppercase tracking-[0.2em] text-[#6E6761] mb-1.5">
                          Filmstrip Highlight Name
                        </label>
                        <input
                          type="text"
                          value={config.hero.filmstripAccent ?? 'Sweety'}
                          onChange={(e) =>
                            onUpdate({
                              ...config,
                              hero: { ...config.hero, filmstripAccent: e.target.value },
                            })
                          }
                          className="w-full border border-[#181615]/20 bg-[#F7F4EF]/50 px-3.5 py-2 text-[#181615]"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[10px] font-semibold uppercase tracking-[0.2em] text-[#6E6761] mb-1.5">
                        Filmstrip Love Message
                      </label>
                      <textarea
                        rows={2}
                        value={
                          config.hero.filmstripLoveMessage ??
                          'In every quiet laugh, every stolen glance, and every ordinary day beside you, you make my whole world feel effortlessly magical. Happy Birthday, my love.'
                        }
                        onChange={(e) =>
                          onUpdate({
                            ...config,
                            hero: { ...config.hero, filmstripLoveMessage: e.target.value },
                          })
                        }
                        className="w-full border border-[#181615]/20 bg-[#F7F4EF]/50 px-3.5 py-2 text-[#181615]"
                      />
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label className="block text-[10px] font-semibold uppercase tracking-[0.2em] text-[#6E6761] mb-1.5">
                          Memories Gallery Title
                        </label>
                        <input
                          type="text"
                          value={config.memoriesSection.title}
                          onChange={(e) =>
                            onUpdate({
                              ...config,
                              memoriesSection: { ...config.memoriesSection, title: e.target.value },
                            })
                          }
                          className="w-full border border-[#181615]/20 bg-[#F7F4EF]/50 px-3.5 py-2 text-[#181615]"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-semibold uppercase tracking-[0.2em] text-[#6E6761] mb-1.5">
                          Memories Subtitle
                        </label>
                        <input
                          type="text"
                          value={config.memoriesSection.subtitle}
                          onChange={(e) =>
                            onUpdate({
                              ...config,
                              memoriesSection: { ...config.memoriesSection, subtitle: e.target.value },
                            })
                          }
                          className="w-full border border-[#181615]/20 bg-[#F7F4EF]/50 px-3.5 py-2 text-[#181615]"
                        />
                      </div>
                    </div>

                    <div className="pt-2 space-y-2.5">
                      <PhotoSlotControl
                        label="Hero Main Photo"
                        src={config.hero.primaryImage || '/images/memories/memory-09.jpg'}
                        galleryItems={config.memoriesSection.items}
                        onUploadFile={(f) => handleReplaceSectionSlotFile({ type: 'heroPrimary' }, f)}
                        onPickGallery={(src) => assignSectionSlotSrc({ type: 'heroPrimary' }, src)}
                        onAutoMatchSlot={() =>
                          handleAutoMatchSingleSlot(
                            { type: 'heroPrimary' },
                            `${config.hero.title} ${config.hero.subtitle} celebration smile`,
                            config.hero.primaryImage || ''
                          )
                        }
                      />
                      <PhotoSlotControl
                        label="Hero Second Photo"
                        src={config.hero.secondaryImage || '/images/memories/memory-02.jpg'}
                        galleryItems={config.memoriesSection.items}
                        onUploadFile={(f) => handleReplaceSectionSlotFile({ type: 'heroSecondary' }, f)}
                        onPickGallery={(src) => assignSectionSlotSrc({ type: 'heroSecondary' }, src)}
                        onAutoMatchSlot={() =>
                          handleAutoMatchSingleSlot(
                            { type: 'heroSecondary' },
                            `${config.hero.subtitle} evening couple toast`,
                            config.hero.secondaryImage || ''
                          )
                        }
                      />
                    </div>
                  </div>

                  <div className="border border-[#181615]/10 bg-white p-6 space-y-4">
                    <h3 className="font-serif text-xl text-[#181615]">Surprise &amp; Finale</h3>
                    <div>
                      <label className="block text-[10px] font-semibold uppercase tracking-[0.2em] text-[#6E6761] mb-1.5">
                        Surprise Teaser
                      </label>
                      <input
                        type="text"
                        value={config.surpriseSection.teaserTitle}
                        onChange={(e) =>
                          onUpdate({
                            ...config,
                            surpriseSection: {
                              ...config.surpriseSection,
                              teaserTitle: e.target.value,
                            },
                          })
                        }
                        className="w-full border border-[#181615]/20 bg-[#F7F4EF]/50 px-3.5 py-2 text-[#181615]"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold uppercase tracking-[0.2em] text-[#6E6761] mb-1.5">
                        Surprise Reveal Message
                      </label>
                      <textarea
                        rows={3}
                        value={config.surpriseSection.mainMessage}
                        onChange={(e) =>
                          onUpdate({
                            ...config,
                            surpriseSection: {
                              ...config.surpriseSection,
                              mainMessage: e.target.value,
                            },
                          })
                        }
                        className="w-full border border-[#181615]/20 bg-[#F7F4EF]/50 px-3.5 py-2 text-[#181615]"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold uppercase tracking-[0.2em] text-[#6E6761] mb-1.5">
                        Surprise Closing Headline
                      </label>
                      <input
                        type="text"
                        value={config.surpriseSection.closingHeadline}
                        onChange={(e) =>
                          onUpdate({
                            ...config,
                            surpriseSection: {
                              ...config.surpriseSection,
                              closingHeadline: e.target.value,
                            },
                          })
                        }
                        className="w-full border border-[#181615]/20 bg-[#F7F4EF]/50 px-3.5 py-2 text-[#181615]"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold uppercase tracking-[0.2em] text-[#6E6761] mb-1.5">
                        Finale Headline
                      </label>
                      <input
                        type="text"
                        value={config.finaleSection.headline}
                        onChange={(e) =>
                          onUpdate({
                            ...config,
                            finaleSection: { ...config.finaleSection, headline: e.target.value },
                          })
                        }
                        className="w-full border border-[#181615]/20 bg-[#F7F4EF]/50 px-3.5 py-2 text-[#181615]"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold uppercase tracking-[0.2em] text-[#6E6761] mb-1.5">
                        Finale Subtext
                      </label>
                      <textarea
                        rows={2}
                        value={config.finaleSection.subtext}
                        onChange={(e) =>
                          onUpdate({
                            ...config,
                            finaleSection: { ...config.finaleSection, subtext: e.target.value },
                          })
                        }
                        className="w-full border border-[#181615]/20 bg-[#F7F4EF]/50 px-3.5 py-2 text-[#181615]"
                      />
                    </div>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label className="block text-[10px] font-semibold uppercase tracking-[0.2em] text-[#6E6761] mb-1.5">
                          Surprise Reveal Prompt
                        </label>
                        <input
                          type="text"
                          value={config.surpriseSection.tapHint}
                          onChange={(e) =>
                            onUpdate({
                              ...config,
                              surpriseSection: { ...config.surpriseSection, tapHint: e.target.value },
                            })
                          }
                          className="w-full border border-[#181615]/20 bg-[#F7F4EF]/50 px-3.5 py-2 text-[#181615]"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-semibold uppercase tracking-[0.2em] text-[#6E6761] mb-1.5">
                          Finale Replay Button Label
                        </label>
                        <input
                          type="text"
                          value={config.finaleSection.replayLabel}
                          onChange={(e) =>
                            onUpdate({
                              ...config,
                              finaleSection: { ...config.finaleSection, replayLabel: e.target.value },
                            })
                          }
                          className="w-full border border-[#181615]/20 bg-[#F7F4EF]/50 px-3.5 py-2 text-[#181615]"
                        />
                      </div>
                    </div>

                    <PhotoSlotControl
                      label="Finale Ending Photo"
                      src={config.finaleSection.image || '/images/memories/memory-11.jpg'}
                      galleryItems={config.memoriesSection.items}
                      onUploadFile={(f) => handleReplaceSectionSlotFile({ type: 'finale' }, f)}
                      onPickGallery={(src) => assignSectionSlotSrc({ type: 'finale' }, src)}
                      onAutoMatchSlot={() =>
                        handleAutoMatchSingleSlot(
                          { type: 'finale' },
                          `${config.finaleSection.headline} ${config.finaleSection.subtext} forever dance`,
                          config.finaleSection.image || '',
                          false
                        )
                      }
                    />
                  </div>
                </div>
              )}

              {/* ALL PHOTOS / MEMORIES TAB */}
              {activeTab === 'memories' && (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                    {/* Photo Enhancement Grade */}
                    <div className="lg:col-span-5 border border-[#181615]/10 bg-white p-5 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#6D2932]">
                          <Sparkles className="h-3.5 w-3.5" />
                          <span>Photo Enhancement</span>
                        </span>
                      </div>
                      <p className="text-xs text-[#6E6761]">
                        {PHOTO_MOOD_PRESETS[config.photoMood || 'warm-cinema'].description}
                      </p>
                      <div className="grid grid-cols-2 gap-2">
                        {(Object.keys(PHOTO_MOOD_PRESETS) as PhotoMood[]).map((moodKey) => {
                          const preset = PHOTO_MOOD_PRESETS[moodKey];
                          const active = (config.photoMood || 'warm-cinema') === moodKey;
                          return (
                            <button
                              key={moodKey}
                              type="button"
                              onClick={() => onUpdate({ ...config, photoMood: moodKey })}
                              className={`px-3 py-2 text-xs font-medium border transition-colors ${
                                active
                                  ? 'border-[#181615] bg-[#181615] text-[#F7F4EF]'
                                  : 'border-[#181615]/15 bg-[#F7F4EF]/60 text-[#181615] hover:border-[#6D2932]'
                              }`}
                            >
                              {preset.label}
                            </button>
                          );
                        })}
                      </div>

                      <div className="pt-2 border-t border-[#181615]/10 flex flex-col gap-2">
                        <button
                          type="button"
                          onClick={handleAutoMatchAll}
                          className="inline-flex items-center justify-center gap-2 border border-[#6D2932]/40 bg-white px-3.5 py-2.5 text-xs font-medium text-[#6D2932] hover:bg-[#6D2932] hover:text-white transition-colors"
                        >
                          <Wand2 className="h-3.5 w-3.5" />
                          <span>Auto-Match Our Story &amp; Page Photos to Gallery</span>
                        </button>
                        <button
                          type="button"
                          onClick={handleShuffleAll}
                          className="inline-flex items-center justify-center gap-2 border border-[#181615]/20 bg-white px-3.5 py-2 text-xs font-medium text-[#181615] hover:border-[#181615] transition-colors"
                        >
                          <Shuffle className="h-3.5 w-3.5" />
                          <span>Shuffle Photos Across Gallery, Filmstrip &amp; Sections 1–5</span>
                        </button>
                      </div>
                    </div>

                    {/* Universal Multi-Format Importer Dropzone */}
                    <div
                      onDragOver={(e) => {
                        if (e.dataTransfer?.types?.includes('Files')) {
                          e.preventDefault();
                          setDropActive(true);
                        }
                      }}
                      onDragLeave={() => setDropActive(false)}
                      onDrop={handleDropOnGallery}
                      className={`lg:col-span-7 border p-5 flex flex-col justify-between gap-4 transition-colors ${
                        dropActive
                          ? 'border-dashed border-[#6D2932] bg-[#6D2932]/5'
                          : 'border-[#181615]/10 bg-white'
                      }`}
                    >
                      <div>
                        <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#6D2932]">
                          Universal Photo Importer
                        </span>
                        <h3 className="mt-1 font-serif text-xl text-[#181615]">
                          Import Any Image Format
                        </h3>
                        <p className="mt-1 text-xs leading-relaxed text-[#6E6761]">
                          Drop or select JPG, JPEG, PNG, iPhone HEIC/HEIF, WebP, AVIF, TIFF, GIF, BMP, SVG, or camera RAW photos. Portrait &amp; landscape frames adjust automatically.
                        </p>
                      </div>

                      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                        <label
                          data-testid="upload-replace-all"
                          className="cursor-pointer inline-flex items-center justify-center gap-2 border border-[#181615] bg-[#181615] px-4 py-3 text-xs font-medium text-[#F7F4EF] hover:bg-[#6D2932] hover:border-[#6D2932] transition-colors"
                        >
                          <Upload className="h-3.5 w-3.5" />
                          <span>{uploading ? uploadProgress || 'Processing...' : 'Replace All Photos'}</span>
                          <input
                            type="file"
                            accept={ACCEPTED_IMAGE_FORMATS}
                            multiple
                            disabled={uploading}
                            onChange={(e) => handleBulkInput(e, 'replace_all')}
                            className="hidden"
                          />
                        </label>

                        <label
                          data-testid="upload-append"
                          className="cursor-pointer inline-flex items-center justify-center gap-2 border border-[#181615]/25 bg-[#F7F4EF] px-4 py-3 text-xs font-medium text-[#181615] hover:border-[#181615] transition-colors"
                        >
                          <ImagePlus className="h-3.5 w-3.5" />
                          <span>{uploading ? uploadProgress || 'Processing...' : 'Add More Photos'}</span>
                          <input
                            type="file"
                            accept={ACCEPTED_IMAGE_FORMATS}
                            multiple
                            disabled={uploading}
                            onChange={(e) => handleBulkInput(e, 'append')}
                            className="hidden"
                          />
                        </label>
                      </div>
                    </div>
                  </div>

                  {/* Section Slots */}
                  <div className="space-y-3">
                    <details className="border border-[#181615]/10 bg-white">
                      <summary className="cursor-pointer px-4 py-3 text-xs font-medium uppercase tracking-[0.16em] text-[#181615]">
                        Section 1: Welcome, Hero &amp; Finale Photos (4)
                      </summary>
                      <div className="border-t border-[#181615]/10 p-4 grid grid-cols-1 gap-3 md:grid-cols-2">
                        <PhotoSlotControl
                          label="Welcome Cover"
                          src={config.welcome.image || '/images/memories/memory-05.jpg'}
                          galleryItems={config.memoriesSection.items}
                          onUploadFile={(f) => handleReplaceSectionSlotFile({ type: 'welcome' }, f)}
                          onPickGallery={(src) => assignSectionSlotSrc({ type: 'welcome' }, src)}
                          onAutoMatchSlot={() =>
                            handleAutoMatchSingleSlot(
                              { type: 'welcome' },
                              `${config.welcome.headline} ${config.welcome.subheadline}`,
                              config.welcome.image || ''
                            )
                          }
                        />
                        <PhotoSlotControl
                          label="Hero Main"
                          src={config.hero.primaryImage || '/images/memories/memory-09.jpg'}
                          galleryItems={config.memoriesSection.items}
                          onUploadFile={(f) => handleReplaceSectionSlotFile({ type: 'heroPrimary' }, f)}
                          onPickGallery={(src) => assignSectionSlotSrc({ type: 'heroPrimary' }, src)}
                          onAutoMatchSlot={() =>
                            handleAutoMatchSingleSlot(
                              { type: 'heroPrimary' },
                              `${config.hero.title} ${config.hero.subtitle} celebration smile`,
                              config.hero.primaryImage || ''
                            )
                          }
                        />
                        <PhotoSlotControl
                          label="Hero Second"
                          src={config.hero.secondaryImage || '/images/memories/memory-02.jpg'}
                          galleryItems={config.memoriesSection.items}
                          onUploadFile={(f) => handleReplaceSectionSlotFile({ type: 'heroSecondary' }, f)}
                          onPickGallery={(src) => assignSectionSlotSrc({ type: 'heroSecondary' }, src)}
                          onAutoMatchSlot={() =>
                            handleAutoMatchSingleSlot(
                              { type: 'heroSecondary' },
                              `${config.hero.subtitle} evening couple toast`,
                              config.hero.secondaryImage || ''
                            )
                          }
                        />
                        <PhotoSlotControl
                          label="Finale Ending Photo"
                          src={config.finaleSection.image || '/images/memories/memory-11.jpg'}
                          galleryItems={config.memoriesSection.items}
                          onUploadFile={(f) => handleReplaceSectionSlotFile({ type: 'finale' }, f)}
                          onPickGallery={(src) => assignSectionSlotSrc({ type: 'finale' }, src)}
                          onAutoMatchSlot={() =>
                            handleAutoMatchSingleSlot(
                              { type: 'finale' },
                              `${config.finaleSection.headline} ${config.finaleSection.subtext} forever dance`,
                              config.finaleSection.image || '',
                              false
                            )
                          }
                        />
                      </div>
                    </details>

                    <details className="border border-[#181615]/10 bg-white">
                      <summary className="cursor-pointer px-4 py-3 text-xs font-medium uppercase tracking-[0.16em] text-[#181615]">
                        Section 3: Our Story Photos ({config.storySection.chapters.length})
                      </summary>
                      <div className="border-t border-[#181615]/10 p-4 grid grid-cols-1 gap-3 md:grid-cols-2">
                        {config.storySection.chapters.map((ch, idx) => (
                          <PhotoSlotControl
                            key={ch.id}
                            label={`${ch.chapterNumber}: ${ch.title}`}
                            src={ch.image}
                            galleryItems={config.memoriesSection.items}
                            onUploadFile={(f) => handleReplaceSectionSlotFile({ type: 'chapter', index: idx }, f)}
                            onPickGallery={(src) => assignSectionSlotSrc({ type: 'chapter', index: idx }, src)}
                            onAutoMatchSlot={() =>
                              handleAutoMatchSingleSlot(
                                { type: 'chapter', index: idx },
                                `${ch.title} ${ch.dateOrMood} ${ch.narrative} ${ch.quote}`,
                                ch.image
                              )
                            }
                          />
                        ))}
                      </div>
                    </details>

                    <details className="border border-[#181615]/10 bg-white">
                      <summary className="cursor-pointer px-4 py-3 text-xs font-medium uppercase tracking-[0.16em] text-[#181615]">
                        Section 5: Reasons Why I Love You Photos ({config.reasonsSection.reasons.length})
                      </summary>
                      <div className="border-t border-[#181615]/10 p-4 grid grid-cols-1 gap-3 md:grid-cols-2">
                        {config.reasonsSection.reasons.map((r, idx) => {
                          const fallback =
                            config.reasonsSection.featuredImages?.[
                              idx % (config.reasonsSection.featuredImages?.length || 1)
                            ] || '/images/memories/memory-09.jpg';
                          const currentImg = r.image || fallback;
                          return (
                            <PhotoSlotControl
                              key={r.id}
                              label={`${String(idx + 1).padStart(2, '0')} · ${r.title}`}
                              src={currentImg}
                              galleryItems={config.memoriesSection.items}
                              onUploadFile={(f) => handleReplaceSectionSlotFile({ type: 'reason', index: idx }, f)}
                              onPickGallery={(src) => assignSectionSlotSrc({ type: 'reason', index: idx }, src)}
                              onAutoMatchSlot={() =>
                                handleAutoMatchSingleSlot(
                                  { type: 'reason', index: idx },
                                  `${r.title} ${r.detail}`,
                                  currentImg
                                )
                              }
                            />
                          );
                        })}
                      </div>
                    </details>
                  </div>

                  {/* Gallery & Filmstrip Grid */}
                  <div>
                    <div className="mb-3 flex items-center justify-between text-[11px] font-semibold uppercase tracking-[0.2em] text-[#6E6761]">
                      <span>Gallery &amp; Interactive Filmstrip ({config.memoriesSection.items.length})</span>
                      <span>Order = Filmstrip order</span>
                    </div>

                    <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                      {config.memoriesSection.items.map((item, idx) => (
                        <div key={item.id} className="border border-[#181615]/10 bg-white p-3 space-y-2.5">
                          <div className="flex gap-3">
                            <img
                              src={item.src}
                              alt=""
                              style={{
                                objectPosition: `${item.focusX ?? 50}% ${item.focusY ?? 24}%`,
                              }}
                              className="h-20 w-16 shrink-0 object-cover bg-[#EAE4DC]"
                            />
                            <div className="flex-1 min-w-0 space-y-2">
                              <input
                                type="text"
                                value={item.caption}
                                placeholder="Optional caption..."
                                onChange={(e) => {
                                  const next = [...config.memoriesSection.items];
                                  next[idx] = { ...item, caption: e.target.value };
                                  onUpdate({
                                    ...config,
                                    memoriesCustomized: true,
                                    memoriesSection: { ...config.memoriesSection, items: next },
                                  });
                                }}
                                className="w-full border border-[#181615]/15 bg-[#F7F4EF] px-2.5 py-1.5 text-xs text-[#181615]"
                              />
                              <div className="flex flex-wrap items-center justify-between gap-1.5">
                                <div className="flex items-center gap-1 min-w-0">
                                  <input
                                    type="text"
                                    value={item.dateLabel}
                                    placeholder="Optional tag"
                                    onChange={(e) => {
                                      const next = [...config.memoriesSection.items];
                                      next[idx] = { ...item, dateLabel: e.target.value };
                                      onUpdate({
                                        ...config,
                                        memoriesCustomized: true,
                                        memoriesSection: { ...config.memoriesSection, items: next },
                                      });
                                    }}
                                    className="w-24 border border-[#181615]/15 bg-[#F7F4EF] px-2 py-0.5 text-[11px] text-[#6E6761]"
                                  />
                                  <select
                                    aria-label="Category"
                                    value={item.category}
                                    onChange={(e) => {
                                      const next = [...config.memoriesSection.items];
                                      next[idx] = { ...item, category: e.target.value as MemoryCategory };
                                      onUpdate({
                                        ...config,
                                        memoriesCustomized: true,
                                        memoriesSection: { ...config.memoriesSection, items: next },
                                      });
                                    }}
                                    className="border border-[#181615]/15 bg-[#F7F4EF] px-1.5 py-0.5 text-[11px] text-[#6E6761]"
                                  >
                                    {CATEGORIES.map((cat) => (
                                      <option key={cat} value={cat}>
                                        {cat}
                                      </option>
                                    ))}
                                  </select>
                                </div>

                                <div className="flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() => handleMoveMemory(idx, -1)}
                                    disabled={idx === 0}
                                    title="Move earlier"
                                    className="p-1 text-[#6E6761] hover:text-[#181615] disabled:opacity-30"
                                  >
                                    <ArrowUp className="h-3.5 w-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleMoveMemory(idx, 1)}
                                    disabled={idx === config.memoriesSection.items.length - 1}
                                    title="Move later"
                                    className="p-1 text-[#6E6761] hover:text-[#181615] disabled:opacity-30"
                                  >
                                    <ArrowDown className="h-3.5 w-3.5" />
                                  </button>
                                  <label
                                    title="Replace this photo"
                                    className="cursor-pointer inline-flex items-center gap-1 border border-[#181615]/15 bg-[#F7F4EF] px-2 py-0.5 text-[11px] font-medium text-[#181615] hover:border-[#6D2932] hover:text-[#6D2932]"
                                  >
                                    <RefreshCw className="h-3 w-3" />
                                    <span>Replace</span>
                                    <input
                                      type="file"
                                      accept={ACCEPTED_IMAGE_FORMATS}
                                      onChange={(e) => handleReplaceSingleMemory(idx, e)}
                                      className="hidden"
                                    />
                                  </label>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const next = config.memoriesSection.items.filter((_, i) => i !== idx);
                                      onUpdate({
                                        ...config,
                                        memoriesCustomized: true,
                                        memoriesSection: { ...config.memoriesSection, items: next },
                                      });
                                    }}
                                    className="text-[#6E6761] hover:text-[#6D2932] p-1"
                                    aria-label="Remove photo"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              </div>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#181615]/10 pt-2 text-[10px]">
                            <div className="flex items-center gap-1">
                              <span className="uppercase tracking-wider text-[#6E6761] mr-1">Focus:</span>
                              {(
                                [
                                  ['Face', 18],
                                  ['Upper', 30],
                                  ['Center', 50],
                                ] as const
                              ).map(([lbl, fy]) => (
                                <button
                                  key={lbl}
                                  type="button"
                                  onClick={() => {
                                    const next = [...config.memoriesSection.items];
                                    next[idx] = { ...item, focusX: 50, focusY: fy };
                                    onUpdate({
                                      ...config,
                                      memoriesCustomized: true,
                                      memoriesSection: { ...config.memoriesSection, items: next },
                                    });
                                  }}
                                  className={`px-1.5 py-0.5 border ${
                                    (item.focusY ?? 26) <= 22 && fy === 18
                                      ? 'border-[#181615] bg-[#181615] text-white'
                                      : (item.focusY ?? 26) > 22 &&
                                          (item.focusY ?? 26) <= 38 &&
                                          fy === 30
                                        ? 'border-[#181615] bg-[#181615] text-white'
                                        : (item.focusY ?? 26) > 38 && fy === 50
                                          ? 'border-[#181615] bg-[#181615] text-white'
                                          : 'border-[#181615]/15 text-[#6E6761]'
                                  }`}
                                >
                                  {lbl}
                                </button>
                              ))}
                            </div>
                            <div className="flex items-center gap-1">
                              <span className="uppercase tracking-wider text-[#6E6761] mr-1">Frame:</span>
                              {(
                                [
                                  ['Auto', 'auto'],
                                  ['Vertical', 'portrait'],
                                  ['Wide', 'landscape'],
                                ] as const
                              ).map(([lbl, mode]) => (
                                <button
                                  key={mode}
                                  type="button"
                                  onClick={() => {
                                    const next = [...config.memoriesSection.items];
                                    next[idx] = { ...item, orientLock: mode };
                                    onUpdate({
                                      ...config,
                                      memoriesCustomized: true,
                                      memoriesSection: { ...config.memoriesSection, items: next },
                                    });
                                  }}
                                  className={`px-1.5 py-0.5 border ${
                                    (item.orientLock || 'auto') === mode
                                      ? 'border-[#6D2932] bg-[#6D2932] text-white'
                                      : 'border-[#181615]/15 text-[#6E6761]'
                                  }`}
                                >
                                  {lbl}
                                </button>
                              ))}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* STORY TAB */}
              {activeTab === 'story' && (
                <div className="space-y-4">
                  <div className="border border-[#181615]/10 bg-white p-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="block text-[10px] font-semibold uppercase tracking-[0.2em] text-[#6E6761] mb-1">
                        Story Section Title
                      </label>
                      <input
                        type="text"
                        value={config.storySection.title}
                        onChange={(e) =>
                          onUpdate({
                            ...config,
                            storySection: { ...config.storySection, title: e.target.value },
                          })
                        }
                        className="w-full border border-[#181615]/20 bg-[#F7F4EF]/50 px-3 py-1.5 text-xs text-[#181615]"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold uppercase tracking-[0.2em] text-[#6E6761] mb-1">
                        Story Subtitle
                      </label>
                      <input
                        type="text"
                        value={config.storySection.subtitle}
                        onChange={(e) =>
                          onUpdate({
                            ...config,
                            storySection: { ...config.storySection, subtitle: e.target.value },
                          })
                        }
                        className="w-full border border-[#181615]/20 bg-[#F7F4EF]/50 px-3 py-1.5 text-xs text-[#181615]"
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={handleAutoMatchAll}
                      className="inline-flex items-center justify-center gap-1.5 border border-[#6D2932]/40 bg-white px-4 py-2 text-xs font-medium text-[#6D2932] hover:bg-[#6D2932] hover:text-white transition-colors"
                    >
                      <Wand2 className="h-3.5 w-3.5" />
                      <span>Match Photos to Story Text</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleShuffleAll}
                      className="inline-flex items-center justify-center gap-1.5 border border-[#181615]/20 bg-white px-4 py-2 text-xs font-medium text-[#181615] hover:border-[#181615]"
                    >
                      <Shuffle className="h-3.5 w-3.5" />
                      <span>Shuffle</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const n = config.storySection.chapters.length + 1;
                        const nextImg =
                          config.memoriesSection.items[(n - 1) % config.memoriesSection.items.length]
                            ?.src || '/images/memories/memory-01.jpg';
                        onUpdate({
                          ...config,
                          storySection: {
                            ...config.storySection,
                            chapters: [
                              ...config.storySection.chapters,
                              {
                                id: `chapter-${Date.now()}`,
                                chapterNumber: `Chapter ${n}`,
                                title: 'Another Favourite Moment.',
                                dateOrMood: 'Still writing our story',
                                narrative: 'Every new chapter together feels brighter than the last.',
                                quote: 'Always more memories waiting ahead.',
                                image: nextImg,
                              },
                            ],
                          },
                        });
                      }}
                      className="inline-flex items-center justify-center gap-1.5 border border-[#181615]/20 bg-white px-4 py-2 text-xs font-medium text-[#181615] hover:border-[#6D2932] hover:text-[#6D2932]"
                    >
                      <span>+ Add Chapter</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    {config.storySection.chapters.map((ch, idx) => (
                      <div key={ch.id} className="border border-[#181615]/10 bg-white p-4 space-y-2.5">
                        <span className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#6D2932]">
                          {ch.chapterNumber}
                        </span>
                        <input
                          type="text"
                          value={ch.title}
                          onChange={(e) => {
                            const next = [...config.storySection.chapters];
                            next[idx] = { ...ch, title: e.target.value };
                            onUpdate({
                              ...config,
                              storySection: { ...config.storySection, chapters: next },
                            });
                          }}
                          className="w-full border border-[#181615]/15 bg-[#F7F4EF] px-2.5 py-1.5 text-xs font-semibold text-[#181615]"
                          placeholder="Chapter title"
                        />
                        <input
                          type="text"
                          value={ch.dateOrMood}
                          onChange={(e) => {
                            const next = [...config.storySection.chapters];
                            next[idx] = { ...ch, dateOrMood: e.target.value };
                            onUpdate({
                              ...config,
                              storySection: { ...config.storySection, chapters: next },
                            });
                          }}
                          className="w-full border border-[#181615]/15 bg-[#F7F4EF] px-2.5 py-1 text-xs text-[#6E6761]"
                          placeholder="Mood or date subtitle"
                        />
                        <textarea
                          rows={3}
                          value={ch.narrative}
                          onChange={(e) => {
                            const next = [...config.storySection.chapters];
                            next[idx] = { ...ch, narrative: e.target.value };
                            onUpdate({
                              ...config,
                              storySection: { ...config.storySection, chapters: next },
                            });
                          }}
                          className="w-full border border-[#181615]/15 bg-[#F7F4EF] px-2.5 py-1.5 text-xs leading-relaxed text-[#181615]"
                        />
                        <input
                          type="text"
                          value={ch.quote}
                          onChange={(e) => {
                            const next = [...config.storySection.chapters];
                            next[idx] = { ...ch, quote: e.target.value };
                            onUpdate({
                              ...config,
                              storySection: { ...config.storySection, chapters: next },
                            });
                          }}
                          className="w-full border border-[#181615]/15 bg-[#F7F4EF] px-2.5 py-1 text-xs italic text-[#6E6761]"
                          placeholder="Quote"
                        />
                        <PhotoSlotControl
                          label="Chapter Photo"
                          src={ch.image}
                          galleryItems={config.memoriesSection.items}
                          onUploadFile={(f) => handleReplaceSectionSlotFile({ type: 'chapter', index: idx }, f)}
                          onPickGallery={(src) => assignSectionSlotSrc({ type: 'chapter', index: idx }, src)}
                          onAutoMatchSlot={() =>
                            handleAutoMatchSingleSlot(
                              { type: 'chapter', index: idx },
                              `${ch.title} ${ch.dateOrMood} ${ch.narrative} ${ch.quote}`,
                              ch.image
                            )
                          }
                        />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* LETTER TAB */}
              {activeTab === 'letter' && (
                <div className="border border-[#181615]/10 bg-white p-6 space-y-4 text-sm max-w-3xl">
                  <h3 className="font-serif text-xl text-[#181615]">Love Letter</h3>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className="block text-[10px] font-semibold uppercase tracking-[0.2em] text-[#6E6761] mb-1.5">
                        Section Title
                      </label>
                      <input
                        type="text"
                        value={config.letterSection.title}
                        onChange={(e) =>
                          onUpdate({
                            ...config,
                            letterSection: { ...config.letterSection, title: e.target.value },
                          })
                        }
                        className="w-full border border-[#181615]/20 bg-[#F7F4EF]/50 px-3.5 py-2 text-[#181615]"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold uppercase tracking-[0.2em] text-[#6E6761] mb-1.5">
                        Envelope Button Hint
                      </label>
                      <input
                        type="text"
                        value={config.letterSection.envelopeHint}
                        onChange={(e) =>
                          onUpdate({
                            ...config,
                            letterSection: { ...config.letterSection, envelopeHint: e.target.value },
                          })
                        }
                        className="w-full border border-[#181615]/20 bg-[#F7F4EF]/50 px-3.5 py-2 text-[#181615]"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold uppercase tracking-[0.2em] text-[#6E6761] mb-1.5">
                      Greeting
                    </label>
                    <input
                      type="text"
                      value={config.letterSection.greeting}
                      onChange={(e) =>
                        onUpdate({
                          ...config,
                          letterSection: { ...config.letterSection, greeting: e.target.value },
                        })
                      }
                      className="w-full border border-[#181615]/20 bg-[#F7F4EF]/50 px-3.5 py-2 text-[#181615]"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold uppercase tracking-[0.2em] text-[#6E6761] mb-1.5">
                      Letter Body (blank line between paragraphs)
                    </label>
                    <textarea
                      rows={12}
                      value={config.letterSection.paragraphs.join('\n\n')}
                      onChange={(e) =>
                        onUpdate({
                          ...config,
                          letterSection: {
                            ...config.letterSection,
                            paragraphs: e.target.value
                              .split(/\n{2,}/)
                              .map((s) => s.trim())
                              .filter(Boolean),
                          },
                        })
                      }
                      className="w-full border border-[#181615]/20 bg-[#F7F4EF]/50 px-3.5 py-2.5 text-sm leading-relaxed text-[#181615]"
                    />
                  </div>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className="block text-[10px] font-semibold uppercase tracking-[0.2em] text-[#6E6761] mb-1.5">
                        Closing Line
                      </label>
                      <input
                        type="text"
                        value={config.letterSection.closing}
                        onChange={(e) =>
                          onUpdate({
                            ...config,
                            letterSection: { ...config.letterSection, closing: e.target.value },
                          })
                        }
                        className="w-full border border-[#181615]/20 bg-[#F7F4EF]/50 px-3.5 py-2 text-[#181615]"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold uppercase tracking-[0.2em] text-[#6E6761] mb-1.5">
                        Signature
                      </label>
                      <input
                        type="text"
                        value={config.letterSection.signature}
                        onChange={(e) =>
                          onUpdate({
                            ...config,
                            letterSection: { ...config.letterSection, signature: e.target.value },
                          })
                        }
                        className="w-full border border-[#181615]/20 bg-[#F7F4EF]/50 px-3.5 py-2 text-[#181615]"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* NOTES / REASONS TAB */}
              {activeTab === 'reasons' && (
                <div className="space-y-4">
                  <div className="border border-[#181615]/10 bg-white p-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="block text-[10px] font-semibold uppercase tracking-[0.2em] text-[#6E6761] mb-1">
                        Reasons Section Title
                      </label>
                      <input
                        type="text"
                        value={config.reasonsSection.title}
                        onChange={(e) =>
                          onUpdate({
                            ...config,
                            reasonsSection: { ...config.reasonsSection, title: e.target.value },
                          })
                        }
                        className="w-full border border-[#181615]/20 bg-[#F7F4EF]/50 px-3 py-1.5 text-xs text-[#181615]"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold uppercase tracking-[0.2em] text-[#6E6761] mb-1">
                        Reasons Subtitle
                      </label>
                      <input
                        type="text"
                        value={config.reasonsSection.subtitle}
                        onChange={(e) =>
                          onUpdate({
                            ...config,
                            reasonsSection: { ...config.reasonsSection, subtitle: e.target.value },
                          })
                        }
                        className="w-full border border-[#181615]/20 bg-[#F7F4EF]/50 px-3 py-1.5 text-xs text-[#181615]"
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={handleAutoMatchAll}
                      className="inline-flex items-center justify-center gap-1.5 border border-[#6D2932]/40 bg-white px-4 py-2 text-xs font-medium text-[#6D2932] hover:bg-[#6D2932] hover:text-white transition-colors"
                    >
                      <Wand2 className="h-3.5 w-3.5" />
                      <span>Match Photos to Reasons</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleShuffleAll}
                      className="inline-flex items-center justify-center gap-1.5 border border-[#181615]/20 bg-white px-4 py-2 text-xs font-medium text-[#181615] hover:border-[#181615]"
                    >
                      <Shuffle className="h-3.5 w-3.5" />
                      <span>Shuffle</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const n = config.reasonsSection.reasons.length;
                        const nextImg =
                          config.memoriesSection.items[n % config.memoriesSection.items.length]
                            ?.src || '/images/memories/memory-09.jpg';
                        onUpdate({
                          ...config,
                          reasonsSection: {
                            ...config.reasonsSection,
                            reasons: [
                              ...config.reasonsSection.reasons,
                              {
                                id: `reason-${Date.now()}`,
                                title: 'Another thing I adore about you.',
                                detail: 'Every little detail feels effortlessly special with you.',
                                image: nextImg,
                              },
                            ],
                          },
                        });
                      }}
                      className="inline-flex items-center justify-center gap-1.5 border border-[#181615]/20 bg-white px-4 py-2 text-xs font-medium text-[#181615] hover:border-[#6D2932] hover:text-[#6D2932]"
                    >
                      <span>+ Add Note</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                    {config.reasonsSection.reasons.map((r, idx) => {
                      const fallback =
                        config.reasonsSection.featuredImages?.[
                          idx % (config.reasonsSection.featuredImages?.length || 1)
                        ] || '/images/memories/memory-09.jpg';
                      const currentImg = r.image || fallback;
                      return (
                        <div key={r.id} className="border border-[#181615]/10 bg-white p-3.5 space-y-2">
                          <span className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#6D2932]">
                            Note {String(idx + 1).padStart(2, '0')}
                          </span>
                          <input
                            type="text"
                            value={r.title}
                            onChange={(e) => {
                              const next = [...config.reasonsSection.reasons];
                              next[idx] = { ...r, title: e.target.value };
                              onUpdate({
                                ...config,
                                reasonsSection: { ...config.reasonsSection, reasons: next },
                              });
                            }}
                            className="w-full border border-[#181615]/15 bg-[#F7F4EF] px-2.5 py-1.5 text-xs font-medium text-[#181615]"
                          />
                          <input
                            type="text"
                            value={r.detail}
                            onChange={(e) => {
                              const next = [...config.reasonsSection.reasons];
                              next[idx] = { ...r, detail: e.target.value };
                              onUpdate({
                                ...config,
                                reasonsSection: { ...config.reasonsSection, reasons: next },
                              });
                            }}
                            className="w-full border border-[#181615]/15 bg-[#F7F4EF] px-2.5 py-1 text-xs text-[#6E6761]"
                          />
                          <PhotoSlotControl
                            label="Reason Photo"
                            src={currentImg}
                            galleryItems={config.memoriesSection.items}
                            onUploadFile={(f) => handleReplaceSectionSlotFile({ type: 'reason', index: idx }, f)}
                            onPickGallery={(src) => assignSectionSlotSrc({ type: 'reason', index: idx }, src)}
                            onAutoMatchSlot={() =>
                              handleAutoMatchSingleSlot(
                                { type: 'reason', index: idx },
                                `${r.title} ${r.detail}`,
                                currentImg
                              )
                            }
                          />
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* ADD SONG & NAVIGATION BAR TAB */}
              {activeTab === 'music' && (
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 text-sm">
                  <div className="border border-[#181615]/10 bg-white p-6 space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="font-serif text-xl text-[#181615]">Add Song / Romantic Audio</h3>
                      {hasSong && (
                        <button
                          type="button"
                          onClick={onToggleMusic}
                          className="inline-flex items-center gap-1.5 bg-[#181615] px-3 py-1.5 text-xs text-[#F7F4EF] hover:bg-[#6D2932]"
                        >
                          {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                          <span>{isPlaying ? 'Pause' : 'Play'}</span>
                        </button>
                      )}
                    </div>

                    <div>
                      <label className="block text-[10px] font-semibold uppercase tracking-[0.2em] text-[#6E6761] mb-1.5">
                        Song Title
                      </label>
                      <input
                        type="text"
                        value={config.music.trackTitle}
                        onChange={(e) =>
                          onUpdate({
                            ...config,
                            music: { ...config.music, trackTitle: e.target.value },
                          })
                        }
                        className="w-full border border-[#181615]/20 bg-[#F7F4EF]/50 px-3.5 py-2 text-[#181615]"
                      />
                    </div>

                    <label className="flex cursor-pointer flex-col items-center justify-center gap-1 border border-dashed border-[#181615]/30 bg-[#F7F4EF]/40 py-6 text-xs text-[#181615] hover:border-[#6D2932]">
                      <Music className="h-5 w-5 text-[#6D2932]" />
                      <span className="font-medium">
                        {hasSong ? 'Replace MP3 / Audio Track' : 'Select MP3 / M4A / WAV Song'}
                      </span>
                      <input type="file" accept="audio/*" onChange={handleMusicUpload} className="hidden" />
                    </label>
                  </div>

                  <div className="border border-[#181615]/10 bg-white p-6 space-y-4">
                    <h3 className="font-serif text-xl text-[#181615]">Admin Navigation Bar Labels</h3>
                    <p className="text-xs text-[#6E6761]">
                      Customize labels displayed in the Admin bar (hidden from Girlfriend View unless unlocked).
                    </p>

                    <div>
                      <label className="block text-[10px] font-semibold uppercase tracking-[0.2em] text-[#6E6761] mb-1.5">
                        Brand Label
                      </label>
                      <input
                        type="text"
                        value={brandLabel}
                        onChange={(e) =>
                          onUpdate({
                            ...config,
                            header: {
                              brandLabel: e.target.value,
                              navLabels,
                            },
                          })
                        }
                        className="w-full border border-[#181615]/20 bg-[#F7F4EF]/50 px-3.5 py-2 text-[#181615]"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                      {(
                        [
                          ['overview', 'Overview'],
                          ['memories', 'Memories'],
                          ['story', 'Story'],
                          ['letter', 'Letter'],
                          ['notes', 'Notes'],
                          ['finale', 'Finale'],
                        ] as const
                      ).map(([field, placeholder]) => (
                        <div key={field}>
                          <label className="block text-[10px] font-semibold uppercase tracking-[0.2em] text-[#6E6761] mb-1">
                            {placeholder}
                          </label>
                          <input
                            type="text"
                            value={navLabels[field]}
                            onChange={(e) =>
                              onUpdate({
                                ...config,
                                header: {
                                  brandLabel,
                                  navLabels: { ...navLabels, [field]: e.target.value },
                                },
                              })
                            }
                            className="w-full border border-[#181615]/20 bg-[#F7F4EF]/50 px-2.5 py-1.5 text-xs text-[#181615]"
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Admin Page Footer */}
          <footer className="shrink-0 border-t border-[#181615]/10 bg-white px-4 py-3.5 sm:px-8">
            {import.meta.env.DEV && syncFeedback && (
              <div
                className={`mx-auto mb-3 max-w-5xl border px-3.5 py-2 text-xs ${
                  syncFeedback.kind === 'ok'
                    ? 'border-emerald-700/30 bg-emerald-50 text-emerald-900'
                    : 'border-amber-700/30 bg-amber-50 text-amber-900'
                }`}
              >
                {syncFeedback.text}
              </div>
            )}
            <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                {import.meta.env.DEV && (
                  <button
                    type="button"
                    disabled={syncingProject}
                    onClick={handleSyncToProject}
                    className="inline-flex items-center gap-1.5 bg-[#6D2932] px-3.5 py-2 text-xs font-semibold text-[#F7F4EF] transition-colors hover:bg-[#531E25] disabled:opacity-60"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${syncingProject ? 'animate-spin' : ''}`} />
                    <span>{syncingProject ? 'Syncing...' : 'Sync Localhost Pics → Project'}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleReset}
                  className="btn-secondary-editorial inline-flex items-center gap-1.5 px-3.5 py-2 text-xs"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Reset</span>
                </button>
                <button
                  type="button"
                  onClick={handleExportJson}
                  className="btn-secondary-editorial inline-flex items-center gap-1.5 px-3.5 py-2 text-xs"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Export Config</span>
                </button>
                <label className="btn-secondary-editorial cursor-pointer inline-flex items-center gap-1.5 px-3.5 py-2 text-xs">
                  <Upload className="h-3.5 w-3.5" />
                  <span>Import Config</span>
                  <input
                    type="file"
                    accept=".json,application/json"
                    onChange={handleImportJson}
                    className="hidden"
                  />
                </label>
              </div>

              <button
                type="button"
                onClick={onExitAdmin}
                className="btn-primary-editorial inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold"
              >
                <Lock className="h-3.5 w-3.5" />
                <span>Done — Preview Girlfriend View</span>
              </button>
            </div>
          </footer>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
