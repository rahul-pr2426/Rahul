import { useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { ViewportAwareCanvas } from './ViewportAwareCanvas';
import { StudioEnvironment } from './StudioEnvironment';
import { createSculptedHeartGeometry, getSoftGlowTexture } from './ProceduralGeometries';
import { getLinenPaperTextures } from './NaturalTextures';

interface GiftBox3DProps {
  opened: boolean;
  fireworkTrigger: number;
  onOpen: () => void;
}

function FireworksExplosion({ active, trigger }: { active: boolean; trigger: number }) {
  const pointsRef = useRef<THREE.Points>(null);
  const glowTex = useMemo(() => getSoftGlowTexture(), []);
  const count = 280;
  const lastTrigger = useRef(-1);
  const elapsed = useRef(0);

  const data = useMemo(() => {
    const velocities = new Float32Array(count * 3);
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const palette = [
      new THREE.Color('#f2dec8'),
      new THREE.Color('#d4af7a'),
      new THREE.Color('#d99b9b'),
      new THREE.Color('#faefe6'),
    ];
    for (let i = 0; i < count; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const speed = 2.2 + Math.random() * 4.6;
      velocities[i * 3] = Math.sin(phi) * Math.cos(theta) * speed;
      velocities[i * 3 + 1] = Math.abs(Math.cos(phi)) * speed * 1.1 + 1.1;
      velocities[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * speed;

      const c = palette[i % palette.length];
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }
    return { velocities, positions, colors };
  }, []);

  if (trigger !== lastTrigger.current) {
    lastTrigger.current = trigger;
    elapsed.current = 0;
  }

  useFrame((_, delta) => {
    if (!active || !pointsRef.current) return;
    elapsed.current += delta;
    const t = elapsed.current;
    const attr = pointsRef.current.geometry.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < count; i++) {
      const vx = data.velocities[i * 3];
      const vy = data.velocities[i * 3 + 1];
      const vz = data.velocities[i * 3 + 2];
      const drag = 1 - Math.exp(-t * 1.35);
      const x = vx * drag * 0.9;
      const y = vy * drag * 0.8 - 0.5 * 1.7 * t * t * 0.34;
      const z = vz * drag * 0.9;
      attr.setXYZ(i, x, y, z);
    }
    attr.needsUpdate = true;
    const mat = pointsRef.current.material as THREE.PointsMaterial;
    mat.opacity = Math.max(0, 1 - Math.max(0, t - 1.3) * 0.45);
  });

  if (!active) return null;

  return (
    <points ref={pointsRef} position={[0, 0.4, 0]}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[data.positions, 3]} />
        <bufferAttribute attach="attributes-color" args={[data.colors, 3]} />
      </bufferGeometry>
      <pointsMaterial
        map={glowTex}
        size={0.24}
        vertexColors
        transparent
        opacity={1}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}

function FloatingSurpriseHearts({ active }: { active: boolean }) {
  const groupRef = useRef<THREE.Group>(null);
  const geom = useMemo(() => createSculptedHeartGeometry(0.18), []);
  const items = useMemo(
    () =>
      Array.from({ length: 10 }, (_, i) => ({
        angle: (i / 10) * Math.PI * 2,
        radius: 1.55 + (i % 3) * 0.55,
        yBase: -0.35 + (i % 4) * 0.45,
        speed: 0.65 + (i % 4) * 0.14,
        color: i % 2 === 0 ? '#c97b84' : '#d4af7a',
      })),
    []
  );

  useFrame((state) => {
    if (!active || !groupRef.current) return;
    const t = state.clock.elapsedTime;
    groupRef.current.children.forEach((child, idx) => {
      const it = items[idx];
      child.position.x = Math.cos(it.angle + t * 0.35) * it.radius;
      child.position.z = Math.sin(it.angle + t * 0.35) * it.radius;
      child.position.y = it.yBase + Math.sin(t * it.speed + idx) * 0.38;
      child.rotation.y = Math.sin(t * 0.7 + idx) * 0.5;
    });
  });

  if (!active) return null;

  return (
    <group ref={groupRef}>
      {items.map((it, idx) => (
        <mesh key={idx} geometry={geom}>
          <meshStandardMaterial color={it.color} metalness={0.55} roughness={0.26} />
        </mesh>
      ))}
    </group>
  );
}

function LuxuryGiftMesh({ opened, onOpen }: { opened: boolean; onOpen: () => void }) {
  const rootRef = useRef<THREE.Group>(null);
  const lidRef = useRef<THREE.Group>(null);
  const innerLightRef = useRef<THREE.PointLight>(null);
  const [hovered, setHovered] = useState(false);
  const linenTex = useMemo(() => getLinenPaperTextures(), []);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    if (rootRef.current) {
      if (!opened) {
        rootRef.current.rotation.y = Math.sin(t * 0.55) * 0.4 + t * 0.16;
        rootRef.current.position.y = Math.sin(t * 1.4) * 0.07;
        const targetScale = hovered ? 1.06 : 1;
        rootRef.current.scale.lerp(new THREE.Vector3(targetScale, targetScale, targetScale), delta * 6);
      } else {
        rootRef.current.rotation.y = THREE.MathUtils.lerp(rootRef.current.rotation.y, 0.35, delta * 2.5);
        rootRef.current.position.y = THREE.MathUtils.lerp(rootRef.current.position.y, -0.35, delta * 2.5);
      }
    }

    if (lidRef.current) {
      const targetLidY = opened ? 1.25 : 0.68;
      const targetLidZ = opened ? -0.95 : 0;
      const targetLidRotX = opened ? -1.05 : 0;
      lidRef.current.position.y = THREE.MathUtils.lerp(lidRef.current.position.y, targetLidY, delta * 4.5);
      lidRef.current.position.z = THREE.MathUtils.lerp(lidRef.current.position.z, targetLidZ, delta * 4.5);
      lidRef.current.rotation.x = THREE.MathUtils.lerp(lidRef.current.rotation.x, targetLidRotX, delta * 4.5);
    }

    if (innerLightRef.current) {
      const targetIntensity = opened ? 5.2 : hovered ? 1.4 : 0.4;
      innerLightRef.current.intensity = THREE.MathUtils.lerp(innerLightRef.current.intensity, targetIntensity, delta * 4);
    }
  });

  return (
    <group
      ref={rootRef}
      onClick={(e) => {
        e.stopPropagation();
        if (!opened) onOpen();
      }}
      onPointerOver={() => {
        setHovered(true);
        document.body.style.cursor = opened ? 'auto' : 'pointer';
      }}
      onPointerOut={() => {
        setHovered(false);
        document.body.style.cursor = 'auto';
      }}
    >
      {/* Textured Deep Wine-Linen Gift Base */}
      <mesh position={[0, 0, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.65, 1.32, 1.65]} />
        <meshStandardMaterial
          color="#3b1623"
          bumpMap={linenTex.bump}
          bumpScale={0.015}
          roughness={0.78}
        />
      </mesh>

      {/* Brushed Champagne-Gold Satin Ribbon Cross Bands */}
      <mesh position={[0, 0, 0]}>
        <boxGeometry args={[1.69, 1.34, 0.22]} />
        <meshStandardMaterial color="#d4af7a" metalness={0.82} roughness={0.25} />
      </mesh>
      <mesh position={[0, 0, 0]}>
        <boxGeometry args={[0.22, 1.34, 1.69]} />
        <meshStandardMaterial color="#d4af7a" metalness={0.82} roughness={0.25} />
      </mesh>

      <pointLight ref={innerLightRef} position={[0, 0.55, 0]} color="#ffe6b3" intensity={0.4} distance={6} />

      {/* Animated Lid + Ribbon Bow */}
      <group ref={lidRef} position={[0, 0.68, 0]}>
        <mesh castShadow>
          <boxGeometry args={[1.78, 0.34, 1.78]} />
          <meshStandardMaterial
            color="#4c1b2c"
            bumpMap={linenTex.bump}
            bumpScale={0.015}
            roughness={0.74}
          />
        </mesh>
        <mesh>
          <boxGeometry args={[1.81, 0.36, 0.23]} />
          <meshStandardMaterial color="#d4af7a" metalness={0.84} roughness={0.24} />
        </mesh>
        <mesh>
          <boxGeometry args={[0.23, 0.36, 1.81]} />
          <meshStandardMaterial color="#d4af7a" metalness={0.84} roughness={0.24} />
        </mesh>

        {[0, Math.PI / 2, Math.PI / 4, -Math.PI / 4].map((rotY, idx) => (
          <group key={idx} position={[0, 0.28, 0]} rotation={[0, rotY, 0]}>
            <mesh position={[0.22, 0.02, 0]} rotation={[0, 0, -0.45]} scale={[1.3, 0.72, 0.55]}>
              <torusGeometry args={[0.18, 0.052, 12, 24]} />
              <meshStandardMaterial color="#d4af7a" metalness={0.84} roughness={0.24} />
            </mesh>
            <mesh position={[-0.22, 0.02, 0]} rotation={[0, 0, 0.45]} scale={[1.3, 0.72, 0.55]}>
              <torusGeometry args={[0.18, 0.052, 12, 24]} />
              <meshStandardMaterial color="#d4af7a" metalness={0.84} roughness={0.24} />
            </mesh>
          </group>
        ))}
        <mesh position={[0, 0.24, 0]}>
          <sphereGeometry args={[0.11, 16, 16]} />
          <meshStandardMaterial color="#dfc096" metalness={0.86} roughness={0.22} />
        </mesh>
      </group>
    </group>
  );
}

export function GiftBox3D({ opened, fireworkTrigger, onOpen }: GiftBox3DProps) {
  return (
    <ViewportAwareCanvas cameraPosition={[0, 1.5, 5.8]} fov={42}>
      <StudioEnvironment />
      <ambientLight intensity={0.95} color="#faefe6" />
      <directionalLight position={[-2, 5, 6]} intensity={1.7} color="#fff2e2" />
      <spotLight position={[4, 6, 5]} angle={0.5} penumbra={0.8} intensity={2.6} color="#ffe6cc" />
      <LuxuryGiftMesh opened={opened} onOpen={onOpen} />
      <FireworksExplosion active={opened} trigger={fireworkTrigger} />
      <FloatingSurpriseHearts active={opened} />
    </ViewportAwareCanvas>
  );
}
