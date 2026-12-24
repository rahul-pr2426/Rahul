import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { PhotoMood } from '../../types/birthday';
import { detectPhotoFocus, getPhotoMoodPreset } from '../../utils/photoEnhancer';
import { ViewportAwareCanvas } from './ViewportAwareCanvas';

interface ShaderPhoto3DProps {
  imageUrl: string;
  className?: string;
  focusX?: number;
  focusY?: number;
  mood?: PhotoMood;
  onDimensions?: (width: number, height: number) => void;
}

const vertexShader = `
  varying vec2 vUv;
  uniform float uTime;
  uniform float uHover;
  uniform vec2 uPointer;

  void main() {
    vUv = uv;
    vec3 pos = position;
    float dist = distance(uv, uPointer);
    float wave = sin(dist * 10.0 - uTime * 2.4) * exp(-dist * 3.0) * 0.05 * uHover;
    float breath = sin(uv.x * 3.14159 + uTime * 0.7) * cos(uv.y * 3.14159 + uTime * 0.5) * 0.015;
    pos.z += wave + breath;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

const fragmentShader = `
  varying vec2 vUv;
  uniform sampler2D uTexture;
  uniform float uHasTexture;
  uniform float uHover;
  uniform vec2 uPointer;
  uniform vec2 uResolution;
  uniform vec2 uImageRes;
  uniform vec2 uFocus;
  uniform float uShadowLift;
  uniform float uWarmth;
  uniform float uContrast;

  void main() {
    if (uHasTexture < 0.5) {
      gl_FragColor = vec4(0.91, 0.88, 0.84, 1.0);
      return;
    }

    // Face-aware object-fit cover UV calculation inside shader
    vec2 ratio = vec2(
      min((uResolution.x / uResolution.y) / (uImageRes.x / uImageRes.y), 1.0),
      min((uResolution.y / uResolution.x) / (uImageRes.y / uImageRes.x), 1.0)
    );
    vec2 uv = vec2(
      vUv.x * ratio.x + (1.0 - ratio.x) * uFocus.x,
      vUv.y * ratio.y + (1.0 - ratio.y) * uFocus.y
    );

    float dist = distance(vUv, uPointer);
    vec2 rippleOffset = normalize(vUv - uPointer + 0.0001) * sin(dist * 12.0) * exp(-dist * 4.0) * 0.008 * uHover;

    // Subtle film chromatic dispersion on interactive ripple
    float r = texture2D(uTexture, clamp(uv + rippleOffset * 1.15, 0.0, 1.0)).r;
    float g = texture2D(uTexture, clamp(uv + rippleOffset, 0.0, 1.0)).g;
    float b = texture2D(uTexture, clamp(uv + rippleOffset * 0.85, 0.0, 1.0)).b;

    vec3 col = vec3(r, g, b);
    float luma = dot(col, vec3(0.299, 0.587, 0.114));
    float lift = (1.0 - luma) * (1.0 - luma) * uShadowLift;
    col = clamp(col + vec3(lift), 0.0, 1.0);
    col = (col - 0.5) * uContrast + 0.5;
    col.r += uWarmth * 0.65;
    col.b -= uWarmth * 0.35;

    gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
  }
`;

function SilkPlane({
  imageUrl,
  focusX,
  focusY,
  mood,
  onDimensions,
}: {
  imageUrl: string;
  focusX?: number;
  focusY?: number;
  mood?: PhotoMood;
  onDimensions?: (width: number, height: number) => void;
}) {
  const meshRef = useRef<THREE.Mesh>(null);
  const matRef = useRef<THREE.ShaderMaterial>(null);
  const hoverTarget = useRef(0);
  const pointerTarget = useRef(new THREE.Vector2(0.5, 0.5));
  const onDimensionsRef = useRef(onDimensions);
  onDimensionsRef.current = onDimensions;
  const { viewport } = useThree();
  const [loadedTex, setLoadedTex] = useState<{
    tex: THREE.Texture;
    w: number;
    h: number;
    fx: number;
    fy: number;
  } | null>(null);

  useEffect(() => {
    let active = true;
    let createdTex: THREE.Texture | null = null;
    const loader = new THREE.TextureLoader();
    loader.load(imageUrl, async (t) => {
      if (!active) {
        t.dispose();
        return;
      }
      t.colorSpace = THREE.SRGBColorSpace;
      t.minFilter = THREE.LinearFilter;
      t.magFilter = THREE.LinearFilter;
      createdTex = t;
      const img = t.image as HTMLImageElement | undefined;
      const w = img?.naturalWidth || img?.width || 1200;
      const h = img?.naturalHeight || img?.height || 1500;
      let fx = focusX ?? 50;
      let fy = focusY ?? 24;
      if ((focusX === undefined || focusY === undefined) && img) {
        const det = await detectPhotoFocus(img);
        if (!active) return;
        fx = focusX ?? det.focusX;
        fy = focusY ?? det.focusY;
      }
      setLoadedTex({ tex: t, w, h, fx, fy });
      onDimensionsRef.current?.(w, h);
    });
    return () => {
      active = false;
      createdTex?.dispose();
    };
  }, [imageUrl, focusX, focusY]);

  const preset = getPhotoMoodPreset(mood);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uHover: { value: 0 },
      uPointer: { value: new THREE.Vector2(0.5, 0.5) },
      uTexture: { value: new THREE.Texture() },
      uHasTexture: { value: 0 },
      uResolution: { value: new THREE.Vector2(1, 1.25) },
      uImageRes: { value: new THREE.Vector2(1200, 1500) },
      uFocus: { value: new THREE.Vector2(0.5, 0.76) },
      uShadowLift: { value: preset.shaderLift },
      uWarmth: { value: preset.shaderWarmth },
      uContrast: { value: preset.shaderContrast },
    }),
    []
  );

  useEffect(() => {
    if (matRef.current) {
      matRef.current.uniforms.uShadowLift.value = preset.shaderLift;
      matRef.current.uniforms.uWarmth.value = preset.shaderWarmth;
      matRef.current.uniforms.uContrast.value = preset.shaderContrast;
    }
  }, [preset.shaderLift, preset.shaderWarmth, preset.shaderContrast]);

  useEffect(() => {
    if (loadedTex && matRef.current) {
      matRef.current.uniforms.uTexture.value = loadedTex.tex;
      matRef.current.uniforms.uHasTexture.value = 1;
      matRef.current.uniforms.uImageRes.value.set(loadedTex.w, loadedTex.h);
      matRef.current.uniforms.uFocus.value.set(loadedTex.fx / 100, 1 - loadedTex.fy / 100);
    }
  }, [loadedTex]);

  useFrame((state, delta) => {
    if (!matRef.current) return;
    matRef.current.uniforms.uTime.value = state.clock.elapsedTime;
    matRef.current.uniforms.uHover.value = THREE.MathUtils.lerp(
      matRef.current.uniforms.uHover.value,
      hoverTarget.current,
      delta * 5
    );
    matRef.current.uniforms.uPointer.value.lerp(pointerTarget.current, delta * 8);
    matRef.current.uniforms.uResolution.value.set(state.size.width, state.size.height);

    if (meshRef.current) {
      meshRef.current.rotation.y = THREE.MathUtils.lerp(
        meshRef.current.rotation.y,
        (pointerTarget.current.x - 0.5) * 0.08 * hoverTarget.current,
        delta * 4
      );
      meshRef.current.rotation.x = THREE.MathUtils.lerp(
        meshRef.current.rotation.x,
        -(pointerTarget.current.y - 0.5) * 0.06 * hoverTarget.current,
        delta * 4
      );
    }
  });

  return (
    <mesh
      ref={meshRef}
      scale={[viewport.width * 1.06, viewport.height * 1.06, 1]}
      onPointerMove={(e) => {
        if (e.uv) pointerTarget.current.copy(e.uv);
        hoverTarget.current = 1;
      }}
      onPointerOut={() => {
        hoverTarget.current = 0;
      }}
    >
      <planeGeometry args={[1, 1, 32, 32]} />
      <shaderMaterial
        ref={matRef}
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
        uniforms={uniforms}
      />
    </mesh>
  );
}

/**
 * Interactive WebGL GLSL silk-ripple photographic plane for agency-grade
 * realistic 3D depth without cartoonish primitives.
 */
export function ShaderPhoto3D({
  imageUrl,
  className = '',
  focusX,
  focusY,
  mood,
  onDimensions,
}: ShaderPhoto3DProps) {
  return (
    <div className={`relative overflow-hidden ${className}`}>
      <ViewportAwareCanvas cameraPosition={[0, 0, 5.1]} fov={40}>
        <SilkPlane
          imageUrl={imageUrl}
          focusX={focusX}
          focusY={focusY}
          mood={mood}
          onDimensions={onDimensions}
        />
      </ViewportAwareCanvas>
    </div>
  );
}
