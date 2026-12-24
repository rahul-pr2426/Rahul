import React, { useRef } from 'react';
import {
  motion,
  useAnimationControls,
  useMotionValue,
  useSpring,
  useTransform,
} from 'framer-motion';

interface DraggablePhotoCardProps {
  children: React.ReactNode;
  className?: string;
  constraintsRef: React.RefObject<HTMLDivElement | null>;
  initialRotate?: number;
  onClick?: () => void;
}

/**
 * Physics-driven draggable photo print with 3D pointer tilt and soft surface sheen.
 */
export function DraggablePhotoCard({
  children,
  className = '',
  constraintsRef,
  initialRotate = 0,
  onClick,
}: DraggablePhotoCardProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const wasDraggedRef = useRef(false);
  const controls = useAnimationControls();
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);

  const springConfig = { stiffness: 120, damping: 20, mass: 0.5 };
  const rotateX = useSpring(useTransform(mouseY, [-220, 220], [16, -16]), springConfig);
  const rotateY = useSpring(useTransform(mouseX, [-220, 220], [-16, 16]), springConfig);
  const glareOpacity = useSpring(useTransform(mouseX, [-220, 0, 220], [0.16, 0, 0.16]), springConfig);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = cardRef.current?.getBoundingClientRect();
    if (!rect) return;
    mouseX.set(e.clientX - (rect.left + rect.width / 2));
    mouseY.set(e.clientY - (rect.top + rect.height / 2));
  };

  const handleMouseLeave = () => {
    mouseX.set(0);
    mouseY.set(0);
  };

  return (
    <motion.div
      ref={cardRef}
      drag
      dragConstraints={constraintsRef}
      dragElastic={0.18}
      dragMomentum={true}
      dragTransition={{ bounceStiffness: 180, bounceDamping: 22 }}
      initial={{ rotate: initialRotate }}
      animate={controls}
      whileHover={{ scale: 1.03, zIndex: 40 }}
      whileDrag={{ scale: 1.06, zIndex: 50 }}
      onDragStart={() => {
        wasDraggedRef.current = true;
        document.body.style.cursor = 'grabbing';
      }}
      onDragEnd={() => {
        document.body.style.cursor = 'default';
        controls.start({
          rotateX: 0,
          rotateY: 0,
          transition: { type: 'spring', ...springConfig },
        });
        window.setTimeout(() => {
          wasDraggedRef.current = false;
        }, 80);
      }}
      onClick={() => {
        if (!wasDraggedRef.current) {
          onClick?.();
        }
      }}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{ rotateX, rotateY, willChange: 'transform' }}
      className={`cursor-grab active:cursor-grabbing touch-none select-none ${className}`}
    >
      {children}
      <motion.div
        style={{ opacity: glareOpacity }}
        className="pointer-events-none absolute inset-0 bg-white mix-blend-overlay"
      />
    </motion.div>
  );
}
