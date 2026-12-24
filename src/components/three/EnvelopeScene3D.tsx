import { useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { ViewportAwareCanvas } from './ViewportAwareCanvas';
import { StudioEnvironment } from './StudioEnvironment';
import { createSculptedHeartGeometry, getSoftGlowTexture } from './ProceduralGeometries';
import { getLinenPaperTextures } from './NaturalTextures';

interface EnvelopeScene3DProps {
  opened: boolean;
  onOpen: () => void;
}

function WaxSealedEnvelope3D({ opened, onOpen }: EnvelopeScene3DProps) {
  const rootRef = useRef<THREE.Group>(null);
  const flapRef = useRef<THREE.Group>(null);
  const cardRef = useRef<THREE.Group>(null);
  const [hovered, setHovered] = useState(false);

  const heartGeom = useMemo(() => createSculptedHeartGeometry(0.14), []);
  const linenTex = useMemo(() => getLinenPaperTextures(), []);
  const glowTex = useMemo(() => getSoftGlowTexture(), []);

  const flapGeom = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(-1.55, 0);
    shape.lineTo(1.55, 0);
    shape.lineTo(0, -1.08);
    shape.closePath();
    return new THREE.ExtrudeGeometry(shape, {
      depth: 0.025,
      bevelEnabled: true,
      bevelThickness: 0.01,
      bevelSize: 0.01,
      bevelSegments: 4,
    });
  }, []);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    if (rootRef.current) {
      rootRef.current.position.y = Math.sin(t * 1.1) * 0.055;
      rootRef.current.rotation.y = opened
        ? THREE.MathUtils.lerp(rootRef.current.rotation.y, 0, delta * 4)
        : Math.sin(t * 0.5) * 0.14;
      const targetScale = !opened && hovered ? 1.04 : 1;
      rootRef.current.scale.lerp(new THREE.Vector3(targetScale, targetScale, targetScale), delta * 6);
    }

    if (flapRef.current) {
      const targetFlapRotX = opened ? -Math.PI * 0.88 : 0.02;
      flapRef.current.rotation.x = THREE.MathUtils.lerp(flapRef.current.rotation.x, targetFlapRotX, delta * 4.5);
    }

    if (cardRef.current) {
      const targetCardY = opened ? 1.25 : 0;
      const targetCardZ = opened ? 0.18 : 0.02;
      cardRef.current.position.y = THREE.MathUtils.lerp(cardRef.current.position.y, targetCardY, delta * 3.8);
      cardRef.current.position.z = THREE.MathUtils.lerp(cardRef.current.position.z, targetCardZ, delta * 3.8);
    }
  });

  return (
    <group
      ref={rootRef}
      onClick={(e) => {
        e.stopPropagation();
        onOpen();
      }}
      onPointerOver={() => {
        setHovered(true);
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        setHovered(false);
        document.body.style.cursor = 'auto';
      }}
    >
      {/* Cotton Linen Envelope Back */}
      <mesh position={[0, 0, -0.04]} castShadow>
        <boxGeometry args={[3.1, 2.05, 0.08]} />
        <meshStandardMaterial
          color="#381824"
          bumpMap={linenTex.bump}
          bumpScale={0.015}
          roughness={0.78}
        />
      </mesh>

      {/* Champagne-Gold Edge Trim */}
      <mesh position={[0, 0, -0.045]}>
        <boxGeometry args={[3.15, 2.1, 0.04]} />
        <meshStandardMaterial color="#d4af7a" metalness={0.82} roughness={0.26} />
      </mesh>

      {/* Front Linen Pocket */}
      <mesh position={[0, -0.1, 0.06]}>
        <boxGeometry args={[3.06, 1.82, 0.03]} />
        <meshStandardMaterial
          color="#461e2d"
          bumpMap={linenTex.bump}
          bumpScale={0.015}
          roughness={0.76}
        />
      </mesh>

      {/* Ivory Parchment Card Inside */}
      <group ref={cardRef} position={[0, 0, 0.02]}>
        <mesh>
          <boxGeometry args={[2.75, 1.78, 0.03]} />
          <meshStandardMaterial
            color="#f8efe6"
            bumpMap={linenTex.bump}
            bumpScale={0.01}
            roughness={0.8}
          />
        </mesh>
        <mesh position={[0, 0, 0.02]} geometry={heartGeom}>
          <meshStandardMaterial color="#8f2438" roughness={0.35} />
        </mesh>
      </group>

      {/* Hinged Top Flap + Wine Wax Seal */}
      <group ref={flapRef} position={[0, 0.96, 0.08]}>
        <mesh geometry={flapGeom}>
          <meshStandardMaterial
            color="#522334"
            bumpMap={linenTex.bump}
            bumpScale={0.015}
            roughness={0.74}
            side={THREE.DoubleSide}
          />
        </mesh>

        {/* Wax Seal */}
        <group position={[0, -0.96, 0.05]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.26, 0.28, 0.06, 24]} />
            <meshPhysicalMaterial
              color="#7a1529"
              roughness={0.34}
              clearcoat={0.45}
              clearcoatRoughness={0.28}
            />
          </mesh>
          <mesh position={[0, 0, 0.035]} geometry={heartGeom} scale={0.72}>
            <meshStandardMaterial color="#d4af7a" metalness={0.85} roughness={0.22} />
          </mesh>
        </group>
      </group>

      <sprite position={[0, 0.2, -0.4]} scale={[5.0, 4.0, 1]}>
        <spriteMaterial
          map={glowTex}
          color="#e6b8a2"
          transparent
          opacity={opened ? 0.28 : 0.16}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </sprite>
    </group>
  );
}

function EnvelopeFloatingHearts({ active }: { active: boolean }) {
  const ref = useRef<THREE.Group>(null);
  const geom = useMemo(() => createSculptedHeartGeometry(0.13), []);
  const items = useMemo(
    () =>
      Array.from({ length: 8 }, (_, i) => ({
        x: (Math.random() - 0.5) * 4.5,
        speed: 0.38 + Math.random() * 0.35,
        phase: i * 0.9,
        color: i % 2 === 0 ? '#c97b84' : '#d4af7a',
      })),
    []
  );

  useFrame((state) => {
    if (!ref.current || !active) return;
    const t = state.clock.elapsedTime;
    ref.current.children.forEach((child, idx) => {
      const it = items[idx];
      child.position.y = -1.2 + ((t * it.speed + it.phase) % 3.4);
      child.position.x = it.x + Math.sin(t + it.phase) * 0.22;
      child.rotation.y = Math.sin(t * 0.8 + idx) * 0.5;
    });
  });

  if (!active) return null;

  return (
    <group ref={ref}>
      {items.map((it, idx) => (
        <mesh key={idx} geometry={geom} position={[it.x, 0, 0.5]}>
          <meshStandardMaterial color={it.color} metalness={0.45} roughness={0.28} />
        </mesh>
      ))}
    </group>
  );
}

export function EnvelopeScene3D({ opened, onOpen }: EnvelopeScene3DProps) {
  return (
    <ViewportAwareCanvas cameraPosition={[0, 0.15, 5.2]} fov={40}>
      <StudioEnvironment />
      <ambientLight intensity={0.95} color="#faefe6" />
      <directionalLight position={[-2, 4, 6]} intensity={1.7} color="#fff2e2" />
      <spotLight position={[3, 5, 6]} angle={0.5} penumbra={0.8} intensity={2.6} color="#ffe6cc" />
      <WaxSealedEnvelope3D opened={opened} onOpen={onOpen} />
      <EnvelopeFloatingHearts active={opened} />
    </ViewportAwareCanvas>
  );
}
