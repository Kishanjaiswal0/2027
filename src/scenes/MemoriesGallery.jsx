import React, { Suspense, useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useTexture } from '@react-three/drei';
import * as THREE from 'three';
import { CONFIG } from '../config';
import { useAppStore } from '../store';
import {
  createCarpetTexture,
  createDoorSignTexture,
  createGlowTexture,
  createWoodFloorTexture,
} from '../utils/textures';

// Each framed photo renders in its EXACT original aspect ratio — zero stretching or cropping!
function GalleryFrameMesh({ photo, maxW = 1.65, maxH = 1.85 }) {
  const tex = useTexture(photo.src);
  useEffect(() => {
    tex.colorSpace = THREE.SRGBColorSpace;
  }, [tex]);

  const aspect = photo.aspect || 1;
  let w = maxH * aspect;
  let h = maxH;
  if (w > maxW) {
    w = maxW;
    h = w / aspect;
  }

  return (
    <group>
      {/* Ornate gold outer frame */}
      <mesh castShadow receiveShadow>
        <boxGeometry args={[w + 0.18, h + 0.18, 0.08]} />
        <meshStandardMaterial color="#d9b15c" metalness={0.78} roughness={0.24} />
      </mesh>
      {/* Soft ivory museum mat */}
      <mesh position={[0, 0, 0.032]}>
        <boxGeometry args={[w + 0.07, h + 0.07, 0.03]} />
        <meshStandardMaterial color="#faf3e6" roughness={0.9} />
      </mesh>
      {/* Photo in original proportions (unlit so always bright & visible on phones) */}
      <mesh position={[0, 0, 0.052]}>
        <planeGeometry args={[w, h]} />
        <meshBasicMaterial map={tex} toneMapped={false} />
      </mesh>
      {/* Dedicated brass picture light bar above frame */}
      <group position={[0, h / 2 + 0.22, 0.14]}>
        <mesh position={[0, 0, -0.07]}>
          <boxGeometry args={[0.06, 0.04, 0.16]} />
          <meshStandardMaterial color="#c89e46" metalness={0.82} roughness={0.25} />
        </mesh>
        <mesh>
          <boxGeometry args={[Math.min(w * 0.72, 0.78), 0.055, 0.075]} />
          <meshStandardMaterial
            color="#e6be5e"
            metalness={0.8}
            roughness={0.22}
            emissive="#ffd175"
            emissiveIntensity={1.15}
          />
        </mesh>
        {/* Warm glow halo under picture lamp */}
        <mesh position={[0, -0.22, -0.09]} rotation={[0.18, 0, 0]}>
          <planeGeometry args={[w * 0.9, Math.min(h * 0.5, 0.65)]} />
          <meshBasicMaterial color="#ffe4a8" transparent opacity={0.11} depthWrite={false} />
        </mesh>
      </group>
    </group>
  );
}

function LazyPhotoFrame({ photo, position, rotation, maxW, maxH }) {
  const openPhoto = useAppStore((s) => s.openPhoto);
  return (
    <group
      position={position}
      rotation={rotation}
      onClick={(e) => {
        e.stopPropagation();
        openPhoto(photo);
      }}
    >
      <Suspense
        fallback={
          <mesh>
            <boxGeometry args={[1.1, 1.5, 0.08]} />
            <meshStandardMaterial color="#d9b15c" metalness={0.6} roughness={0.35} />
          </mesh>
        }
      >
        <GalleryFrameMesh photo={photo} maxW={maxW} maxH={maxH} />
      </Suspense>
    </group>
  );
}

function FairyLightGarland({ start, end, sag = 0.35, count = 13 }) {
  const glowTex = useMemo(() => createGlowTexture('255, 224, 145'), []);
  const bulbRefs = useRef([]);
  useEffect(() => () => glowTex.dispose(), [glowTex]);

  const points = useMemo(() => {
    const arr = [];
    for (let i = 0; i < count; i++) {
      const t = i / (count - 1);
      arr.push([
        THREE.MathUtils.lerp(start[0], end[0], t),
        THREE.MathUtils.lerp(start[1], end[1], t) - Math.sin(t * Math.PI) * sag,
        THREE.MathUtils.lerp(start[2], end[2], t),
      ]);
    }
    return arr;
  }, [start, end, sag, count]);

  const lineGeo = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
    return new THREE.TubeGeometry(curve, 24, 0.012, 5, false);
  }, [points]);
  useEffect(() => () => lineGeo.dispose(), [lineGeo]);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    bulbRefs.current.forEach((s, i) => {
      if (!s) return;
      const p = 0.28 + Math.sin(t * 2.4 + i * 1.1) * 0.06;
      s.scale.set(p, p, 1);
    });
  });

  return (
    <group>
      <mesh geometry={lineGeo}>
        <meshBasicMaterial color="#3c2c20" />
      </mesh>
      {points.map((p, i) => (
        <group key={i} position={p}>
          <mesh>
            <sphereGeometry args={[0.04, 8, 8]} />
            <meshBasicMaterial color="#fff3cf" />
          </mesh>
          <sprite ref={(el) => (bulbRefs.current[i] = el)} scale={[0.3, 0.3, 1]}>
            <spriteMaterial map={glowTex} transparent opacity={0.65} blending={THREE.AdditiveBlending} depthWrite={false} />
          </sprite>
        </group>
      ))}
    </group>
  );
}

// Instanced drifting warm floating hearts matching the romantic gallery mood
function FloatingGalleryHearts({ count = 26 }) {
  const ref = useRef();
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const col = useMemo(() => new THREE.Color(), []);

  const heartGeo = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(0, 0.25);
    s.bezierCurveTo(0, 0.45, -0.35, 0.45, -0.35, 0.15);
    s.bezierCurveTo(-0.35, -0.1, 0, -0.25, 0, -0.45);
    s.bezierCurveTo(0, -0.25, 0.35, -0.1, 0.35, 0.15);
    s.bezierCurveTo(0.35, 0.45, 0, 0.45, 0, 0.25);
    return new THREE.ShapeGeometry(s, 10);
  }, []);

  const items = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        x: (Math.random() - 0.5) * 6.4,
        y: 0.7 + Math.random() * 3.4,
        z: -6.8 + Math.random() * 11.4,
        speed: 0.35 + Math.random() * 0.4,
        phase: Math.random() * Math.PI * 2,
        size: 0.14 + Math.random() * 0.12,
        c: i % 3 === 0 ? '#f5cf6e' : i % 2 === 0 ? '#ff7da4' : '#ff9fbe',
      })),
    [count]
  );

  useEffect(() => () => heartGeo.dispose(), [heartGeo]);

  useFrame(({ clock }) => {
    if (!ref.current) return;
    const t = clock.elapsedTime;
    for (let i = 0; i < count; i++) {
      const h = items[i];
      dummy.position.set(
        h.x + Math.sin(t * h.speed + h.phase) * 0.18,
        ((h.y + t * 0.14 + h.phase) % 3.8) + 0.8,
        h.z
      );
      dummy.rotation.set(0, Math.sin(t * 0.8 + h.phase) * 0.45, Math.sin(t * 1.1 + h.phase) * 0.1);
      dummy.scale.setScalar(h.size);
      dummy.updateMatrix();
      ref.current.setMatrixAt(i, dummy.matrix);
      col.set(h.c);
      ref.current.setColorAt(i, col);
    }
    ref.current.instanceMatrix.needsUpdate = true;
    if (ref.current.instanceColor) ref.current.instanceColor.needsUpdate = true;
  });

  return (
    <instancedMesh ref={ref} args={[heartGeo, null, count]}>
      <meshBasicMaterial side={THREE.DoubleSide} transparent opacity={0.72} />
    </instancedMesh>
  );
}

// Curated museum layout for ALL 16 photos (7 left wall, 7 right wall, 2 flanking rooftop door)
// Generous spacing along the warm gallery walls; every photo renders in its exact original aspect ratio!
export const MEMORY_FRAME_LAYOUT = [
  // Left wall (7 photos, 2.15m apart)
  { photoIndex: 0, pos: [-4.22, 2.02, 5.8], rot: [0, Math.PI / 2, 0], maxW: 1.45, maxH: 1.85, near: [-2.8, 5.8] },
  { photoIndex: 1, pos: [-4.22, 2.02, 3.65], rot: [0, Math.PI / 2, 0], maxW: 1.45, maxH: 1.85, near: [-2.8, 3.65] },
  { photoIndex: 2, pos: [-4.22, 2.02, 1.5], rot: [0, Math.PI / 2, 0], maxW: 1.45, maxH: 1.85, near: [-2.8, 1.5] },
  { photoIndex: 3, pos: [-4.22, 2.02, -0.65], rot: [0, Math.PI / 2, 0], maxW: 1.45, maxH: 1.85, near: [-2.8, -0.65] },
  { photoIndex: 4, pos: [-4.22, 2.02, -2.8], rot: [0, Math.PI / 2, 0], maxW: 1.45, maxH: 1.85, near: [-2.8, -2.8] },
  { photoIndex: 11, pos: [-4.22, 2.02, -4.95], rot: [0, Math.PI / 2, 0], maxW: 1.85, maxH: 1.55, near: [-2.8, -4.95] },
  { photoIndex: 13, pos: [-4.22, 2.02, -7.0], rot: [0, Math.PI / 2, 0], maxW: 1.45, maxH: 1.85, near: [-2.8, -7.0] },

  // Right wall (7 photos, 2.15m apart)
  { photoIndex: 6, pos: [4.22, 2.02, 5.8], rot: [0, -Math.PI / 2, 0], maxW: 1.85, maxH: 1.55, near: [2.8, 5.8] },
  { photoIndex: 7, pos: [4.22, 2.02, 3.65], rot: [0, -Math.PI / 2, 0], maxW: 1.45, maxH: 1.85, near: [2.8, 3.65] },
  { photoIndex: 8, pos: [4.22, 2.02, 1.5], rot: [0, -Math.PI / 2, 0], maxW: 1.45, maxH: 1.85, near: [2.8, 1.5] },
  { photoIndex: 9, pos: [4.22, 2.02, -0.65], rot: [0, -Math.PI / 2, 0], maxW: 1.45, maxH: 1.85, near: [2.8, -0.65] },
  { photoIndex: 12, pos: [4.22, 2.02, -2.8], rot: [0, -Math.PI / 2, 0], maxW: 1.85, maxH: 1.55, near: [2.8, -2.8] },
  { photoIndex: 14, pos: [4.22, 2.02, -4.95], rot: [0, -Math.PI / 2, 0], maxW: 1.85, maxH: 1.55, near: [2.8, -4.95] },
  { photoIndex: 15, pos: [4.22, 2.02, -7.0], rot: [0, -Math.PI / 2, 0], maxW: 1.45, maxH: 1.85, near: [2.8, -7.0] },

  // End wall flanking the Rooftop door (both adorable landscape couple shots!)
  { photoIndex: 5, pos: [-2.72, 2.02, -8.32], rot: [0, 0, 0], maxW: 2.15, maxH: 1.55, near: [-2.4, -6.9] },
  { photoIndex: 10, pos: [2.72, 2.02, -8.32], rot: [0, 0, 0], maxW: 2.15, maxH: 1.55, near: [2.4, -6.9] },
];

export default function MemoriesGallery() {
  const woodTex = useMemo(() => createWoodFloorTexture(), []);
  const carpetTex = useMemo(() => {
    const t = createCarpetTexture();
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(1, 2);
    return t;
  }, []);
  const doorSignTex = useMemo(() => createDoorSignTexture(CONFIG.copy.rooftopDoorLabel), []);
  const titleSignTex = useMemo(() => createDoorSignTexture('Our Memories'), []);

  useEffect(() => {
    return () => {
      woodTex.dispose();
      carpetTex.dispose();
      doorSignTex.dispose();
      titleSignTex.dispose();
    };
  }, [woodTex, carpetTex, doorSignTex, titleSignTex]);

  const spots = useMemo(
    () => [
      ...MEMORY_FRAME_LAYOUT.map((item) => ({
        id: `mem-${item.photoIndex}`,
        type: 'photo',
        pos: [item.near[0], 0, item.near[1]],
        radius: 1.85,
        label: CONFIG.copy.photoButton,
        payload: CONFIG.photos[item.photoIndex],
      })),
      {
        id: 'rooftop-door',
        type: 'rooftop',
        pos: [0, 0, -7.2],
        radius: 2.1,
        label: CONFIG.copy.rooftopDoorButton,
        payload: null,
      },
    ],
    []
  );

  useFrame(() => {
    const st = useAppStore.getState();
    if (st.scene !== 'memories' || st.storyPlaying) return;
    const [cx, , cz] = st.couplePos;
    let best = null;
    let bestDist = Infinity;
    for (const sp of spots) {
      const d = Math.hypot(cx - sp.pos[0], cz - sp.pos[2]);
      if (d < sp.radius && d < bestDist) {
        best = sp;
        bestDist = d;
      }
    }
    st.setNearbyAction(best);
  });

  return (
    <group>
      <color attach="background" args={['#2b1a1c']} />
      <fog attach="fog" args={['#2b1a1c', 12, 26]} />

      <ambientLight intensity={0.72} color="#fff0d4" />
      <hemisphereLight args={['#ffe8c4', '#402620', 0.65]} />
      <directionalLight
        position={[3, 8, 5]}
        intensity={1.15}
        color="#ffe6bc"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-7}
        shadow-camera-right={7}
        shadow-camera-top={9}
        shadow-camera-bottom={-9}
        shadow-bias={-0.0005}
      />
      <pointLight position={[0, 3.8, 2.5]} color="#ffd58c" intensity={1.7} distance={10} decay={2} />
      <pointLight position={[0, 3.8, -2.5]} color="#ffd58c" intensity={1.7} distance={10} decay={2} />
      <pointLight position={[0, 2.4, -7.2]} color="#9bc7ff" intensity={1.6} distance={7} decay={2} />

      {/* Warm wooden floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -0.4]} receiveShadow>
        <planeGeometry args={[9.4, 17.6]} />
        <meshStandardMaterial map={woodTex} roughness={0.68} />
      </mesh>

      {/* Red velvet carpet runner down the full gallery */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, -0.4]} receiveShadow>
        <planeGeometry args={[2.2, 15.6]} />
        <meshStandardMaterial map={carpetTex} roughness={0.88} />
      </mesh>

      {/* Warm burgundy-cream museum walls */}
      <mesh position={[0, 2.6, -8.5]} receiveShadow>
        <boxGeometry args={[9.4, 5.2, 0.28]} />
        <meshStandardMaterial color="#51242b" roughness={0.88} />
      </mesh>
      <mesh position={[-4.4, 2.6, -0.4]} rotation={[0, Math.PI / 2, 0]} receiveShadow>
        <boxGeometry args={[17.6, 5.2, 0.28]} />
        <meshStandardMaterial color="#5b2830" roughness={0.88} />
      </mesh>
      <mesh position={[4.4, 2.6, -0.4]} rotation={[0, -Math.PI / 2, 0]} receiveShadow>
        <boxGeometry args={[17.6, 5.2, 0.28]} />
        <meshStandardMaterial color="#5b2830" roughness={0.88} />
      </mesh>
      {/* Ceiling */}
      <mesh position={[0, 5.1, -0.4]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[9.4, 17.6]} />
        <meshStandardMaterial color="#3a1c21" roughness={0.95} />
      </mesh>

      {/* Subtle gold trim dado rails */}
      <mesh position={[-4.24, 0.92, -0.4]}>
        <boxGeometry args={[0.06, 0.08, 17]} />
        <meshStandardMaterial color="#d4aa4f" metalness={0.7} roughness={0.3} />
      </mesh>
      <mesh position={[4.24, 0.92, -0.4]}>
        <boxGeometry args={[0.06, 0.08, 17]} />
        <meshStandardMaterial color="#d4aa4f" metalness={0.7} roughness={0.3} />
      </mesh>

      {/* All 11 Photos in gold frames with individual picture lights */}
      {MEMORY_FRAME_LAYOUT.map((item) => {
        const photo = CONFIG.photos[item.photoIndex];
        if (!photo) return null;
        return (
          <LazyPhotoFrame
            key={photo.id}
            photo={photo}
            position={item.pos}
            rotation={item.rot}
            maxW={item.maxW}
            maxH={item.maxH}
          />
        );
      })}

      {/* Subtle stairs leading up to the rooftop fireworks doorway */}
      {[0, 1, 2].map((step) => (
        <mesh
          key={step}
          position={[0, 0.1 + step * 0.14, -7.2 - step * 0.36]}
          receiveShadow
          castShadow
        >
          <boxGeometry args={[2.1, 0.16, 0.42]} />
          <meshStandardMaterial color={step % 2 ? '#7e1d2b' : '#6e1926'} roughness={0.82} />
        </mesh>
      ))}

      {/* Far-end arched doorway to the Rooftop */}
      <group
        position={[0, 0, -8.32]}
        onClick={(e) => {
          e.stopPropagation();
          useAppStore.getState().setScene('rooftop');
        }}
      >
        {/* Gold arch frame */}
        <mesh position={[0, 1.35, 0]} castShadow>
          <boxGeometry args={[1.76, 2.7, 0.14]} />
          <meshStandardMaterial color="#e6be5e" metalness={0.8} roughness={0.22} />
        </mesh>
        <mesh position={[0, 2.65, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.88, 0.88, 0.14, 28]} />
          <meshStandardMaterial color="#e6be5e" metalness={0.8} roughness={0.22} />
        </mesh>
        {/* Night sky glass door interior */}
        <mesh position={[0, 1.32, 0.06]}>
          <boxGeometry args={[1.46, 2.58, 0.08]} />
          <meshBasicMaterial color="#0c1c3d" />
        </mesh>
        <mesh position={[0, 2.6, 0.06]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.73, 0.73, 0.08, 28]} />
          <meshBasicMaterial color="#0c1c3d" />
        </mesh>
        {/* Sign above door */}
        <mesh position={[0, 3.85, 0.09]}>
          <boxGeometry args={[2.1, 0.56, 0.06]} />
          <meshStandardMaterial map={doorSignTex} roughness={0.45} emissive="#2a3d66" emissiveIntensity={0.3} />
        </mesh>
      </group>

      {/* Fairy light garlands overhead */}
      <FairyLightGarland start={[-4.2, 4.3, 6.2]} end={[4.2, 4.3, 6.2]} sag={0.5} count={13} />
      <FairyLightGarland start={[-4.2, 4.3, 3.0]} end={[4.2, 4.3, 3.0]} sag={0.5} count={13} />
      <FairyLightGarland start={[-4.2, 4.3, -0.4]} end={[4.2, 4.3, -0.4]} sag={0.5} count={13} />
      <FairyLightGarland start={[-4.2, 4.3, -3.8]} end={[4.2, 4.3, -3.8]} sag={0.5} count={13} />
      <FairyLightGarland start={[-4.2, 4.3, -7.2]} end={[4.2, 4.3, -7.2]} sag={0.5} count={13} />

      {/* Warm floating hearts */}
      <FloatingGalleryHearts count={28} />
    </group>
  );
}
