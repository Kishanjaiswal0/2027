import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useAppStore } from '../store';

export default function CameraRig() {
  const { camera, size, gl } = useThree();
  const targetPos = useRef(new THREE.Vector3(0, 3.1, 7.6));
  const lookTarget = useRef(new THREE.Vector3(0, 1.3, 0));
  const currentLook = useRef(new THREE.Vector3(0, 1.3, 0));

  // Smooth look-around offsets from DeviceOrientation (phone head-turn) + finger drag
  const lookOffsetRef = useRef({ yaw: 0, pitch: 0 });
  const gyroBaseRef = useRef(null);
  const gyroDeltaRef = useRef({ yaw: 0, pitch: 0 });
  const dragRef = useRef({ active: false, lastX: 0, lastY: 0, yaw: 0, pitch: 0 });

  // DeviceOrientation listener (gracefully does nothing if denied/unavailable)
  useEffect(() => {
    const onOrientation = (e) => {
      if (e.alpha == null || e.beta == null) return;
      if (!gyroBaseRef.current) {
        gyroBaseRef.current = { alpha: e.alpha, beta: e.beta };
        return;
      }
      let dAlpha = e.alpha - gyroBaseRef.current.alpha;
      if (dAlpha > 180) dAlpha -= 360;
      if (dAlpha < -180) dAlpha += 360;
      const dBeta = e.beta - gyroBaseRef.current.beta;

      // Clamp gently so camera stays comfortable & framed
      gyroDeltaRef.current.yaw = THREE.MathUtils.clamp(THREE.MathUtils.degToRad(dAlpha) * 0.55, -0.55, 0.55);
      gyroDeltaRef.current.pitch = THREE.MathUtils.clamp(THREE.MathUtils.degToRad(dBeta) * 0.4, -0.28, 0.28);
    };

    const attach = () => {
      gyroBaseRef.current = null;
      window.addEventListener('deviceorientation', onOrientation, true);
    };

    // Android & desktop attach right away; iOS also attaches after Start tap grants permission
    if (
      typeof DeviceOrientationEvent !== 'undefined' &&
      typeof DeviceOrientationEvent.requestPermission !== 'function'
    ) {
      attach();
    }
    window.addEventListener('orientation-granted', attach);

    return () => {
      window.removeEventListener('deviceorientation', onOrientation, true);
      window.removeEventListener('orientation-granted', attach);
    };
  }, []);

  // Finger drag / mouse drag on canvas to look around smoothly
  useEffect(() => {
    const el = gl.domElement;
    if (!el) return;
    const onDown = (e) => {
      dragRef.current.active = true;
      dragRef.current.lastX = e.clientX;
      dragRef.current.lastY = e.clientY;
    };
    const onMove = (e) => {
      if (!dragRef.current.active) return;
      const dx = e.clientX - dragRef.current.lastX;
      const dy = e.clientY - dragRef.current.lastY;
      dragRef.current.lastX = e.clientX;
      dragRef.current.lastY = e.clientY;
      dragRef.current.yaw = THREE.MathUtils.clamp(dragRef.current.yaw - dx * 0.0045, -0.65, 0.65);
      dragRef.current.pitch = THREE.MathUtils.clamp(dragRef.current.pitch + dy * 0.003, -0.3, 0.3);
    };
    const onUp = () => {
      dragRef.current.active = false;
    };
    el.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    return () => {
      el.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
  }, [gl.domElement]);

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = clock.elapsedTime;
    const st = useAppStore.getState();
    const isPortrait = size.height > size.width;
    const [cx, cy, cz] = st.couplePos;
    const sway = Math.sin(t * 0.45) * 0.14;

    const targetFov = isPortrait ? (st.scene === 'rooftop' || st.heartCameraFocus ? 64 : 60) : 50;
    if (Math.abs(camera.fov - targetFov) > 0.5) {
      camera.fov = THREE.MathUtils.lerp(camera.fov, targetFov, Math.min(1, dt * 6));
      camera.updateProjectionMatrix();
    }

    // 1. Smooth camera rise while fading out on "Fireworks"
    if (st.transitionPhase === 'fadeOut') {
      targetPos.current.set(camera.position.x, camera.position.y + 3.2, camera.position.z + 0.6);
      lookTarget.current.set(0, camera.position.y + 5.5, -10);
    }
    // 2. Natural Hug close-up
    else if (st.coupleAction === 'hug') {
      const hugAge = st.hugStartedAt > 0 ? (performance.now() - st.hugStartedAt) / 1000 : 1.5;
      const orbitAng = Math.sin(hugAge * 0.55) * 0.48 + 0.35;
      const r = isPortrait ? 2.55 : 2.25;
      targetPos.current.set(
        cx + Math.sin(orbitAng) * r,
        cy + 1.58,
        cz + Math.cos(orbitAng) * r
      );
      lookTarget.current.set(cx, cy + 1.02, cz);
    }
    // 3. Love Island Boat Arrival
    else if (st.scene === 'island' && st.islandPhase === 'boat') {
      const p = THREE.MathUtils.clamp((19.5 - cz) / (19.5 - 13.8), 0, 1);
      const camY = THREE.MathUtils.lerp(2.5, isPortrait ? 8.8 : 7.0, p);
      const camZ = cz + THREE.MathUtils.lerp(6.4, isPortrait ? 11.2 : 9.2, p);
      targetPos.current.set(Math.sin(t * 0.35) * 0.9, camY, camZ);
      lookTarget.current.set(0, THREE.MathUtils.lerp(0.9, 1.6, p), THREE.MathUtils.lerp(cz - 3, -3.0, p));
    }
    // 4. Photo Heart view
    else if (st.scene === 'island' && st.heartCameraFocus) {
      targetPos.current.set(cx * 0.18, isPortrait ? 2.2 : 2.3, isPortrait ? 8.2 : 6.8);
      lookTarget.current.set(0, isPortrait ? 4.35 : 4.0, -2.0);
    }
    // 5. Countdown
    else if (st.scene === 'countdown') {
      targetPos.current.set(sway, isPortrait ? 3.1 : 2.7, isPortrait ? 11.4 : 8.6);
      lookTarget.current.set(0, isPortrait ? 3.65 : 3.3, -4.0);
    }
    // 6. Rooftop
    else if (st.scene === 'rooftop') {
      targetPos.current.set(cx * 0.25 + sway * 0.5, isPortrait ? 1.65 : 1.75, isPortrait ? 6.5 : 5.5);
      lookTarget.current.set(cx * 0.15, isPortrait ? 4.95 : 4.55, -10.5);
    }
    // 7. Cake cut close three-quarter view
    else if (st.scene === 'room2027' && st.cakeStage > 0 && st.cakeStage < 4) {
      targetPos.current.set(
        isPortrait ? 0.95 : 1.05,
        isPortrait ? 1.98 : 1.88,
        isPortrait ? 2.15 : 1.65
      );
      lookTarget.current.set(0, 1.32, -1.05);
    }
    // 8. Standard third-person follow camera (clamped inside rooms)
    else {
      const dist = isPortrait ? 5.6 : 4.4;
      const height = isPortrait ? 2.85 : 2.35;
      let tx = cx * 0.78;
      let ty = cy + height;
      let tz = cz + dist;

      if (st.scene === 'gallery' || st.scene === 'room2027') {
        tx = THREE.MathUtils.clamp(tx, -3.35, 3.35);
        ty = THREE.MathUtils.clamp(ty, 1.6, 4.1);
        tz = THREE.MathUtils.clamp(tz, -3.0, 4.45);
      } else if (st.scene === 'memories') {
        tx = THREE.MathUtils.clamp(tx, -3.45, 3.45);
        ty = THREE.MathUtils.clamp(ty, 1.6, 4.2);
        tz = THREE.MathUtils.clamp(tz, -7.2, 8.6);
      }

      targetPos.current.set(tx, ty, tz);
      lookTarget.current.set(cx * 0.62, cy + 1.45, cz - 1.8);
    }

    // Apply smooth head-turn / finger-drag look offset
    const targetYaw = gyroDeltaRef.current.yaw + dragRef.current.yaw;
    const targetPitch = gyroDeltaRef.current.pitch + dragRef.current.pitch;
    lookOffsetRef.current.yaw = THREE.MathUtils.lerp(lookOffsetRef.current.yaw, targetYaw, Math.min(1, dt * 6));
    lookOffsetRef.current.pitch = THREE.MathUtils.lerp(lookOffsetRef.current.pitch, targetPitch, Math.min(1, dt * 6));

    const damp = Math.min(1, dt * (st.transitionPhase === 'fadeOut' ? 2.2 : 3.8));
    camera.position.lerp(targetPos.current, damp);
    currentLook.current.lerp(lookTarget.current, damp);

    const adjustedLook = currentLook.current.clone();
    adjustedLook.x += Math.sin(lookOffsetRef.current.yaw) * 2.4;
    adjustedLook.y += Math.sin(lookOffsetRef.current.pitch) * 1.6;
    camera.lookAt(adjustedLook);
  });

  return null;
}
