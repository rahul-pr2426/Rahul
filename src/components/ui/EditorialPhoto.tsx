import { useEffect, useState } from 'react';
import { PhotoMood } from '../../types/birthday';
import { detectPhotoFocus, getPhotoMoodPreset } from '../../utils/photoEnhancer';
import { clampAspectRatio } from '../../utils/storage';

interface EditorialPhotoProps {
  src: string;
  alt: string;
  mood?: PhotoMood;
  focusX?: number;
  focusY?: number;
  fallbackRatio?: number;
  orientLock?: 'auto' | 'portrait' | 'landscape';
  minRatio?: number;
  maxRatio?: number;
  loading?: 'lazy' | 'eager';
  draggable?: boolean;
  className?: string;
  imgClassName?: string;
  applyBoxAspect?: boolean;
}

export function EditorialPhoto({
  src,
  alt,
  mood = 'warm-cinema',
  focusX,
  focusY,
  fallbackRatio = 0.75,
  orientLock = 'auto',
  minRatio = 0.62,
  maxRatio = 1.85,
  loading = 'lazy',
  draggable = true,
  className = '',
  imgClassName = '',
  applyBoxAspect = true,
}: EditorialPhotoProps) {
  const resolveLockedRatio = (base: number) => {
    if (orientLock === 'portrait') return clampAspectRatio(Math.min(0.78, base), 0.62, 0.85);
    if (orientLock === 'landscape') return clampAspectRatio(Math.max(1.25, base), 1.15, maxRatio);
    return clampAspectRatio(base, minRatio, maxRatio);
  };

  const [ratio, setRatio] = useState(() => resolveLockedRatio(fallbackRatio));
  const [focus, setFocus] = useState({
    x: focusX ?? 50,
    y: focusY ?? 24,
  });

  useEffect(() => {
    setRatio(resolveLockedRatio(fallbackRatio));
  }, [src, fallbackRatio, orientLock, minRatio, maxRatio]);

  useEffect(() => {
    if (focusX !== undefined || focusY !== undefined) {
      setFocus({
        x: focusX ?? 50,
        y: focusY ?? 24,
      });
    }
  }, [focusX, focusY]);

  const preset = getPhotoMoodPreset(mood);

  return (
    <div
      style={applyBoxAspect ? { aspectRatio: String(ratio) } : undefined}
      className={`relative overflow-hidden bg-[#EAE4DC] ${className}`}
    >
      <img
        src={src}
        alt={alt}
        loading={loading}
        draggable={draggable}
        onLoad={async (e) => {
          const img = e.currentTarget;
          if (img.naturalWidth && img.naturalHeight) {
            setRatio(resolveLockedRatio(img.naturalWidth / img.naturalHeight));
          }
          if (focusX === undefined || focusY === undefined) {
            const det = await detectPhotoFocus(img);
            setFocus({
              x: focusX ?? det.focusX,
              y: focusY ?? det.focusY,
            });
          }
        }}
        style={{
          objectPosition: `${focus.x}% ${focus.y}%`,
          filter: preset.cssFilter === 'none' ? undefined : preset.cssFilter,
        }}
        className={`h-full w-full object-cover transition-[transform,filter] duration-700 ease-out ${imgClassName}`}
      />
    </div>
  );
}
