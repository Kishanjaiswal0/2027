import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Environment, Lightformer } from '@react-three/drei';
import * as THREE from 'three';
import { CONFIG } from '../config';
import { useAppStore } from '../store';
import { cueMusicTo } from '../utils/audio';
import {
  createGlowTexture,
  createRooftopRoughnessTexture,
  createRooftopTileTexture,
  createSmokeTexture,
  createSolidMessageTexture,
  sampleFireworkTextPoints,
} from '../utils/textures';
import { StarField } from '../components/Particles';

// City skyline with PBR facades & instanced glowing windows
function CitySkyline() {
  const winRef = useRef();
  const buildings = useMemo(() => {
    const arr = [];
    for (let i = 0; i < 24; i++) {
      const x = -20 + i * 1.72 + (Math.random() - 0.5) * 0.3;
      const w = 1.2 + Math.random() * 0.9;
      const h = 3.2 + Math.random() * 7.2;
      const d = 1.5 + Math.random() * 1.1;
      const z = -14.5 - Math.random() * 5.8;
      arr.push({ x, w, h, d, z });
    }
    return arr;
  }, []);

  const windows = useMemo(() => {
    const arr = [];
    const colors = ['#ffd88a', '#ffeec2', '#b8d7ff', '#ffbfa0', '#96f0c8'];
    buildings.forEach((b, bi) => {
      const rows = Math.floor(b.h / 0.65);
      const cols = Math.max(2, Math.floor(b.w / 0.38));
      for (let r = 1; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          if (Math.random() < 0.42) continue;
          arr.push({
            x: b.x - b.w * 0.35 + (c / Math.max(1, cols - 1)) * (b.w * 0.7),
            y: -1.8 + r * 0.56,
            z: b.z + b.d / 2 + 0.02,
            color: colors[(bi + r + c) % colors.length],
          });
        }
      }
    });
    return arr;
  }, [buildings]);

  useEffect(() => {
    if (!winRef.current) return;
    const dummy = new THREE.Object3D();
    const col = new THREE.Color();
    windows.forEach((w, i) => {
      dummy.position.set(w.x, w.y, w.z);
      dummy.scale.set(0.14, 0.2, 1);
      dummy.updateMatrix();
      winRef.current.setMatrixAt(i, dummy.matrix);
      col.set(w.color);
      winRef.current.setColorAt(i, col);
    });
    winRef.current.instanceMatrix.needsUpdate = true;
    if (winRef.current.instanceColor) winRef.current.instanceColor.needsUpdate = true;
  }, [windows]);

  return (
    <group>
      {buildings.map((b, i) => (
        <mesh key={i} position={[b.x, b.h / 2 - 2.0, b.z]}>
          <boxGeometry args={[b.w, b.h, b.d]} />
          <meshStandardMaterial
            color={i % 2 === 0 ? '#0d1830' : '#122140'}
            roughness={0.78}
            metalness={0.28}
          />
        </mesh>
      ))}
      <instancedMesh ref={winRef} args={[null, null, windows.length]}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>
    </group>
  );
}

// Realistic 20-second fireworks show — NO heart shapes!
// Shell types: peony | chrysanthemum | willow | crackle
// Colours: gold, pink, blue, green, violet
// Finale: golden sparks gather cleanly to spell "I love / you / bachcha" (6s hold) + songCue crossfade!
function RealisticFireworks({ trigger, bounceLightA, bounceLightB, flashLight }) {
  const qualityTier = useAppStore((s) => s.qualityTier);
  const sparkCount = qualityTier === 'high' ? 540 : qualityTier === 'medium' ? 390 : 250;
  const trailPerSpark = qualityTier === 'high' ? 2 : 1; // fading spark trails
  const totalTrailInstances = sparkCount * trailPerSpark;
  const rocketTrailCount = 72;
  const smokeCount = qualityTier === 'high' ? 14 : qualityTier === 'medium' ? 9 : 4;

  const sparkRef = useRef();
  const sparkTrailRef = useRef();
  const rocketTrailRef = useRef();
  const smokeRefs = useRef([]);
  const solidTextRef = useRef();
  const elapsedRef = useRef(0);
  const songCuedRef = useRef(false);
  const finaleFiredRef = useRef({ hug: false, kiss: false });

  const smokeTex = useMemo(() => createSmokeTexture(), []);
  const solidTextTex = useMemo(
    () =>
      createSolidMessageTexture(
        CONFIG.copy.fireworksSolidLine1 || 'I love you',
        CONFIG.copy.fireworksSolidLine2 || 'bachcha'
      ),
    []
  );
  useEffect(() => {
    return () => {
      smokeTex.dispose();
      solidTextTex.dispose();
    };
  }, [smokeTex, solidTextTex]);

  const dummy = useMemo(() => new THREE.Object3D(), []);
  const col = useMemo(() => new THREE.Color(), []);

  // Crisp 3-line golden text points: "I love / you / bachcha"
  const textPoints = useMemo(
    () => sampleFireworkTextPoints(CONFIG.copy.fireworksTextLines, sparkCount),
    [sparkCount]
  );

  // Staggered realistic round shells + grand finale barrage!
  const shells = useMemo(
    () => [
      // One-by-one rising shells with realistic variety
      { x: -2.4, y: 7.1, z: -11.4, launch: 0.2, explode: 1.35, type: 'peony', color: '#ffd66b', color2: '#fff2be', drag: 1.35, grav: 1.15, speed: 3.6, wobble: 0.22 },
      { x: 2.3, y: 7.8, z: -11.8, launch: 1.7, explode: 2.85, type: 'chrysanthemum', color: '#ff6ba8', color2: '#ffd0e4', drag: 1.15, grav: 1.0, speed: 4.1, wobble: 0.26 },
      { x: -0.2, y: 8.6, z: -11.2, launch: 3.2, explode: 4.4, type: 'willow', color: '#ffcf63', color2: '#ffab40', drag: 0.95, grav: 1.85, speed: 3.4, wobble: 0.18 },
      { x: -3.2, y: 6.9, z: -12.2, launch: 4.7, explode: 5.85, type: 'peony', color: '#58c4ff', color2: '#c9edff', drag: 1.4, grav: 1.1, speed: 3.7, wobble: 0.2 },
      { x: 2.8, y: 7.4, z: -12.0, launch: 6.0, explode: 7.1, type: 'crackle', color: '#54f0a8', color2: '#fff7c2', drag: 1.35, grav: 1.2, speed: 3.8, wobble: 0.25 },
      { x: 0.4, y: 8.2, z: -11.5, launch: 7.2, explode: 8.3, type: 'chrysanthemum', color: '#b478ff', color2: '#f0dcff', drag: 1.18, grav: 1.05, speed: 4.0, wobble: 0.2 },

      // Grand Finale barrage (many round bursts at once!)
      { x: -3.4, y: 7.6, z: -11.8, launch: 8.6, explode: 9.6, type: 'peony', color: '#ff6ba8', color2: '#ffd66b', drag: 1.3, grav: 1.2, speed: 3.7, wobble: 0.24 },
      { x: 3.4, y: 7.5, z: -11.6, launch: 8.75, explode: 9.75, type: 'peony', color: '#58c4ff', color2: '#b478ff', drag: 1.3, grav: 1.2, speed: 3.8, wobble: 0.22 },
      { x: -1.4, y: 8.8, z: -11.2, launch: 8.95, explode: 9.95, type: 'willow', color: '#ffcf63', color2: '#fff0bd', drag: 0.92, grav: 1.75, speed: 3.5, wobble: 0.16 },
      { x: 1.5, y: 8.5, z: -11.4, launch: 9.1, explode: 10.1, type: 'crackle', color: '#54f0a8', color2: '#ffe99d', drag: 1.25, grav: 1.25, speed: 3.8, wobble: 0.2 },
      { x: 0.0, y: 7.2, z: -10.8, launch: 9.3, explode: 10.3, type: 'chrysanthemum', color: '#b478ff', color2: '#ff70aa', drag: 1.1, grav: 1.1, speed: 4.3, wobble: 0.15 },
    ],
    []
  );

  // Assign each instanced spark to a shell with physical velocity + target text coordinate
  const sparkData = useMemo(() => {
    const arr = [];
    for (let i = 0; i < sparkCount; i++) {
      const si = i % shells.length;
      const sh = shells[si];
      const localIdx = Math.floor(i / shells.length);
      const localTotal = Math.ceil(sparkCount / shells.length);

      // Fibonacci sphere distribution for authentic round firework shells
      const phi = Math.acos(1 - (2 * (localIdx + 0.5)) / localTotal);
      const theta = Math.PI * (1 + Math.sqrt(5)) * localIdx;
      const jitter = 0.78 + (Math.sin(i * 19.3) * 0.22 + 0.1);
      const sp = sh.speed * jitter;

      const vx = Math.sin(phi) * Math.cos(theta) * sp;
      const vy = Math.sin(phi) * Math.sin(theta) * sp;
      const vz = Math.cos(phi) * sp * 0.48;

      const tp = textPoints[i % textPoints.length];
      arr.push({
        si,
        vx,
        vy,
        vz,
        color: i % 3 === 0 ? sh.color2 : sh.color,
        drag: sh.drag,
        grav: sh.grav,
        type: sh.type,
        crackleSeed: (i * 1.73) % 1,
        tx: tp.x,
        ty: 7.45 + tp.y,
        tz: -10.6 + tp.z,
        // Pure gleaming golden sparks for "I love / you / bachcha"
        textColor: i % 4 === 0 ? '#fff2be' : i % 2 === 0 ? '#ffd566' : '#ffbd4a',
        driftX: Math.sin(i * 4.7) * 1.4,
        driftY: 1.6 + Math.abs(Math.cos(i * 3.1)) * 2.1,
        phase: i * 0.87,
      });
    }
    return arr;
  }, [sparkCount, shells, textPoints]);

  useEffect(() => {
    elapsedRef.current = 0;
    songCuedRef.current = false;
    finaleFiredRef.current = { hug: false, kiss: false };
  }, [trigger]);

  // Helper: analytical air-drag + gravity spark position at local age `a`
  const evalSparkPos = (sh, p, a) => {
    const k = (1 - Math.exp(-p.drag * a)) / p.drag;
    return [
      sh.x + p.vx * k,
      sh.y + p.vy * k - 0.5 * p.grav * a * a * (p.type === 'willow' ? 0.85 : 0.7),
      sh.z + p.vz * k,
    ];
  };

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    elapsedRef.current += dt;
    const t = elapsedRef.current;

    const regroupStart = 12.1;
    const textFormed = 13.7;
    const holdEnd = 19.7; // full 6 seconds sharp & readable!
    const driftEnd = 23.0;

    // Trigger songCue = 41s right as the golden sparks finish forming "I love you bachcha"
    if (t >= textFormed - 0.35 && !songCuedRef.current) {
      songCuedRef.current = true;
      cueMusicTo(CONFIG.media.songCue, useAppStore.getState().musicPlaying);
    }

    // Short flash + GI-like bounce lights illuminating roof & characters
    let aInt = 0, bInt = 0, flashInt = 0;
    let aCol = '#ffd66b', bCol = '#ff6ba8', flashCol = '#fff6e0';
    for (let i = 0; i < shells.length; i++) {
      const sh = shells[i];
      if (t >= sh.explode && t <= sh.explode + 0.32) {
        const f = 1 - (t - sh.explode) / 0.32;
        if (f * 8.5 > flashInt) {
          flashInt = f * 8.5;
          flashCol = sh.color2;
        }
      }
      if (t >= sh.explode && t <= sh.explode + 2.3) {
        const k = 1 - (t - sh.explode) / 2.3;
        if (i % 2 === 0 && k * 6.0 > aInt) {
          aInt = k * 6.0;
          aCol = sh.color;
        } else if (k * 5.2 > bInt) {
          bInt = k * 5.2;
          bCol = sh.color;
        }
      }
    }
    if (t >= regroupStart && t <= holdEnd) {
      aInt = Math.max(aInt, 2.5 + Math.sin(t * 3) * 0.5);
      bInt = Math.max(bInt, 2.1 + Math.cos(t * 2.8) * 0.4);
      aCol = '#ffd466';
      bCol = '#ffeaad';
    }
    if (flashLight.current) {
      flashLight.current.intensity = THREE.MathUtils.lerp(flashLight.current.intensity, flashInt, 0.35);
      flashLight.current.color.set(flashCol);
    }
    if (bounceLightA.current) {
      bounceLightA.current.intensity = THREE.MathUtils.lerp(bounceLightA.current.intensity, aInt, 0.2);
      bounceLightA.current.color.set(aCol);
    }
    if (bounceLightB.current) {
      bounceLightB.current.intensity = THREE.MathUtils.lerp(bounceLightB.current.intensity, bInt, 0.2);
      bounceLightB.current.color.set(bCol);
    }

    // 1. Rising rocket trails with slight natural wobble
    if (rocketTrailRef.current) {
      let ti = 0;
      for (let si = 0; si < shells.length; si++) {
        const sh = shells[si];
        if (t >= sh.launch && t < sh.explode) {
          const p = (t - sh.launch) / (sh.explode - sh.launch);
          const segs = 6;
          for (let s = 0; s < segs && ti < rocketTrailCount; s++) {
            const pLag = Math.max(0, p - s * 0.032);
            const curY = THREE.MathUtils.lerp(-0.8, sh.y, 1 - Math.pow(1 - pLag, 1.45));
            const wob = Math.sin(pLag * 14 + si * 2.1) * sh.wobble * (1 - pLag * 0.3);
            dummy.position.set(sh.x + wob, curY, sh.z);
            dummy.scale.setScalar(Math.max(0.01, (1 - s / segs) * 0.13));
            dummy.updateMatrix();
            rocketTrailRef.current.setMatrixAt(ti, dummy.matrix);
            col.set(s === 0 ? '#fff9e6' : '#ffb86c');
            rocketTrailRef.current.setColorAt(ti, col);
            ti++;
          }
        }
      }
      while (ti < rocketTrailCount) {
        dummy.scale.setScalar(0);
        dummy.updateMatrix();
        rocketTrailRef.current.setMatrixAt(ti, dummy.matrix);
        ti++;
      }
      rocketTrailRef.current.instanceMatrix.needsUpdate = true;
      if (rocketTrailRef.current.instanceColor) rocketTrailRef.current.instanceColor.needsUpdate = true;
    }

    // 2. Burst sparks + fading trails + golden "I love / you / bachcha" formation
    if (sparkRef.current && sparkTrailRef.current) {
      let trailIdx = 0;
      for (let i = 0; i < sparkCount; i++) {
        const p = sparkData[i];
        const sh = shells[p.si];

        let x = sh.x, y = sh.y, z = sh.z, s = 0, c = p.color;

        if (t < regroupStart) {
          if (t >= sh.explode) {
            const age = t - sh.explode;
            const maxAge = p.type === 'willow' ? 2.9 : 2.25;
            if (age <= maxAge) {
              const life = age / maxAge;
              [x, y, z] = evalSparkPos(sh, p, age);
              // Realistic twinkle & crackle flashes
              const baseTwinkle = 0.72 + Math.sin(t * 20 + p.phase) * 0.3;
              const cracklePop =
                p.type === 'crackle' && life > 0.45 && Math.sin(t * 44 + p.crackleSeed * 20) > 0.65
                  ? 1.65
                  : 1.0;
              s = Math.max(0.008, (1 - life * 0.65) * 0.145 * baseTwinkle * cracklePop);

              // Trail segments behind the moving spark
              for (let tr = 1; tr <= trailPerSpark; tr++) {
                const lagAge = Math.max(0, age - tr * 0.095);
                const [tx, ty, tz] = evalSparkPos(sh, p, lagAge);
                dummy.position.set(tx, ty, tz);
                dummy.scale.setScalar(s * (0.72 - tr * 0.2));
                dummy.updateMatrix();
                sparkTrailRef.current.setMatrixAt(trailIdx, dummy.matrix);
                col.set(p.color).multiplyScalar(0.65);
                sparkTrailRef.current.setColorAt(trailIdx, col);
                trailIdx++;
              }
            } else {
              for (let tr = 0; tr < trailPerSpark; tr++) {
                dummy.scale.setScalar(0);
                dummy.updateMatrix();
                sparkTrailRef.current.setMatrixAt(trailIdx++, dummy.matrix);
              }
            }
          } else {
            for (let tr = 0; tr < trailPerSpark; tr++) {
              dummy.scale.setScalar(0);
              dummy.updateMatrix();
              sparkTrailRef.current.setMatrixAt(trailIdx++, dummy.matrix);
            }
          }
        } else if (t < textFormed) {
          // Smooth golden gathering flight into "I love / you / bachcha"
          const u = (t - regroupStart) / (textFormed - regroupStart);
          const e = 1 - Math.pow(1 - u, 3);
          const [fx, fy, fz] = evalSparkPos(sh, p, 1.4);
          x = THREE.MathUtils.lerp(fx, p.tx, e);
          y = THREE.MathUtils.lerp(fy, p.ty, e);
          z = THREE.MathUtils.lerp(fz, p.tz, e);
          s = 0.105 + Math.sin(u * Math.PI) * 0.04;
          c = u > 0.3 ? p.textColor : p.color;
          for (let tr = 0; tr < trailPerSpark; tr++) {
            dummy.scale.setScalar(0);
            dummy.updateMatrix();
            sparkTrailRef.current.setMatrixAt(trailIdx++, dummy.matrix);
          }
        } else if (t < holdEnd) {
          // Dim background sparks softly so the crisp solid serif message stands out clearly!
          const shim = 0.72 + Math.sin(t * 7.5 + p.phase) * 0.2;
          x = p.tx + Math.sin(t * 1.4 + p.phase) * 0.02;
          y = p.ty + Math.cos(t * 1.1 + p.phase) * 0.02;
          z = p.tz - 0.6;
          s = 0.07 * shim;
          c = p.textColor;
          for (let tr = 0; tr < trailPerSpark; tr++) {
            dummy.scale.setScalar(0);
            dummy.updateMatrix();
            sparkTrailRef.current.setMatrixAt(trailIdx++, dummy.matrix);
          }
        } else if (t < driftEnd) {
          // Softly drift away upward
          const d = (t - holdEnd) / (driftEnd - holdEnd);
          const ease = d * d;
          x = p.tx + p.driftX * ease;
          y = p.ty + p.driftY * ease;
          z = p.tz;
          s = Math.max(0.001, (1 - d) * 0.108);
          c = p.textColor;
          for (let tr = 0; tr < trailPerSpark; tr++) {
            dummy.scale.setScalar(0);
            dummy.updateMatrix();
            sparkTrailRef.current.setMatrixAt(trailIdx++, dummy.matrix);
          }
        } else {
          for (let tr = 0; tr < trailPerSpark; tr++) {
            dummy.scale.setScalar(0);
            dummy.updateMatrix();
            sparkTrailRef.current.setMatrixAt(trailIdx++, dummy.matrix);
          }
        }

        dummy.position.set(x, y, z);
        dummy.scale.setScalar(s);
        dummy.updateMatrix();
        sparkRef.current.setMatrixAt(i, dummy.matrix);
        col.set(c);
        sparkRef.current.setColorAt(i, col);
      }

      sparkRef.current.instanceMatrix.needsUpdate = true;
      if (sparkRef.current.instanceColor) sparkRef.current.instanceColor.needsUpdate = true;
      sparkTrailRef.current.instanceMatrix.needsUpdate = true;
      if (sparkTrailRef.current.instanceColor) sparkTrailRef.current.instanceColor.needsUpdate = true;
    }

    // 3. Soft billowing glowing smoke billboards
    for (let si = 0; si < smokeCount; si++) {
      const sprite = smokeRefs.current[si];
      if (!sprite) continue;
      const sh = shells[si % shells.length];
      if (t >= sh.explode && t < sh.explode + 5.5) {
        const age = t - sh.explode;
        const p = age / 5.5;
        sprite.position.set(sh.x + (si % 2 ? 0.6 : -0.6) * p, sh.y + p * 1.4, sh.z - 0.8);
        const sc = 3.0 + p * 3.8;
        sprite.scale.set(sc, sc, 1);
        sprite.material.color.set(sh.color);
        sprite.material.opacity = Math.sin(p * Math.PI) * 0.24;
      } else {
        sprite.material.opacity = 0;
      }
    }

    // 4. Crisp solid serif message ("I love you / bachcha") fading in after sparks gather, held 6s!
    if (solidTextRef.current) {
      let op = 0;
      if (t >= textFormed - 0.35 && t < textFormed + 0.55) {
        op = THREE.MathUtils.clamp((t - (textFormed - 0.35)) / 0.9, 0, 1);
      } else if (t >= textFormed + 0.55 && t < holdEnd) {
        op = 1;
      } else if (t >= holdEnd && t < holdEnd + 1.4) {
        op = THREE.MathUtils.clamp(1 - (t - holdEnd) / 1.4, 0, 1);
      }
      solidTextRef.current.material.opacity = op;
      solidTextRef.current.visible = op > 0.01;
      const gentle = 1 + Math.sin(t * 2.1) * 0.018;
      solidTextRef.current.scale.set(5.8 * gentle, 2.38 * gentle, 1);
    }

    // Final scene romantic hug & kiss ending (NO heart fireworks, NO heart bursts on sky!)
    const st = useAppStore.getState();
    if (st.fireworksFinaleMode && !st.showBackFromFireworks) {
      if (t > 16.5 && !finaleFiredRef.current.hug) {
        finaleFiredRef.current.hug = true;
        st.triggerHug();
      }
      if (t > 21.8 && !finaleFiredRef.current.kiss) {
        finaleFiredRef.current.kiss = true;
        st.setCoupleAction('kiss', 4000);
        st.setFinalBanner(true);
      }
    }
  });

  return (
    <group>
      <instancedMesh ref={rocketTrailRef} args={[null, null, rocketTrailCount]} frustumCulled={false}>
        <sphereGeometry args={[1, 6, 6]} />
        <meshBasicMaterial toneMapped={false} blending={THREE.AdditiveBlending} transparent opacity={0.95} depthWrite={false} />
      </instancedMesh>

      <instancedMesh ref={sparkTrailRef} args={[null, null, totalTrailInstances]} frustumCulled={false}>
        <sphereGeometry args={[1, 5, 5]} />
        <meshBasicMaterial toneMapped={false} blending={THREE.AdditiveBlending} transparent opacity={0.55} depthWrite={false} />
      </instancedMesh>

      <instancedMesh ref={sparkRef} args={[null, null, sparkCount]} frustumCulled={false}>
        <sphereGeometry args={[1, 6, 6]} />
        <meshBasicMaterial toneMapped={false} blending={THREE.AdditiveBlending} transparent opacity={0.98} depthWrite={false} />
      </instancedMesh>

      {Array.from({ length: smokeCount }, (_, i) => (
        <sprite
          key={i}
          ref={(el) => (smokeRefs.current[i] = el)}
          position={[0, 7, -12]}
          scale={[3, 3, 1]}
        >
          <spriteMaterial
            map={smokeTex}
            transparent
            opacity={0}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </sprite>
      ))}
      {/* Crisp solid cream-gold serif message with dark outline & soft glow */}
      <sprite
        ref={solidTextRef}
        position={[0, 7.35, -9.8]}
        scale={[5.8, 2.38, 1]}
        visible={false}
      >
        <spriteMaterial
          map={solidTextTex}
          transparent
          opacity={0}
          depthTest={false}
          toneMapped={false}
        />
      </sprite>
    </group>
  );
}

export default function Rooftop() {
  const tileTex = useMemo(() => createRooftopTileTexture(), []);
  const roughTex = useMemo(() => createRooftopRoughnessTexture(), []);
  const glowTex = useMemo(() => createGlowTexture('255, 224, 150'), []);

  const bounceLightA = useRef();
  const bounceLightB = useRef();
  const flashLight = useRef();

  const fireworksTrigger = useAppStore((s) => s.fireworksTrigger);
  const setCaption = useAppStore((s) => s.setCaption);
  const setCoupleTransform = useAppStore((s) => s.setCoupleTransform);
  const setCoupleAction = useAppStore((s) => s.setCoupleAction);

  useEffect(() => {
    return () => {
      tileTex.dispose();
      roughTex.dispose();
      glowTex.dispose();
    };
  }, [tileTex, roughTex, glowTex]);

  useEffect(() => {
    setCaption(CONFIG.copy.fireworksCaption);
    const t1 = setTimeout(() => {
      if (useAppStore.getState().scene !== 'rooftop') return;
      setCoupleTransform([0, 0, -0.38], Math.PI);
      setCoupleAction('walk', 1300);
    }, 180);
    const t2 = setTimeout(() => {
      if (useAppStore.getState().scene !== 'rooftop') return;
      setCoupleAction('lookUp', 0);
    }, 1550);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [fireworksTrigger, setCaption, setCoupleTransform, setCoupleAction]);

  return (
    <group>
      <color attach="background" args={['#060d20']} />
      <fog attach="fog" args={['#060d20', 16, 42]} />

      <Environment resolution={64} frames={1}>
        <Lightformer form="ring" intensity={0.7} position={[0, 8, -4]} scale={16} color="#5878c4" />
        <Lightformer form="rect" intensity={1.0} position={[0, 2, -12]} scale={[20, 4, 1]} color="#88b4ff" />
        <Lightformer form="rect" intensity={0.85} position={[0, 0.5, 8]} scale={[12, 3, 1]} color="#ffd58c" />
      </Environment>

      {/* ONE main directional moonlight casting soft shadows */}
      <ambientLight intensity={0.34} color="#a8c0f0" />
      <directionalLight
        position={[4, 9, 5]}
        intensity={0.95}
        color="#d8e4ff"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-5}
        shadow-camera-right={5}
        shadow-camera-top={5}
        shadow-camera-bottom={-5}
        shadow-bias={-0.0004}
      />

      {/* Short burst flash + animated bounce lights tinting roof, railing & couple */}
      <pointLight ref={flashLight} position={[0, 5.8, -4.5]} color="#fff6e0" intensity={0} distance={22} decay={1.4} />
      <pointLight ref={bounceLightA} position={[-2.2, 4.0, -3.2]} color="#ffd66b" intensity={0} distance={14} decay={1.6} />
      <pointLight ref={bounceLightB} position={[2.2, 4.2, -3.2]} color="#ff6ba8" intensity={0} distance={14} decay={1.6} />
      <pointLight position={[0, 1.5, -0.4]} color="#ffd080" intensity={1.4} distance={6.5} decay={2} />

      <StarField count={280} radius={24} yMin={2} />

      {/* Crescent moon */}
      <group position={[4.6, 10.6, -14]}>
        <mesh>
          <sphereGeometry args={[0.92, 20, 20]} />
          <meshBasicMaterial color="#fff3cf" toneMapped={false} />
        </mesh>
        <mesh position={[-0.34, 0.16, 0.22]}>
          <sphereGeometry args={[0.85, 20, 20]} />
          <meshBasicMaterial color="#060d20" />
        </mesh>
        <sprite scale={[3.8, 3.8, 1]}>
          <spriteMaterial map={glowTex} transparent opacity={0.32} blending={THREE.AdditiveBlending} depthWrite={false} />
        </sprite>
      </group>

      <CitySkyline />
      <RealisticFireworks
        trigger={fireworksTrigger}
        bounceLightA={bounceLightA}
        bounceLightB={bounceLightB}
        flashLight={flashLight}
      />

      {/* PBR Rooftop tiled deck */}
      <mesh position={[0, -0.06, 0.6]} receiveShadow>
        <boxGeometry args={[8.0, 0.12, 5.2]} />
        <meshStandardMaterial
          map={tileTex}
          roughnessMap={roughTex}
          roughness={0.85}
          metalness={0.22}
        />
      </mesh>
      <mesh position={[0, 0.14, -1.32]} castShadow receiveShadow>
        <boxGeometry args={[8.0, 0.28, 0.34]} />
        <meshStandardMaterial color="#3c3a4c" roughness={0.68} metalness={0.18} />
      </mesh>
      <mesh position={[0, 0.98, -1.32]} castShadow>
        <boxGeometry args={[8.0, 0.09, 0.18]} />
        <meshStandardMaterial color="#d4aa4f" metalness={0.82} roughness={0.26} />
      </mesh>
      {[-3.4, 3.4].map((x, idx) => (
        <mesh key={idx} position={[x, 0.56, -1.32]} castShadow>
          <boxGeometry args={[0.32, 1.12, 0.36]} />
          <meshStandardMaterial color="#353445" roughness={0.6} metalness={0.2} />
        </mesh>
      ))}
      {Array.from({ length: 13 }, (_, i) => {
        const x = -3.0 + i * 0.5;
        return (
          <mesh key={i} position={[x, 0.6, -1.32]} castShadow>
            <cylinderGeometry args={[0.036, 0.045, 0.72, 8]} />
            <meshStandardMaterial color="#c99f49" metalness={0.82} roughness={0.28} />
          </mesh>
        );
      })}

      {/* Warm fairy lights garland */}
      {Array.from({ length: 13 }, (_, i) => {
        const x = -3.2 + i * 0.53;
        return (
          <group key={i} position={[x, 0.94 + Math.sin(i * 0.9) * 0.05, -1.16]}>
            <mesh>
              <sphereGeometry args={[0.034, 8, 8]} />
              <meshBasicMaterial color="#fff3cf" toneMapped={false} />
            </mesh>
            <sprite scale={[0.3, 0.3, 1]}>
              <spriteMaterial map={glowTex} transparent opacity={0.68} blending={THREE.AdditiveBlending} depthWrite={false} />
            </sprite>
          </group>
        );
      })}

      {/* Brass rooftop lanterns */}
      {[-2.9, 2.9].map((x, idx) => (
        <group key={idx} position={[x, 0, -0.78]}>
          <mesh position={[0, 0.28, 0]} castShadow>
            <boxGeometry args={[0.3, 0.56, 0.3]} />
            <meshStandardMaterial color="#1d2236" metalness={0.78} roughness={0.32} />
          </mesh>
          <mesh position={[0, 0.28, 0]}>
            <boxGeometry args={[0.2, 0.38, 0.2]} />
            <meshBasicMaterial color="#ffd585" toneMapped={false} />
          </mesh>
        </group>
      ))}
    </group>
  );
}
