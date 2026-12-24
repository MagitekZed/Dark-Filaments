// components/NestedNeighbourhood.tsx — the T2 stellar neighbourhood as it is
// inside the T3 dwarf: each of its suns at its place, now one star among many, and
// the companion and the open cluster if they were gathered.

import { useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { sparkTexture } from './discTexture';
import { distantPoints } from './distantPoints';
import { patches } from './dwarf/answering';
import { leanAlong, leaningPoints } from './dwarf/lean';
import { Nebula } from './Nebula';
import { clusterClouds, clusterStars, OPEN_CLUSTER, OPEN_CLUSTER_NAME } from './openClusterStars';
import { nestingFor } from '../transitions/nestings';
import { NESTED_NAME, type NestedData } from '../stage/nested';
import { useSceneLevels } from '../hooks/useEngineScene';
import { FIELD_STARS } from './neighbours';
import {
  COMPANION_STAR_POSITION, COMPANION_STAR_RADIUS, COMPANION_STAR_TEMP, PLAYER_STAR_POSITION,
} from '../tiers/T2StellarNeighborhood';

// Star.tsx's surface colors, seen from far enough away to be one point.
const COOL = new THREE.Color('#ff9a50'), SUN = new THREE.Color('#ffd790'), HOT = new THREE.Color('#cfe0ff');

/** How much brighter these get where they are touched. */
const TOUCHED = { value: new THREE.Vector2(3, 0) };
/** The open cluster leans as one. Where a star would be in its table, to say how. */
const CLUSTER_AT = new THREE.Vector3(...nestingFor(2, 3).focusOut.map((x, i) => OPEN_CLUSTER.center[i] - x));

// Brighter than the cluster's gas is in T2, or a cloud this small would not show.
const CLOUD_OPACITY = 1.2;

interface Dot {
  at: readonly number[];
  color: THREE.Color;
  bright: number;
}

function sunDot(at: readonly number[], radius: number, temperature: number): Dot {
  const color = new THREE.Color();
  if (temperature < 0.5) color.lerpColors(COOL, SUN, temperature * 2);
  else color.lerpColors(SUN, HOT, temperature * 2 - 1);
  // As bright as the sun it stands for, with its glow and prominences, looks from
  // here: a star does not dim when it becomes a point.
  return { at, color, bright: 2.2 + radius * 3.6 };
}

export function NestedNeighbourhood({ size, nearest }: { size: number; nearest: number }) {
  const nesting = nestingFor(2, 3);
  const levels = useSceneLevels();
  const binary = (levels['Binary Partner'] ?? 0) >= 1;
  const cluster = (levels['Open Cluster'] ?? 0) >= 1;

  const materials = useRef(new Map<string, THREE.PointsMaterial>()).current;
  const main = useRef<THREE.PointsMaterial>(null);
  const pocket1 = useRef<THREE.PointsMaterial>(null);
  const pocket2 = useRef<THREE.PointsMaterial>(null);
  const gas = useMemo(() => [main, pocket1, pocket2], []);
  /** How much of a tap these stars follow: none while the old scene is still drawn over
   *  them, whose stars do not. */
  const leans = useMemo(() => ({ value: 1 }), []);
  const camera = useThree((s) => s.camera);
  const clusterRef = useRef<THREE.Group>(null);
  useFrame(() => {
    if (clusterRef.current) leanAlong(clusterRef.current, CLUSTER_AT, camera.position, leans.value);
  });
  const userData = useMemo<NestedData>(
    () => ({
      presence: (k, handedOver) => {
        leans.value = handedOver;
        for (const m of materials.values()) m.opacity = k;
        // Gas adds up where stars do not: with both clouds lit the patch would
        // flare, so this one comes up exactly as the old one goes.
        for (const cloud of gas) if (cloud.current) cloud.current.opacity = CLOUD_OPACITY * handedOver;
      },
    }),
    [materials, gas, leans],
  );

  // The sun carried from T1 keeps a small halo: the one star here to find again.
  const ours = useMemo<Dot[]>(() => [{ at: PLAYER_STAR_POSITION, color: new THREE.Color('#ffd080'), bright: 6 }], []);
  const suns = useMemo<Dot[]>(
    () => [
      ...FIELD_STARS.map((s) => sunDot(s.position, s.radius, s.temperature)),
      ...(binary ? [sunDot(COMPANION_STAR_POSITION, COMPANION_STAR_RADIUS, COMPANION_STAR_TEMP)] : []),
    ],
    [binary],
  );
  const members = useMemo<Dot[]>(() => {
    const { positions, targetColors } = clusterStars(OPEN_CLUSTER);
    return Array.from({ length: OPEN_CLUSTER.starCount }, (_, i) => ({
      at: positions.slice(i * 3, i * 3 + 3) as unknown as number[],
      color: new THREE.Color(targetColors[i * 3], targetColors[i * 3 + 1], targetColors[i * 3 + 2]),
      bright: 1,
    }));
  }, []);
  const clouds = useMemo(() => Object.values(clusterClouds(OPEN_CLUSTER.radius)), []);

  const layer = (key: string, dots: Dot[], sizeHere: number) => (
    <Dots
      dots={dots}
      size={sizeHere}
      nearest={nearest}
      leans={key === 'members' ? null : leans}
      onMaterial={(material) => {
        if (material) materials.set(key, material);
        else materials.delete(key);
      }}
    />
  );

  return (
    <group name={NESTED_NAME} position={[...nesting.home]} scale={nesting.scale} userData={userData}>
      <group position={nesting.focusOut.map((x) => -x) as [number, number, number]}>
        {layer('ours', ours, size * 2)}
        {layer('suns', suns, size * 1.35)}
      </group>
      {cluster && (
        <group ref={clusterRef} position={CLUSTER_AT}>
          <Turning follows={OPEN_CLUSTER_NAME}>
            {layer('members', members, size * 0.55)}
            {clouds.map((cloud, i) => <Nebula key={i} {...cloud} groupScale={nesting.scale} opacity={CLOUD_OPACITY} materialRef={gas[i]} />)}
          </Turning>
        </group>
      )}
    </group>
  );
}

function Turning({ follows, children }: { follows: string; children: React.ReactNode }) {
  const userData = useMemo<NestedData>(() => ({ follows }), [follows]);
  return <group userData={userData}>{children}</group>;
}

interface DotsProps {
  dots: Dot[];
  size: number;
  nearest: number;
  leans: { value: number } | null;
  onMaterial: (m: THREE.PointsMaterial | null) => void;
}

function Dots({ dots, size, nearest, leans, onMaterial }: DotsProps) {
  const texture = useMemo(() => sparkTexture(), []);
  const patch = useMemo(() => (leans ? patches(distantPoints(nearest), leaningPoints(TOUCHED, leans)) : distantPoints(nearest)), [nearest, leans]);
  const { positions, colors } = useMemo(() => ({
    positions: new Float32Array(dots.flatMap((d) => [...d.at])),
    colors: new Float32Array(dots.flatMap(({ color: c, bright: b }) => [c.r * b, c.g * b, c.b * b])),
  }), [dots]);
  return (
    <points key={dots.length}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        <bufferAttribute attach="attributes-color" args={[colors, 3]} />
      </bufferGeometry>
      <pointsMaterial
        ref={onMaterial}
        size={size}
        sizeAttenuation
        map={texture}
        vertexColors
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        toneMapped={false}
        {...patch}
      />
    </points>
  );
}
