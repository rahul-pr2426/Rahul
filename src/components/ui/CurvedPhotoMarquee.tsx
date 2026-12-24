import React, { useEffect, useId, useMemo, useRef } from 'react';
import {
  motion,
  MotionValue,
  SpringOptions,
  useAnimationFrame,
  useMotionValue,
  useSpring,
  useTransform,
} from 'framer-motion';

const wrap = (min: number, max: number, value: number): number => {
  const range = max - min;
  return ((((value - min) % range) + range) % range) + min;
};

interface MarqueeItemProps {
  child: React.ReactNode;
  path: string;
  baseOffset: MotionValue<number>;
  itemIndex: number;
  totalItems: number;
  repeatIndex: number;
  enableRollingZIndex: boolean;
  zIndexBase: number;
  zIndexRange: number;
  onHoverChange: (hovered: boolean) => void;
}

function MarqueePathItem({
  child,
  path,
  baseOffset,
  itemIndex,
  totalItems,
  repeatIndex,
  enableRollingZIndex,
  zIndexBase,
  zIndexRange,
  onHoverChange,
}: MarqueeItemProps) {
  const itemOffset = useTransform(baseOffset, (v) => {
    const position = (itemIndex * 100) / totalItems;
    const wrappedValue = wrap(0, 100, v + position);
    return `${wrappedValue}%`;
  });

  const zIndex = useTransform(baseOffset, (v) => {
    if (!enableRollingZIndex) return zIndexBase;
    const position = (itemIndex * 100) / totalItems;
    const wrapped = wrap(0, 100, v + position);
    return Math.floor(zIndexBase + (wrapped / 100) * zIndexRange);
  });

  return (
    <motion.div
      className="absolute top-0 left-0 cursor-grab active:cursor-grabbing"
      style={{
        offsetPath: `path('${path}')`,
        offsetDistance: itemOffset,
        zIndex,
        willChange: 'offset-distance',
        backfaceVisibility: 'hidden',
      }}
      aria-hidden={repeatIndex > 0}
      onMouseEnter={() => onHoverChange(true)}
      onMouseLeave={() => onHoverChange(false)}
    >
      {child}
    </motion.div>
  );
}

interface CurvedPhotoMarqueeProps {
  children: React.ReactNode;
  path: string;
  viewBox?: string;
  showPath?: boolean;
  baseVelocity?: number;
  direction?: 'normal' | 'reverse';
  repeat?: number;
  slowdownOnHover?: boolean;
  slowDownFactor?: number;
  slowDownSpringConfig?: SpringOptions;
  draggable?: boolean;
  dragSensitivity?: number;
  dragVelocityDecay?: number;
  grabCursor?: boolean;
  className?: string;
}

export function CurvedPhotoMarquee({
  children,
  path,
  viewBox = '0 0 996 330',
  showPath = false,
  baseVelocity = 5,
  direction = 'normal',
  repeat = 2,
  slowdownOnHover = true,
  slowDownFactor = 0.05,
  slowDownSpringConfig = { damping: 60, stiffness: 300 },
  draggable = true,
  dragSensitivity = 0.08,
  dragVelocityDecay = 0.98,
  grabCursor = true,
  className = '',
}: CurvedPhotoMarqueeProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const marqueeRef = useRef<HTMLDivElement>(null);
  const baseOffset = useMotionValue(0);
  const isHovered = useRef(false);
  const isDragging = useRef(false);
  const dragVelocity = useRef(0);
  const directionFactor = useRef(direction === 'normal' ? 1 : -1);
  const isVisible = useRef(true);
  const lastPointer = useRef({ x: 0, y: 0 });
  const pointerDownPos = useRef<{ x: number; y: number } | null>(null);
  const didDrag = useRef(false);
  const hoverFactor = useMotionValue(1);
  const smoothHover = useSpring(hoverFactor, slowDownSpringConfig);

  const generatedId = useId();
  const pathId = `curved-marquee-${generatedId.replace(/:/g, '')}`;

  const items = useMemo(() => {
    const arr = React.Children.toArray(children);
    return arr.flatMap((child, childIndex) =>
      Array.from({ length: repeat }, (_, repeatIndex) => ({
        child,
        repeatIndex,
        itemIndex: repeatIndex * arr.length + childIndex,
        key: `${childIndex}-${repeatIndex}`,
      }))
    );
  }, [children, repeat]);

  useEffect(() => {
    const vbParts = viewBox.split(' ').map(Number);
    const originalWidth = vbParts[2] || 1200;
    const originalHeight = vbParts[3] || 220;

    const updateScale = () => {
      const wrapper = containerRef.current;
      const inner = marqueeRef.current;
      if (!wrapper || !inner) return;
      const scale = wrapper.clientWidth / originalWidth;
      const scaledHeight = originalHeight * scale;
      const offsetY = (wrapper.clientHeight - scaledHeight) / 2;
      inner.style.width = `${originalWidth}px`;
      inner.style.height = `${originalHeight}px`;
      inner.style.transform = `translate(0px, ${offsetY}px) scale(${scale})`;
      inner.style.transformOrigin = 'top left';
    };

    updateScale();
    window.addEventListener('resize', updateScale);
    return () => window.removeEventListener('resize', updateScale);
  }, [viewBox]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        isVisible.current = entry.isIntersecting;
      },
      { threshold: 0 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useAnimationFrame((_, delta) => {
    if (!isVisible.current) return;
    if (isDragging.current && draggable) {
      baseOffset.set(baseOffset.get() + dragVelocity.current);
      dragVelocity.current *= 0.9;
      if (Math.abs(dragVelocity.current) < 0.01) dragVelocity.current = 0;
      return;
    }

    hoverFactor.set(isHovered.current && slowdownOnHover ? slowDownFactor : 1);
    let moveBy = directionFactor.current * baseVelocity * (delta / 1000) * smoothHover.get();
    if (draggable) {
      moveBy += dragVelocity.current;
      if (Math.abs(dragVelocity.current) > 0.01) {
        dragVelocity.current *= dragVelocityDecay;
      } else {
        dragVelocity.current = 0;
      }
    }
    baseOffset.set(baseOffset.get() + moveBy);
  });

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggable || e.button !== 0) return;
    pointerDownPos.current = { x: e.clientX, y: e.clientY };
    lastPointer.current = { x: e.clientX, y: e.clientY };
    didDrag.current = false;
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggable || !pointerDownPos.current) return;

    if (!isDragging.current) {
      const moved = Math.hypot(
        e.clientX - pointerDownPos.current.x,
        e.clientY - pointerDownPos.current.y
      );
      if (moved < 5) return;
      isDragging.current = true;
      didDrag.current = true;
      dragVelocity.current = 0;
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Ignore unsupported capture
      }
      if (grabCursor) {
        e.currentTarget.style.cursor = 'grabbing';
      }
      lastPointer.current = { x: e.clientX, y: e.clientY };
      return;
    }

    const dx = e.clientX - lastPointer.current.x;
    const dy = e.clientY - lastPointer.current.y;
    const magnitude = Math.sqrt(dx * dx + dy * dy);
    const projectedDelta = dx > 0 ? magnitude : -magnitude;
    dragVelocity.current = projectedDelta * dragSensitivity;
    lastPointer.current = { x: e.clientX, y: e.clientY };
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggable) return;
    pointerDownPos.current = null;
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore
    }
    isDragging.current = false;
    if (grabCursor) {
      e.currentTarget.style.cursor = 'grab';
    }
  };

  return (
    <div
      ref={containerRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onClickCapture={(e) => {
        if (didDrag.current) {
          e.stopPropagation();
          e.preventDefault();
          didDrag.current = false;
        }
      }}
      className={`relative select-none touch-pan-y ${draggable && grabCursor ? 'cursor-grab' : ''} ${className}`}
    >
      <div ref={marqueeRef} className="relative" style={{ contain: 'layout style' }}>
        <svg viewBox={viewBox} className="w-full h-full pointer-events-none">
          <path
            id={pathId}
            d={path}
            stroke={showPath ? 'currentColor' : 'none'}
            strokeWidth="1"
            fill="none"
          />
        </svg>

        {items.map(({ child, repeatIndex, itemIndex, key }) => (
          <MarqueePathItem
            key={key}
            child={child}
            path={path}
            baseOffset={baseOffset}
            itemIndex={itemIndex}
            totalItems={items.length}
            repeatIndex={repeatIndex}
            enableRollingZIndex={true}
            zIndexBase={1}
            zIndexRange={10}
            onHoverChange={(h) => {
              isHovered.current = h;
            }}
          />
        ))}
      </div>
    </div>
  );
}
