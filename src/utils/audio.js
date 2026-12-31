import { CONFIG } from '../config';

let audioEl = null;
let fadeTimer = null;

function getAudio() {
  if (!audioEl) {
    audioEl = new Audio(CONFIG.media.music);
    audioEl.loop = true;
    audioEl.volume = CONFIG.media.musicVolume;
    audioEl.preload = 'auto';
    audioEl.setAttribute('playsinline', 'true');
  }
  return audioEl;
}

export async function startMusic() {
  try {
    const el = getAudio();
    el.volume = CONFIG.media.musicVolume;
    await el.play();
    return true;
  } catch (err) {
    console.warn('Music play blocked or failed:', err?.message || err);
    return false;
  }
}

export function pauseMusic() {
  if (fadeTimer) {
    clearInterval(fadeTimer);
    fadeTimer = null;
  }
  if (!audioEl) return;
  audioEl.pause();
}

// Reset music back to 0:00 and play (used by "Start again")
export async function resetMusic() {
  if (fadeTimer) {
    clearInterval(fadeTimer);
    fadeTimer = null;
  }
  try {
    const el = getAudio();
    el.currentTime = 0;
    el.volume = CONFIG.media.musicVolume;
    await el.play();
    return true;
  } catch (err) {
    console.warn('Music reset play failed:', err?.message || err);
    return false;
  }
}

export async function toggleMusic(currentlyPlaying) {
  if (currentlyPlaying) {
    pauseMusic();
    return false;
  }
  return startMusic();
}

// Smooth short crossfade jump to a specific second (e.g. CONFIG.media.songCue = 41)
// Strictly respects Music off button: if music is paused, does nothing!
export function cueMusicTo(seconds, musicIsOn) {
  if (!musicIsOn || !audioEl || audioEl.paused) return;
  if (fadeTimer) {
    clearInterval(fadeTimer);
    fadeTimer = null;
  }
  const targetVol = CONFIG.media.musicVolume;
  const steps = 10;
  const stepMs = 45; // ~450ms fade out, jump, ~450ms fade in
  let tick = 0;
  let jumped = false;

  fadeTimer = setInterval(() => {
    tick += 1;
    if (!jumped) {
      const k = Math.max(0, 1 - tick / steps);
      audioEl.volume = targetVol * k;
      if (tick >= steps) {
        try {
          if (seconds < (audioEl.duration || Infinity)) {
            audioEl.currentTime = seconds;
          }
        } catch {
          // ignore if metadata not loaded yet
        }
        jumped = true;
        tick = 0;
      }
    } else {
      const k = Math.min(1, tick / steps);
      audioEl.volume = targetVol * k;
      if (tick >= steps) {
        clearInterval(fadeTimer);
        fadeTimer = null;
      }
    }
  }, stepMs);
}
