"use client";

import { useCallback, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree, type RootState } from "@react-three/fiber";
import { Edges, OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import { TOUCH } from "three";
import type { ShapeId } from "@/types/optimization";

export interface ShapeCanvasProps {
  variant: "hero" | "card" | "result";
  shape?: ShapeId;
  volumeCm3: number;
  heroZoom?: number;
  reducedMotion?: boolean;
  paused?: boolean;
  onFailure?: () => void;
}

/**
 * Exact relative dimensions of the three optimal shapes at the SAME volume,
 * measured against the optimal cube edge V^(1/3):
 *   cube side  = V^(1/3)
 *   cylinder r = V^(1/3) · (1 / 2π)^(1/3), h = 2r
 *   sphere r   = V^(1/3) · (3 / 4π)^(1/3)
 */
const CYL_RADIUS_RATIO = Math.cbrt(1 / (2 * Math.PI));
const CYL_HEIGHT_RATIO = 2 * CYL_RADIUS_RATIO;
const SPHERE_RADIUS_RATIO = Math.cbrt(3 / (4 * Math.PI));

const REFERENCE_VOLUME = 333;
const VOLUME_VISUAL_MIN = 0.65;
const VOLUME_VISUAL_MAX = 1.18;
const HERO_CUBE_EDGE = 1.05;

interface HeroDimensions {
  cubeSide: number;
  cylRadius: number;
  cylHeight: number;
  sphereRadius: number;
  spacing: number;
  floorY: number;
  padRadius: number;
}

interface SingleDimensions {
  cubeSide: number;
  cylRadius: number;
  cylHeight: number;
  sphereRadius: number;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** Clamped cube-root visual multiplier so extreme volumes remain on stage. */
function volumeVisualFactor(volumeCm3: number): number {
  const safe = Number.isFinite(volumeCm3) && volumeCm3 > 0 ? volumeCm3 : REFERENCE_VOLUME;
  return clamp(Math.cbrt(safe / REFERENCE_VOLUME), VOLUME_VISUAL_MIN, VOLUME_VISUAL_MAX);
}

function getHeroDimensions(volumeCm3: number, aspect: number): HeroDimensions {
  const factor = volumeVisualFactor(volumeCm3);
  // Keep the trio comfortably framed from narrow phones to wide desktops.
  const narrowFit = clamp(aspect / 1.15, 0.8, 1);
  const wideFit = 1 + 0.16 * clamp((aspect - 1.15) / 0.35, 0, 1);
  const fit = aspect < 1.15 ? narrowFit : wideFit;
  const unit = factor * fit;
  const cubeSide = HERO_CUBE_EDGE * unit;
  return {
    cubeSide,
    cylRadius: cubeSide * CYL_RADIUS_RATIO,
    cylHeight: cubeSide * CYL_HEIGHT_RATIO,
    sphereRadius: cubeSide * SPHERE_RADIUS_RATIO,
    spacing: 1.42 * unit,
    floorY: -0.92 * unit,
    padRadius: 2.12 * unit,
  };
}

function getSingleDimensions(volumeCm3: number): SingleDimensions {
  const factor = volumeVisualFactor(volumeCm3);
  return {
    cubeSide: 1.55 * factor,
    cylRadius: 0.78 * factor,
    cylHeight: 1.56 * factor,
    sphereRadius: 0.95 * factor,
  };
}

type Vec3 = [number, number, number];

function StudioLights() {
  return (
    <>
      <ambientLight intensity={0.58} />
      <hemisphereLight args={["#FFFFFF", "#F8DCEB", 0.8]} />
      <directionalLight position={[4, 6, 5]} intensity={1.85} color="#FFFFFF" />
      <directionalLight position={[-5, 2.5, -2]} intensity={0.72} color="#FFE2C9" />
      <directionalLight position={[0, 3, -5]} intensity={0.9} color="#D7EDFF" />
    </>
  );
}

interface ShapeMeshProps {
  position: Vec3;
  reducedMotion: boolean;
  phase: number;
  mode: "hero" | "card";
}

function CubeMesh({
  side,
  position,
  reducedMotion,
  phase,
  mode,
}: ShapeMeshProps & { side: number }) {
  const groupRef = useRef<THREE.Group>(null);
  const meshRef = useRef<THREE.Mesh>(null);
  const scaleRef = useRef(side);
  const initialRotation: Vec3 = mode === "hero" ? [0.3, -0.58, 0.05] : [0.33, -0.62, 0.06];

  useFrame((state, delta) => {
    const group = groupRef.current;
    const mesh = meshRef.current;
    if (!group || !mesh) return;

    const dt = Math.min(delta, 0.1);
    const t = state.clock.elapsedTime;
    const nextScale = reducedMotion
      ? side
      : THREE.MathUtils.damp(scaleRef.current, side, 5.5, dt);
    scaleRef.current = nextScale;
    mesh.scale.setScalar(nextScale);

    const amplitude = mode === "hero" ? 0.05 : 0.032;
    group.position.set(
      position[0],
      position[1] + (reducedMotion ? 0 : Math.sin(t * 1.15 + phase) * amplitude),
      position[2],
    );

    const sway = mode === "hero" ? 0.18 : 0.14;
    mesh.rotation.set(
      initialRotation[0] + (reducedMotion ? 0 : Math.sin(t * 0.34 + phase) * 0.035),
      initialRotation[1] + (reducedMotion ? 0 : Math.sin(t * 0.46 + phase) * sway),
      initialRotation[2],
    );
  });

  return (
    <group ref={groupRef} position={position}>
      <mesh ref={meshRef} scale={[side, side, side]}>
        <boxGeometry args={[1, 1, 1]} />
        <meshPhysicalMaterial
          color="#9CCFF7"
          roughness={0.32}
          metalness={0}
          clearcoat={0.5}
          clearcoatRoughness={0.3}
          sheen={0.5}
          sheenColor="#EAF6FF"
          sheenRoughness={0.55}
        />
        <Edges scale={1.003} threshold={15} color="#4F82B2" lineWidth={1.25} />
      </mesh>
    </group>
  );
}

function CylinderMesh({
  radius,
  height,
  position,
  reducedMotion,
  phase,
  mode,
}: ShapeMeshProps & { radius: number; height: number }) {
  const groupRef = useRef<THREE.Group>(null);
  const meshRef = useRef<THREE.Mesh>(null);
  const radiusRef = useRef(radius);
  const heightRef = useRef(height);
  const initialRotation: Vec3 =
    mode === "hero" ? [0.04, 0.2, -0.075] : [0.06, 0.2, -0.055];

  useFrame((state, delta) => {
    const group = groupRef.current;
    const mesh = meshRef.current;
    if (!group || !mesh) return;

    const dt = Math.min(delta, 0.1);
    const t = state.clock.elapsedTime;
    const nextRadius = reducedMotion
      ? radius
      : THREE.MathUtils.damp(radiusRef.current, radius, 5.5, dt);
    const nextHeight = reducedMotion
      ? height
      : THREE.MathUtils.damp(heightRef.current, height, 5.5, dt);
    radiusRef.current = nextRadius;
    heightRef.current = nextHeight;
    mesh.scale.set(nextRadius, nextHeight, nextRadius);

    const amplitude = mode === "hero" ? 0.05 : 0.032;
    group.position.set(
      position[0],
      position[1] + (reducedMotion ? 0 : Math.sin(t * 1.15 + phase) * amplitude),
      position[2],
    );

    const sway = mode === "hero" ? 0.16 : 0.13;
    mesh.rotation.set(
      initialRotation[0],
      initialRotation[1] + (reducedMotion ? 0 : Math.sin(t * 0.44 + phase) * sway),
      initialRotation[2] + (reducedMotion ? 0 : Math.sin(t * 0.36 + phase) * 0.025),
    );
  });

  return (
    <group ref={groupRef} position={position}>
      <mesh ref={meshRef} scale={[radius, height, radius]}>
        <cylinderGeometry args={[1, 1, 1, 72, 1, false]} />
        <meshPhysicalMaterial
          color="#B8DFFC"
          roughness={0.3}
          metalness={0}
          clearcoat={0.55}
          clearcoatRoughness={0.26}
          sheen={0.45}
          sheenColor="#FFFFFF"
          sheenRoughness={0.5}
        />
        <Edges threshold={35} color="#5F90BD" lineWidth={1.15} />
      </mesh>
    </group>
  );
}

function SphereMesh({
  radius,
  position,
  reducedMotion,
  phase,
  mode,
}: ShapeMeshProps & { radius: number }) {
  const groupRef = useRef<THREE.Group>(null);
  const spinRef = useRef<THREE.Group>(null);
  const scaleRef = useRef(radius);

  useFrame((state, delta) => {
    const group = groupRef.current;
    const spin = spinRef.current;
    if (!group || !spin) return;

    const dt = Math.min(delta, 0.1);
    const t = state.clock.elapsedTime;
    const nextScale = reducedMotion
      ? radius
      : THREE.MathUtils.damp(scaleRef.current, radius, 5.5, dt);
    scaleRef.current = nextScale;
    spin.scale.setScalar(nextScale);

    const amplitude = mode === "hero" ? 0.055 : 0.034;
    group.position.set(
      position[0],
      position[1] + (reducedMotion ? 0 : Math.sin(t * 1.15 + phase) * amplitude),
      position[2],
    );

    if (!reducedMotion) {
      spin.rotation.y += dt * 0.34;
      spin.rotation.x = 0.16 + Math.sin(t * 0.3 + phase) * 0.04;
    } else {
      spin.rotation.set(0.16, 0.35, 0);
    }
  });

  return (
    <group ref={groupRef} position={position}>
      <group ref={spinRef} scale={radius} rotation={[0.16, 0.35, 0]}>
        <mesh>
          <sphereGeometry args={[1, 56, 36]} />
          <meshPhysicalMaterial
            color="#F0B6D7"
            roughness={0.34}
            metalness={0}
            clearcoat={0.42}
            clearcoatRoughness={0.4}
            sheen={0.65}
            sheenColor="#FFF1F8"
            sheenRoughness={0.55}
          />
        </mesh>
        {/* Two slim satin bands make the sphere's rotation readable in 3D. */}
        <mesh rotation={[Math.PI / 2.25, 0.28, 0]}>
          <torusGeometry args={[1.012, 0.011, 10, 96]} />
          <meshBasicMaterial color="#FFFFFF" transparent opacity={0.82} depthWrite={false} />
        </mesh>
        <mesh rotation={[Math.PI / 1.72, -0.5, 0.7]}>
          <torusGeometry args={[1.014, 0.007, 10, 96]} />
          <meshBasicMaterial color="#FFE2C9" transparent opacity={0.9} depthWrite={false} />
        </mesh>
      </group>
    </group>
  );
}

function HeroPedestal({ floorY, radius }: { floorY: number; radius: number }) {
  return (
    <group>
      <mesh
        rotation-x={-Math.PI / 2}
        position={[0, floorY - 0.035, 0]}
        scale={[radius * 1.02, radius * 0.47, 1]}
      >
        <circleGeometry args={[1, 64]} />
        <meshBasicMaterial color="#B9DEFA" transparent opacity={0.3} depthWrite={false} />
      </mesh>
      <mesh
        rotation-x={-Math.PI / 2}
        position={[0, floorY - 0.02, 0]}
        scale={[radius * 0.74, radius * 0.34, 1]}
      >
        <circleGeometry args={[1, 64]} />
        <meshBasicMaterial color="#FFFFFF" transparent opacity={0.62} depthWrite={false} />
      </mesh>
    </group>
  );
}

function HeroScene({
  volumeCm3,
  heroZoom,
  reducedMotion,
}: {
  volumeCm3: number;
  heroZoom: number;
  reducedMotion: boolean;
}) {
  const size = useThree((state) => state.size);
  const aspect = size.height > 0 ? size.width / size.height : 1.2;
  const dims = useMemo(() => getHeroDimensions(volumeCm3, aspect), [volumeCm3, aspect]);

  const zoomGroupRef = useRef<THREE.Group>(null);
  const zoomRef = useRef(heroZoom);

  useFrame((_, delta) => {
    const group = zoomGroupRef.current;
    if (!group) return;
    const dt = Math.min(delta, 0.1);
    const next = reducedMotion
      ? heroZoom
      : THREE.MathUtils.damp(zoomRef.current, heroZoom, 6, dt);
    zoomRef.current = next;
    group.scale.setScalar(next);
  });

  return (
    <>
      <StudioLights />
      <OrbitControls
        makeDefault
        target={[0, -0.12, 0]}
        enablePan={false}
        enableZoom={false}
        // Single-finger drag rotates; two-finger pinch does nothing (TOUCH.PAN is
        // unsupported in the 2-pointer switch, so OrbitControls resets its state
        // instead of leaving the first finger's rotate gesture active).
        touches={{ ONE: TOUCH.ROTATE, TWO: TOUCH.PAN }}
        enableDamping
        dampingFactor={0.08}
        rotateSpeed={0.72}
        minPolarAngle={Math.PI * 0.3}
        maxPolarAngle={Math.PI * 0.58}
      />
      <group ref={zoomGroupRef}>
        <HeroPedestal floorY={dims.floorY} radius={dims.padRadius} />
        <CubeMesh
          side={dims.cubeSide}
          position={[-dims.spacing, dims.floorY + dims.cubeSide / 2 + 0.03, 0]}
          reducedMotion={reducedMotion}
          phase={0.4}
          mode="hero"
        />
        <SphereMesh
          radius={dims.sphereRadius}
          position={[0, dims.floorY + dims.sphereRadius + 0.03, 0]}
          reducedMotion={reducedMotion}
          phase={2.2}
          mode="hero"
        />
        <CylinderMesh
          radius={dims.cylRadius}
          height={dims.cylHeight}
          position={[dims.spacing, dims.floorY + dims.cylHeight / 2 + 0.03, 0]}
          reducedMotion={reducedMotion}
          phase={4.1}
          mode="hero"
        />
      </group>
    </>
  );
}

function SingleShapeScene({
  shape,
  volumeCm3,
  reducedMotion,
}: {
  shape: ShapeId;
  volumeCm3: number;
  reducedMotion: boolean;
}) {
  const dims = useMemo(() => getSingleDimensions(volumeCm3), [volumeCm3]);

  return (
    <>
      <StudioLights />
      <OrbitControls
        makeDefault
        target={[0, 0, 0]}
        enablePan={false}
        enableZoom={false}
        // See HeroScene: two-finger pinch must not rotate or zoom the scene.
        touches={{ ONE: TOUCH.ROTATE, TWO: TOUCH.PAN }}
        enableDamping
        dampingFactor={0.08}
        rotateSpeed={0.72}
        minPolarAngle={Math.PI * 0.24}
        maxPolarAngle={Math.PI * 0.62}
      />
      {shape === "cube" ? (
        <CubeMesh
          side={dims.cubeSide}
          position={[0, 0, 0]}
          reducedMotion={reducedMotion}
          phase={0.6}
          mode="card"
        />
      ) : null}
      {shape === "cylinder" ? (
        <CylinderMesh
          radius={dims.cylRadius}
          height={dims.cylHeight}
          position={[0, 0, 0]}
          reducedMotion={reducedMotion}
          phase={1.8}
          mode="card"
        />
      ) : null}
      {shape === "sphere" ? (
        <SphereMesh
          radius={dims.sphereRadius}
          position={[0, 0, 0]}
          reducedMotion={reducedMotion}
          phase={3.1}
          mode="card"
        />
      ) : null}
    </>
  );
}

export function ShapeCanvas({
  variant,
  shape = "cube",
  volumeCm3,
  heroZoom = 1,
  reducedMotion = false,
  paused = false,
  onFailure,
}: ShapeCanvasProps) {
  const handleCreated = useCallback(
    (state: RootState) => {
      // Neutral tone mapping keeps the pastel palette clean instead of shifting
      // light blues and pinks toward grey.
      state.gl.toneMapping = THREE.NeutralToneMapping;
      state.gl.toneMappingExposure = 1.06;
      state.gl.domElement.addEventListener(
        "webglcontextlost",
        (event) => {
          event.preventDefault();
          onFailure?.();
        },
        false,
      );
    },
    [onFailure],
  );

  const isHero = variant === "hero";

  return (
    <Canvas
      dpr={[1, 1.6]}
      frameloop={paused ? "demand" : "always"}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      camera={
        isHero
          ? { position: [0, 0.85, 7.75], fov: 31, near: 0.1, far: 60 }
          : { position: [0, 1.35, 5.7], fov: 28, near: 0.1, far: 60 }
      }
      onCreated={handleCreated}
      style={{ background: "transparent" }}
    >
      {isHero ? (
        <HeroScene
          volumeCm3={volumeCm3}
          heroZoom={heroZoom}
          reducedMotion={reducedMotion}
        />
      ) : (
        <SingleShapeScene
          shape={shape}
          volumeCm3={volumeCm3}
          reducedMotion={reducedMotion}
        />
      )}
    </Canvas>
  );
}
