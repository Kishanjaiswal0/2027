import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { CONFIG } from '../config';
import { useAppStore } from '../store';
import { createGlowTexture, createNameTagTexture } from '../utils/textures';

// Tight inner walkable bounds per scene [minX, maxX, minZ, maxZ] so characters NEVER clip walls!
const SCENE_BOUNDS = {
  island: [-6.6, 6.6, -6.2, 8.8],
  gallery: [-3.15, 3.15, -2.95, 3.3],
  countdown: [-2.4, 2.4, 0.2, 3.4],
  room2027: [-3.15, 3.15, -2.45, 3.3],
  memories: [-3.15, 3.15, -7.0, 6.8],
  rooftop: [-2.5, 2.5, -0.5, 1.8],
};

function smoothstep(edge0, edge1, x) {
  const t = THREE.MathUtils.clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

function Face({ smile = true, blush = '#f09aa0', eyesClosedRef, mouthOpenRef }) {
  const openEyesRef = useRef();
  const closedEyesRef = useRef();
  const smileRef = useRef();
  const openMouthRef = useRef();

  useFrame(() => {
    const closed = Boolean(eyesClosedRef?.current);
    if (openEyesRef.current) openEyesRef.current.visible = !closed;
    if (closedEyesRef.current) closedEyesRef.current.visible = closed;
    const mouthOpen = Boolean(mouthOpenRef?.current);
    if (smileRef.current) smileRef.current.visible = !mouthOpen && smile;
    if (openMouthRef.current) openMouthRef.current.visible = mouthOpen;
  });

  return (
    <group position={[0, 0, 0.24]}>
      {/* Open eyes */}
      <group ref={openEyesRef}>
        <mesh position={[-0.088, 0.03, 0]}>
          <sphereGeometry args={[0.034, 14, 14]} />
          <meshStandardMaterial color="#1d181a" roughness={0.2} />
        </mesh>
        <mesh position={[0.088, 0.03, 0]}>
          <sphereGeometry args={[0.034, 14, 14]} />
          <meshStandardMaterial color="#1d181a" roughness={0.2} />
        </mesh>
        <mesh position={[-0.078, 0.044, 0.028]}>
          <sphereGeometry args={[0.011, 8, 8]} />
          <meshBasicMaterial color="#ffffff" />
        </mesh>
        <mesh position={[0.098, 0.044, 0.028]}>
          <sphereGeometry args={[0.011, 8, 8]} />
          <meshBasicMaterial color="#ffffff" />
        </mesh>
      </group>

      {/* Softly closed eyes for hugging */}
      <group ref={closedEyesRef} visible={false}>
        <mesh position={[-0.088, 0.025, 0.012]} rotation={[0, 0, Math.PI]}>
          <torusGeometry args={[0.032, 0.008, 6, 12, Math.PI]} />
          <meshStandardMaterial color="#2a1b1d" roughness={0.5} />
        </mesh>
        <mesh position={[0.088, 0.025, 0.012]} rotation={[0, 0, Math.PI]}>
          <torusGeometry args={[0.032, 0.008, 6, 12, Math.PI]} />
          <meshStandardMaterial color="#2a1b1d" roughness={0.5} />
        </mesh>
      </group>

      {/* Rosy cheeks */}
      <mesh position={[-0.145, -0.025, -0.01]} scale={[1.2, 0.7, 0.4]}>
        <sphereGeometry args={[0.038, 10, 10]} />
        <meshStandardMaterial color={blush} roughness={0.9} transparent opacity={0.62} />
      </mesh>
      <mesh position={[0.145, -0.025, -0.01]} scale={[1.2, 0.7, 0.4]}>
        <sphereGeometry args={[0.038, 10, 10]} />
        <meshStandardMaterial color={blush} roughness={0.9} transparent opacity={0.62} />
      </mesh>
      {/* Tiny nose */}
      <mesh position={[0, -0.012, 0.026]}>
        <sphereGeometry args={[0.018, 10, 10]} />
        <meshStandardMaterial color="#e8b89b" roughness={0.7} />
      </mesh>
      {/* Smile */}
      <mesh ref={smileRef} position={[0, -0.068, 0.012]} rotation={[0, 0, Math.PI]}>
        <torusGeometry args={[0.052, 0.01, 8, 16, Math.PI * 0.85]} />
        <meshStandardMaterial color="#6e3232" roughness={0.6} />
      </mesh>
      {/* Open mouth for taking a bite of cake */}
      <mesh ref={openMouthRef} position={[0, -0.072, 0.02]} visible={false}>
        <sphereGeometry args={[0.036, 10, 10]} />
        <meshStandardMaterial color="#7e2838" roughness={0.7} />
      </mesh>
    </group>
  );
}

function NameTag({ name, position, accent }) {
  const tex = useMemo(() => createNameTagTexture(name, accent), [name, accent]);
  useEffect(() => () => tex.dispose(), [tex]);
  return (
    <sprite position={position} scale={[0.78, 0.245, 1]}>
      <spriteMaterial map={tex} transparent depthTest={false} />
    </sprite>
  );
}

// Articulated upper-arm + elbow + forearm so hugs curve naturally around backs & waists!
function ArticulatedArm({ armRef, elbowRef, position, sleeveColor, handColor, radius = 0.058, children }) {
  return (
    <group ref={armRef} position={position}>
      {/* Upper arm */}
      <mesh position={[0, -0.1, 0]} castShadow>
        <capsuleGeometry args={[radius, 0.13, 6, 10]} />
        <meshStandardMaterial color={sleeveColor} roughness={0.75} />
      </mesh>
      {/* Elbow joint */}
      <group ref={elbowRef} position={[0, -0.2, 0]}>
        <mesh position={[0, -0.095, 0]} castShadow>
          <capsuleGeometry args={[radius * 0.9, 0.12, 6, 10]} />
          <meshStandardMaterial color={sleeveColor} roughness={0.75} />
        </mesh>
        {/* Hand */}
        <mesh position={[0, -0.19, 0]}>
          <sphereGeometry args={[radius * 1.05, 10, 10]} />
          <meshStandardMaterial color={handColor} roughness={0.62} />
        </mesh>
        {children}
      </group>
    </group>
  );
}

function ShamCharacter({
  groupRef,
  sLArm,
  sRArm,
  sLElbow,
  sRElbow,
  sLLeg,
  sRLeg,
  sHead,
  eyesClosedRef,
  sparklerActive,
}) {
  const glowTex = useMemo(() => createGlowTexture('255, 224, 130'), []);
  const sparkRef = useRef();
  useEffect(() => () => glowTex.dispose(), [glowTex]);

  useFrame(({ clock }) => {
    if (sparkRef.current && sparklerActive) {
      const t = clock.elapsedTime;
      const s = 0.34 + Math.sin(t * 28) * 0.08 + Math.cos(t * 17) * 0.05;
      sparkRef.current.scale.set(s, s, 1);
      sparkRef.current.material.opacity = 0.78 + Math.sin(t * 35) * 0.2;
    }
  });

  return (
    <group ref={groupRef} position={[-0.36, 0, 0]}>
      {/* Legs */}
      <group ref={sLLeg} position={[-0.1, 0.34, 0]}>
        <mesh position={[0, -0.15, 0]} castShadow>
          <capsuleGeometry args={[0.075, 0.16, 6, 12]} />
          <meshStandardMaterial color="#1a2c4b" roughness={0.75} />
        </mesh>
        <mesh position={[0, -0.3, 0.04]} castShadow>
          <boxGeometry args={[0.14, 0.09, 0.21]} />
          <meshStandardMaterial color="#2b1e1b" roughness={0.6} />
        </mesh>
      </group>
      <group ref={sRLeg} position={[0.1, 0.34, 0]}>
        <mesh position={[0, -0.15, 0]} castShadow>
          <capsuleGeometry args={[0.075, 0.16, 6, 12]} />
          <meshStandardMaterial color="#1a2c4b" roughness={0.75} />
        </mesh>
        <mesh position={[0, -0.3, 0.04]} castShadow>
          <boxGeometry args={[0.14, 0.09, 0.21]} />
          <meshStandardMaterial color="#2b1e1b" roughness={0.6} />
        </mesh>
      </group>

      {/* Maroon sweater torso */}
      <mesh position={[0, 0.62, 0]} castShadow receiveShadow>
        <capsuleGeometry args={[0.21, 0.26, 8, 16]} />
        <meshStandardMaterial color="#6e1d2c" roughness={0.76} />
      </mesh>
      <mesh position={[0, 0.86, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.13, 0.032, 8, 18]} />
        <meshStandardMaterial color="#8d2a3d" roughness={0.72} />
      </mesh>
      <mesh position={[0, 0.42, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.205, 0.028, 8, 20]} />
        <meshStandardMaterial color="#521420" roughness={0.78} />
      </mesh>

      {/* Articulated left outer arm (optional sparkler on rooftop) */}
      <ArticulatedArm
        armRef={sLArm}
        elbowRef={sLElbow}
        position={[-0.255, 0.79, 0]}
        sleeveColor="#6e1d2c"
        handColor="#f2c9ac"
        radius={0.058}
      >
        {sparklerActive && (
          <group position={[-0.02, -0.19, 0.14]} rotation={[0.9, 0, 0]}>
            <mesh position={[0, 0.18, 0]}>
              <cylinderGeometry args={[0.01, 0.01, 0.36, 6]} />
              <meshStandardMaterial color="#c9c4b8" metalness={0.65} roughness={0.35} />
            </mesh>
            <mesh position={[0, 0.36, 0]}>
              <sphereGeometry args={[0.035, 8, 8]} />
              <meshBasicMaterial color="#fff8d6" toneMapped={false} />
            </mesh>
            <sprite ref={sparkRef} position={[0, 0.36, 0]} scale={[0.38, 0.38, 1]}>
              <spriteMaterial map={glowTex} transparent blending={THREE.AdditiveBlending} depthWrite={false} />
            </sprite>
            <pointLight position={[0, 0.38, 0]} color="#ffd57a" intensity={2.2} distance={3.5} decay={2} />
          </group>
        )}
      </ArticulatedArm>

      {/* Articulated right inner arm */}
      <ArticulatedArm
        armRef={sRArm}
        elbowRef={sRElbow}
        position={[0.25, 0.78, 0]}
        sleeveColor="#6e1d2c"
        handColor="#f2c9ac"
        radius={0.058}
      />

      {/* Round cute head */}
      <group ref={sHead} position={[0, 1.15, 0]}>
        <mesh castShadow receiveShadow>
          <sphereGeometry args={[0.265, 22, 22]} />
          <meshStandardMaterial color="#f2c9ac" roughness={0.62} />
        </mesh>
        <mesh position={[0, 0.08, -0.04]} castShadow>
          <sphereGeometry args={[0.272, 18, 16, 0, Math.PI * 2, 0, Math.PI * 0.58]} />
          <meshStandardMaterial color="#211819" roughness={0.82} />
        </mesh>
        <mesh position={[-0.12, 0.18, 0.16]} rotation={[0.4, 0, -0.3]}>
          <sphereGeometry args={[0.1, 10, 10]} />
          <meshStandardMaterial color="#211819" roughness={0.82} />
        </mesh>
        <Face eyesClosedRef={eyesClosedRef} />

        {/* Blue & gold party hat */}
        <group position={[0.04, 0.34, 0.01]} rotation={[0.06, 0, -0.14]}>
          <mesh castShadow>
            <coneGeometry args={[0.135, 0.31, 18]} />
            <meshStandardMaterial color="#1f4e8c" roughness={0.42} metalness={0.2} />
          </mesh>
          <mesh position={[0, -0.15, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.134, 0.022, 8, 20]} />
            <meshStandardMaterial color="#e6be5e" metalness={0.78} roughness={0.22} />
          </mesh>
          <mesh position={[0, -0.02, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.08, 0.013, 8, 18]} />
            <meshStandardMaterial color="#f0ce74" metalness={0.8} roughness={0.2} />
          </mesh>
          <mesh position={[0, 0.17, 0]}>
            <sphereGeometry args={[0.046, 12, 12]} />
            <meshStandardMaterial color="#f5d477" metalness={0.58} roughness={0.28} emissive="#a87d22" emissiveIntensity={0.2} />
          </mesh>
        </group>

        <NameTag name={CONFIG.names.me} position={[0, 0.72, 0]} accent="#7eb4f0" />
      </group>
    </group>
  );
}

function KhushiCharacter({
  groupRef,
  kLArm,
  kRArm,
  kLElbow,
  kRElbow,
  kLLeg,
  kRLeg,
  kHead,
  eyesClosedRef,
  mouthOpenRef,
  creamOnNose,
}) {
  return (
    <group ref={groupRef} position={[0.36, 0, 0]}>
      {/* Legs */}
      <group ref={kLLeg} position={[-0.085, 0.31, 0]}>
        <mesh position={[0, -0.14, 0]} castShadow>
          <capsuleGeometry args={[0.062, 0.15, 6, 10]} />
          <meshStandardMaterial color="#f4cfb6" roughness={0.65} />
        </mesh>
        <mesh position={[0, -0.27, 0.03]} castShadow>
          <boxGeometry args={[0.11, 0.08, 0.18]} />
          <meshStandardMaterial color="#d4a442" metalness={0.68} roughness={0.28} />
        </mesh>
      </group>
      <group ref={kRLeg} position={[0.085, 0.31, 0]}>
        <mesh position={[0, -0.14, 0]} castShadow>
          <capsuleGeometry args={[0.062, 0.15, 6, 10]} />
          <meshStandardMaterial color="#f4cfb6" roughness={0.65} />
        </mesh>
        <mesh position={[0, -0.27, 0.03]} castShadow>
          <boxGeometry args={[0.11, 0.08, 0.18]} />
          <meshStandardMaterial color="#d4a442" metalness={0.68} roughness={0.28} />
        </mesh>
      </group>

      {/* Gold dress */}
      <mesh position={[0, 0.44, 0]} castShadow receiveShadow>
        <coneGeometry args={[0.3, 0.56, 22]} />
        <meshStandardMaterial color="#e0b24d" metalness={0.5} roughness={0.32} />
      </mesh>
      <mesh position={[0, 0.72, 0]} castShadow>
        <capsuleGeometry args={[0.17, 0.2, 8, 16]} />
        <meshStandardMaterial color="#ecc465" metalness={0.55} roughness={0.28} />
      </mesh>
      <mesh position={[0, 0.58, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.174, 0.028, 8, 22]} />
        <meshStandardMaterial color="#fff1c4" metalness={0.4} roughness={0.32} />
      </mesh>

      {/* Articulated left inner arm */}
      <ArticulatedArm
        armRef={kLArm}
        elbowRef={kLElbow}
        position={[-0.22, 0.75, 0]}
        sleeveColor="#f4cfb6"
        handColor="#f4cfb6"
        radius={0.05}
      />

      {/* Articulated right outer arm */}
      <ArticulatedArm
        armRef={kRArm}
        elbowRef={kRElbow}
        position={[0.22, 0.75, 0]}
        sleeveColor="#f4cfb6"
        handColor="#f4cfb6"
        radius={0.05}
      />

      {/* Round cute head */}
      <group ref={kHead} position={[0, 1.1, 0]}>
        <mesh position={[0, -0.14, -0.13]} castShadow>
          <capsuleGeometry args={[0.205, 0.34, 8, 16]} />
          <meshStandardMaterial color="#231718" roughness={0.8} />
        </mesh>
        <mesh castShadow receiveShadow>
          <sphereGeometry args={[0.25, 22, 22]} />
          <meshStandardMaterial color="#f4cfb6" roughness={0.62} />
        </mesh>
        <mesh position={[0, 0.08, -0.025]} castShadow>
          <sphereGeometry args={[0.258, 18, 16, 0, Math.PI * 2, 0, Math.PI * 0.56]} />
          <meshStandardMaterial color="#231718" roughness={0.8} />
        </mesh>
        <mesh position={[-0.195, -0.05, 0.06]} scale={[0.45, 1.1, 0.55]}>
          <sphereGeometry args={[0.135, 10, 10]} />
          <meshStandardMaterial color="#231718" roughness={0.8} />
        </mesh>
        <mesh position={[0.195, -0.05, 0.06]} scale={[0.45, 1.1, 0.55]}>
          <sphereGeometry args={[0.135, 10, 10]} />
          <meshStandardMaterial color="#231718" roughness={0.8} />
        </mesh>

        <Face blush="#f398aa" eyesClosedRef={eyesClosedRef} mouthOpenRef={mouthOpenRef} />

        {/* Cream on the nose! */}
        {creamOnNose && (
          <mesh position={[0, -0.008, 0.28]}>
            <sphereGeometry args={[0.044, 12, 12]} />
            <meshStandardMaterial color="#fffdf7" roughness={0.4} emissive="#fff8ea" emissiveIntensity={0.25} />
          </mesh>
        )}

        {/* Sparkling gold tiara */}
        <group position={[0, 0.24, 0.06]} rotation={[0.28, 0, 0]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.132, 0.014, 8, 22, Math.PI]} />
            <meshStandardMaterial color="#f2cf6c" metalness={0.9} roughness={0.16} emissive="#b38424" emissiveIntensity={0.25} />
          </mesh>
          <mesh position={[0, 0.062, 0.118]}>
            <coneGeometry args={[0.03, 0.082, 6]} />
            <meshStandardMaterial color="#f7db86" metalness={0.92} roughness={0.14} />
          </mesh>
          <mesh position={[0, 0.048, 0.134]}>
            <sphereGeometry args={[0.019, 10, 10]} />
            <meshStandardMaterial color="#ff9ec2" emissive="#ff6fa5" emissiveIntensity={0.7} roughness={0.15} />
          </mesh>
          <mesh position={[-0.076, 0.044, 0.094]} rotation={[0, 0, 0.25]}>
            <coneGeometry args={[0.022, 0.058, 6]} />
            <meshStandardMaterial color="#f7db86" metalness={0.92} roughness={0.14} />
          </mesh>
          <mesh position={[0.076, 0.044, 0.094]} rotation={[0, 0, -0.25]}>
            <coneGeometry args={[0.022, 0.058, 6]} />
            <meshStandardMaterial color="#f7db86" metalness={0.92} roughness={0.14} />
          </mesh>
        </group>

        <NameTag name={CONFIG.names.partner} position={[0, 0.72, 0]} accent="#f2cf6c" />
      </group>
    </group>
  );
}

export default function Couple() {
  const rootRef = useRef();
  const shamRef = useRef();
  const khushiRef = useRef();
  const eyesClosedRef = useRef(false);
  const mouthOpenRef = useRef(false);

  const sLArm = useRef(), sRArm = useRef(), sLElbow = useRef(), sRElbow = useRef();
  const sLLeg = useRef(), sRLeg = useRef(), sHead = useRef();
  const kLArm = useRef(), kRArm = useRef(), kLElbow = useRef(), kRElbow = useRef();
  const kLLeg = useRef(), kRLeg = useRef(), kHead = useRef();

  const keysRef = useRef({ w: false, a: false, s: false, d: false });
  const posRef = useRef(new THREE.Vector3(0, 0, 5.2));
  const yawRef = useRef(Math.PI);

  const scene = useAppStore((s) => s.scene);
  const creamOnNose = useAppStore((s) => s.creamOnNose);
  const sparklerActive = useAppStore((s) => s.sparklerActive);

  useEffect(() => {
    const st = useAppStore.getState();
    posRef.current.set(st.couplePos[0], st.couplePos[1], st.couplePos[2]);
    yawRef.current = st.coupleYaw;
    if (rootRef.current) {
      rootRef.current.position.copy(posRef.current);
      rootRef.current.rotation.y = yawRef.current;
    }
  }, [scene]);

  useEffect(() => {
    const onKey = (e, down) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
      const k = e.key.toLowerCase();
      if (k === 'w' || k === 'arrowup') keysRef.current.w = down;
      if (k === 's' || k === 'arrowdown') keysRef.current.s = down;
      if (k === 'a' || k === 'arrowleft') keysRef.current.a = down;
      if (k === 'd' || k === 'arrowright') keysRef.current.d = down;
    };
    const kd = (e) => onKey(e, true);
    const ku = (e) => onKey(e, false);
    window.addEventListener('keydown', kd);
    window.addEventListener('keyup', ku);
    return () => {
      window.removeEventListener('keydown', kd);
      window.removeEventListener('keyup', ku);
    };
  }, []);

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = clock.elapsedTime;
    const st = useAppStore.getState();

    // Auto-clear timed actions back to idle
    if (st.actionTimer > 0 && performance.now() > st.actionTimer) {
      st.setCoupleAction('idle', 0);
    }

    let ix = st.moveVec.x;
    let iy = st.moveVec.y;
    if (keysRef.current.a) ix -= 1;
    if (keysRef.current.d) ix += 1;
    if (keysRef.current.w) iy -= 1;
    if (keysRef.current.s) iy += 1;

    const mag = Math.hypot(ix, iy);
    const modalOpen = Boolean(st.activePhoto || st.letterOpen);
    const boatLocked = st.scene === 'island' && st.islandPhase === 'boat';
    const hugLocked = st.coupleAction === 'hug';
    const canMove =
      st.started &&
      !modalOpen &&
      !st.storyPlaying &&
      !boatLocked &&
      !hugLocked &&
      mag > 0.08 &&
      st.scene !== 'countdown';

    let isWalking = false;
    if (canMove) {
      isWalking = true;
      const nx = ix / Math.max(mag, 1);
      const ny = iy / Math.max(mag, 1);
      const speed = 2.65;
      const [minX, maxX, minZ, maxZ] = SCENE_BOUNDS[st.scene] || [-3, 3, -3, 3];
      let nextX = THREE.MathUtils.clamp(posRef.current.x + nx * speed * dt, minX, maxX);
      let nextZ = THREE.MathUtils.clamp(posRef.current.z + ny * speed * dt, minZ, maxZ);

      if (st.scene === 'room2027') {
        const obstacles = [
          { x: 0, z: -0.55, r: 1.28 },
          { x: -2.1, z: 0.7, r: 0.78 },
        ];
        for (const o of obstacles) {
          const dx = nextX - o.x;
          const dz = nextZ - o.z;
          const d = Math.hypot(dx, dz);
          if (d < o.r && d > 0.0001) {
            nextX = o.x + (dx / d) * o.r;
            nextZ = o.z + (dz / d) * o.r;
          }
        }
      }

      posRef.current.x = THREE.MathUtils.clamp(nextX, minX, maxX);
      posRef.current.z = THREE.MathUtils.clamp(nextZ, minZ, maxZ);

      const targetYaw = Math.atan2(nx, ny);
      let diff = targetYaw - yawRef.current;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      yawRef.current += diff * Math.min(1, dt * 8);

      st.setCoupleTransform([posRef.current.x, posRef.current.y, posRef.current.z], yawRef.current);
      if (st.coupleAction !== 'walk') {
        st.setCoupleAction('walk', 0);
      }
    } else if (st.coupleAction === 'walk' && !canMove && !boatLocked && !st.storyPlaying) {
      st.setCoupleAction('idle', 0);
    }

    if (rootRef.current) {
      rootRef.current.position.lerp(
        new THREE.Vector3(st.couplePos[0], st.couplePos[1], st.couplePos[2]),
        isWalking ? 0.7 : boatLocked ? 0.55 : 0.14
      );
      let dYaw = (st.storyPlaying ? st.coupleYaw : yawRef.current) - rootRef.current.rotation.y;
      while (dYaw > Math.PI) dYaw -= Math.PI * 2;
      while (dYaw < -Math.PI) dYaw += Math.PI * 2;
      rootRef.current.rotation.y += dYaw * Math.min(1, dt * 7);
    }

    const action = isWalking ? 'walk' : st.coupleAction;
    if (!shamRef.current || !khushiRef.current) return;

    // Default idle/holding-hands targets
    let sx = -0.36, kx = 0.36, sy = 0, ky = 0;
    let sz = 0, kz = 0;
    let sRotY = 0, kRotY = 0;
    let sTiltX = 0, kTiltX = 0;
    let sHeadZ = 0, kHeadZ = 0, sHeadX = 0, kHeadX = 0, sHeadOffX = 0, kHeadOffX = 0;
    let legSwing = 0;
    let sLArmX = 0, sLArmZ = -0.1, sLElbowX = -0.1, sLElbowZ = 0;
    let sRArmX = 0, sRArmZ = 0.58, sRElbowX = -0.1, sRElbowZ = -0.15;
    let kLArmX = 0, kLArmZ = -0.58, kLElbowX = -0.1, kLElbowZ = 0.15;
    let kRArmX = 0, kRArmZ = 0.1, kRElbowX = -0.1, kRElbowZ = 0;
    let eyesClosed = false;

    if (action === 'sit') {
      sy = -0.16;
      ky = -0.16;
      sx = -0.28;
      kx = 0.28;
      sHeadZ = -0.08;
      kHeadZ = 0.08;
      sRArmZ = 0.45;
      kLArmZ = -0.45;
      legSwing = -1.15; // seated forward
    } else if (action === 'walk') {
      const w = t * 9;
      legSwing = Math.sin(w) * 0.5;
      sy = Math.abs(Math.sin(w)) * 0.055;
      ky = Math.abs(Math.cos(w)) * 0.055;
      sLArmX = -legSwing * 0.48;
      kRArmX = legSwing * 0.48;
    } else if (action === 'hug') {
      // Smooth 5-second natural embrace: 1s ease in -> 3s hold with sway -> 1s ease out
      const hugAge = st.hugStartedAt > 0 ? (performance.now() - st.hugStartedAt) / 1000 : 1.5;
      const eIn = smoothstep(0, 1.0, hugAge);
      const eOut = 1 - smoothstep(4.0, 5.0, hugAge);
      const e = Math.min(eIn, eOut);
      const sway = Math.sin(t * 2.2) * 0.04 * e;

      eyesClosed = e > 0.35;

      // Turn face-to-face & step warmly close without torso clipping
      sx = THREE.MathUtils.lerp(-0.36, -0.255, e);
      kx = THREE.MathUtils.lerp(0.36, 0.255, e);
      sz = sway * 0.3;
      kz = sway * 0.3;
      sRotY = THREE.MathUtils.lerp(0, Math.PI * 0.5, e);
      kRotY = THREE.MathUtils.lerp(0, -Math.PI * 0.5, e);

      // Gentle loving lean in
      sTiltX = 0.08 * e;
      kTiltX = 0.08 * e;

      // Heads tilt to opposite sides and tuck slightly past cheeks so NO clipping of noses/hat/tiara!
      sHeadZ = 0.23 * e + sway * 0.5;
      kHeadZ = -0.23 * e - sway * 0.5;
      sHeadX = 0.08 * e;
      kHeadX = 0.06 * e;
      sHeadOffX = 0.055 * e;
      kHeadOffX = -0.055 * e;

      // Arms swing OUTWARD past the partner's body, then ELBOWS bend INWARD around back & waist!
      sLArmX = THREE.MathUtils.lerp(0, -1.18, e);
      sLArmZ = THREE.MathUtils.lerp(-0.1, -0.44, e);
      sLElbowX = THREE.MathUtils.lerp(-0.1, -0.25, e);
      sLElbowZ = THREE.MathUtils.lerp(0, 1.28, e); // wraps around Khushi's upper back

      sRArmX = THREE.MathUtils.lerp(0, -1.04, e);
      sRArmZ = THREE.MathUtils.lerp(0.58, 0.42, e);
      sRElbowX = THREE.MathUtils.lerp(-0.1, -0.22, e);
      sRElbowZ = THREE.MathUtils.lerp(-0.15, -1.22, e); // wraps around Khushi's waist

      kLArmX = THREE.MathUtils.lerp(0, -1.08, e);
      kLArmZ = THREE.MathUtils.lerp(-0.58, -0.42, e);
      kLElbowX = THREE.MathUtils.lerp(-0.1, -0.2, e);
      kLElbowZ = THREE.MathUtils.lerp(0.15, 1.24, e); // wraps around Sham's waist

      kRArmX = THREE.MathUtils.lerp(0, -1.16, e);
      kRArmZ = THREE.MathUtils.lerp(0.1, 0.42, e);
      kRElbowX = THREE.MathUtils.lerp(-0.1, -0.22, e);
      kRElbowZ = THREE.MathUtils.lerp(0, -1.26, e); // wraps around Sham's shoulders

      sy = ky = Math.sin(t * 2.5) * 0.015 * e;
    } else if (action === 'kiss') {
      sx = -0.23;
      kx = 0.23;
      sRotY = 1.18;
      kRotY = -1.18;
      sHeadX = 0.14;
      kHeadX = 0.1;
      eyesClosed = true;
      sy = ky = Math.abs(Math.sin(t * 3.2)) * 0.02;
      sRArmZ = 0.65;
      kLArmZ = -0.65;
    } else if (action === 'dance') {
      const d = t * 6.5;
      sy = Math.abs(Math.sin(d)) * 0.12;
      ky = Math.abs(Math.sin(d + 0.35)) * 0.12;
      sx = -0.34 + Math.sin(d * 0.5) * 0.06;
      kx = 0.34 + Math.sin(d * 0.5) * 0.06;
      sRotY = Math.sin(d * 0.5) * 0.32;
      kRotY = -Math.sin(d * 0.5) * 0.32;
      sLArmZ = -2.1 + Math.sin(d) * 0.25;
      kRArmZ = 2.1 - Math.sin(d) * 0.25;
      legSwing = Math.sin(d) * 0.3;
    } else if (action === 'lookUp') {
      sx = -0.27;
      kx = 0.27;
      sRotY = 0.12;
      kRotY = -0.12;
      sHeadX = -0.42;
      kHeadX = -0.42;
      sHeadZ = -0.08;
      kHeadZ = 0.08;
      sRArmZ = 0.66;
      kLArmZ = -0.66;
      sy = Math.sin(t * 2.0) * 0.015;
      ky = Math.sin(t * 2.0 + 0.4) * 0.015;
    } else if (action === 'blow') {
      sRotY = 0;
      kRotY = 0;
      sHeadX = 0.22;
      kHeadX = 0.22;
      // Joined hands forward holding knife over the cake
      sRArmX = -0.92;
      sRArmZ = 0.25;
      kLArmX = -0.92;
      kLArmZ = -0.25;
    } else if (action === 'feed') {
      // Turn slightly toward each other; Sham brings cake bite to Khushi's mouth; she opens & smiles!
      sx = -0.3;
      kx = 0.3;
      sRotY = 0.58;
      kRotY = -0.58;
      sRArmX = -1.25;
      sRArmZ = 0.22;
      sRElbowX = -0.4;
      kHeadZ = 0.08;
      mouthOpenRef.current = Math.sin(t * 4.5) > -0.1;
      ky = Math.abs(Math.sin(t * 6)) * 0.04;
    } else if (action === 'cream') {
      kHeadZ = Math.sin(t * 14) * 0.12;
      sHeadZ = -0.08;
      sy = Math.abs(Math.sin(t * 8)) * 0.05;
      kRArmX = -0.95;
      kRArmZ = 0.3;
      mouthOpenRef.current = false;
      yawRef.current = THREE.MathUtils.lerp(yawRef.current, 0.0, Math.min(1, dt * 6));
    } else {
      sy = Math.sin(t * 2.1) * 0.02;
      ky = Math.sin(t * 2.1 + 0.8) * 0.02;
      sHeadZ = Math.sin(t * 1.1) * 0.035;
      kHeadZ = -Math.sin(t * 1.1 + 0.5) * 0.035;
      if (sparklerActive) {
        sLArmX = -0.95 + Math.sin(t * 3.5) * 0.08;
        sLArmZ = -0.35 + Math.cos(t * 2.7) * 0.12;
      }
    }

    eyesClosedRef.current = eyesClosed;
    if (action !== 'feed') {
      mouthOpenRef.current = false;
    }

    const L = Math.min(1, dt * (action === 'hug' ? 10 : 8));
    shamRef.current.position.x = THREE.MathUtils.lerp(shamRef.current.position.x, sx, L);
    shamRef.current.position.y = THREE.MathUtils.lerp(shamRef.current.position.y, sy, L);
    shamRef.current.position.z = THREE.MathUtils.lerp(shamRef.current.position.z, sz, L);
    shamRef.current.rotation.y = THREE.MathUtils.lerp(shamRef.current.rotation.y, sRotY, L);
    shamRef.current.rotation.x = THREE.MathUtils.lerp(shamRef.current.rotation.x, sTiltX, L);

    khushiRef.current.position.x = THREE.MathUtils.lerp(khushiRef.current.position.x, kx, L);
    khushiRef.current.position.y = THREE.MathUtils.lerp(khushiRef.current.position.y, ky, L);
    khushiRef.current.position.z = THREE.MathUtils.lerp(khushiRef.current.position.z, kz, L);
    khushiRef.current.rotation.y = THREE.MathUtils.lerp(khushiRef.current.rotation.y, kRotY, L);
    khushiRef.current.rotation.x = THREE.MathUtils.lerp(khushiRef.current.rotation.x, kTiltX, L);

    if (sHead.current) {
      sHead.current.position.x = THREE.MathUtils.lerp(sHead.current.position.x, sHeadOffX, L);
      sHead.current.rotation.z = THREE.MathUtils.lerp(sHead.current.rotation.z, sHeadZ, L);
      sHead.current.rotation.x = THREE.MathUtils.lerp(sHead.current.rotation.x, sHeadX, L);
    }
    if (kHead.current) {
      kHead.current.position.x = THREE.MathUtils.lerp(kHead.current.position.x, kHeadOffX, L);
      kHead.current.rotation.z = THREE.MathUtils.lerp(kHead.current.rotation.z, kHeadZ, L);
      kHead.current.rotation.x = THREE.MathUtils.lerp(kHead.current.rotation.x, kHeadX, L);
    }

    if (sLLeg.current) sLLeg.current.rotation.x = THREE.MathUtils.lerp(sLLeg.current.rotation.x, action === 'sit' ? legSwing : legSwing, L);
    if (sRLeg.current) sRLeg.current.rotation.x = THREE.MathUtils.lerp(sRLeg.current.rotation.x, action === 'sit' ? legSwing : -legSwing, L);
    if (kLLeg.current) kLLeg.current.rotation.x = THREE.MathUtils.lerp(kLLeg.current.rotation.x, action === 'sit' ? legSwing : -legSwing, L);
    if (kRLeg.current) kRLeg.current.rotation.x = THREE.MathUtils.lerp(kRLeg.current.rotation.x, action === 'sit' ? legSwing : legSwing, L);

    if (sLArm.current) {
      sLArm.current.rotation.x = THREE.MathUtils.lerp(sLArm.current.rotation.x, sLArmX, L);
      sLArm.current.rotation.z = THREE.MathUtils.lerp(sLArm.current.rotation.z, sLArmZ, L);
    }
    if (sLElbow.current) {
      sLElbow.current.rotation.x = THREE.MathUtils.lerp(sLElbow.current.rotation.x, sLElbowX, L);
      sLElbow.current.rotation.z = THREE.MathUtils.lerp(sLElbow.current.rotation.z, sLElbowZ, L);
    }
    if (sRArm.current) {
      sRArm.current.rotation.x = THREE.MathUtils.lerp(sRArm.current.rotation.x, sRArmX, L);
      sRArm.current.rotation.z = THREE.MathUtils.lerp(sRArm.current.rotation.z, sRArmZ, L);
    }
    if (sRElbow.current) {
      sRElbow.current.rotation.x = THREE.MathUtils.lerp(sRElbow.current.rotation.x, sRElbowX, L);
      sRElbow.current.rotation.z = THREE.MathUtils.lerp(sRElbow.current.rotation.z, sRElbowZ, L);
    }
    if (kLArm.current) {
      kLArm.current.rotation.x = THREE.MathUtils.lerp(kLArm.current.rotation.x, kLArmX, L);
      kLArm.current.rotation.z = THREE.MathUtils.lerp(kLArm.current.rotation.z, kLArmZ, L);
    }
    if (kLElbow.current) {
      kLElbow.current.rotation.x = THREE.MathUtils.lerp(kLElbow.current.rotation.x, kLElbowX, L);
      kLElbow.current.rotation.z = THREE.MathUtils.lerp(kLElbow.current.rotation.z, kLElbowZ, L);
    }
    if (kRArm.current) {
      kRArm.current.rotation.x = THREE.MathUtils.lerp(kRArm.current.rotation.x, kRArmX, L);
      kRArm.current.rotation.z = THREE.MathUtils.lerp(kRArm.current.rotation.z, kRArmZ, L);
    }
    if (kRElbow.current) {
      kRElbow.current.rotation.x = THREE.MathUtils.lerp(kRElbow.current.rotation.x, kRElbowX, L);
      kRElbow.current.rotation.z = THREE.MathUtils.lerp(kRElbow.current.rotation.z, kRElbowZ, L);
    }
  });

  return (
    <group ref={rootRef} position={[0, 0.25, 16.5]} rotation={[0, Math.PI, 0]}>
      <ShamCharacter
        groupRef={shamRef}
        sLArm={sLArm}
        sRArm={sRArm}
        sLElbow={sLElbow}
        sRElbow={sRElbow}
        sLLeg={sLLeg}
        sRLeg={sRLeg}
        sHead={sHead}
        eyesClosedRef={eyesClosedRef}
        sparklerActive={sparklerActive}
      />
      <KhushiCharacter
        groupRef={khushiRef}
        kLArm={kLArm}
        kRArm={kRArm}
        kLElbow={kLElbow}
        kRElbow={kRElbow}
        kLLeg={kLLeg}
        kRLeg={kRLeg}
        kHead={kHead}
        eyesClosedRef={eyesClosedRef}
        mouthOpenRef={mouthOpenRef}
        creamOnNose={creamOnNose}
      />
    </group>
  );
}
