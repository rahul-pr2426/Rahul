import {
  ChangeEvent,
  MouseEvent as ReactMouseEvent,
  ReactNode,
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import { createPortal } from 'react-dom';
import { Grid, SlidersHorizontal, Upload, Wand2, X } from 'lucide-react';
import { BirthdayConfig, MemoryItem } from '../../types/birthday';
import {
  SectionPhotoSlot,
  applySectionSlotSrc,
  findBestPhotoForMoment,
  replaceMemoryPhotoAt,
} from '../../utils/photoEnhancer';
import {
  ACCEPTED_IMAGE_FORMATS,
  fileToOptimizedPhoto,
} from '../../utils/storage';

export type PhotoContextTarget =
  | (SectionPhotoSlot & { src: string; label: string; momentText?: string })
  | { type: 'memory'; memoryId: string; src: string; label: string };

interface PhotoQuickMenuContextValue {
  openPhotoMenu: (e: ReactMouseEvent, target: PhotoContextTarget) => void;
}

const PhotoQuickMenuContext = createContext<PhotoQuickMenuContextValue>({
  openPhotoMenu: () => {},
});

export function usePhotoQuickMenu() {
  return useContext(PhotoQuickMenuContext);
}

interface MenuState {
  x: number;
  y: number;
  target: PhotoContextTarget;
  showGalleryPicker: boolean;
}

export function PhotoQuickMenuProvider({
  config,
  enabled = true,
  onUpdate,
  onOpenPhotoStudio,
  children,
}: {
  config: BirthdayConfig;
  enabled?: boolean;
  onUpdate: (next: BirthdayConfig) => void;
  onOpenPhotoStudio: () => void;
  children: ReactNode;
}) {
  const [menu, setMenu] = useState<MenuState | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const pendingTargetRef = useRef<PhotoContextTarget | null>(null);

  const closeMenu = useCallback(() => {
    setMenu(null);
    setErrorMsg(null);
  }, []);

  useEffect(() => {
    if (!menu) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeMenu();
    };
    const onScrollOrClick = () => closeMenu();
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('click', onScrollOrClick);
    window.addEventListener('scroll', onScrollOrClick, { passive: true });
    window.addEventListener('resize', onScrollOrClick);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('click', onScrollOrClick);
      window.removeEventListener('scroll', onScrollOrClick);
      window.removeEventListener('resize', onScrollOrClick);
    };
  }, [menu, closeMenu]);

  const openPhotoMenu = useCallback(
    (e: ReactMouseEvent, target: PhotoContextTarget) => {
      if (!enabled) return;
      e.preventDefault();
      e.stopPropagation();
      const menuWidth = 288;
      const menuHeight = 360;
      const x = Math.max(12, Math.min(e.clientX, window.innerWidth - menuWidth - 12));
      const y = Math.max(12, Math.min(e.clientY, window.innerHeight - menuHeight - 12));
      setErrorMsg(null);
      setMenu({ x, y, target, showGalleryPicker: false });
    },
    [enabled]
  );

  useEffect(() => {
    if (!enabled) setMenu(null);
  }, [enabled]);

  const handleTriggerUpload = () => {
    if (!menu) return;
    pendingTargetRef.current = menu.target;
    setMenu(null);
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    const target = pendingTargetRef.current;
    pendingTargetRef.current = null;
    if (!file || !target) return;

    try {
      const photo = await fileToOptimizedPhoto(file);
      if (target.type === 'memory') {
        const idx = config.memoriesSection.items.findIndex((m) => m.id === target.memoryId);
        if (idx >= 0) {
          onUpdate(replaceMemoryPhotoAt(config, idx, photo));
        }
      } else {
        onUpdate(applySectionSlotSrc(config, target, photo.src));
      }
    } catch (err) {
      const detail = err instanceof Error && err.message ? err.message : 'Unreadable image';
      setErrorMsg(`Could not import ${file.name} (${detail}).`);
      window.setTimeout(() => setErrorMsg(null), 5000);
    }
  };

  const resolveMemoryIdx = (target: PhotoContextTarget): number => {
    if (target.type === 'memory') {
      return config.memoriesSection.items.findIndex((m) => m.id === target.memoryId);
    }
    return config.memoriesSection.items.findIndex((m) => m.src === target.src);
  };

  const handlePickGalleryItem = (chosen: MemoryItem) => {
    if (!menu) return;
    const target = menu.target;
    if (target.type === 'memory') {
      const fromIdx = config.memoriesSection.items.findIndex((m) => m.id === target.memoryId);
      const toIdx = config.memoriesSection.items.findIndex((m) => m.id === chosen.id);
      if (fromIdx >= 0 && toIdx >= 0 && fromIdx !== toIdx) {
        const nextItems = [...config.memoriesSection.items];
        [nextItems[fromIdx], nextItems[toIdx]] = [nextItems[toIdx], nextItems[fromIdx]];
        onUpdate({
          ...config,
          memoriesCustomized: true,
          memoriesSection: { ...config.memoriesSection, items: nextItems },
        });
      }
    } else {
      onUpdate(applySectionSlotSrc(config, target, chosen.src));
    }
    closeMenu();
  };

  const handleMatchToText = () => {
    if (!menu || menu.target.type === 'memory' || !menu.target.momentText) return;
    const exclude = new Set([menu.target.src]);
    const match =
      findBestPhotoForMoment(
        menu.target.momentText,
        config.memoriesSection.items,
        exclude,
        menu.target.type !== 'finale'
      ) ||
      findBestPhotoForMoment(
        menu.target.momentText,
        config.memoriesSection.items,
        new Set(),
        menu.target.type !== 'finale'
      );
    if (match) {
      onUpdate(applySectionSlotSrc(config, menu.target, match.src));
    }
    closeMenu();
  };

  const handleUpdateMemoryMeta = (patch: Partial<MemoryItem>) => {
    if (!menu) return;
    const idx = resolveMemoryIdx(menu.target);
    if (idx < 0) return;
    const next = [...config.memoriesSection.items];
    next[idx] = { ...next[idx], ...patch };
    onUpdate({
      ...config,
      memoriesCustomized: true,
      memoriesSection: { ...config.memoriesSection, items: next },
    });
    setMenu((prev) => (prev ? { ...prev } : null));
  };

  const activeMemoryItem = menu ? config.memoriesSection.items[resolveMemoryIdx(menu.target)] : undefined;

  return (
    <PhotoQuickMenuContext.Provider value={{ openPhotoMenu }}>
      {children}

      {/* Persistent hidden input kept mounted so file picker onChange never aborts when menu closes */}
      <input
        ref={fileInputRef}
        type="file"
        accept={ACCEPTED_IMAGE_FORMATS}
        onChange={handleFileChange}
        className="hidden"
      />

      {errorMsg &&
        typeof document !== 'undefined' &&
        createPortal(
          <div className="fixed bottom-5 right-5 z-[125] border border-amber-600/30 bg-amber-50 px-4 py-2.5 text-xs text-amber-900 shadow-lg">
            {errorMsg}
          </div>,
          document.body
        )}

      {menu &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="menu"
            aria-label="Photo quick actions"
            onClick={(e) => e.stopPropagation()}
            onContextMenu={(e) => e.preventDefault()}
            style={{ left: `${menu.x}px`, top: `${menu.y}px` }}
            className="fixed z-[120] max-h-[82vh] w-72 overflow-y-auto border border-[#181615]/15 bg-[#F7F4EF] text-[#181615] shadow-[0_24px_60px_rgba(24,22,21,0.28)]"
          >
            {/* Header */}
            <div className="flex items-center gap-2.5 border-b border-[#181615]/10 bg-white px-3 py-2.5">
              <img
                src={menu.target.src}
                alt=""
                className="h-9 w-9 shrink-0 object-cover bg-[#EAE4DC]"
              />
              <div className="min-w-0 flex-1">
                <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#6D2932]">
                  Change Photo
                </p>
                <p className="truncate text-xs font-medium text-[#181615]">
                  {menu.target.label}
                </p>
              </div>
              <button
                type="button"
                onClick={closeMenu}
                aria-label="Close photo menu"
                className="p-1 text-[#6E6761] hover:text-[#181615]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="p-1.5 space-y-1 text-xs">
              <button
                type="button"
                onClick={handleTriggerUpload}
                className="flex w-full items-center gap-2.5 bg-[#181615] px-3 py-2 text-left font-medium text-[#F7F4EF] hover:bg-[#6D2932] transition-colors"
              >
                <Upload className="h-3.5 w-3.5" />
                <span>Upload &amp; Replace Photo...</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  setMenu((prev) =>
                    prev ? { ...prev, showGalleryPicker: !prev.showGalleryPicker } : null
                  )
                }
                className="flex w-full items-center justify-between px-3 py-2 text-left font-medium text-[#181615] hover:bg-white transition-colors"
              >
                <span className="inline-flex items-center gap-2.5">
                  <Grid className="h-3.5 w-3.5 text-[#6D2932]" />
                  <span>
                    {menu.target.type === 'memory'
                      ? 'Swap with Gallery Photo'
                      : 'Choose from Gallery'}
                  </span>
                </span>
                <span className="text-[10px] text-[#6E6761]">
                  {menu.showGalleryPicker ? 'Hide' : `${config.memoriesSection.items.length}`}
                </span>
              </button>

              {menu.showGalleryPicker && (
                <div className="grid max-h-40 grid-cols-5 gap-1 overflow-y-auto border border-[#181615]/10 bg-white p-1.5">
                  {config.memoriesSection.items.map((item) => {
                    const isCurrent = item.src === menu.target.src;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handlePickGalleryItem(item)}
                        className={`aspect-square overflow-hidden border ${
                          isCurrent
                            ? 'border-[#6D2932] ring-1 ring-[#6D2932]'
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
                      </button>
                    );
                  })}
                </div>
              )}

              {menu.target.type !== 'memory' && menu.target.momentText && (
                <button
                  type="button"
                  onClick={handleMatchToText}
                  className="flex w-full items-center gap-2.5 px-3 py-2 text-left font-medium text-[#181615] hover:bg-white transition-colors"
                >
                  <Wand2 className="h-3.5 w-3.5 text-[#6D2932]" />
                  <span>Auto-Match Photo to Moment</span>
                </button>
              )}

              {activeMemoryItem && (
                <div className="border-t border-[#181615]/10 px-2.5 py-2 space-y-1.5 text-[10px]">
                  <div className="flex items-center justify-between gap-1">
                    <span className="uppercase tracking-wider text-[#6E6761]">Focus:</span>
                    <div className="flex gap-1">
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
                          onClick={() => handleUpdateMemoryMeta({ focusX: 50, focusY: fy })}
                          className={`px-1.5 py-0.5 border ${
                            (activeMemoryItem.focusY ?? 26) <= 22 && fy === 18
                              ? 'border-[#181615] bg-[#181615] text-white'
                              : (activeMemoryItem.focusY ?? 26) > 22 &&
                                  (activeMemoryItem.focusY ?? 26) <= 38 &&
                                  fy === 30
                                ? 'border-[#181615] bg-[#181615] text-white'
                                : (activeMemoryItem.focusY ?? 26) > 38 && fy === 50
                                  ? 'border-[#181615] bg-[#181615] text-white'
                                  : 'border-[#181615]/15 bg-white text-[#6E6761]'
                          }`}
                        >
                          {lbl}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-1">
                    <span className="uppercase tracking-wider text-[#6E6761]">Frame:</span>
                    <div className="flex gap-1">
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
                          onClick={() => handleUpdateMemoryMeta({ orientLock: mode })}
                          className={`px-1.5 py-0.5 border ${
                            (activeMemoryItem.orientLock || 'auto') === mode
                              ? 'border-[#6D2932] bg-[#6D2932] text-white'
                              : 'border-[#181615]/15 bg-white text-[#6E6761]'
                          }`}
                        >
                          {lbl}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={() => {
                  closeMenu();
                  onOpenPhotoStudio();
                }}
                className="flex w-full items-center gap-2.5 border-t border-[#181615]/10 px-3 py-2 text-left text-[#6E6761] hover:bg-white hover:text-[#181615] transition-colors"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                <span>Open All Photo Controls</span>
              </button>
            </div>
          </div>,
          document.body
        )}
    </PhotoQuickMenuContext.Provider>
  );
}
