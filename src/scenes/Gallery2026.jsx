import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useTexture } from '@react-three/drei';
import * as THREE from 'three';
import { CONFIG } from '../config';
import { useAppStore } from '../store';
import { setDoorProximity } from '../utils/audio';
import {
  createCalendarTexture,
  createCarpetTexture,
  createDoorSignTexture,
  createGlowTexture,
  createLoveNoteTexture,
  createWoodFloorTexture,
} from '../utils/textures';
import { AmbientSparkles } from '../components/Particles';

function FramedPhoto({ photo, position, rotation = [0, 0, 0], maxH = 1.65 }) {
  const tex = useTexture(photo.src);
  useEffect(() => {
    tex.colorSpace = THREE.SRGBColorSpace;
  }, [tex]);

  const aspect = photo.aspect || 0.56;
  const h = aspect > 1 ? maxH * 0.72 : maxH;
  const w = Math.min(h * aspect, 1.85);
  const realH = w / aspect;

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
      {/* Outer gold frame */}
      <mesh castShadow receiveShadow position={[0, 0, 0]}>
        <boxGeometry args={[w + 0.18, realH + 0.18, 0.08]} />
        <meshStandardMaterial color="#d4aa4f" metalness={0.72} roughness={0.28} />
      </mesh>
      {/* Cream mat */}
      <mesh position={[0, 0, 0.032]}>
        <boxGeometry args={[w + 0.08, realH + 0.08, 0.03]} />
        <meshStandardMaterial color="#f6efe2" roughness={0.9} />
      </mesh>
      {/* Photo (unlit so it is always bright & visible on every phone GPU) */}
      <mesh position={[0, 0, 0.052]}>
        <planeGeometry args={[w, realH]} />
        <meshBasicMaterial map={tex} toneMapped={false} />
      </mesh>
      {/* Small picture lamp glow bar */}
      <mesh position={[0, realH / 2 + 0.22, 0.12]}>
        <boxGeometry args={[0.5, 0.045, 0.08]} />
        <meshStandardMaterial color="#d4aa4f" metalness={0.8} roughness={0.25} emissive="#ffcb6b" emissiveIntensity={0.6} />
      </mesh>
    </group>
  );
}

function FairyLightStrand({ start, end, sag = 0.35, count = 11 }) {
  const glowTex = useMemo(() => createGlowTexture('255, 224, 145'), []);
  const bulbRefs = useRef([]);

  useEffect(() => () => glowTex.dispose(), [glowTex]);

  const points = useMemo(() => {
    const arr = [];
    for (let i = 0; i < count; i++) {
      const t = i / (count - 1);
      const x = THREE.MathUtils.lerp(start[0], end[0], t);
      const z = THREE.MathUtils.lerp(start[2], end[2], t);
      const y = THREE.MathUtils.lerp(start[1], end[1], t) - Math.sin(t * Math.PI) * sag;
      arr.push([x, y, z]);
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
    bulbRefs.current.forEach((sprite, i) => {
      if (!sprite) return;
      const pulse = 0.28 + Math.sin(t * 2.5 + i * 1.1) * 0.07;
      sprite.scale.set(pulse, pulse, 1);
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
            <sphereGeometry args={[0.042, 8, 8]} />
            <meshBasicMaterial color="#fff3c9" />
          </mesh>
          <sprite ref={(el) => (bulbRefs.current[i] = el)} scale={[0.3, 0.3, 1]}>
            <spriteMaterial map={glowTex} transparent opacity={0.7} blending={THREE.AdditiveBlending} depthWrite={false} />
          </sprite>
        </group>
      ))}
    </group>
  );
}

function HangingCalendars() {
  const months = [
    ['JAN', 1],
    ['FEB', 14],
    ['APR', 8],
    ['JUN', 21],
    ['AUG', 15],
    ['OCT', 29],
    ['DEC', 31],
  ];
  const textures = useMemo(
    () => months.map(([m, d]) => createCalendarTexture(m, CONFIG.yearFrom, d)),
    []
  );
  useEffect(() => () => textures.forEach((t) => t.dispose()), [textures]);

  const refs = useRef([]);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    refs.current.forEach((g, i) => {
      if (!g) return;
      g.rotation.z = Math.sin(t * 1.1 + i * 0.8) * 0.045;
    });
  });

  return (
    <group position={[0, 3.35, -1.6]}>
      {/* Gold wire */}
      <mesh rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.012, 0.012, 7.6, 6]} />
        <meshStandardMaterial color="#d9b15c" metalness={0.8} roughness={0.3} />
      </mesh>
      {textures.map((tex, i) => {
        const x = -3.0 + i * 1.0;
        const drop = (i % 2 === 0 ? 0.32 : 0.44);
        return (
          <group
            key={i}
            position={[x, 0, 0]}
            ref={(el) => (refs.current[i] = el)}
          >
            <mesh position={[0, -drop / 2, 0]}>
              <cylinderGeometry args={[0.008, 0.008, drop, 4]} />
              <meshStandardMaterial color="#d9b15c" />
            </mesh>
            <mesh position={[0, -drop - 0.25, 0]} castShadow>
              <boxGeometry args={[0.42, 0.52, 0.02]} />
              <meshStandardMaterial map={tex} roughness={0.85} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

function LoveNote({ text, position, rotation, color }) {
  const tex = useMemo(() => createLoveNoteTexture(text, color), [text, color]);
  useEffect(() => () => tex.dispose(), [tex]);
  return (
    <mesh position={position} rotation={rotation} castShadow>
      <boxGeometry args={[0.68, 0.68, 0.025]} />
      <meshStandardMaterial map={tex} roughness={0.9} />
    </mesh>
  );
}

export default function Gallery2026() {
  const woodTex = useMemo(() => createWoodFloorTexture(), []);
  const carpetTex = useMemo(() => createCarpetTexture(), []);
  const doorSignTex = useMemo(() => createDoorSignTexture(CONFIG.copy.doorLabel), []);

  useEffect(() => {
    return () => {
      woodTex.dispose();
      carpetTex.dispose();
      doorSignTex.dispose();
      setDoorProximity(false);
    };
  }, [woodTex, carpetTex, doorSignTex]);

  const galleryPhotos = CONFIG.photos.filter((p) => p.scene === 'gallery');
  const noteColors = ['#fff2cf', '#ffe4e9', '#e5f2ff', '#fff7e0', '#fcecd7', '#eaf4e5'];

  // Interactive proximity spots
  const spots = useMemo(
    () => [
      {
        id: 'photo1',
        type: 'photo',
        pos: [-3.1, 0, 0.3],
        radius: 1.9,
        label: CONFIG.copy.photoButton,
        payload: galleryPhotos[0],
      },
      {
        id: 'photo2',
        type: 'photo',
        pos: [-1.8, 0, -2.9],
        radius: 1.9,
        label: CONFIG.copy.photoButton,
        payload: galleryPhotos[1],
      },
      {
        id: 'photo3',
        type: 'photo',
        pos: [3.1, 0, 0.3],
        radius: 1.9,
        label: CONFIG.copy.photoButton,
        payload: galleryPhotos[2],
      },
      {
        id: 'door',
        type: 'door',
        pos: [0.3, 0, -3.0],
        radius: 2.0,
        label: CONFIG.copy.doorButton,
        payload: null,
      },
    ],
    [galleryPhotos]
  );

  useFrame(() => {
    const st = useAppStore.getState();
    if (st.scene !== 'gallery' || st.storyPlaying) return;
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
    setDoorProximity(best?.id === 'door');
  });

  return (
    <group>
      {/* Warm indoor lighting */}
      <color attach="background" args={['#10373b']} />
      <fog attach="fog" args={['#10373b', 9, 19]} />
      <ambientLight intensity={0.75} color="#fff1d6" />
      <hemisphereLight args={['#ffe8c2', '#3c2b1f', 0.65]} />
      <directionalLight
        position={[3, 7, 5]}
        intensity={1.25}
        color="#ffe6be"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-6}
        shadow-camera-right={6}
        shadow-camera-top={6}
        shadow-camera-bottom={-6}
        shadow-bias={-0.0005}
      />
      <pointLight position={[0, 3.6, 0]} color="#ffd58c" intensity={1.8} distance={9} decay={2} />
      <pointLight position={[0.4, 2.2, -3.1]} color="#7ec2ff" intensity={1.3} distance={5} decay={2} />

      {/* Wooden floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[9, 10]} />
        <meshStandardMaterial map={woodTex} roughness={0.7} />
      </mesh>

      {/* Red velvet carpet runner */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 0.2]} receiveShadow>
        <planeGeometry args={[2.1, 7.6]} />
        <meshStandardMaterial map={carpetTex} roughness={0.88} />
      </mesh>

      {/* Teal Gallery Walls */}
      {/* Back wall */}
      <mesh position={[0, 2.5, -4]} receiveShadow>
        <boxGeometry args={[9, 5, 0.25]} />
        <meshStandardMaterial color="#175c62" roughness={0.88} />
      </mesh>
      {/* Left wall */}
      <mesh position={[-4.2, 2.5, 0.5]} rotation={[0, Math.PI / 2, 0]} receiveShadow>
        <boxGeometry args={[9.5, 5, 0.25]} />
        <meshStandardMaterial color="#145258" roughness={0.88} />
      </mesh>
      {/* Right wall */}
      <mesh position={[4.2, 2.5, 0.5]} rotation={[0, -Math.PI / 2, 0]} receiveShadow>
        <boxGeometry args={[9.5, 5, 0.25]} />
        <meshStandardMaterial color="#145258" roughness={0.88} />
      </mesh>
      {/* Ceiling */}
      <mesh position={[0, 4.9, 0.5]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[9, 9.5]} />
        <meshStandardMaterial color="#0f3c42" roughness={0.95} />
      </mesh>

      {/* Gold baseboards */}
      <mesh position={[0, 0.14, -3.86]}>
        <boxGeometry args={[8.4, 0.28, 0.06]} />
        <meshStandardMaterial color="#3b2619" roughness={0.7} />
      </mesh>
      <mesh position={[-4.06, 0.14, 0.5]} rotation={[0, Math.PI / 2, 0]}>
        <boxGeometry args={[9, 0.28, 0.06]} />
        <meshStandardMaterial color="#3b2619" roughness={0.7} />
      </mesh>
      <mesh position={[4.06, 0.14, 0.5]} rotation={[0, -Math.PI / 2, 0]}>
        <boxGeometry args={[9, 0.28, 0.06]} />
        <meshStandardMaterial color="#3b2619" roughness={0.7} />
      </mesh>

      {/* Blue Door "Almost midnight" */}
      <group
        position={[0.55, 0, -3.82]}
        onClick={(e) => {
          e.stopPropagation();
          useAppStore.getState().setScene('countdown');
        }}
      >
        {/* Gold outer architrave */}
        <mesh position={[0, 1.38, 0]} castShadow>
          <boxGeometry args={[1.68, 2.76, 0.12]} />
          <meshStandardMaterial color="#d9b15c" metalness={0.68} roughness={0.3} />
        </mesh>
        {/* Deep royal blue door leaf */}
        <mesh position={[0, 1.32, 0.05]} castShadow>
          <boxGeometry args={[1.42, 2.6, 0.1]} />
          <meshStandardMaterial color="#184782" roughness={0.45} metalness={0.18} />
        </mesh>
        {/* Subtle inset panels */}
        <mesh position={[0, 1.9, 0.11]}>
          <boxGeometry args={[0.98, 0.88, 0.025]} />
          <meshStandardMaterial color="#133a6b" roughness={0.5} />
        </mesh>
        <mesh position={[0, 0.8, 0.11]}>
          <boxGeometry args={[0.98, 0.9, 0.025]} />
          <meshStandardMaterial color="#133a6b" roughness={0.5} />
        </mesh>
        {/* Glowing gold knob */}
        <mesh position={[0.48, 1.18, 0.16]}>
          <sphereGeometry args={[0.075, 14, 14]} />
          <meshStandardMaterial color="#f2cf6c" metalness={0.9} roughness={0.15} emissive="#c49430" emissiveIntensity={0.4} />
        </mesh>
        {/* "Almost midnight" sign */}
        <mesh position={[0, 3.06, 0.08]}>
          <boxGeometry args={[1.95, 0.62, 0.06]} />
          <meshStandardMaterial map={doorSignTex} roughness={0.5} emissive="#2a3d66" emissiveIntensity={0.28} />
        </mesh>
      </group>

      {/* Photos 1-3 in gold frames */}
      <FramedPhoto photo={galleryPhotos[0]} position={[-4.02, 2.0, 0.35]} rotation={[0, Math.PI / 2, 0]} maxH={1.95} />
      <FramedPhoto photo={galleryPhotos[1]} position={[-2.05, 2.0, -3.82]} rotation={[0, 0, 0]} maxH={1.85} />
      <FramedPhoto photo={galleryPhotos[2]} position={[4.02, 2.0, 0.35]} rotation={[0, -Math.PI / 2, 0]} maxH={1.85} />

      {/* Love Notes pinned around the gallery */}
      <LoveNote text={CONFIG.loveNotes[0]} position={[-4.04, 1.95, -1.65]} rotation={[0, Math.PI / 2, 0.05]} color={noteColors[0]} />
      <LoveNote text={CONFIG.loveNotes[1]} position={[-4.04, 2.05, 2.2]} rotation={[0, Math.PI / 2, -0.04]} color={noteColors[1]} />
      <LoveNote text={CONFIG.loveNotes[2]} position={[4.04, 2.05, -1.65]} rotation={[0, -Math.PI / 2, -0.05]} color={noteColors[2]} />
      <LoveNote text={CONFIG.loveNotes[3]} position={[4.04, 1.95, 2.2]} rotation={[0, -Math.PI / 2, 0.06]} color={noteColors[3]} />
      <LoveNote text={CONFIG.loveNotes[4]} position={[2.6, 2.2, -3.84]} rotation={[0, 0, 0.05]} color={noteColors[4]} />
      <LoveNote text={CONFIG.loveNotes[5]} position={[2.6, 1.32, -3.84]} rotation={[0, 0, -0.06]} color={noteColors[5]} />

      {/* Hanging monthly calendars */}
      <HangingCalendars />

      {/* Warm fairy light garlands */}
      <FairyLightStrand start={[-4.0, 4.15, -3.6]} end={[4.0, 4.15, -3.6]} sag={0.48} count={13} />
      <FairyLightStrand start={[-3.95, 4.05, -3.5]} end={[-3.95, 4.05, 3.6]} sag={0.4} count={11} />
      <FairyLightStrand start={[3.95, 4.05, -3.5]} end={[3.95, 4.05, 3.6]} sag={0.4} count={11} />

      <AmbientSparkles count={40} area={[7, 3.5, 6]} center={[0, 2.1, 0]} />
    </group>
  );
}
