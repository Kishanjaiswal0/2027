import React, { Component, Suspense, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Bloom, EffectComposer } from '@react-three/postprocessing';
import { useAppStore } from '../store';
import Couple from './Couple';
import CameraRig from './CameraRig';
import LoveIsland from '../scenes/LoveIsland';
import Gallery2026 from '../scenes/Gallery2026';
import Countdown from '../scenes/Countdown';
import Room2027 from '../scenes/Room2027';
import MemoriesGallery from '../scenes/MemoriesGallery';
import Rooftop from '../scenes/Rooftop';

class CanvasErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="error-fallback">
          <h2>Something paused the 3D scene</h2>
          <p>Tap below to reload this New Year gift.</p>
          <button className="btn-gold" onClick={() => window.location.reload()}>
            Reload
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

// Automatically lowers particle & bloom quality if FPS drops on a mid-range phone
function PerformanceWatcher() {
  const frames = useRef(0);
  const accum = useRef(0);
  const lowStreak = useRef(0);

  useFrame((_, delta) => {
    frames.current += 1;
    accum.current += delta;
    if (accum.current < 1.2) return;
    const fps = frames.current / accum.current;
    frames.current = 0;
    accum.current = 0;

    const st = useAppStore.getState();
    if (fps < 34) {
      lowStreak.current += 1;
      if (lowStreak.current >= 2) {
        lowStreak.current = 0;
        if (st.qualityTier === 'high') st.setQualityTier('medium');
        else if (st.qualityTier === 'medium') st.setQualityTier('low');
      }
    } else {
      lowStreak.current = 0;
    }
  });

  return null;
}

function ActiveScene() {
  const scene = useAppStore((s) => s.scene);
  const qualityTier = useAppStore((s) => s.qualityTier);

  return (
    <>
      {scene === 'island' && <LoveIsland />}
      {scene === 'gallery' && <Gallery2026 />}
      {scene === 'countdown' && <Countdown />}
      {scene === 'room2027' && <Room2027 />}
      {scene === 'memories' && <MemoriesGallery />}
      {scene === 'rooftop' && <Rooftop />}
      <Couple />
      <CameraRig />
      <PerformanceWatcher />

      {/* Selective Bloom on the cinematic rooftop (auto-disabled if FPS drops) */}
      {scene === 'rooftop' && qualityTier !== 'low' && (
        <EffectComposer multisampling={0}>
          <Bloom
            mipmapBlur
            luminanceThreshold={0.9}
            intensity={qualityTier === 'high' ? 0.65 : 0.42}
          />
        </EffectComposer>
      )}
    </>
  );
}

export default function SceneCanvas() {
  const qualityTier = useAppStore((s) => s.qualityTier);
  const transitionPhase = useAppStore((s) => s.transitionPhase);

  return (
    <CanvasErrorBoundary>
      <div className="canvas-wrap">
        <Canvas
          shadows
          dpr={qualityTier === 'low' ? [1, 1] : [1, 1.5]}
          camera={{ position: [0, 2.75, 7.6], fov: 50, near: 0.1, far: 90 }}
          gl={{ antialias: qualityTier !== 'low', powerPreference: 'high-performance' }}
        >
          <Suspense fallback={null}>
            <ActiveScene />
          </Suspense>
        </Canvas>
        {/* Smooth cinematic fade overlay for Fireworks ♥ transitions */}
        <div className={`scene-fade ${transitionPhase === 'fadeOut' ? 'is-opaque' : ''}`} />
      </div>
    </CanvasErrorBoundary>
  );
}
