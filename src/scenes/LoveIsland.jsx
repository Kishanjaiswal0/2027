import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useTexture } from '@react-three/drei';
import * as THREE from 'three';
import { CONFIG } from '../config';
import { useAppStore } from '../store';
import {
  createFittedHeaderTexture,
  createGlowTexture,
  createMoonTexture,
} from '../utils/textures';
import { StarField } from '../components/Particles';

// Lightweight GLSL ocean shader with natural waves, irregular coast foam & rippling moon reflection
function OceanWater() {
  const matRef = useRef();
  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
    }),
    []
  );

  useFrame(({ clock }) => {
    if (matRef.current) matRef.current.uniforms.uTime.value = clock.elapsedTime;
  });

  const vertexShader = /* glsl */ `
    uniform float uTime;
    varying vec3 vWorldPos;
    varying float vWave;
    void main() {
      vec4 wp = modelMatrix * vec4(position, 1.0);
      float w1 = sin(wp.x * 0.36 + uTime * 1.1) * 0.12;
      float w2 = cos(wp.z * 0.31 - uTime * 0.88) * 0.1;
      float w3 = sin((wp.x - wp.z) * 0.25 + uTime * 0.65) * 0.06;
      wp.y += w1 + w2 + w3;
      vWave = w1 + w2;
      vWorldPos = wp.xyz;
      gl_Position = projectionMatrix * viewMatrix * wp;
    }
  `;

  const fragmentShader = /* glsl */ `
    uniform float uTime;
    varying vec3 vWorldPos;
    varying float vWave;
    void main() {
      vec2 rel = vWorldPos.xz - vec2(0.0, -3.5);
      float ang = atan(rel.y, rel.x);
      // Irregular coastline radius matching our extruded island shape
      float coastR = 13.8 + sin(ang * 3.0 + 0.5) * 1.8 + cos(ang * 5.0 - 0.8) * 1.1;
      float d = length(vec2(rel.x * 0.92, rel.y * 0.98));

      vec3 deepCol = vec3(0.025, 0.08, 0.21);
      vec3 shallowCol = vec3(0.06, 0.25, 0.40);
      vec3 col = mix(shallowCol, deepCol, smoothstep(coastR - 0.5, coastR + 9.0, d));

      // Gentle wave crest shimmer
      col += vec3(0.04, 0.09, 0.16) * smoothstep(0.06, 0.22, vWave);

      // Animated shore foam hugging the irregular coastline
      float foamOsc = sin(ang * 14.0 + uTime * 1.7) * 0.35;
      float foam = smoothstep(coastR + 0.85 + foamOsc, coastR + 0.1 + foamOsc, d)
                 * smoothstep(coastR - 1.2, coastR - 0.2, d);
      col = mix(col, vec3(0.84, 0.92, 0.98), foam * 0.68);

      // Rippling moon reflection path leading to the cratered moon at x = 6.2
      float ripple = sin(vWorldPos.z * 1.8 + uTime * 2.2) * 0.38 + cos(vWorldPos.x * 2.1 - uTime * 1.7) * 0.25;
      float trackX = 6.2 * smoothstep(-10.0, 26.0, -vWorldPos.z) + 1.8;
      float moonTrack = exp(-pow((vWorldPos.x - trackX + ripple) / (2.8 + abs(vWorldPos.z) * 0.06), 2.0));
      float sparkle = smoothstep(0.38, 0.95, sin(vWorldPos.z * 4.4 + uTime * 3.0) * cos(vWorldPos.x * 3.1 - uTime * 2.3));
      col += vec3(0.96, 0.92, 0.74) * moonTrack * (0.14 + sparkle * 0.36);

      gl_FragColor = vec4(col, 1.0);
    }
  `;

  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.35, 3]}>
      <planeGeometry args={[120, 120, 56, 56]} />
      <shaderMaterial ref={matRef} uniforms={uniforms} vertexShader={vertexShader} fragmentShader={fragmentShader} />
    </mesh>
  );
}

// Proper handcrafted wooden boat with pointed bow, curved hull, raised rim, TWO seats & bulb lights!
function ProperWoodenBoat({ boatRef }) {
  const glowTex = useMemo(() => createGlowTexture('255, 224, 145'), []);
  useEffect(() => () => glowTex.dispose(), [glowTex]);

  const { hullGeo, rimGeo } = useMemo(() => {
    const shape = new THREE.Shape();
    // Pointed bow at -Y (mapped to -Z after rotateX), gently curved beam, rounded stern at +Y
    shape.moveTo(0, 1.85); // pointed bow (becomes -Z)
    shape.bezierCurveTo(0.82, 1.25, 1.18, 0.2, 1.06, -0.9);
    shape.quadraticCurveTo(0.96, -1.6, 0, -1.65);
    shape.quadraticCurveTo(-0.96, -1.6, -1.06, -0.9);
    shape.bezierCurveTo(-1.18, 0.2, -0.82, 1.25, 0, 1.85);

    const outer = new THREE.ExtrudeGeometry(shape, {
      depth: 0.62,
      bevelEnabled: true,
      bevelThickness: 0.08,
      bevelSize: 0.06,
      bevelSegments: 3,
    });
    outer.rotateX(-Math.PI / 2);

    // Raised wooden rim tracing the gunwale
    const rimPts = shape.getPoints(32).map((p) => new THREE.Vector3(p.x, 0.68, -p.y));
    const rimCurve = new THREE.CatmullRomCurve3(rimPts, true);
    const rim = new THREE.TubeGeometry(rimCurve, 42, 0.085, 8, true);

    return { hullGeo: outer, rimGeo: rim };
  }, []);

  useEffect(() => {
    return () => {
      hullGeo.dispose();
      rimGeo.dispose();
    };
  }, [hullGeo, rimGeo]);

  const bulbPositions = [
    [-0.86, 0.78, -0.75],
    [-1.08, 0.78, 0.0],
    [-1.0, 0.78, 0.85],
    [0.86, 0.78, -0.75],
    [1.08, 0.78, 0.0],
    [1.0, 0.78, 0.85],
    [0, 0.86, -1.82], // bow lantern light
    [0, 0.8, 1.62],   // stern bulb
  ];

  return (
    <group ref={boatRef} position={[0, -0.22, 19.5]}>
      {/* Curved wooden hull */}
      <mesh geometry={hullGeo} castShadow receiveShadow>
        <meshStandardMaterial color="#5c3621" roughness={0.76} />
      </mesh>
      {/* Darker hollowed interior deck so seats & couple never clip */}
      <mesh position={[0, 0.42, 0.08]} scale={[0.88, 1, 0.84]}>
        <cylinderGeometry args={[0.86, 0.78, 0.08, 22]} />
        <meshStandardMaterial color="#3c2215" roughness={0.85} />
      </mesh>
      {/* Raised curved rim */}
      <mesh geometry={rimGeo} castShadow>
        <meshStandardMaterial color="#855132" roughness={0.62} />
      </mesh>
      {/* Two wooden bench seats */}
      <mesh position={[0, 0.46, 0.12]} castShadow>
        <boxGeometry args={[1.82, 0.09, 0.56]} />
        <meshStandardMaterial color="#9c6440" roughness={0.68} />
      </mesh>
      <mesh position={[0, 0.46, -0.78]} castShadow>
        <boxGeometry args={[1.48, 0.09, 0.42]} />
        <meshStandardMaterial color="#9c6440" roughness={0.68} />
      </mesh>
      {/* Gold bow ornament */}
      <mesh position={[0, 0.66, -1.86]} rotation={[-0.3, 0, 0]}>
        <sphereGeometry args={[0.09, 10, 10]} />
        <meshStandardMaterial color="#e6be5e" metalness={0.8} roughness={0.22} />
      </mesh>
      {/* Warm glowing bulb lights around the rim */}
      {bulbPositions.map((p, i) => (
        <group key={i} position={p}>
          <mesh>
            <sphereGeometry args={[0.048, 8, 8]} />
            <meshBasicMaterial color="#fff3cf" />
          </mesh>
          <sprite scale={[0.36, 0.36, 1]}>
            <spriteMaterial map={glowTex} transparent opacity={0.72} blending={THREE.AdditiveBlending} depthWrite={false} />
          </sprite>
        </group>
      ))}
      <pointLight position={[0, 1.1, 0]} color="#ffd58c" intensity={1.8} distance={5.2} decay={2} />
    </group>
  );
}

// Irregular, organic natural island shape (beach + grass plateau + coastal rocks + wooden dock!)
function IrregularIslandMesh() {
  const { beachGeo, grassGeo } = useMemo(() => {
    const makeOrganicShape = (baseR, wobbleA, wobbleB) => {
      const s = new THREE.Shape();
      const segs = 40;
      for (let i = 0; i <= segs; i++) {
        const a = (i / segs) * Math.PI * 2;
        const r = baseR + Math.sin(a * 3 + 0.5) * wobbleA + Math.cos(a * 5 - 0.8) * wobbleB;
        const x = Math.cos(a) * r * 1.08;
        const y = Math.sin(a) * r * 1.02;
        if (i === 0) s.moveTo(x, y);
        else s.lineTo(x, y);
      }
      return s;
    };

    const beach = new THREE.ExtrudeGeometry(makeOrganicShape(13.2, 1.7, 1.0), {
      depth: 0.45,
      bevelEnabled: true,
      bevelThickness: 0.16,
      bevelSize: 0.35,
      bevelSegments: 2,
    });
    beach.rotateX(-Math.PI / 2);

    const grass = new THREE.ExtrudeGeometry(makeOrganicShape(9.8, 1.3, 0.75), {
      depth: 0.22,
      bevelEnabled: true,
      bevelThickness: 0.1,
      bevelSize: 0.25,
      bevelSegments: 2,
    });
    grass.rotateX(-Math.PI / 2);

    return { beachGeo: beach, grassGeo: grass };
  }, []);

  useEffect(() => {
    return () => {
      beachGeo.dispose();
      grassGeo.dispose();
    };
  }, [beachGeo, grassGeo]);

  const rocks = [
    [-8.6, 0.12, 4.8, 1.2], [-9.4, 0.08, 3.2, 0.85], [8.8, 0.15, 3.6, 1.15],
    [9.6, 0.1, -1.8, 1.35], [-9.8, 0.12, -5.2, 1.1], [7.2, 0.14, -9.8, 1.4],
    [-6.4, 0.12, -11.0, 1.25], [3.6, 0.08, 8.8, 0.72],
  ];

  return (
    <group>
      {/* Large irregular sandy beach */}
      <mesh geometry={beachGeo} position={[0, -0.58, -3.5]} receiveShadow>
        <meshStandardMaterial color="#d9bd8c" roughness={0.95} />
      </mesh>
      {/* Lush green grassy interior plateau */}
      <mesh geometry={grassGeo} position={[0, -0.22, -4.0]} receiveShadow>
        <meshStandardMaterial color="#235136" roughness={0.94} />
      </mesh>

      {/* Natural shoreline granite rocks */}
      {rocks.map(([x, y, z, s], i) => (
        <mesh key={i} position={[x, y, z]} scale={[s * 1.2, s * 0.65, s]} rotation={[0.1, i * 1.1, 0.08]} castShadow receiveShadow>
          <dodecahedronGeometry args={[0.9, 1]} />
          <meshStandardMaterial color={i % 2 ? '#5d636e' : '#4e545f'} roughness={0.92} />
        </mesh>
      ))}

      {/* Wooden Dock / Pier jutting out toward the boat */}
      <group position={[0, 0.02, 10.6]}>
        {Array.from({ length: 10 }, (_, i) => (
          <mesh key={i} position={[0, 0.08, -2.5 + i * 0.62]} castShadow receiveShadow>
            <boxGeometry args={[2.5, 0.1, 0.52]} />
            <meshStandardMaterial color={i % 2 ? '#784c2f' : '#6b4227'} roughness={0.82} />
          </mesh>
        ))}
        {/* Pier support pilings */}
        {[-1.1, 1.1].map((px) =>
          [-2.0, 0.2, 2.6].map((pz) => (
            <mesh key={`${px}-${pz}`} position={[px, -0.25, pz]} castShadow>
              <cylinderGeometry args={[0.12, 0.13, 1.35, 8]} />
              <meshStandardMaterial color="#4a2e1b" roughness={0.88} />
            </mesh>
          ))
        )}
        {/* Two warm dock lanterns */}
        {[-1.1, 1.1].map((px, i) => (
          <group key={i} position={[px, 0.58, 2.6]}>
            <mesh>
              <boxGeometry args={[0.2, 0.3, 0.2]} />
              <meshBasicMaterial color="#ffe29e" />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}

// Curved, ringed palm tree with drooping feathery arched fronds, coconuts & gentle breeze sway!
function CurvedPalmTree({ position, leanX = 0.8, leanZ = 0.2, height = 4.6, seed = 0 }) {
  const crownRef = useRef();

  const { trunkGeo, rings, frondGeo } = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(leanX * 0.25, height * 0.35, leanZ * 0.25),
      new THREE.Vector3(leanX * 0.65, height * 0.72, leanZ * 0.6),
      new THREE.Vector3(leanX, height, leanZ),
    ]);
    const tGeo = new THREE.TubeGeometry(curve, 16, 0.16, 8, false);

    // Stacked bark ring positions along the curve
    const rList = [];
    for (let i = 1; i <= 10; i++) {
      const u = i / 11;
      const p = curve.getPoint(u);
      const tan = curve.getTangent(u);
      const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), tan);
      rList.push({ pos: [p.x, p.y, p.z], quat: q, scale: 1.08 - u * 0.26 });
    }

    // Drooping arched feathery frond shape
    const s = new THREE.Shape();
    s.moveTo(0, 0);
    s.quadraticCurveTo(0.42, 0.8, 0.3, 1.55);
    s.quadraticCurveTo(0.16, 2.05, 0, 2.45);
    s.quadraticCurveTo(-0.16, 2.05, -0.3, 1.55);
    s.quadraticCurveTo(-0.42, 0.8, 0, 0);
    const fGeo = new THREE.ShapeGeometry(s, 10);
    // Curve the vertices smoothly downward so it droops naturally instead of sticking out flat!
    const pos = fGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i);
      const x = pos.getX(i);
      const norm = y / 2.45;
      const droop = -norm * norm * 1.15 + Math.sin(norm * Math.PI) * 0.32;
      // Add subtle feathered V-fold along center rib
      const vFold = -Math.abs(x) * 0.28;
      pos.setZ(i, droop + vFold);
    }
    fGeo.rotateX(Math.PI / 2);
    fGeo.computeVertexNormals();

    return { trunkGeo: tGeo, rings: rList, frondGeo: fGeo };
  }, [leanX, leanZ, height]);

  useEffect(() => {
    return () => {
      trunkGeo.dispose();
      frondGeo.dispose();
    };
  }, [trunkGeo, frondGeo]);

  useFrame(({ clock }) => {
    if (!crownRef.current) return;
    const t = clock.elapsedTime;
    // Gentle breeze sway — NEVER spins!
    crownRef.current.rotation.z = Math.sin(t * 1.15 + seed) * 0.045;
    crownRef.current.rotation.x = Math.cos(t * 0.9 + seed * 1.3) * 0.035;
  });

  return (
    <group position={position}>
      {/* Curved trunk */}
      <mesh geometry={trunkGeo} castShadow receiveShadow>
        <meshStandardMaterial color="#6e4b30" roughness={0.92} />
      </mesh>
      {/* Ringed trunk collars */}
      {rings.map((r, i) => (
        <mesh key={i} position={r.pos} quaternion={r.quat} scale={r.scale}>
          <torusGeometry args={[0.17, 0.032, 6, 12]} />
          <meshStandardMaterial color="#583a24" roughness={0.95} />
        </mesh>
      ))}
      {/* Crown: coconuts + drooping feathery fronds */}
      <group ref={crownRef} position={[leanX, height, leanZ]}>
        {/* Coconuts tucked under leaves */}
        {[
          [0.14, -0.14, 0.1],
          [-0.14, -0.16, 0.08],
          [0.02, -0.18, -0.14],
        ].map((cp, ci) => (
          <mesh key={ci} position={cp} castShadow>
            <sphereGeometry args={[0.13, 10, 10]} />
            <meshStandardMaterial color="#4f331c" roughness={0.8} />
          </mesh>
        ))}
        {/* 7 arched drooping feathery fronds */}
        {Array.from({ length: 7 }, (_, i) => {
          const ang = (i / 7) * Math.PI * 2 + seed * 0.3;
          const tilt = i % 2 === 0 ? -0.12 : 0.08;
          return (
            <group key={i} rotation={[0, ang, 0]}>
              <mesh geometry={frondGeo} rotation={[tilt, 0, 0]} castShadow>
                <meshStandardMaterial
                  color={i % 2 === 0 ? '#2b6a3e' : '#235935'}
                  roughness={0.78}
                  side={THREE.DoubleSide}
                />
              </mesh>
            </group>
          );
        })}
      </group>
    </group>
  );
}

// Detailed cratered Moon with soft atmospheric halo
function CrateredMoon({ position = [6.2, 12.2, -22], radius = 2.15 }) {
  const moonTex = useMemo(() => createMoonTexture(), []);
  const glowTex = useMemo(() => createGlowTexture('255, 244, 212'), []);
  useEffect(() => {
    return () => {
      moonTex.dispose();
      glowTex.dispose();
    };
  }, [moonTex, glowTex]);

  return (
    <group position={position}>
      <mesh>
        <sphereGeometry args={[radius, 32, 32]} />
        <meshBasicMaterial map={moonTex} />
      </mesh>
      <sprite scale={[radius * 4.2, radius * 4.2, 1]}>
        <spriteMaterial map={glowTex} transparent opacity={0.44} blending={THREE.AdditiveBlending} depthWrite={false} />
      </sprite>
    </group>
  );
}

function LampPost({ position }) {
  const glowTex = useMemo(() => createGlowTexture('255, 224, 150'), []);
  useEffect(() => () => glowTex.dispose(), [glowTex]);
  return (
    <group position={position}>
      <mesh position={[0, 1.05, 0]} castShadow>
        <cylinderGeometry args={[0.045, 0.07, 2.1, 8]} />
        <meshStandardMaterial color="#1f2536" metalness={0.7} roughness={0.35} />
      </mesh>
      <mesh position={[0, 2.18, 0]}>
        <sphereGeometry args={[0.16, 12, 12]} />
        <meshBasicMaterial color="#fff3cf" />
      </mesh>
      <sprite position={[0, 2.18, 0]} scale={[1.15, 1.15, 1]}>
        <spriteMaterial map={glowTex} transparent opacity={0.65} blending={THREE.AdditiveBlending} depthWrite={false} />
      </sprite>
    </group>
  );
}

function BulbArc({ radiusX = 3.0, radiusY = 2.45, yCenter = 0, z = -0.1, count = 15 }) {
  const glowTex = useMemo(() => createGlowTexture('255, 232, 170'), []);
  useEffect(() => () => glowTex.dispose(), [glowTex]);
  const bulbs = useMemo(() => {
    const arr = [];
    for (let i = 0; i < count; i++) {
      const a = Math.PI * (0.05 + (i / (count - 1)) * 0.9);
      arr.push([Math.cos(a) * radiusX, yCenter + Math.sin(a) * radiusY, z]);
    }
    return arr;
  }, [radiusX, radiusY, yCenter, z, count]);

  return (
    <group>
      {bulbs.map((p, i) => (
        <group key={i} position={p}>
          <mesh>
            <sphereGeometry args={[0.05, 8, 8]} />
            <meshBasicMaterial color="#fff8dd" />
          </mesh>
          <sprite scale={[0.4, 0.4, 1]}>
            <spriteMaterial map={glowTex} transparent opacity={0.78} blending={THREE.AdditiveBlending} depthWrite={false} />
          </sprite>
        </group>
      ))}
    </group>
  );
}

// Photo Heart using ALL 16 compressed thumbnails — smoothly rises above our heads as we approach!
function PhotoHeart() {
  const thumbPaths = useMemo(
    () => Array.from({ length: 16 }, (_, i) => `/thumbs/photo${i + 1}.jpg`),
    []
  );
  const textures = useTexture(thumbPaths);
  const headerTex = useMemo(() => createFittedHeaderTexture(CONFIG.copy.heartHeader), []);
  const rootRef = useRef();
  const frameRefs = useRef([]);
  const progressRef = useRef(0);

  useEffect(() => {
    textures.forEach((t) => {
      t.colorSpace = THREE.SRGBColorSpace;
    });
  }, [textures]);
  useEffect(() => () => headerTex.dispose(), [headerTex]);

  const heartFormed = useAppStore((s) => s.heartFormed);

  const frames = useMemo(() => {
    const count = 24;
    return Array.from({ length: count }, (_, i) => {
      const t = (i / count) * Math.PI * 2;
      const hx = 16 * Math.pow(Math.sin(t), 3) * 0.132;
      const hy =
        (13 * Math.cos(t) -
          5 * Math.cos(2 * t) -
          2 * Math.cos(3 * t) -
          Math.cos(4 * t)) *
        0.132;
      const startAngle = t + 0.8;
      return {
        tx: hx,
        ty: hy,
        tz: (i % 2) * 0.08,
        sx: Math.cos(startAngle) * 8.0,
        sy: 5.5 + (i % 3) * 1.4,
        sz: 3.5,
        rotZ: Math.sin(i * 1.7) * 0.08,
        texIdx: i % 16,
        delay: i * 0.07,
        aspect: CONFIG.photos[i % 16].aspect || 1,
      };
    });
  }, []);

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = clock.elapsedTime;
    const st = useAppStore.getState();

    if (heartFormed) {
      progressRef.current = Math.min(progressRef.current + dt, 4.0);
    }

    // Smoothly rise well ABOVE our heads as we walk close so it NEVER blocks the screen or clips camera!
    if (rootRef.current) {
      const cz = st.couplePos[2];
      const nearFactor = THREE.MathUtils.clamp((4.5 - cz) / 4.2, 0, 1);
      const targetY = THREE.MathUtils.lerp(3.55, 5.15, nearFactor);
      rootRef.current.position.y = THREE.MathUtils.lerp(rootRef.current.position.y, targetY, dt * 3.5);
    }

    frames.forEach((f, i) => {
      const g = frameRefs.current[i];
      if (!g) return;
      const raw = heartFormed ? THREE.MathUtils.clamp((progressRef.current - f.delay) / 0.85, 0, 1) : 0;
      const e = 1 - Math.pow(1 - raw, 3);
      const bob = heartFormed && raw >= 1 ? Math.sin(t * 1.6 + i * 0.5) * 0.055 : 0;
      g.position.set(
        THREE.MathUtils.lerp(f.sx, f.tx, e),
        THREE.MathUtils.lerp(f.sy, f.ty, e) + bob,
        THREE.MathUtils.lerp(f.sz, f.tz, e)
      );
      g.scale.setScalar(0.25 + e * 0.75);
      g.rotation.z = f.rotZ + Math.sin(t * 0.8 + i) * 0.025;
    });
  });

  return (
    <group ref={rootRef} position={[0, 3.55, -2.0]}>
      {/* "Sham ♥ Khushi" cleanly scaled with generous side margins for portrait phones! */}
      <sprite position={[0, 2.72, 0.1]} scale={[3.8, 0.89, 1]}>
        <spriteMaterial map={headerTex} transparent depthTest={false} />
      </sprite>

      <BulbArc radiusX={2.75} radiusY={2.35} yCenter={0.05} z={-0.12} count={15} />
      <BulbArc radiusX={3.35} radiusY={2.85} yCenter={-0.05} z={-0.18} count={19} />

      {frames.map((f, i) => {
        const w = f.aspect > 1 ? 0.58 : 0.42;
        const h = w / f.aspect;
        return (
          <group
            key={i}
            ref={(el) => (frameRefs.current[i] = el)}
            onClick={(e) => {
              e.stopPropagation();
              useAppStore.getState().openPhoto(CONFIG.photos[f.texIdx]);
            }}
          >
            <mesh>
              <boxGeometry args={[w + 0.08, h + 0.13, 0.03]} />
              <meshStandardMaterial color="#fffbf2" roughness={0.6} />
            </mesh>
            <mesh position={[0, 0.02, 0.018]}>
              <planeGeometry args={[w, h]} />
              <meshBasicMaterial map={textures[f.texIdx]} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

// Larger wooden photo stands flanking the path
function PathPhotoStands() {
  const paths = useMemo(
    () => [CONFIG.photos[0].src, CONFIG.photos[2].src, CONFIG.photos[4].src, CONFIG.photos[13].src],
    []
  );
  const textures = useTexture(paths);
  useEffect(() => {
    textures.forEach((t) => {
      t.colorSpace = THREE.SRGBColorSpace;
    });
  }, [textures]);

  const stands = [
    { photoIdx: 0, texIdx: 0, pos: [-2.8, 0, 3.8], rotY: 0.42 },
    { photoIdx: 2, texIdx: 1, pos: [2.8, 0, 3.8], rotY: -0.42 },
    { photoIdx: 4, texIdx: 2, pos: [-2.9, 0, 0.2], rotY: 0.35 },
    { photoIdx: 13, texIdx: 3, pos: [2.9, 0, 0.2], rotY: -0.35 },
  ];

  return (
    <group>
      {stands.map((s, i) => {
        const p = CONFIG.photos[s.photoIdx];
        const w = p.aspect > 1 ? 0.96 : 0.62;
        const h = w / p.aspect;
        return (
          <group
            key={i}
            position={s.pos}
            rotation={[0, s.rotY, 0]}
            onClick={(e) => {
              e.stopPropagation();
              useAppStore.getState().openPhoto(p);
            }}
          >
            <mesh position={[0, 0.62, 0]} castShadow>
              <cylinderGeometry args={[0.04, 0.05, 1.24, 6]} />
              <meshStandardMaterial color="#6e472c" roughness={0.8} />
            </mesh>
            <mesh position={[0, 1.25, 0.04]} rotation={[-0.08, 0, 0]} castShadow>
              <boxGeometry args={[w + 0.14, h + 0.14, 0.06]} />
              <meshStandardMaterial color="#fff9ee" roughness={0.6} />
            </mesh>
            <mesh position={[0, 1.25, 0.075]} rotation={[-0.08, 0, 0]}>
              <planeGeometry args={[w, h]} />
              <meshBasicMaterial map={textures[s.texIdx]} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

// Cosy Beach Villa with WIDE double doorway that opens cleanly!
function BeachVilla({ doorOpen }) {
  const leftDoorRef = useRef();
  const rightDoorRef = useRef();
  const glowTex = useMemo(() => createGlowTexture('255, 224, 145'), []);
  useEffect(() => () => glowTex.dispose(), [glowTex]);

  useFrame((_, delta) => {
    const L = Math.min(1, delta * 4.2);
    if (leftDoorRef.current) {
      leftDoorRef.current.rotation.y = THREE.MathUtils.lerp(
        leftDoorRef.current.rotation.y,
        doorOpen ? -Math.PI * 0.62 : 0,
        L
      );
    }
    if (rightDoorRef.current) {
      rightDoorRef.current.rotation.y = THREE.MathUtils.lerp(
        rightDoorRef.current.rotation.y,
        doorOpen ? Math.PI * 0.62 : 0,
        L
      );
    }
  });

  return (
    <group
      position={[0, 0, -9.2]}
      onClick={(e) => {
        e.stopPropagation();
        useAppStore.getState().enterVilla();
      }}
    >
      {/* Stone terrace foundation */}
      <mesh position={[0, 0.18, 0.8]} receiveShadow>
        <boxGeometry args={[8.2, 0.36, 5.2]} />
        <meshStandardMaterial color="#c4b29a" roughness={0.85} />
      </mesh>
      {/* Main cream villa walls */}
      <mesh position={[0, 2.15, -0.2]} castShadow receiveShadow>
        <boxGeometry args={[7.4, 3.6, 3.6]} />
        <meshStandardMaterial color="#f5e9d4" roughness={0.85} />
      </mesh>
      {/* Terracotta coastal roof */}
      <mesh position={[0, 4.55, -0.2]} rotation={[0, Math.PI / 4, 0]} castShadow>
        <coneGeometry args={[5.9, 2.05, 4]} />
        <meshStandardMaterial color="#7e2a38" roughness={0.78} />
      </mesh>
      {/* Upper balcony */}
      <mesh position={[0, 2.45, 1.78]}>
        <boxGeometry args={[5.4, 0.1, 0.72]} />
        <meshStandardMaterial color="#6e472c" roughness={0.75} />
      </mesh>
      <mesh position={[0, 3.0, 2.1]}>
        <boxGeometry args={[5.4, 0.09, 0.09]} />
        <meshStandardMaterial color="#d9b15c" metalness={0.65} roughness={0.28} />
      </mesh>
      {/* Warm lit windows */}
      {[-2.4, 2.4].map((x, i) => (
        <mesh key={i} position={[x, 1.55, 1.62]}>
          <boxGeometry args={[1.22, 1.28, 0.08]} />
          <meshBasicMaterial color="#ffe4a3" />
        </mesh>
      ))}
      {[-1.6, 0, 1.6].map((x, i) => (
        <mesh key={i} position={[x, 3.15, 1.62]}>
          <boxGeometry args={[0.92, 0.9, 0.08]} />
          <meshBasicMaterial color="#ffe099" />
        </mesh>
      ))}
      {/* Glowing wide doorway opening (1.9m wide!) */}
      <mesh position={[0, 1.25, 1.6]}>
        <planeGeometry args={[1.9, 2.25]} />
        <meshBasicMaterial color="#ffd582" />
      </mesh>
      {/* Wide double doors */}
      <group ref={leftDoorRef} position={[-0.95, 0.25, 1.64]}>
        <mesh position={[0.475, 0.98, 0]} castShadow>
          <boxGeometry args={[0.94, 2.02, 0.08]} />
          <meshStandardMaterial color="#5e3622" roughness={0.68} />
        </mesh>
        <mesh position={[0.82, 0.96, 0.08]}>
          <sphereGeometry args={[0.055, 10, 10]} />
          <meshStandardMaterial color="#f0ce74" metalness={0.85} roughness={0.2} />
        </mesh>
      </group>
      <group ref={rightDoorRef} position={[0.95, 0.25, 1.64]}>
        <mesh position={[-0.475, 0.98, 0]} castShadow>
          <boxGeometry args={[0.94, 2.02, 0.08]} />
          <meshStandardMaterial color="#5e3622" roughness={0.68} />
        </mesh>
        <mesh position={[-0.82, 0.96, 0.08]}>
          <sphereGeometry args={[0.055, 10, 10]} />
          <meshStandardMaterial color="#f0ce74" metalness={0.85} roughness={0.2} />
        </mesh>
      </group>
      {/* Eave fairy lights */}
      {Array.from({ length: 11 }, (_, i) => (
        <sprite key={i} position={[-3.2 + i * 0.64, 3.85, 1.72]} scale={[0.38, 0.38, 1]}>
          <spriteMaterial map={glowTex} transparent opacity={0.78} blending={THREE.AdditiveBlending} depthWrite={false} />
        </sprite>
      ))}
      <pointLight position={[0, 2.2, 2.8]} color="#ffd585" intensity={2.6} distance={10} decay={2} />
    </group>
  );
}

export default function LoveIsland() {
  const boatRef = useRef();
  const arrivalTimerRef = useRef(0);
  const villaDoorOpen = useAppStore((s) => s.villaDoorOpen);

  const bushes = [
    [-4.1, 0, 4.4], [4.1, 0, 4.4], [-4.5, 0, 1.2], [4.5, 0, 1.2],
    [-4.6, 0, -2.6], [4.6, 0, -2.6], [-4.8, 0, -6.2], [4.8, 0, -6.2],
  ];

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = clock.elapsedTime;
    const st = useAppStore.getState();

    if (boatRef.current) {
      if (st.islandPhase === 'boat') {
        if (!st.started) {
          // Hold boat gently bobbing at the starting point until Start is tapped
          const bobY = -0.22 + Math.sin(t * 2.0) * 0.08;
          boatRef.current.position.set(0, bobY, 19.5);
          boatRef.current.rotation.z = Math.sin(t * 1.5) * 0.035;
          boatRef.current.rotation.x = Math.cos(t * 1.2) * 0.022;
          st.setCoupleTransform([0, bobY + 0.56, 19.62], Math.PI);
          return;
        }
        arrivalTimerRef.current += dt;
        const p = Math.min(1, arrivalTimerRef.current / 7.5);
        const ease = 1 - Math.pow(1 - p, 2.2);
        const bz = THREE.MathUtils.lerp(19.5, 13.8, ease);
        const bobY = -0.22 + Math.sin(t * 2.0) * 0.08;
        boatRef.current.position.set(0, bobY, bz);
        boatRef.current.rotation.z = Math.sin(t * 1.5) * 0.035;
        boatRef.current.rotation.x = Math.cos(t * 1.2) * 0.022;

        // Seated snugly INSIDE the boat on the center bench seat (zero clipping!)
        st.setCoupleTransform([0, bobY + 0.56, bz + 0.12], Math.PI);

        if (p > 0.42 && !st.islandTitleVisible) {
          st.setIslandTitleVisible(true);
        }

        if (p >= 1) {
          st.setIslandPhase('landed');
          st.setCoupleTransform([0, 0, 8.6], Math.PI);
          st.setCoupleAction('idle', 0);
          st.setCaption('Walk the garden path to our villa ♥');
          setTimeout(() => {
            if (useAppStore.getState().scene === 'island') {
              useAppStore.getState().setIslandTitleVisible(false);
            }
          }, 1900);
        }
      } else {
        // Moored peacefully beside the wooden dock
        boatRef.current.position.set(0, -0.22 + Math.sin(t * 1.8) * 0.075, 14.4);
        boatRef.current.rotation.z = Math.sin(t * 1.4) * 0.03;
      }
    }

    if (st.scene === 'island' && st.islandPhase === 'landed') {
      const [, , cz] = st.couplePos;
      if (cz < 6.4 && !st.heartFormed) {
        st.setHeartFormed(true);
      }
      const nearHeart = cz < 5.6 && cz > -1.0;
      if (nearHeart !== st.heartCameraFocus) {
        st.setHeartCameraFocus(nearHeart);
      }
      const nearVilla = cz < -4.2;
      if (nearVilla !== st.villaDoorOpen) {
        st.setVillaDoorOpen(nearVilla);
      }
      if (!st.storyPlaying) {
        if (nearVilla) {
          st.setNearbyAction({
            id: 'villa',
            type: 'villa',
            label: CONFIG.copy.villaDoorButton,
            payload: null,
          });
        } else {
          st.setNearbyAction(null);
        }
      }
    }
  });

  return (
    <group>
      <color attach="background" args={['#08142e']} />
      <fog attach="fog" args={['#08142e', 24, 62]} />

      <ambientLight intensity={0.5} color="#c5d8ff" />
      <hemisphereLight args={['#ffe8c4', '#16283e', 0.55]} />
      <directionalLight
        position={[8, 14, 7]}
        intensity={1.15}
        color="#ffe6c0"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-12}
        shadow-camera-right={12}
        shadow-camera-top={12}
        shadow-camera-bottom={-12}
        shadow-bias={-0.0005}
      />

      <StarField count={300} radius={30} yMin={3} />
      <CrateredMoon position={[6.2, 12.2, -22]} radius={2.2} />
      <OceanWater />
      <IrregularIslandMesh />

      {/* Curved stone garden path from the dock past the Photo Heart to the villa */}
      {Array.from({ length: 14 }, (_, i) => (
        <mesh
          key={i}
          position={[Math.sin(i * 0.6) * 0.16, 0.08, 7.6 - i * 1.1]}
          rotation={[-Math.PI / 2, 0, i * 0.2]}
          receiveShadow
        >
          <circleGeometry args={[0.58, 12]} />
          <meshStandardMaterial color={i % 2 ? '#c4bca9' : '#b8af9c'} roughness={0.9} />
        </mesh>
      ))}

      <ProperWoodenBoat boatRef={boatRef} />
      <PhotoHeart />
      <PathPhotoStands />
      <BeachVilla doorOpen={villaDoorOpen} />

      <LampPost position={[-2.1, 0, 6.2]} />
      <LampPost position={[2.1, 0, 6.2]} />
      <LampPost position={[-2.1, 0, -2.5]} />
      <LampPost position={[2.1, 0, -2.5]} />

      {/* Curved, ringed palm trees with coconuts & gently swaying drooping leaves */}
      <CurvedPalmTree position={[-6.8, 0, 4.0]} leanX={1.1} leanZ={0.3} height={5.2} seed={0.2} />
      <CurvedPalmTree position={[6.8, 0, 3.4]} leanX={-1.05} leanZ={0.2} height={4.9} seed={1.1} />
      <CurvedPalmTree position={[-7.6, 0, -3.5]} leanX={0.95} leanZ={-0.3} height={5.6} seed={2.4} />
      <CurvedPalmTree position={[7.4, 0, -4.2]} leanX={-1.15} leanZ={0.15} height={5.3} seed={3.5} />
      <CurvedPalmTree position={[-6.0, 0, -9.8]} leanX={0.85} leanZ={0.4} height={5.0} seed={4.2} />
      <CurvedPalmTree position={[6.2, 0, -9.5]} leanX={-0.9} leanZ={0.35} height={5.4} seed={5.1} />

      {/* Bushes & garden flowers */}
      {bushes.map((pos, i) => (
        <group key={i} position={pos}>
          <mesh position={[0, 0.34, 0]} castShadow>
            <sphereGeometry args={[0.48, 10, 10]} />
            <meshStandardMaterial color={i % 2 ? '#1e4a31' : '#26593b'} roughness={0.9} />
          </mesh>
          <mesh position={[0.2, 0.55, 0.28]}>
            <sphereGeometry args={[0.075, 8, 8]} />
            <meshBasicMaterial color={i % 2 ? '#ff9fba' : '#ffe28d'} />
          </mesh>
          <mesh position={[-0.22, 0.48, 0.3]}>
            <sphereGeometry args={[0.065, 8, 8]} />
            <meshBasicMaterial color={i % 2 ? '#ffe28d' : '#ff9fba'} />
          </mesh>
        </group>
      ))}
    </group>
  );
}
