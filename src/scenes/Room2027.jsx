import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useTexture } from '@react-three/drei';
import * as THREE from 'three';
import { CONFIG } from '../config';
import { useAppStore } from '../store';
import {
  createCakeLabelTexture,
  createCreamFloorTexture,
  createDoorSignTexture,
  createGlowTexture,
} from '../utils/textures';
import { AmbientSparkles } from '../components/Particles';

function FramedPhoto({ photo, position, rotation = [0, 0, 0], maxH = 1.65 }) {
  const tex = useTexture(photo.src);
  useEffect(() => {
    tex.colorSpace = THREE.SRGBColorSpace;
  }, [tex]);

  const aspect = photo.aspect || 0.56;
  const h = aspect > 1 ? maxH * 0.85 : maxH;
  const w = Math.min(h * aspect, 1.9);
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
      <mesh castShadow>
        <boxGeometry args={[w + 0.18, realH + 0.18, 0.08]} />
        <meshStandardMaterial color="#d9b15c" metalness={0.75} roughness={0.25} />
      </mesh>
      <mesh position={[0, 0, 0.032]}>
        <boxGeometry args={[w + 0.08, realH + 0.08, 0.03]} />
        <meshStandardMaterial color="#fff9f0" roughness={0.85} />
      </mesh>
      <mesh position={[0, 0, 0.052]}>
        <planeGeometry args={[w, realH]} />
        <meshBasicMaterial map={tex} toneMapped={false} />
      </mesh>
    </group>
  );
}

function BalloonCluster({ position, colors }) {
  const refs = useRef([]);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    refs.current.forEach((g, i) => {
      if (!g) return;
      g.position.y = 1.7 + (i % 3) * 0.36 + Math.sin(t * 1.4 + i * 1.3 + position[0]) * 0.09;
      g.rotation.z = Math.sin(t * 0.9 + i) * 0.06;
    });
  });

  return (
    <group position={position}>
      {colors.map((c, i) => {
        const ox = Math.cos(i * 2.1) * 0.28;
        const oz = Math.sin(i * 2.1) * 0.24;
        return (
          <group key={i} ref={(el) => (refs.current[i] = el)} position={[ox, 1.8, oz]}>
            <mesh castShadow scale={[0.92, 1.12, 0.92]}>
              <sphereGeometry args={[0.24, 16, 16]} />
              <meshStandardMaterial color={c} roughness={0.25} metalness={c === '#e6be5e' ? 0.72 : 0.15} />
            </mesh>
            <mesh position={[0, -0.27, 0]}>
              <coneGeometry args={[0.04, 0.07, 8]} />
              <meshStandardMaterial color={c} roughness={0.35} />
            </mesh>
            <mesh position={[0, -0.95, 0]}>
              <cylinderGeometry args={[0.005, 0.005, 1.35, 4]} />
              <meshBasicMaterial color="#d8cab2" />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

function ThreeTierCake({ candlesLit, cakeCut, cakeStage, onInteract }) {
  const labelTex = useMemo(() => createCakeLabelTexture(CONFIG.copy.cakeLabel), []);
  const flameRefs = useRef([]);
  const knifeRef = useRef();
  const sliceRef = useRef();

  useEffect(() => () => labelTex.dispose(), [labelTex]);

  useFrame(({ clock }, delta) => {
    const t = clock.elapsedTime;
    const dt = Math.min(delta, 0.05);
    flameRefs.current.forEach((f, i) => {
      if (!f) return;
      const flicker = 0.85 + Math.sin(t * 16 + i * 2.1) * 0.2;
      f.scale.set(1, flicker, 1);
    });
    // Animate the knife slicing down during stage 1/2
    if (knifeRef.current) {
      const targetY = cakeStage === 1 ? 1.52 : cakeStage === 2 ? 1.16 : 1.72;
      const targetRot = cakeStage === 2 ? 0.35 : 0.1;
      knifeRef.current.position.y = THREE.MathUtils.lerp(knifeRef.current.position.y, targetY, dt * 4.5);
      knifeRef.current.rotation.x = THREE.MathUtils.lerp(knifeRef.current.rotation.x, targetRot, dt * 4.5);
    }
    // Animate the cut slice visibly separating and lifting onto the plate
    if (sliceRef.current) {
      const tx = cakeCut ? 0.72 : 0.08;
      const ty = cakeCut ? 0.99 : 1.12;
      const tz = cakeCut ? 0.38 : 0.24;
      sliceRef.current.position.x = THREE.MathUtils.lerp(sliceRef.current.position.x, tx, dt * 3.8);
      sliceRef.current.position.y = THREE.MathUtils.lerp(sliceRef.current.position.y, ty, dt * 3.8);
      sliceRef.current.position.z = THREE.MathUtils.lerp(sliceRef.current.position.z, tz, dt * 3.8);
    }
  });

  const candleOffsets = [
    [-0.14, 0],
    [0, -0.14],
    [0.14, 0],
    [0, 0.14],
  ];

  return (
    <group
      position={[0, 0, -0.55]}
      onClick={(e) => {
        e.stopPropagation();
        onInteract();
      }}
    >
      {/* Draped round table */}
      <mesh position={[0, 0.42, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.78, 0.9, 0.84, 28]} />
        <meshStandardMaterial color="#142b52" roughness={0.78} />
      </mesh>
      <mesh position={[0, 0.84, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.84, 0.84, 0.07, 28]} />
        <meshStandardMaterial color="#e6be5e" metalness={0.55} roughness={0.3} />
      </mesh>
      {/* Silver cake stand */}
      <mesh position={[0, 0.91, 0]} receiveShadow>
        <cylinderGeometry args={[0.64, 0.62, 0.08, 28]} />
        <meshStandardMaterial color="#fff8ea" metalness={0.3} roughness={0.25} />
      </mesh>

      {/* Tier 1 (bottom) */}
      <mesh position={[0, 1.13, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.56, 0.56, 0.36, 28]} />
        <meshStandardMaterial color="#fff6e8" roughness={0.65} />
      </mesh>
      <mesh position={[0, 0.96, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.56, 0.032, 8, 28]} />
        <meshStandardMaterial color="#e6be5e" metalness={0.6} roughness={0.25} />
      </mesh>

      {/* "Sham ♥ Khushi" ribbon plaque on front */}
      <mesh position={[0, 1.13, 0.575]}>
        <boxGeometry args={[0.64, 0.16, 0.03]} />
        <meshStandardMaterial map={labelTex} roughness={0.45} />
      </mesh>

      {/* Tier 2 (middle) */}
      <mesh position={[0, 1.46, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.42, 0.42, 0.3, 28]} />
        <meshStandardMaterial color="#f9d8e0" roughness={0.6} />
      </mesh>
      <mesh position={[0, 1.32, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.42, 0.028, 8, 26]} />
        <meshStandardMaterial color="#f2cf6c" metalness={0.65} roughness={0.25} />
      </mesh>

      {/* Tier 3 (top) */}
      <mesh position={[0, 1.74, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.28, 0.28, 0.26, 24]} />
        <meshStandardMaterial color="#fff8ee" roughness={0.55} />
      </mesh>
      <mesh position={[0, 1.62, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.28, 0.024, 8, 22]} />
        <meshStandardMaterial color="#c9445f" roughness={0.45} />
      </mesh>

      {/* Plate beside the cake */}
      <mesh position={[0.72, 0.91, 0.38]} receiveShadow>
        <cylinderGeometry args={[0.24, 0.19, 0.03, 20]} />
        <meshStandardMaterial color="#fff9ee" roughness={0.3} metalness={0.15} />
      </mesh>

      {/* Cake knife held in their joined hands slicing downward */}
      {(cakeStage === 1 || cakeStage === 2) && (
        <group ref={knifeRef} position={[0.04, 1.72, 0.12]} rotation={[0.1, 0, -0.18]}>
          {/* Silver blade */}
          <mesh position={[0, -0.22, 0]} castShadow>
            <boxGeometry args={[0.02, 0.42, 0.075]} />
            <meshStandardMaterial color="#e6edf5" metalness={0.92} roughness={0.16} />
          </mesh>
          {/* Gold-brown handle */}
          <mesh position={[0, 0.06, 0]} castShadow>
            <cylinderGeometry args={[0.028, 0.028, 0.2, 8]} />
            <meshStandardMaterial color="#5c3621" roughness={0.55} />
          </mesh>
        </group>
      )}

      {/* Slice visibly separating and lifting onto the plate */}
      {cakeCut && (
        <group ref={sliceRef} position={[0.08, 1.12, 0.24]} rotation={[0, -0.45, 0]}>
          <mesh castShadow>
            <boxGeometry args={[0.22, 0.19, 0.15]} />
            <meshStandardMaterial color="#f8e3d0" roughness={0.7} />
          </mesh>
          <mesh position={[0, 0.1, 0]}>
            <boxGeometry args={[0.23, 0.032, 0.16]} />
            <meshStandardMaterial color="#f9d8e0" roughness={0.55} />
          </mesh>
        </group>
      )}

      {/* Candles */}
      {candleOffsets.map(([ox, oz], i) => (
        <group key={i} position={[ox, 1.94, oz]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.024, 0.024, 0.18, 8]} />
            <meshStandardMaterial color="#ffe7a3" roughness={0.5} />
          </mesh>
          {candlesLit && (
            <group ref={(el) => (flameRefs.current[i] = el)} position={[0, 0.13, 0]}>
              <mesh>
                <coneGeometry args={[0.028, 0.09, 8]} />
                <meshBasicMaterial color="#ffca57" />
              </mesh>
              <mesh position={[0, -0.015, 0]}>
                <sphereGeometry args={[0.02, 8, 8]} />
                <meshBasicMaterial color="#fff8d6" />
              </mesh>
            </group>
          )}
        </group>
      ))}
      {candlesLit && (
        <pointLight position={[0, 2.2, 0]} color="#ffbe5c" intensity={1.8} distance={4.5} decay={2} />
      )}
    </group>
  );
}

function SealedLetterPedestal() {
  const openLetter = useAppStore((s) => s.openLetter);
  const envRef = useRef();
  useFrame(({ clock }) => {
    if (envRef.current) {
      envRef.current.position.y = 1.12 + Math.sin(clock.elapsedTime * 2.2) * 0.04;
      envRef.current.rotation.y = Math.sin(clock.elapsedTime * 1.1) * 0.18;
    }
  });

  return (
    <group
      position={[-2.1, 0, 0.7]}
      onClick={(e) => {
        e.stopPropagation();
        openLetter();
      }}
    >
      {/* Cream & gold pedestal */}
      <mesh position={[0, 0.48, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.3, 0.36, 0.96, 18]} />
        <meshStandardMaterial color="#fff6e7" roughness={0.5} />
      </mesh>
      <mesh position={[0, 0.97, 0]}>
        <cylinderGeometry args={[0.38, 0.38, 0.06, 18]} />
        <meshStandardMaterial color="#e6be5e" metalness={0.75} roughness={0.25} />
      </mesh>
      {/* Floating sealed envelope */}
      <group ref={envRef} position={[0, 1.15, 0]} rotation={[0.45, 0.2, 0]}>
        <mesh castShadow>
          <boxGeometry args={[0.56, 0.38, 0.04]} />
          <meshStandardMaterial color="#fdf4df" roughness={0.75} />
        </mesh>
        {/* Flap triangle */}
        <mesh position={[0, 0.08, 0.025]} rotation={[0, 0, Math.PI]}>
          <coneGeometry args={[0.24, 0.18, 3]} />
          <meshStandardMaterial color="#f5e6c4" roughness={0.75} />
        </mesh>
        {/* Crimson wax seal */}
        <mesh position={[0, 0.01, 0.04]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.07, 0.07, 0.025, 16]} />
          <meshStandardMaterial color="#a81f38" roughness={0.4} emissive="#6e1022" emissiveIntensity={0.25} />
        </mesh>
      </group>
      <pointLight position={[0, 1.4, 0.3]} color="#ffd58c" intensity={0.9} distance={3} decay={2} />
    </group>
  );
}

export default function Room2027() {
  const floorTex = useMemo(() => createCreamFloorTexture(), []);
  const glowTex = useMemo(() => createGlowTexture('255, 224, 150'), []);
  const portalSignTex = useMemo(() => createDoorSignTexture(CONFIG.copy.memoriesDoorLabel), []);
  const portalRef = useRef();

  const candlesLit = useAppStore((s) => s.candlesLit);
  const cakeCut = useAppStore((s) => s.cakeCut);
  const cakeStage = useAppStore((s) => s.cakeStage);

  useEffect(() => {
    return () => {
      floorTex.dispose();
      glowTex.dispose();
      portalSignTex.dispose();
    };
  }, [floorTex, glowTex, portalSignTex]);

  const roomPhotos = CONFIG.photos.filter((p) => p.scene === 'room2027');

  const handleCakeInteract = () => {
    const st = useAppStore.getState();
    if (st.cakeStage >= 4) {
      st.resetCake();
    }
    // Position Sham and Khushi side by side BEHIND the cake, facing the camera clearly!
    st.setCoupleTransform([0, 0, -1.32], 0);
    const stage = st.advanceCake();
    const step = CONFIG.copy.cakeSteps[stage - 1];
    if (step) {
      st.setSpeech(step.speaker, step.bubble);
      st.setCaption(step.caption);
      if (stage === 3 || stage === 4) {
        st.triggerHeartBurst('kiss');
      }
      setTimeout(() => {
        if (useAppStore.getState().speech?.text === step.bubble) {
          useAppStore.getState().clearSpeech();
        }
      }, 3600);
    }
  };

  const spots = useMemo(
    () => [
      { id: 'photo4', type: 'photo', pos: [-3.1, 0, 0.1], radius: 1.8, label: CONFIG.copy.photoButton, payload: roomPhotos[0] },
      { id: 'photo5', type: 'photo', pos: [3.1, 0, 0.1], radius: 1.8, label: CONFIG.copy.photoButton, payload: roomPhotos[1] },
      { id: 'photo6', type: 'photo', pos: [2.2, 0, -2.5], radius: 1.8, label: CONFIG.copy.photoButton, payload: roomPhotos[2] },
      { id: 'letter', type: 'letter', pos: [-2.1, 0, 0.7], radius: 1.85, label: CONFIG.copy.letterButton, payload: null },
      { id: 'cake', type: 'cake', pos: [0, 0, -0.55], radius: 2.05, label: CONFIG.copy.cakeButton, payload: handleCakeInteract },
      { id: 'memories-door', type: 'memories', pos: [-0.4, 0, -2.5], radius: 1.9, label: CONFIG.copy.memoriesDoorButton, payload: null },
    ],
    [roomPhotos]
  );

  useFrame(({ clock }) => {
    if (portalRef.current) {
      portalRef.current.rotation.z = clock.elapsedTime * 0.45;
    }
    const st = useAppStore.getState();
    if (st.scene !== 'room2027' || st.storyPlaying) return;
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
      <color attach="background" args={['#e9dcc8']} />
      <fog attach="fog" args={['#e9dcc8', 10, 22]} />

      <ambientLight intensity={0.85} color="#fff6e6" />
      <hemisphereLight args={['#fff4dc', '#c9b192', 0.7]} />
      <directionalLight
        position={[3.5, 7, 5]}
        intensity={1.2}
        color="#ffe8c2"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-6}
        shadow-camera-right={6}
        shadow-camera-top={6}
        shadow-camera-bottom={-6}
        shadow-bias={-0.0005}
      />

      {/* Cream parquet floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[9.5, 10]} />
        <meshStandardMaterial map={floorTex} roughness={0.65} />
      </mesh>
      {/* Round blush/gold rug under the cake table */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.014, -0.55]} receiveShadow>
        <circleGeometry args={[2.0, 40]} />
        <meshStandardMaterial color="#f5e6d3" roughness={0.92} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.018, -0.55]}>
        <ringGeometry args={[1.88, 2.0, 40]} />
        <meshStandardMaterial color="#d9b15c" metalness={0.5} roughness={0.4} />
      </mesh>

      {/* Cream Walls */}
      <mesh position={[0, 2.6, -4]} receiveShadow>
        <boxGeometry args={[9.5, 5.2, 0.25]} />
        <meshStandardMaterial color="#f3e8d6" roughness={0.88} />
      </mesh>
      <mesh position={[-4.2, 2.6, 0.5]} rotation={[0, Math.PI / 2, 0]} receiveShadow>
        <boxGeometry args={[9.5, 5.2, 0.25]} />
        <meshStandardMaterial color="#efe2cd" roughness={0.88} />
      </mesh>
      <mesh position={[4.2, 2.6, 0.5]} rotation={[0, -Math.PI / 2, 0]} receiveShadow>
        <boxGeometry args={[9.5, 5.2, 0.25]} />
        <meshStandardMaterial color="#efe2cd" roughness={0.88} />
      </mesh>
      {/* Ceiling */}
      <mesh position={[0, 5.1, 0.5]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[9.5, 9.5]} />
        <meshStandardMaterial color="#faf3e7" roughness={0.95} />
      </mesh>

      {/* Gold Arched Door to "Our Memories" gallery */}
      <group
        position={[-0.65, 0, -3.82]}
        onClick={(e) => {
          e.stopPropagation();
          useAppStore.getState().setScene('memories');
        }}
      >
        <sprite position={[0, 1.85, -0.05]} scale={[4.2, 4.2, 1]}>
          <spriteMaterial map={glowTex} transparent opacity={0.48} blending={THREE.AdditiveBlending} depthWrite={false} />
        </sprite>
        {/* Gold outer arch */}
        <mesh position={[0, 1.25, 0]} castShadow>
          <boxGeometry args={[1.82, 2.5, 0.14]} />
          <meshStandardMaterial color="#e6be5e" metalness={0.85} roughness={0.2} emissive="#a87d22" emissiveIntensity={0.28} />
        </mesh>
        <mesh position={[0, 2.5, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.91, 0.91, 0.14, 32]} />
          <meshStandardMaterial color="#e6be5e" metalness={0.85} roughness={0.2} emissive="#a87d22" emissiveIntensity={0.28} />
        </mesh>
        {/* Warm burgundy-gold gallery doorway interior */}
        <mesh position={[0, 1.22, 0.06]}>
          <boxGeometry args={[1.48, 2.4, 0.08]} />
          <meshBasicMaterial color="#4e1e26" />
        </mesh>
        <mesh position={[0, 2.42, 0.06]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.74, 0.74, 0.08, 32]} />
          <meshBasicMaterial color="#4e1e26" />
        </mesh>
        {/* Subtle glowing inner ring */}
        <mesh ref={portalRef} position={[0, 2.0, 0.12]}>
          <ringGeometry args={[0.42, 0.5, 28]} />
          <meshBasicMaterial color="#ffe296" transparent opacity={0.55} />
        </mesh>
        {/* Sign above arch */}
        <mesh position={[0, 3.68, 0.09]}>
          <boxGeometry args={[2.05, 0.54, 0.05]} />
          <meshStandardMaterial map={portalSignTex} roughness={0.45} emissive="#2a3d66" emissiveIntensity={0.25} />
        </mesh>
        <pointLight position={[0, 1.8, 0.9]} color="#ffd58c" intensity={1.7} distance={6} decay={2} />
      </group>

      {/* Photos 4-6 */}
      <FramedPhoto photo={roomPhotos[0]} position={[-4.02, 2.05, 0.15]} rotation={[0, Math.PI / 2, 0]} maxH={1.85} />
      <FramedPhoto photo={roomPhotos[1]} position={[4.02, 2.05, 0.15]} rotation={[0, -Math.PI / 2, 0]} maxH={1.85} />
      <FramedPhoto photo={roomPhotos[2]} position={[2.25, 2.05, -3.82]} rotation={[0, 0, 0]} maxH={1.7} />

      {/* Festive Balloons */}
      <BalloonCluster position={[-3.25, 0, -2.8]} colors={['#e6be5e', '#f5a8b8', '#1f4478', '#fff4dc']} />
      <BalloonCluster position={[3.35, 0, -2.6]} colors={['#e6be5e', '#8d243b', '#1f4478', '#f5a8b8']} />
      <BalloonCluster position={[3.2, 0, 2.2]} colors={['#e6be5e', '#f5a8b8', '#fff4dc']} />

      {/* Sealed letter pedestal */}
      <SealedLetterPedestal />

      {/* Three-tier cake with "Sham ♥ Khushi" */}
      <ThreeTierCake candlesLit={candlesLit} cakeCut={cakeCut} cakeStage={cakeStage} onInteract={handleCakeInteract} />

      <AmbientSparkles count={45} area={[7, 3.6, 6]} center={[0, 2.2, 0]} color="#ffd98a" />
    </group>
  );
}
