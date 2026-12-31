import React, { useEffect, useState } from 'react';
import { CONFIG } from '../config';
import { useAppStore } from '../store';
import { startMusic } from '../utils/audio';

export default function LoadingScreen() {
  const started = useAppStore((s) => s.started);
  const setStarted = useAppStore((s) => s.setStarted);
  const setMusicPlaying = useAppStore((s) => s.setMusicPlaying);
  const setCaption = useAppStore((s) => s.setCaption);

  const [progress, setProgress] = useState(0);
  const [ready, setReady] = useState(false);

  // Preload initial photos (photo1-photo6) + tiny 5-8KB thumbnails for the Photo Heart.
  // Full-resolution photo7-photo11 still load lazily when entering "Our Memories".
  useEffect(() => {
    const initialAssets = [
      ...CONFIG.photos.slice(0, 6).map((p) => p.src),
      ...Array.from({ length: 16 }, (_, i) => `/thumbs/photo${i + 1}.jpg`),
    ];
    let loaded = 0;
    const total = initialAssets.length;
    const finish = () => {
      loaded += 1;
      setProgress(Math.round((loaded / total) * 100));
      if (loaded >= total) {
        setTimeout(() => setReady(true), 250);
      }
    };

    initialAssets.forEach((src) => {
      const img = new Image();
      img.onload = finish;
      img.onerror = finish;
      img.src = src;
    });
  }, []);

  if (started) return null;

  const handleBegin = async () => {
    const ok = await startMusic();
    setMusicPlaying(ok);
    setCaption(CONFIG.copy.islandCaption);
    setStarted(true);
  };

  return (
    <div className="loading-screen">
      <div className="loading-card">
        <div className="loading-year">2026 → 2027</div>
        <h1 className="loading-title">{CONFIG.copy.loadingTitle}</h1>
        <p className="loading-subtitle">{CONFIG.copy.loadingSubtitle}</p>

        <div className="loading-hearts" aria-hidden="true">
          <span>✦</span>
          <span>♥</span>
          <span>✦</span>
        </div>

        {!ready ? (
          <div className="progress-wrap">
            <div className="progress-bar" style={{ width: `${progress}%` }} />
            <span className="progress-label">Preparing memories… {progress}%</span>
          </div>
        ) : (
          <button className="btn-gold btn-begin" onClick={handleBegin}>
            {CONFIG.copy.tapToBegin}
          </button>
        )}

        <p className="loading-note">Best enjoyed with sound on ♥</p>
      </div>
    </div>
  );
}
