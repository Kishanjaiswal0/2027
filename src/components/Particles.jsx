import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

// Instanced twinkling night stars (lightweight single draw call)
export function StarField({ count = 260, radius = 28, yMin = 1 }) {
  const ref = useRef();
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const data = useMemo(() => {
    const arr = [];
    for (let i = 0; i < count; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI * 0.45;
      const r = radius + Math.random() * 14;
      const x = Math.sin(theta) * Math.cos(phi) * r;
      const y = yMin + Math.abs(Math.sin(phi)) * r * 0.8 + Math.random() * 6;
      const z = -Math.abs(Math.cos(theta) * Math.cos(phi) * r) - 4;
      arr.push({
        x,
        y,
        z,
        size: 0.05 + Math.random() * 0.08,
        speed: 1.5 + Math.random() * 2.5,
        phase: Math.random() * Math.PI * 2,
      });
    }
    return arr;
  }, [count, radius, yMin]);

  useFrame(({ clock }) => {
    if (!ref.current) return;
    const t = clock.elapsedTime;
    for (let i = 0; i < data.length; i++) {
      const s = data[i];
      const twinkle = 0.65 + Math.sin(t * s.speed + s.phase) * 0.45;
      dummy.position.set(s.x, s.y, s.z);
      dummy.scale.setScalar(s.size * twinkle);
      dummy.updateMatrix();
      ref.current.setMatrixAt(i, dummy.matrix);
    }
    ref.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={ref} args={[null, null, count]} frustumCulled={false}>
      <octahedronGeometry args={[1, 0]} />
      <meshBasicMaterial color="#fff3cf" />
    </instancedMesh>
  );
}

// Instanced drifting warm dust motes for indoor scenes
export function AmbientSparkles({ count = 48, area = [7, 4, 6], center = [0, 2, 0], color = '#ffe5a3' }) {
  const ref = useRef();
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const items = useMemo(
    () =>
      Array.from({ length: count }, () => ({
        x: (Math.random() - 0.5) * area[0] + center[0],
        y: (Math.random() - 0.5) * area[1] + center[1],
        z: (Math.random() - 0.5) * area[2] + center[2],
        speed: 0.4 + Math.random() * 0.6,
        phase: Math.random() * Math.PI * 2,
        size: 0.02 + Math.random() * 0.025,
      })),
    [count]
  );

  useFrame(({ clock }) => {
    if (!ref.current) return;
    const t = clock.elapsedTime;
    for (let i = 0; i < items.length; i++) {
      const p = items[i];
      dummy.position.set(
        p.x + Math.sin(t * p.speed + p.phase) * 0.18,
        p.y + Math.cos(t * p.speed * 0.8 + p.phase) * 0.22,
        p.z
      );
      const s = p.size * (0.7 + Math.sin(t * 2 + p.phase) * 0.35);
      dummy.scale.setScalar(s);
      dummy.updateMatrix();
      ref.current.setMatrixAt(i, dummy.matrix);
    }
    ref.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={ref} args={[null, null, count]}>
      <sphereGeometry args={[1, 6, 6]} />
      <meshBasicMaterial color={color} transparent opacity={0.75} />
    </instancedMesh>
  );
}

// Instanced confetti burst
export function ConfettiBurst({ active, count = 140, origin = [0, 5.2, -1.5] }) {
  const ref = useRef();
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const color = useMemo(() => new THREE.Color(), []);
  const palette = ['#f5d276', '#ff6f96', '#67b7ff', '#ffffff', '#ff9f4a', '#c08cff'];

  const items = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        vx: (Math.random() - 0.5) * 4.5,
        vy: Math.random() * 2.4 + 0.6,
        vz: (Math.random() - 0.5) * 3.5,
        rx: Math.random() * Math.PI,
        ry: Math.random() * Math.PI,
        vr: (Math.random() - 0.5) * 6,
        c: palette[i % palette.length],
        yOff: Math.random() * 2.5,
      })),
    [count]
  );

  const ageRef = useRef(0);

  useFrame((_, delta) => {
    if (!ref.current) return;
    if (!active) {
      ageRef.current = 0;
      for (let i = 0; i < count; i++) {
        dummy.scale.setScalar(0);
        dummy.updateMatrix();
        ref.current.setMatrixAt(i, dummy.matrix);
      }
      ref.current.instanceMatrix.needsUpdate = true;
      return;
    }

    ageRef.current += Math.min(delta, 0.05);
    const t = ageRef.current;

    for (let i = 0; i < count; i++) {
      const p = items[i];
      const cycle = (t + p.yOff * 0.45) % 4.6;
      const x = origin[0] + p.vx * cycle * 0.45 + Math.sin(cycle * 3 + i) * 0.25;
      const y = origin[1] + p.vy * cycle * 0.4 - 0.5 * 2.0 * cycle * cycle * 0.45;
      const z = origin[2] + p.vz * cycle * 0.45;
      dummy.position.set(x, y, z);
      dummy.rotation.set(p.rx + p.vr * cycle, p.ry + p.vr * cycle * 0.7, 0);
      dummy.scale.set(0.08, 0.14, 0.02);
      dummy.updateMatrix();
      ref.current.setMatrixAt(i, dummy.matrix);
      color.set(p.c);
      ref.current.setColorAt(i, color);
    }
    ref.current.instanceMatrix.needsUpdate = true;
    if (ref.current.instanceColor) ref.current.instanceColor.needsUpdate = true;
  });

  return (
    <instancedMesh ref={ref} args={[null, null, count]} frustumCulled={false}>
      <boxGeometry args={[1, 1, 1]} />
      <meshBasicMaterial />
    </instancedMesh>
  );
}
