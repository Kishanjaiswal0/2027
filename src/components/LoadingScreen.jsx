import React, { useEffect, useState } from 'react';
import { CONFIG } from '../config';
import { useAppStore } from '../store';
import { startGuitar, startMusic } from '../utils/audio';

const STARS = Array.from({ length: 28 }, (_, i) => ({
  id: i,
  left: ((i * 37 + 13) % 94) + 3,
  top: ((i * 23 + 7) % 62) + 4,
  size: (i % 3) + 1.5,
  delay: (i % 7) * 0.35,
}));

const FIREFLIES = Array.from({ length: 10 }, (_, i) => ({
  id: i,
  left: 8 + ((i * 29) % 84),
  delay: i * 0.32,
  dur: 4.2 + (i % 3) * 0.8,
  size: 4 + (i % 3),
}));

const LANTERNS = [
  { id: 0, left: 14, delay: 0.4, dur: 5.4, size: 22 },
  { id: 1, left: 78, delay: 1.1, dur: 5.8, size: 26 },
  { id: 2, left: 28, delay: 1.9, dur: 5.2, size: 18 },
  { id: 3, left: 66, delay: 2.3, dur: 5.6, size: 20 },
  { id: 4, left: 48, delay: 0.8, dur: 6.0, size: 16 },
];

const SPARKLE_DUST = Array.from({ length: 14 }, (_, i) => ({
  id: i,
  left: 12 + ((i * 19) % 76),
  top: 22 + ((i * 13) % 16),
  delay: 0.95 + (i % 7) * 0.14,
  size: 6 + (i % 3) * 3,
}));

export default function LoadingScreen() {
  const started = useAppStore((s) => s.started);
  const setStarted = useAppStore((s) => s.setStarted);
  const setMusicPlaying = useAppStore((s) => s.setMusicPlaying);
  const setCaption = useAppStore((s) => s.setCaption);

  const [progress, setProgress] = useState(0);
  const [ready, setReady] = useState(false);
  const [leaving, setLeaving] = useState(false);

  // Attempt guitar.mp3 autoplay immediately on mount; if blocked, start on VERY first touch anywhere
  useEffect(() => {
    startGuitar();
    const unlock = () => {
      if (!leaving) startGuitar();
    };
    window.addEventListener('pointerdown', unlock, { once: true, capture: true });
    window.addEventListener('touchstart', unlock, { once: true, capture: true });
    window.addEventListener('click', unlock, { once: true, capture: true });
    window.addEventListener('keydown', unlock, { once: true, capture: true });
    return () => {
      window.removeEventListener('pointerdown', unlock, { capture: true });
      window.removeEventListener('touchstart', unlock, { capture: true });
      window.removeEventListener('click', unlock, { capture: true });
      window.removeEventListener('keydown', unlock, { capture: true });
    };
  }, [leaving]);

  // Keep a direct handler on the landing screen as well
  const handleLandingTouch = () => {
    if (!leaving) startGuitar();
  };

  // Preload initial photos + thumbnails, with a HARD 3-second fallback so Start never freezes!
  useEffect(() => {
    let done = false;
    const forceReady = setTimeout(() => {
      if (!done) {
        done = true;
        setProgress(100);
        setReady(true);
      }
    }, 3000);

    const initialAssets = [
      ...CONFIG.photos.slice(0, 6).map((p) => p.src),
      ...Array.from({ length: 16 }, (_, i) => `/thumbs/photo${i + 1}.jpg`),
    ];
    let loaded = 0;
    const total = initialAssets.length;
    const finish = () => {
      if (done) return;
      loaded += 1;
      setProgress(Math.round((loaded / total) * 100));
      if (loaded >= total) {
        done = true;
        clearTimeout(forceReady);
        setTimeout(() => setReady(true), 150);
      }
    };

    initialAssets.forEach((src) => {
      const img = new Image();
      img.onload = finish;
      img.onerror = finish;
      img.src = src;
    });

    return () => clearTimeout(forceReady);
  }, []);

  if (started) return null;

  const handleBegin = () => {
    if (leaving) return;
    setLeaving(true);

    // Fire music start WITHOUT blocking Start
    startMusic()
      .then((ok) => setMusicPlaying(ok))
      .catch(() => {});

    // Request iOS DeviceOrientation permission on user gesture WITHOUT waiting on it
    try {
      if (
        typeof DeviceOrientationEvent !== 'undefined' &&
        typeof DeviceOrientationEvent.requestPermission === 'function'
      ) {
        DeviceOrientationEvent.requestPermission()
          .then((res) => {
            if (res === 'granted') {
              window.dispatchEvent(new CustomEvent('orientation-granted'));
            }
          })
          .catch(() => {});
      }
    } catch {
      // keep normal camera
    }

    setCaption(CONFIG.copy.islandCaption);
    setTimeout(() => {
      setStarted(true);
    }, 450);
  };

  return (
    <div
      className={`loading-screen intro-sky ${leaving ? 'intro-fade-out' : ''}`}
      onPointerDown={handleLandingTouch}
    >
      {/* Twinkling night stars */}
      <div className="intro-layer" aria-hidden="true">
        {STARS.map((s) => (
          <span
            key={s.id}
            className="intro-star"
            style={{
              left: `${s.left}%`,
              top: `${s.top}%`,
              width: `${s.size}px`,
              height: `${s.size}px`,
              animationDelay: `${s.delay}s`,
            }}
          />
        ))}
      </div>

      {/* Soft crescent moon glow */}
      <div className="intro-moon" aria-hidden="true" />

      {/* Shooting star drawing a sparkling arc across the sky */}
      <svg className="intro-arc-svg" viewBox="0 0 390 220" fill="none" aria-hidden="true">
        <defs>
          <linearGradient id="shootGrad" x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="rgba(255,220,130,0)" />
            <stop offset="55%" stopColor="rgba(255,226,148,0.85)" />
            <stop offset="100%" stopColor="#fff9e2" />
          </linearGradient>
          <filter id="arcGlow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="2.5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        <path
          id="introShootPath"
          className="intro-shoot-path"
          d="M 18 165 Q 195 14 372 108"
          stroke="url(#shootGrad)"
          strokeWidth="2.8"
          strokeLinecap="round"
          filter="url(#arcGlow)"
        />
        <g className="intro-comet" filter="url(#arcGlow)">
          <circle r="4.5" fill="#fffdf2" />
          <circle r="9" fill="rgba(255,220,120,0.45)" />
          <animateMotion
            dur="1.45s"
            begin="0.15s"
            fill="freeze"
            keyPoints="0;1"
            keyTimes="0;1"
            calcMode="spline"
            keySplines="0.22 0.61 0.36 1"
          >
            <mpath href="#introShootPath" />
          </animateMotion>
        </g>
      </svg>

      {/* Sparkle dust converging around the title */}
      <div className="intro-layer" aria-hidden="true">
        {SPARKLE_DUST.map((sp) => (
          <span
            key={sp.id}
            className="intro-sparkle"
            style={{
              left: `${sp.left}%`,
              top: `${sp.top}%`,
              fontSize: `${sp.size}px`,
              animationDelay: `${sp.delay}s`,
            }}
          >
            ✦
          </span>
        ))}
      </div>

      {/* Floating lanterns drifting gently upward */}
      <div className="intro-layer" aria-hidden="true">
        {LANTERNS.map((l) => (
          <div
            key={l.id}
            className="intro-lantern"
            style={{
              left: `${l.left}%`,
              width: `${l.size}px`,
              height: `${l.size * 1.28}px`,
              animationDelay: `${l.delay}s`,
              animationDuration: `${l.dur}s`,
            }}
          >
            <span className="intro-lantern-core" />
          </div>
        ))}
      </div>

      {/* Golden fireflies drifting upward */}
      <div className="intro-layer" aria-hidden="true">
        {FIREFLIES.map((f) => (
          <span
            key={f.id}
            className="intro-firefly"
            style={{
              left: `${f.left}%`,
              width: `${f.size}px`,
              height: `${f.size}px`,
              animationDelay: `${f.delay}s`,
              animationDuration: `${f.dur}s`,
            }}
          />
        ))}
      </div>

      {/* Center hero title & pulsing Tap to begin button */}
      <div className="intro-hero">
        <div className="intro-year">2026 → 2027</div>
        <h1 className="intro-title">{CONFIG.copy.islandTitle}</h1>
        <p className="intro-subtitle">
          For {CONFIG.names.partner}, from {CONFIG.names.me}
        </p>

        {!ready ? (
          <div className="intro-progress">
            <div className="progress-bar" style={{ width: `${progress}%` }} />
            <span className="progress-label">Gathering stardust… {progress}%</span>
          </div>
        ) : (
          <button className="btn-gold intro-begin-btn" onClick={handleBegin}>
            {CONFIG.copy.tapToBegin}
          </button>
        )}
        <p className="intro-note">Best enjoyed with sound on ♥</p>
      </div>

      {/* Cute original SVG couple peeking in from the bottom, waving & blinking */}
      <div className="intro-couple-wrap" aria-hidden="true">
        <svg className="intro-couple-svg" viewBox="0 0 260 155" fill="none">
          {/* Sham (left): maroon sweater + blue-gold party hat */}
          <g className="intro-sham">
            {/* Waving arm */}
            <g className="intro-wave-left">
              <path d="M58 112 Q34 94 30 72" stroke="#6e1d2c" strokeWidth="14" strokeLinecap="round" />
              <circle cx="30" cy="69" r="8" fill="#f2c9ac" />
            </g>
            {/* Torso */}
            <rect x="52" y="96" width="54" height="62" rx="22" fill="#6e1d2c" />
            <path d="M62 100 Q79 112 96 100" stroke="#8d2a3d" strokeWidth="5" strokeLinecap="round" fill="none" />
            {/* Head */}
            <circle cx="79" cy="70" r="30" fill="#f2c9ac" />
            {/* Hair */}
            <path d="M49 68 C49 38, 109 38, 109 68 C102 54, 58 54, 49 68 Z" fill="#211819" />
            {/* Blinking eyes */}
            <g className="intro-blink">
              <circle cx="69" cy="71" r="3.6" fill="#1d181a" />
              <circle cx="89" cy="71" r="3.6" fill="#1d181a" />
              <circle cx="70" cy="69.8" r="1.2" fill="#fff" />
              <circle cx="90" cy="69.8" r="1.2" fill="#fff" />
            </g>
            {/* Cheeks & smile */}
            <ellipse cx="61" cy="78" rx="4.5" ry="2.8" fill="#f09aa0" opacity="0.65" />
            <ellipse cx="97" cy="78" rx="4.5" ry="2.8" fill="#f09aa0" opacity="0.65" />
            <path d="M72 82 Q79 88 86 82" stroke="#6e3232" strokeWidth="2.4" strokeLinecap="round" fill="none" />
            {/* Blue-gold party hat */}
            <g transform="rotate(-8 79 42)">
              <polygon points="79,8 62,43 96,43" fill="#1f4e8c" />
              <line x1="63" y1="42" x2="95" y2="42" stroke="#e6be5e" strokeWidth="4" strokeLinecap="round" />
              <line x1="70" y1="28" x2="90" y2="33" stroke="#f0ce74" strokeWidth="2.6" strokeLinecap="round" />
              <circle cx="79" cy="8" r="5" fill="#f5d477" />
            </g>
          </g>

          {/* Khushi (right): gold dress + sparkling tiara */}
          <g className="intro-khushi">
            {/* Waving arm */}
            <g className="intro-wave-right">
              <path d="M202 112 Q226 94 230 72" stroke="#f4cfb6" strokeWidth="12" strokeLinecap="round" />
              <circle cx="230" cy="69" r="7.5" fill="#f4cfb6" />
            </g>
            {/* Back hair */}
            <rect x="148" y="62" width="66" height="82" rx="30" fill="#231718" />
            {/* Gold dress torso */}
            <path d="M156 102 L206 102 L218 160 L144 160 Z" fill="#e0b24d" />
            <rect x="160" y="96" width="42" height="16" rx="8" fill="#ecc465" />
            {/* Head */}
            <circle cx="181" cy="72" r="28.5" fill="#f4cfb6" />
            {/* Hair bangs */}
            <path d="M152 70 C152 40, 210 40, 210 70 C200 54, 162 54, 152 70 Z" fill="#231718" />
            {/* Blinking eyes */}
            <g className="intro-blink intro-blink-delay">
              <circle cx="171" cy="73" r="3.5" fill="#1d181a" />
              <circle cx="191" cy="73" r="3.5" fill="#1d181a" />
              <circle cx="172" cy="71.8" r="1.2" fill="#fff" />
              <circle cx="192" cy="71.8" r="1.2" fill="#fff" />
            </g>
            {/* Cheeks & smile */}
            <ellipse cx="163" cy="80" rx="4.5" ry="2.8" fill="#f398aa" opacity="0.65" />
            <ellipse cx="199" cy="80" rx="4.5" ry="2.8" fill="#f398aa" opacity="0.65" />
            <path d="M174 84 Q181 90 188 84" stroke="#6e3232" strokeWidth="2.4" strokeLinecap="round" fill="none" />
            {/* Gold tiara */}
            <path
              d="M163 45 L170 35 L176 42 L181 28 L186 42 L192 35 L199 45 Z"
              fill="#f2cf6c"
              stroke="#d9a53d"
              strokeWidth="1.2"
            />
            <circle cx="181" cy="36" r="2.6" fill="#ff8db5" />
          </g>

          {/* Little glowing heart between them */}
          <text
            x="130"
            y="84"
            textAnchor="middle"
            fill="#ffd670"
            fontSize="20"
            className="intro-mid-heart"
          >
            ♥
          </text>
        </svg>
      </div>
    </div>
  );
}
