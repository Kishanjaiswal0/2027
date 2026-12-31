import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { CONFIG } from '../config';
import { useAppStore } from '../store';
import {
  createBannerTexture,
  createClockFaceTexture,
  createGlowTexture,
} from '../utils/textures';
import { ConfettiBurst, StarField } from '../components/Particles';

// Soft drifting stylized night clouds
function DriftingClouds() {
  const refs = useRef([]);
  const clouds = useMemo(
    () => [
      { x: -5.2, y: 6.4, z: -11.5, speed: 0.22, scale: 1.1 },
      { x: 4.5, y: 7.5, z: -12.8, speed: 0.16, scale: 1.25 },
      { x: -1.0, y: 8.6, z: -13.5, speed: 0.18, scale: 0.95 },
    ],
    []
  );

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    refs.current.forEach((g, i) => {
      if (!g) return;
      const c = clouds[i];
      g.position.x = ((c.x + t * c.speed + 10) % 20) - 10;
    });
  });

  return (
    <group>
      {clouds.map((c, i) => (
        <group key={i} ref={(el) => (refs.current[i] = el)} position={[c.x, c.y, c.z]} scale={c.scale}>
          <mesh position={[0, 0, 0]}>
            <sphereGeometry args={[0.9, 10, 10]} />
            <meshBasicMaterial color="#1d325c" transparent opacity={0.48} />
          </mesh>
          <mesh position={[0.75, -0.15, 0]}>
            <sphereGeometry args={[0.68, 10, 10]} />
            <meshBasicMaterial color="#182a4f" transparent opacity={0.44} />
          </mesh>
          <mesh position={[-0.72, -0.12, 0]}>
            <sphereGeometry args={[0.66, 10, 10]} />
            <meshBasicMaterial color="#182a4f" transparent opacity={0.44} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

// Wide sky fireworks spread evenly LEFT, CENTER, and RIGHT *above* the clock (never covering clock/text!)
function CountdownSkyFireworks({ active }) {
  const bursts = useMemo(
    () => [
      { x: -4.2, y: 7.9, z: -7.5, color: '#ff6ba8', color2: '#ffd873', period: 2.8, off: 0.0 },
      { x: 0.0, y: 8.6, z: -7.8, color: '#ffd873', color2: '#fff2be', period: 3.1, off: 0.7 },
      { x: 4.2, y: 7.9, z: -7.5, color: '#58c4ff', color2: '#b478ff', period: 2.9, off: 1.4 },
    ],
    []
  );
  const perBurst = 44;
  const total = bursts.length * perBurst;
  const ref = useRef();
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const col = useMemo(() => new THREE.Color(), []);

  const sparks = useMemo(() => {
    const arr = [];
    bursts.forEach((b, bi) => {
      for (let i = 0; i < perBurst; i++) {
        const phi = Math.acos(1 - (2 * (i + 0.5)) / perBurst);
        const theta = Math.PI * (1 + Math.sqrt(5)) * i;
        const sp = 1.65 + (i % 5) * 0.22;
        arr.push({
          bi,
          vx: Math.sin(phi) * Math.cos(theta) * sp,
          vy: Math.sin(phi) * Math.sin(theta) * sp,
          vz: Math.cos(phi) * sp * 0.35,
          c: i % 2 === 0 ? b.color : b.color2,
        });
      }
    });
    return arr;
  }, [bursts]);

  useFrame(({ clock }) => {
    if (!ref.current) return;
    const t = clock.elapsedTime;
    for (let i = 0; i < total; i++) {
      if (!active) {
        dummy.scale.setScalar(0);
      } else {
        const p = sparks[i];
        const b = bursts[p.bi];
        const cycle = (t + b.off) % b.period;
        const life = cycle / (b.period * 0.78);
        if (life > 1) {
          dummy.scale.setScalar(0);
        } else {
          const e = 1 - Math.pow(1 - life, 2.3);
          dummy.position.set(
            b.x + p.vx * e,
            b.y + p.vy * e - 0.55 * life * life,
            b.z + p.vz * e
          );
          dummy.scale.setScalar(Math.max(0.01, (1 - life * 0.7) * 0.12));
        }
      }
      dummy.updateMatrix();
      ref.current.setMatrixAt(i, dummy.matrix);
      col.set(sparks[i].c);
      ref.current.setColorAt(i, col);
    }
    ref.current.instanceMatrix.needsUpdate = true;
    if (ref.current.instanceColor) ref.current.instanceColor.needsUpdate = true;
  });

  return (
    <instancedMesh ref={ref} args={[null, null, total]} frustumCulled={false}>
      <sphereGeometry args={[1, 6, 6]} />
      <meshBasicMaterial blending={THREE.AdditiveBlending} transparent opacity={0.95} depthWrite={false} />
    </instancedMesh>
  );
}

export default function Countdown() {
  const clockTex = useMemo(() => createClockFaceTexture(), []);
  const glowTex = useMemo(() => createGlowTexture('255, 214, 120'), []);
  const banner2027Tex = useMemo(
    () => createBannerTexture(CONFIG.yearTo, CONFIG.copy.countdownCelebrate, 'pill', '#ffe59c'),
    []
  );

  const clockGroupRef = useRef();
  const hourHand = useRef();
  const minHand = useRef();
  const secHand = useRef();
  const yearSprite = useRef();
  const pulseRef = useRef(0);

  const countdownValue = useAppStore((s) => s.countdownValue);
  const countdownActive = useAppStore((s) => s.countdownActive);
  const setCountdownValue = useAppStore((s) => s.setCountdownValue);
  const setCountdownActive = useAppStore((s) => s.setCountdownActive);
  const setCaption = useAppStore((s) => s.setCaption);
  const setCoupleAction = useAppStore((s) => s.setCoupleAction);
  const setNearbyAction = useAppStore((s) => s.setNearbyAction);

  const numTextures = useMemo(
    () => Array.from({ length: 10 }, (_, i) => createBannerTexture(String(i + 1), '', 'circle', '#ffe59c')),
    []
  );

  useEffect(() => {
    return () => {
      clockTex.dispose();
      glowTex.dispose();
      banner2027Tex.dispose();
      numTextures.forEach((t) => t.dispose());
    };
  }, [clockTex, glowTex, banner2027Tex, numTextures]);

  useEffect(() => {
    setCaption(CONFIG.copy.countdownPrompt);
    setNearbyAction(null);
  }, [setCaption, setNearbyAction]);

  // Trigger subtle glow/scale pulse on each new countdown number
  useEffect(() => {
    pulseRef.current = 1.0;
  }, [countdownValue]);

  useEffect(() => {
    if (!countdownActive) return;
    if (countdownValue <= 0) {
      setCountdownActive(false);
      setCaption(CONFIG.copy.countdownCelebrate);
      setCoupleAction('dance', 4800);
      setNearbyAction({
        id: 'enter2027',
        type: 'enter2027',
        label: CONFIG.copy.countdownNextButton,
        payload: null,
      });
      return;
    }
    const id = setTimeout(() => {
      setCountdownValue(countdownValue - 1);
    }, 950);
    return () => clearTimeout(id);
  }, [
    countdownActive,
    countdownValue,
    setCountdownActive,
    setCountdownValue,
    setCaption,
    setCoupleAction,
    setNearbyAction,
  ]);

  useFrame(({ clock }, delta) => {
    const t = clock.elapsedTime;
    const val = useAppStore.getState().countdownValue;

    // Smooth clock pulse on every tick!
    pulseRef.current = Math.max(0, pulseRef.current - Math.min(delta, 0.05) * 2.4);
    if (clockGroupRef.current) {
      const s = 1 + pulseRef.current * 0.045;
      clockGroupRef.current.scale.setScalar(s);
    }

    const secAngle = val > 0 ? -(val / 60) * Math.PI * 2 : 0;
    const minAngle = val > 0 ? -((val / 10) * 0.08) * Math.PI * 2 : 0;

    if (secHand.current) {
      secHand.current.rotation.z = THREE.MathUtils.lerp(secHand.current.rotation.z, secAngle, 0.14);
    }
    if (minHand.current) {
      minHand.current.rotation.z = THREE.MathUtils.lerp(minHand.current.rotation.z, minAngle, 0.12);
    }
    if (hourHand.current) {
      hourHand.current.rotation.z = 0;
    }
    if (yearSprite.current && val === 0) {
      const s = 1 + Math.sin(t * 3.2) * 0.035;
      yearSprite.current.scale.set(5.6 * s, 1.78 * s, 1);
    }
  });

  const celebrating = countdownValue === 0;

  return (
    <group>
      <color attach="background" args={['#08132a']} />
      <fog attach="fog" args={['#08132a', 14, 34]} />

      <ambientLight intensity={0.48} color="#c7d8ff" />
      <directionalLight position={[4, 8, 6]} intensity={1.0} color="#ffe3b5" castShadow />
      <pointLight position={[0, 3.8, -2.5]} color="#ffd27d" intensity={celebrating ? 4.2 : 2.6} distance={14} decay={2} />

      <StarField count={280} radius={20} yMin={1} />
      <DriftingClouds />

      {/* Large luminous moon */}
      <group position={[-4.5, 6.8, -11.5]}>
        <mesh>
          <sphereGeometry args={[1.45, 22, 22]} />
          <meshBasicMaterial color="#fff6db" />
        </mesh>
        <sprite scale={[5.2, 5.2, 1]}>
          <spriteMaterial map={glowTex} transparent opacity={0.42} blending={THREE.AdditiveBlending} depthWrite={false} />
        </sprite>
      </group>

      {/* Spread fireworks evenly left, center & right ABOVE the clock! */}
      <CountdownSkyFireworks active={celebrating} />

      {/* Reflective dark terrace floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <circleGeometry args={[9, 48]} />
        <meshStandardMaterial color="#101c36" roughness={0.35} metalness={0.4} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 2.2]}>
        <ringGeometry args={[1.35, 1.48, 48]} />
        <meshBasicMaterial color="#d9b15c" transparent opacity={0.55} />
      </mesh>

      {/* Giant pulsing Roman-numeral clock */}
      <group ref={clockGroupRef} position={[0, 3.25, -3.9]}>
        <sprite position={[0, 0, -0.3]} scale={[8.4, 8.4, 1]}>
          <spriteMaterial map={glowTex} transparent opacity={celebrating ? 0.68 : 0.42} blending={THREE.AdditiveBlending} depthWrite={false} />
        </sprite>
        <mesh castShadow>
          <torusGeometry args={[2.46, 0.18, 16, 64]} />
          <meshStandardMaterial color="#dfb656" metalness={0.82} roughness={0.22} emissive="#7d5818" emissiveIntensity={0.28} />
        </mesh>
        <mesh position={[0, 0, -0.05]}>
          <circleGeometry args={[2.4, 64]} />
          <meshStandardMaterial map={clockTex} roughness={0.55} emissive="#ffecc4" emissiveIntensity={0.2} />
        </mesh>
        <group ref={hourHand} position={[0, 0, 0.08]}>
          <mesh position={[0, 0.56, 0]}>
            <boxGeometry args={[0.13, 1.14, 0.04]} />
            <meshStandardMaterial color="#12264a" metalness={0.5} roughness={0.3} />
          </mesh>
        </group>
        <group ref={minHand} position={[0, 0, 0.12]}>
          <mesh position={[0, 0.82, 0]}>
            <boxGeometry args={[0.09, 1.66, 0.04]} />
            <meshStandardMaterial color="#12264a" metalness={0.5} roughness={0.3} />
          </mesh>
        </group>
        <group ref={secHand} position={[0, 0, 0.16]}>
          <mesh position={[0, 0.92, 0]}>
            <boxGeometry args={[0.04, 1.84, 0.03]} />
            <meshStandardMaterial color="#d43e59" emissive="#d43e59" emissiveIntensity={0.35} />
          </mesh>
        </group>
        <mesh position={[0, 0, 0.19]}>
          <sphereGeometry args={[0.14, 14, 14]} />
          <meshStandardMaterial color="#f0ce74" metalness={0.85} roughness={0.18} />
        </mesh>

        {!celebrating && countdownValue >= 1 && countdownValue <= 10 && (
          <sprite position={[0, 0.08, 0.65]} scale={[4.2, 1.35, 1]}>
            <spriteMaterial map={numTextures[countdownValue - 1]} transparent depthTest={false} />
          </sprite>
        )}

        {celebrating && (
          <sprite ref={yearSprite} position={[0, 0.2, 0.72]} scale={[5.6, 1.78, 1]}>
            <spriteMaterial map={banner2027Tex} transparent depthTest={false} />
          </sprite>
        )}
      </group>

      <ConfettiBurst active={celebrating} count={160} origin={[0, 5.2, -1.8]} />
    </group>
  );
}
