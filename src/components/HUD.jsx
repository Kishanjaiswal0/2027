import React, { useRef, useState } from 'react';
import { CONFIG } from '../config';
import { SCENES, useAppStore } from '../store';
import { toggleMusic } from '../utils/audio';

function Joystick() {
  const baseRef = useRef();
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const activeRef = useRef(false);
  const setMoveVec = useAppStore((s) => s.setMoveVec);

  const updateFromPointer = (clientX, clientY) => {
    const rect = baseRef.current?.getBoundingClientRect();
    if (!rect) return;
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.36;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    setKnob({ x: dx, y: dy });
    setMoveVec(dx / maxR, dy / maxR);
  };

  const onDown = (e) => {
    activeRef.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    updateFromPointer(e.clientX, e.clientY);
  };

  const onMove = (e) => {
    if (!activeRef.current) return;
    updateFromPointer(e.clientX, e.clientY);
  };

  const onUp = () => {
    activeRef.current = false;
    setKnob({ x: 0, y: 0 });
    setMoveVec(0, 0);
  };

  return (
    <div
      ref={baseRef}
      className="joystick-base"
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onUp}
      aria-label="Walk joystick"
    >
      <div className="joystick-ring" />
      <div
        className="joystick-knob"
        style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }}
      />
      <span className="joystick-label">Move</span>
    </div>
  );
}

export default function HUD() {
  const started = useAppStore((s) => s.started);
  const scene = useAppStore((s) => s.scene);
  const caption = useAppStore((s) => s.caption);
  const storyPlaying = useAppStore((s) => s.storyPlaying);
  const musicPlaying = useAppStore((s) => s.musicPlaying);
  const nearbyAction = useAppStore((s) => s.nearbyAction);
  const activePhoto = useAppStore((s) => s.activePhoto);
  const letterOpen = useAppStore((s) => s.letterOpen);
  const finalBanner = useAppStore((s) => s.finalBanner);
  const showBackFromFireworks = useAppStore((s) => s.showBackFromFireworks);
  const islandTitleVisible = useAppStore((s) => s.islandTitleVisible);
  const islandPhase = useAppStore((s) => s.islandPhase);

  const setScene = useAppStore((s) => s.setScene);
  const enterVilla = useAppStore((s) => s.enterVilla);
  const exitHouse = useAppStore((s) => s.exitHouse);
  const startAgain = useAppStore((s) => s.startAgain);
  const setMusicPlaying = useAppStore((s) => s.setMusicPlaying);
  const setCoupleAction = useAppStore((s) => s.setCoupleAction);
  const triggerHug = useAppStore((s) => s.triggerHug);
  const triggerHeartBurst = useAppStore((s) => s.triggerHeartBurst);
  const setWishToast = useAppStore((s) => s.setWishToast);
  const openPhoto = useAppStore((s) => s.openPhoto);
  const openLetter = useAppStore((s) => s.openLetter);
  const startStory = useAppStore((s) => s.startStory);
  const stopStory = useAppStore((s) => s.stopStory);
  const launchFireworksShow = useAppStore((s) => s.launchFireworksShow);
  const returnFromFireworks = useAppStore((s) => s.returnFromFireworks);

  if (!started) return null;

  const handleMusic = async () => {
    const next = await toggleMusic(musicPlaying);
    setMusicPlaying(next);
  };

  const handleWish = () => {
    const wishes = CONFIG.copy.wishes;
    const pick = wishes[Math.floor(Math.random() * wishes.length)];
    setWishToast(pick);
    triggerHeartBurst('wish');
    setTimeout(() => {
      if (useAppStore.getState().wishToast?.text === pick) {
        setWishToast(null);
      }
    }, 3400);
  };

  const handleHug = () => {
    // Ignores repeated taps while hug is already playing!
    if (triggerHug() && useAppStore.getState().scene !== 'rooftop') {
      triggerHeartBurst('hug');
    }
  };

  const handleKiss = () => {
    setCoupleAction('kiss', 3000);
    if (useAppStore.getState().scene !== 'rooftop') {
      triggerHeartBurst('kiss');
    }
  };

  const handleDance = () => {
    setCoupleAction('dance', 4200);
    if (useAppStore.getState().scene !== 'rooftop') {
      triggerHeartBurst('wish');
    }
  };

  const handleNearby = () => {
    if (!nearbyAction) return;
    if (nearbyAction.type === 'photo') openPhoto(nearbyAction.payload);
    else if (nearbyAction.type === 'letter') openLetter();
    else if (nearbyAction.type === 'cake') nearbyAction.payload?.();
    else if (nearbyAction.type === 'villa') enterVilla();
    else if (nearbyAction.type === 'door') setScene('countdown');
    else if (nearbyAction.type === 'enter2027') setScene('room2027');
    else if (nearbyAction.type === 'memories') setScene('memories');
    else if (nearbyAction.type === 'rooftop') setScene('rooftop');
  };

  const hideBottom = Boolean(activePhoto || letterOpen || finalBanner);
  const insideHouse = scene === 'gallery' || scene === 'room2027' || scene === 'memories';

  return (
    <div className="hud">
      {/* Top control bar */}
      <div className="hud-top">
        {showBackFromFireworks ? (
          <button className="btn-gold btn-sm" onClick={returnFromFireworks}>
            ← {CONFIG.ui.back}
          </button>
        ) : insideHouse ? (
          <button className="btn-navy btn-sm" onClick={exitHouse}>
            ← {CONFIG.ui.exitHouse}
          </button>
        ) : (
          <button className="btn-navy btn-sm" onClick={startAgain}>
            ↺ {CONFIG.ui.startAgain}
          </button>
        )}

        <button
          className={`btn-navy btn-sm ${storyPlaying ? 'is-active' : ''}`}
          onClick={() => (storyPlaying ? stopStory() : startStory())}
        >
          {storyPlaying ? CONFIG.ui.stopStory : CONFIG.ui.playStory}
        </button>

        {insideHouse && !showBackFromFireworks && (
          <button className="btn-navy btn-sm" onClick={startAgain} title={CONFIG.ui.startAgain}>
            ↺
          </button>
        )}

        <button className="btn-navy btn-sm" onClick={handleMusic}>
          {musicPlaying ? `♫ ${CONFIG.ui.musicOn}` : `♪ ${CONFIG.ui.musicOff}`}
        </button>
      </div>

      {/* Serif caption banner */}
      {caption && !activePhoto && !letterOpen && !finalBanner && (
        <div className="scene-caption">
          <span>{caption}</span>
        </div>
      )}

      {/* Scene dots */}
      {!activePhoto && !letterOpen && !finalBanner && (
        <div className="scene-pills">
          {SCENES.map((id, i) => (
            <button
              key={id}
              className={`scene-dot ${scene === id ? 'active' : ''}`}
              onClick={() => {
                stopStory();
                setScene(id);
              }}
              aria-label={`Scene ${i + 1}`}
            />
          ))}
        </div>
      )}

      {/* "Love Island" serif title overlay during boat arrival */}
      {islandTitleVisible && scene === 'island' && (
        <div className="island-title-overlay">
          <span>{CONFIG.copy.islandTitle}</span>
        </div>
      )}

      {/* Footer: contextual gold prompt + bottom controls */}
      {!hideBottom && (
        <div className="hud-footer">
          {nearbyAction && (
            <div className="nearby-wrap">
              <button className="btn-gold btn-nearby" onClick={handleNearby}>
                ✦ {nearbyAction.label}
              </button>
            </div>
          )}

          <div className="hud-bottom">
            <div className="hud-left">
              {scene !== 'countdown' && !(scene === 'island' && islandPhase === 'boat') ? (
                <Joystick />
              ) : (
                <div className="countdown-chip">
                  {CONFIG.names.me} ♥ {CONFIG.names.partner}
                </div>
              )}
            </div>

            <div className="hud-right">
              <button className="btn-navy btn-action" onClick={handleWish}>
                <span className="btn-ico">✨</span>
                <span>{CONFIG.ui.wish}</span>
              </button>
              <button className="btn-navy btn-action" onClick={handleHug}>
                <span className="btn-ico">🤍</span>
                <span>{CONFIG.ui.hug}</span>
              </button>
              <button className="btn-navy btn-action" onClick={handleKiss}>
                <span className="btn-ico">💗</span>
                <span>{CONFIG.ui.kiss}</span>
              </button>
              <button className="btn-navy btn-action" onClick={handleDance}>
                <span className="btn-ico">💃</span>
                <span>{CONFIG.ui.dance}</span>
              </button>
              <button
                className="btn-gold btn-action btn-fireworks"
                onClick={launchFireworksShow}
              >
                <span>{CONFIG.ui.fireworks}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
