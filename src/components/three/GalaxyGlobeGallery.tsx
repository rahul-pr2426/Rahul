import React, {
  Suspense,
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import { createPortal } from 'react-dom';
import * as THREE from 'three';
import { Canvas, useFrame } from '@react-three/fiber';
import { Html, OrbitControls, Plane, Sphere } from '@react-three/drei';
import { ArrowDown, ArrowUp, Download, Heart, MousePointerClick, X } from 'lucide-react';
import { smoothScrollTo } from '../../utils/cinemaScroll';

export type GalaxyCardInput = {
  id: string;
  imageUrl: string;
  title: string;
  alt?: string;
};

type GalaxyCard = GalaxyCardInput & {
  alt: string;
  width: number;
  height: number;
  aspectRatio: number;
};

export const CUTE_MEMORY_TITLES: string[] = [
  'Golden Hour Glow',
  'Lady in Red',
  'Forever My Peach',
  'Heart From Afar',
  'Sunflower Sunshine',
  'Cutest Pout',
  'My Favourite Us',
  'Sweetest Vibe',
  'Sunset Silhouette',
  'Cosy Together',
  'Moonlight Sparkle',
  'Wildflower Smiles',
  'Always Beside You',
  'Pure Magic',
  'Little Adventures',
  'Sweety & Me',
  'Starlit Hugs',
  'Caffeine & Laughs',
  'Angel Face',
  'Dreamy Eyes',
  'Hand in Hand',
  'Crimson Queen',
  'My Happy Place',
  'Softest Smile',
  'Breezy Waterside',
  'Heart Hands',
  'Endless Warmth',
  'Midnight Glow',
  'Sweet Nothings',
  'Graceful You',
  'Honeybee Smile',
  'Blossom Mood',
  'Soulmate Spark',
  'Forever Yours',
];

const DEFAULT_CARDS: GalaxyCardInput[] = [
  { id: '1', imageUrl: '/images/memories/photo-01-b290b804.jpg', title: CUTE_MEMORY_TITLES[0] },
  { id: '2', imageUrl: '/images/memories/photo-02-f75d4afc.jpg', title: CUTE_MEMORY_TITLES[1] },
  { id: '3', imageUrl: '/images/memories/photo-03-b5538014.jpg', title: CUTE_MEMORY_TITLES[2] },
  { id: '4', imageUrl: '/images/memories/photo-04-d3515c7b.jpg', title: CUTE_MEMORY_TITLES[3] },
  { id: '5', imageUrl: '/images/memories/photo-05-96f2acba.jpg', title: CUTE_MEMORY_TITLES[4] },
  { id: '6', imageUrl: '/images/memories/photo-06-d6797cc9.jpg', title: CUTE_MEMORY_TITLES[5] },
  { id: '7', imageUrl: '/images/memories/photo-07-c067ea89.jpg', title: CUTE_MEMORY_TITLES[6] },
  { id: '8', imageUrl: '/images/memories/photo-08-47db10c0.jpg', title: CUTE_MEMORY_TITLES[7] },
  { id: '9', imageUrl: '/images/memories/photo-09-92a4e7e5.jpg', title: CUTE_MEMORY_TITLES[8] },
  { id: '10', imageUrl: '/images/memories/photo-10-46803c6d.jpg', title: CUTE_MEMORY_TITLES[9] },
  { id: '11', imageUrl: '/images/memories/photo-11-bace9805.jpg', title: CUTE_MEMORY_TITLES[10] },
  { id: '12', imageUrl: '/images/memories/photo-12-6d35a47f.jpg', title: CUTE_MEMORY_TITLES[11] },
  { id: '13', imageUrl: '/images/memories/photo-13-f6f6b3c6.jpg', title: CUTE_MEMORY_TITLES[12] },
  { id: '14', imageUrl: '/images/memories/photo-14-a3ff65d0.jpg', title: CUTE_MEMORY_TITLES[13] },
  { id: '15', imageUrl: '/images/memories/photo-15-f3f7a13f.jpg', title: CUTE_MEMORY_TITLES[14] },
  { id: '16', imageUrl: '/images/memories/photo-16-c08e54f9.jpg', title: CUTE_MEMORY_TITLES[15] },
  { id: '17', imageUrl: '/images/memories/photo-17-ff393a4b.jpg', title: CUTE_MEMORY_TITLES[16] },
  { id: '18', imageUrl: '/images/memories/photo-18-2348f1f3.jpg', title: CUTE_MEMORY_TITLES[17] },
  { id: '19', imageUrl: '/images/memories/photo-19-93a4e1b9.jpg', title: CUTE_MEMORY_TITLES[18] },
  { id: '20', imageUrl: '/images/memories/photo-20-23e12e61.jpg', title: CUTE_MEMORY_TITLES[19] },
  { id: '21', imageUrl: '/images/memories/photo-21-f9d43295.jpg', title: CUTE_MEMORY_TITLES[20] },
  { id: '22', imageUrl: '/images/memories/photo-22-d00bc10d.jpg', title: CUTE_MEMORY_TITLES[21] },
  { id: '23', imageUrl: '/images/memories/photo-23-39b3452b.jpg', title: CUTE_MEMORY_TITLES[22] },
  { id: '24', imageUrl: '/images/memories/photo-24-6045dad4.jpg', title: CUTE_MEMORY_TITLES[23] },
  { id: '25', imageUrl: '/images/memories/photo-25-1308567e.jpg', title: CUTE_MEMORY_TITLES[24] },
  { id: '26', imageUrl: '/images/memories/photo-26-c3608947.jpg', title: CUTE_MEMORY_TITLES[25] },
  { id: '27', imageUrl: '/images/memories/photo-27-1800ca45.jpg', title: CUTE_MEMORY_TITLES[26] },
  { id: '28', imageUrl: '/images/memories/photo-28-db9c9527.jpg', title: CUTE_MEMORY_TITLES[27] },
  { id: '29', imageUrl: '/images/memories/photo-29-97cb8442.jpg', title: CUTE_MEMORY_TITLES[28] },
  { id: '30', imageUrl: '/images/memories/photo-30-d3baafb5.jpg', title: CUTE_MEMORY_TITLES[29] },
  { id: '31', imageUrl: '/images/memories/photo-31-544aa396.jpg', title: CUTE_MEMORY_TITLES[30] },
  { id: '32', imageUrl: '/images/memories/photo-32-ace1faf6.jpg', title: CUTE_MEMORY_TITLES[31] },
  { id: '33', imageUrl: '/images/memories/photo-33-0f9b2985.jpg', title: CUTE_MEMORY_TITLES[32] },
  { id: '34', imageUrl: '/images/memories/photo-34-fd31c94c.jpg', title: CUTE_MEMORY_TITLES[33] },
];

function fitBoxToAspectRatio(
  aspectRatio: number,
  targetAreaRoot: number,
  minRatio = 0.62,
  maxRatio = 1.6,
) {
  const safeRatio = Number.isFinite(aspectRatio) && aspectRatio > 0 ? aspectRatio : 1;
  const clamped = Math.min(maxRatio, Math.max(minRatio, safeRatio));
  const scale = Math.sqrt(clamped);
  return {
    width: Math.round(targetAreaRoot * scale),
    height: Math.round(targetAreaRoot / scale),
  };
}

const emptySubscribe = () => () => {};
function useIsClient() {
  return useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );
}

function detectWebGL(): 'webgl2' | 'webgl' | null {
  try {
    const canvas = document.createElement('canvas');
    const ctxOptions: WebGLContextAttributes = { failIfMajorPerformanceCaveat: false };
    if (canvas.getContext('webgl2', ctxOptions)) return 'webgl2';
    if (
      canvas.getContext('webgl', ctxOptions) ||
      canvas.getContext('experimental-webgl', ctxOptions)
    ) {
      return 'webgl';
    }
    return null;
  } catch {
    return null;
  }
}

type CardContextType = {
  cards: GalaxyCard[];
  selectedCard: GalaxyCard | null;
  setSelectedCard: (card: GalaxyCard | null) => void;
  updateCardDimensions: (id: string, width: number, height: number) => void;
};

const CardContext = createContext<CardContextType | undefined>(undefined);

function useCard() {
  const ctx = useContext(CardContext);
  if (!ctx) throw new Error('useCard must be used within CardProvider');
  return ctx;
}

function CardProvider({
  initialCards,
  children,
}: {
  initialCards: GalaxyCardInput[];
  children: React.ReactNode;
}) {
  const [dimensions, setDimensions] = useState<Record<string, { width: number; height: number }>>({});
  const [selectedCardId, setSelectedCardId] = useState<string | null>(null);

  const cards = useMemo<GalaxyCard[]>(
    () =>
      initialCards.map((item) => {
        const dims = dimensions[item.id] ?? { width: 800, height: 800 };
        return {
          ...item,
          alt: item.alt || item.title,
          width: dims.width,
          height: dims.height,
          aspectRatio: dims.width / Math.max(1, dims.height),
        };
      }),
    [initialCards, dimensions],
  );

  const selectedCard = useMemo(
    () => cards.find((c) => c.id === selectedCardId) ?? null,
    [cards, selectedCardId],
  );

  const setSelectedCard = useCallback((card: GalaxyCard | null) => {
    setSelectedCardId(card ? card.id : null);
  }, []);

  const updateCardDimensions = useCallback((id: string, width: number, height: number) => {
    if (width <= 0 || height <= 0) return;
    setDimensions((prev) => {
      const existing = prev[id];
      if (existing && existing.width === width && existing.height === height) return prev;
      return { ...prev, [id]: { width, height } };
    });
  }, []);

  return (
    <CardContext.Provider value={{ cards, selectedCard, setSelectedCard, updateCardDimensions }}>
      {children}
    </CardContext.Provider>
  );
}

function StarfieldBackground({ active }: { active: boolean }) {
  const mountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!active) return;
    const containerEl = mountRef.current;
    if (!containerEl || !detectWebGL()) return;

    let renderer: THREE.WebGLRenderer | null = null;
    let animationId = 0;
    let starsGeometry: THREE.BufferGeometry | null = null;
    let starsMaterial: THREE.PointsMaterial | null = null;

    try {
      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(
        75,
        containerEl.clientWidth / Math.max(1, containerEl.clientHeight),
        0.1,
        2000,
      );
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        failIfMajorPerformanceCaveat: false,
        powerPreference: 'default',
      });
      renderer.setSize(containerEl.clientWidth, containerEl.clientHeight);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setClearColor(0x000000, 1);
      containerEl.appendChild(renderer.domElement);

      starsGeometry = new THREE.BufferGeometry();
      const starsCount = 10000;
      const positions = new Float32Array(starsCount * 3);
      for (let i = 0; i < starsCount; i++) {
        positions[i * 3] = (Math.random() - 0.5) * 2000;
        positions[i * 3 + 1] = (Math.random() - 0.5) * 2000;
        positions[i * 3 + 2] = (Math.random() - 0.5) * 2000;
      }
      starsGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      starsMaterial = new THREE.PointsMaterial({ color: 0xffffff, size: 0.7, sizeAttenuation: true });
      const stars = new THREE.Points(starsGeometry, starsMaterial);
      scene.add(stars);

      camera.position.z = 10;

      const animate = () => {
        animationId = requestAnimationFrame(animate);
        stars.rotation.y += 0.0001;
        stars.rotation.x += 0.00005;
        renderer?.render(scene, camera);
      };
      animate();

      const handleResize = () => {
        if (!containerEl || !renderer) return;
        const w = containerEl.clientWidth;
        const h = Math.max(1, containerEl.clientHeight);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      };
      window.addEventListener('resize', handleResize);

      return () => {
        window.removeEventListener('resize', handleResize);
        cancelAnimationFrame(animationId);
        if (renderer?.domElement && containerEl.contains(renderer.domElement)) {
          containerEl.removeChild(renderer.domElement);
        }
        renderer?.dispose();
        starsGeometry?.dispose();
        starsMaterial?.dispose();
      };
    } catch (e) {
      console.warn('WebGL renderer init failed:', e);
    }
  }, [active]);

  return (
    <div
      ref={mountRef}
      className="absolute inset-0 z-0"
      style={{ background: 'radial-gradient(ellipse at center, #0d0d2b 0%, #000000 100%)' }}
    />
  );
}

function FloatingCard({
  card,
  position,
}: {
  card: GalaxyCard;
  position: { x: number; y: number; z: number };
}) {
  const groupRef = useRef<THREE.Group>(null);
  const [hovered, setHovered] = useState(false);
  const { setSelectedCard, updateCardDimensions } = useCard();

  const imageBox = fitBoxToAspectRatio(card.aspectRatio, 148, 0.62, 1.6);
  const cardWidth = imageBox.width + 20;
  const cardHeight = imageBox.height + 42;

  useFrame(({ camera }) => {
    if (groupRef.current) {
      groupRef.current.lookAt(camera.position);
    }
  });

  return (
    <group ref={groupRef} position={[position.x, position.y, position.z]}>
      <Plane
        args={[cardWidth / 34, cardHeight / 34]}
        onClick={(e) => {
          e.stopPropagation();
          setSelectedCard(card);
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHovered(true);
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={(e) => {
          e.stopPropagation();
          setHovered(false);
          document.body.style.cursor = 'auto';
        }}
      >
        <meshBasicMaterial transparent opacity={0} />
      </Plane>

      <Html
        transform
        distanceFactor={10}
        position={[0, 0, 0.01]}
        style={{
          transition: 'all 0.3s ease',
          transform: hovered ? 'scale(1.15)' : 'scale(1)',
          pointerEvents: 'none',
        }}
      >
        <div
          className="rounded-lg overflow-hidden shadow-2xl bg-[#1F2121] p-2.5 select-none flex flex-col items-center"
          style={{
            width: cardWidth,
            height: cardHeight,
            boxShadow: hovered
              ? '0 25px 50px rgba(49, 184, 198, 0.5), 0 0 30px rgba(49, 184, 198, 0.3)'
              : '0 15px 30px rgba(0, 0, 0, 0.6)',
            border: hovered
              ? '2px solid rgba(49, 184, 198, 0.5)'
              : '1px solid rgba(255, 255, 255, 0.1)',
          }}
        >
          <img
            src={card.imageUrl}
            alt={card.alt}
            onLoad={(e) =>
              updateCardDimensions(
                card.id,
                e.currentTarget.naturalWidth,
                e.currentTarget.naturalHeight,
              )
            }
            style={{ width: imageBox.width, height: imageBox.height }}
            className="object-cover rounded-md shrink-0"
            loading="lazy"
            draggable={false}
          />
          <div className="mt-1.5 w-full text-center">
            <p className="text-white text-xs font-medium truncate">{card.title}</p>
          </div>
        </div>
      </Html>
    </group>
  );
}

function CardModal() {
  const { selectedCard, setSelectedCard } = useCard();
  const [isFavorited, setIsFavorited] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!selectedCard) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedCard(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedCard, setSelectedCard]);

  if (!selectedCard || typeof document === 'undefined') return null;

  const handleMouseMove: React.MouseEventHandler<HTMLDivElement> = (e) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const rotateX = (y - rect.height / 2) / 15;
    const rotateY = (rect.width / 2 - x) / 15;
    cardRef.current.style.transform = `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg)`;
  };

  const handleMouseLeave = () => {
    if (cardRef.current) {
      cardRef.current.style.transition = 'transform 0.5s ease-out';
      cardRef.current.style.transform = 'perspective(1000px) rotateX(0deg) rotateY(0deg)';
    }
  };

  return createPortal(
    <div
      data-lenis-prevent
      className="fixed inset-0 z-[95] flex items-center justify-center bg-black/80 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget) setSelectedCard(null);
      }}
    >
      <div className="relative max-w-lg w-full mx-4">
        <button
          type="button"
          onClick={() => setSelectedCard(null)}
          aria-label="Close card preview"
          className="absolute -top-12 right-0 text-white hover:text-gray-300 transition-colors z-10 cursor-pointer"
        >
          <X className="w-8 h-8" />
        </button>

        <div style={{ perspective: '1000px' }} className="w-full">
          <div
            ref={cardRef}
            className="relative cursor-pointer rounded-[16px] bg-[#1F2121] p-4 transition-all duration-500 ease-out w-full"
            style={{ transformStyle: 'preserve-3d' }}
            onMouseMove={handleMouseMove}
            onMouseLeave={handleMouseLeave}
          >
            <div
              className="relative mx-auto mb-4 flex items-center justify-center overflow-hidden rounded-[16px] bg-black"
              style={{
                aspectRatio: `${selectedCard.width} / ${selectedCard.height}`,
                maxHeight: '62vh',
                maxWidth: '100%',
              }}
            >
              <img
                loading="lazy"
                className="h-full w-full object-contain"
                alt={selectedCard.alt}
                src={selectedCard.imageUrl}
              />
            </div>

            <h3 className="text-white text-lg font-semibold mb-4 text-center">
              {selectedCard.title}
            </h3>

            <div className="flex gap-2">
              <a
                href={selectedCard.imageUrl}
                download={selectedCard.title}
                className="inline-flex h-9 flex-1 items-center justify-center rounded-lg text-base font-medium text-black transition duration-300 hover:opacity-80"
                style={{ backgroundColor: '#31b8c6' }}
              >
                <span className="flex items-center gap-1.5">
                  <Download className="h-4 w-4" strokeWidth={1.8} />
                  <span>Download</span>
                </span>
              </a>
              <button
                type="button"
                onClick={() => setIsFavorited((v) => !v)}
                aria-label="Favorite photo"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-black transition duration-300 hover:opacity-80 cursor-pointer"
                style={{ backgroundColor: '#31b8c6' }}
              >
                <Heart
                  className="h-4 w-4"
                  strokeWidth={1.8}
                  fill={isFavorited ? 'currentColor' : 'none'}
                />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}

function CardGalaxy() {
  const { cards } = useCard();

  const cardPositions = useMemo(() => {
    const numCards = cards.length;
    const goldenRatio = (1 + Math.sqrt(5)) / 2;
    return cards.map((_, i) => {
      const y = numCards <= 1 ? 0 : 1 - (i / (numCards - 1)) * 2;
      const radiusAtY = Math.sqrt(Math.max(0, 1 - y * y));
      const theta = (2 * Math.PI * i) / goldenRatio;
      const layerRadius = numCards === 1 ? 0 : 12 + (i % 3) * 4;
      return {
        x: Math.cos(theta) * radiusAtY * layerRadius,
        y: y * layerRadius,
        z: Math.sin(theta) * radiusAtY * layerRadius,
      };
    });
  }, [cards]);

  return (
    <>
      <Sphere args={[2, 32, 32]} position={[0, 0, 0]}>
        <meshStandardMaterial color="#1a1a2e" transparent opacity={0.15} wireframe />
      </Sphere>
      <Sphere args={[12, 32, 32]} position={[0, 0, 0]}>
        <meshStandardMaterial color="#31b8c6" transparent opacity={0.05} wireframe />
      </Sphere>
      <Sphere args={[16, 32, 32]} position={[0, 0, 0]}>
        <meshStandardMaterial color="#31b8c6" transparent opacity={0.03} wireframe />
      </Sphere>
      <Sphere args={[20, 32, 32]} position={[0, 0, 0]}>
        <meshStandardMaterial color="#31b8c6" transparent opacity={0.02} wireframe />
      </Sphere>

      {cards.map((card, i) => (
        <FloatingCard key={card.id} card={card} position={cardPositions[i]} />
      ))}
    </>
  );
}

class CanvasErrorBoundary extends React.Component<
  { children: React.ReactNode; fallback: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { children: React.ReactNode; fallback: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

export default function GalaxyGlobeGallery({
  cards = DEFAULT_CARDS,
}: {
  cards?: GalaxyCardInput[];
}) {
  const isClient = useIsClient();
  const webglAvailable = useMemo(() => (isClient ? !!detectWebGL() : false), [isClient]);
  const containerRef = useRef<HTMLDivElement>(null);
  const [nearViewport, setNearViewport] = useState(false);
  const [inView, setInView] = useState(false);
  const [wheelZoomEnabled, setWheelZoomEnabled] = useState(false);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setNearViewport(true);
      setInView(true);
      return;
    }

    const mountObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          setNearViewport(entry.isIntersecting);
        }
      },
      { rootMargin: '900px 0px' },
    );

    const viewObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          setInView(entry.isIntersecting);
        }
      },
      { rootMargin: '150px 0px' },
    );

    mountObserver.observe(el);
    viewObserver.observe(el);
    return () => {
      mountObserver.disconnect();
      viewObserver.disconnect();
    };
  }, []);

  if (!isClient) {
    return <div className="w-full h-screen bg-black" />;
  }

  return (
    <CardProvider initialCards={cards}>
      <div
        ref={containerRef}
        data-lenis-prevent={wheelZoomEnabled ? true : undefined}
        className="w-full h-screen relative overflow-hidden bg-black"
      >
        <StarfieldBackground active={nearViewport} />

        {/* Subtle Editorial Overlay Header + Navigation Aids */}
        <div className="pointer-events-none absolute top-16 left-4 right-4 sm:top-20 sm:left-8 sm:right-8 z-20 flex flex-wrap items-start justify-between gap-3">
          <div className="rounded-lg border border-white/10 bg-black/55 px-4 py-2.5 backdrop-blur-md">
            <p className="text-[10px] font-medium uppercase tracking-[0.26em] text-[#31b8c6]">
              3D Memory Universe ({cards.length})
            </p>
            <p className="mt-1 font-serif text-lg sm:text-xl text-white">
              Orbit Our Galaxy of Moments
            </p>
          </div>

          <div className="pointer-events-auto flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setWheelZoomEnabled((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[11px] font-medium tracking-wide backdrop-blur-md transition-colors ${
                wheelZoomEnabled
                  ? 'border-[#31b8c6] bg-[#31b8c6]/20 text-[#99f0f8]'
                  : 'border-white/20 bg-black/60 text-white/85 hover:border-white/40 hover:text-white'
              }`}
            >
              <MousePointerClick className="h-3.5 w-3.5" />
              <span>{wheelZoomEnabled ? 'Wheel Zoom: On' : 'Enable Wheel Zoom'}</span>
            </button>
          </div>
        </div>

        <div className="pointer-events-none absolute bottom-5 left-1/2 -translate-x-1/2 z-20 flex flex-wrap items-center justify-center gap-2.5 px-4 w-full max-w-2xl">
          <button
            type="button"
            onClick={() => smoothScrollTo('memories-section')}
            className="pointer-events-auto inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-black/65 px-3.5 py-1.5 text-[11px] uppercase tracking-[0.16em] text-white/85 backdrop-blur-md hover:border-white/50 hover:text-white transition-colors"
          >
            <ArrowUp className="h-3.5 w-3.5" />
            <span>Archive</span>
          </button>

          <span className="rounded-full border border-white/10 bg-black/55 px-4 py-1.5 text-[11px] text-white/75 backdrop-blur-md">
            Drag to rotate &middot; Pinch or toggle wheel to zoom &middot; Click any photo
          </span>

          <button
            type="button"
            onClick={() => smoothScrollTo('story-section')}
            className="pointer-events-auto inline-flex items-center gap-1.5 rounded-full border border-[#31b8c6]/45 bg-[#31b8c6]/15 px-3.5 py-1.5 text-[11px] uppercase tracking-[0.16em] text-[#99f0f8] backdrop-blur-md hover:bg-[#31b8c6]/25 transition-colors"
          >
            <span>Our Story</span>
            <ArrowDown className="h-3.5 w-3.5" />
          </button>
        </div>

        {webglAvailable && nearViewport ? (
          <CanvasErrorBoundary
            fallback={
              <div className="absolute inset-0 z-10 flex items-center justify-center">
                <p className="text-white/50 text-sm">3D view not available in this browser</p>
              </div>
            }
          >
            <Canvas
              frameloop={inView ? 'always' : 'never'}
              camera={{ position: [0, 0, 15], fov: 60 }}
              className="absolute inset-0 z-10"
              gl={{
                antialias: true,
                alpha: true,
                failIfMajorPerformanceCaveat: false,
                powerPreference: 'default',
              }}
              onCreated={({ gl }) => {
                gl.domElement.style.pointerEvents = 'auto';
              }}
            >
              <Suspense fallback={null}>
                <ambientLight intensity={0.8} />
                <directionalLight position={[10, 10, 10]} intensity={1.2} />
                <pointLight position={[-10, -10, -10]} intensity={0.5} />
                <CardGalaxy />
                <OrbitControls
                  enablePan
                  enableZoom={wheelZoomEnabled}
                  enableRotate
                  minDistance={5}
                  maxDistance={40}
                  autoRotate={false}
                  rotateSpeed={0.5}
                  zoomSpeed={1.2}
                  panSpeed={0.8}
                  target={[0, 0, 0]}
                />
              </Suspense>
            </Canvas>
          </CanvasErrorBoundary>
        ) : !webglAvailable ? (
          <div className="absolute inset-0 z-10 flex items-center justify-center pointer-events-none">
            <p className="text-white/60 text-sm">3D WebGL view is disabled in this browser.</p>
          </div>
        ) : null}

        <CardModal />
      </div>
    </CardProvider>
  );
}
