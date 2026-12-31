import { CONFIG } from '../config';

// Unified Audio Manager — manages guitar.mp3, music.mp3, and door.mp3
// Guarantees clean fades, zero harsh overlaps, and one mute switch for all three.

const tracks = {
  guitar: null,
  music: null,
  door: null,
};

const fadeTimers = {
  guitar: null,
  music: null,
  door: null,
};

let globalMuted = false;
let journeyStarted = false;
let doorActive = false;

function makeTrack(key, src) {
  if (!tracks[key]) {
    const el = new Audio(src);
    el.loop = true;
    el.volume = 0;
    el.preload = 'auto';
    el.setAttribute('playsinline', 'true');
    tracks[key] = el;
  }
  return tracks[key];
}

function clearFade(key) {
  if (fadeTimers[key]) {
    clearInterval(fadeTimers[key]);
    fadeTimers[key] = null;
  }
}

function fadeTo(key, targetVol, durationMs = 500, pauseAtZero = false) {
  const el = tracks[key];
  if (!el) return;
  clearFade(key);

  const startVol = el.volume;
  const steps = Math.max(1, Math.round(durationMs / 40));
  let i = 0;

  fadeTimers[key] = setInterval(() => {
    i += 1;
    const k = Math.min(1, i / steps);
    el.volume = Math.max(0, Math.min(1, startVol + (targetVol - startVol) * k));
    if (i >= steps) {
      clearFade(key);
      if (pauseAtZero && targetVol <= 0.001) {
        el.pause();
      }
    }
  }, 40);
}

// 1. Landing page: loop public/guitar.mp3 until Start is tapped
export async function startGuitar() {
  if (journeyStarted || globalMuted) return false;
  const el = makeTrack('guitar', CONFIG.media.guitar);
  if (!el.paused && el.volume > 0.05) return true;
  try {
    el.volume = 0;
    await el.play();
    fadeTo('guitar', CONFIG.media.musicVolume, 600, false);
    return true;
  } catch {
    // Autoplay blocked until first user touch on landing page
    return false;
  }
}

export function stopGuitar(fadeMs = 700) {
  if (!tracks.guitar) return;
  fadeTo('guitar', 0, fadeMs, true);
}

// 2. Start journey: fade out guitar.mp3 and start music.mp3
export async function startMusic() {
  journeyStarted = true;
  stopGuitar(700);
  if (tracks.door) {
    fadeTo('door', 0, 250, true);
  }
  doorActive = false;

  const el = makeTrack('music', CONFIG.media.music);
  if (globalMuted) return false;
  try {
    el.volume = 0;
    await el.play();
    fadeTo('music', CONFIG.media.musicVolume, 700, false);
    return true;
  } catch (err) {
    console.warn('Music play blocked or failed:', err?.message || err);
    return false;
  }
}

// Mute / unmute ALL three tracks cleanly
export function pauseMusic() {
  globalMuted = true;
  ['guitar', 'music', 'door'].forEach((k) => {
    clearFade(k);
    if (tracks[k]) {
      tracks[k].volume = 0;
      tracks[k].pause();
    }
  });
}

export async function toggleMusic(currentlyPlaying) {
  if (currentlyPlaying) {
    pauseMusic();
    return false;
  }
  globalMuted = false;
  if (!journeyStarted) {
    return startGuitar();
  }
  if (doorActive && tracks.door) {
    try {
      tracks.door.volume = CONFIG.media.musicVolume;
      await tracks.door.play();
      return true;
    } catch {
      return false;
    }
  }
  const el = makeTrack('music', CONFIG.media.music);
  try {
    el.volume = 0;
    await el.play();
    fadeTo('music', CONFIG.media.musicVolume, 400, false);
    return true;
  } catch {
    return false;
  }
}

// Reset everything for "Start again"
export async function resetMusic() {
  doorActive = false;
  stopGuitar(200);
  if (tracks.door) {
    clearFade('door');
    tracks.door.pause();
    tracks.door.currentTime = 0;
    tracks.door.volume = 0;
  }
  journeyStarted = true;
  const el = makeTrack('music', CONFIG.media.music);
  if (globalMuted) {
    el.currentTime = 0;
    return false;
  }
  try {
    el.currentTime = 0;
    el.volume = 0;
    await el.play();
    fadeTo('music', CONFIG.media.musicVolume, 500, false);
    return true;
  } catch (err) {
    console.warn('Music reset play failed:', err?.message || err);
    return false;
  }
}

// 3. Door proximity audio: fade music.mp3 down & loop public/door.mp3 when near the 2027 door
export function setDoorProximity(isNear) {
  if (!journeyStarted) return;
  if (isNear === doorActive) return;
  doorActive = isNear;

  if (globalMuted) return;

  if (isNear) {
    if (tracks.music && !tracks.music.paused) {
      fadeTo('music', 0, 500, false);
    }
    const doorEl = makeTrack('door', CONFIG.media.door);
    doorEl.volume = 0;
    doorEl
      .play()
      .then(() => {
        fadeTo('door', CONFIG.media.musicVolume, 500, false);
      })
      .catch(() => {});
  } else {
    if (tracks.door && !tracks.door.paused) {
      fadeTo('door', 0, 450, true);
    }
    if (tracks.music && !tracks.music.paused) {
      fadeTo('music', CONFIG.media.musicVolume, 600, false);
    }
  }
}

// 4. Song cue (CONFIG.media.songCue = 41s) with short crossfade — respects Music off!
export function cueMusicTo(seconds, musicIsOn) {
  if (!musicIsOn || globalMuted || !tracks.music || tracks.music.paused) return;
  const el = tracks.music;
  clearFade('music');

  const targetVol = CONFIG.media.musicVolume;
  const steps = 10;
  const stepMs = 45;
  let tick = 0;
  let jumped = false;

  fadeTimers.music = setInterval(() => {
    tick += 1;
    if (!jumped) {
      el.volume = Math.max(0, targetVol * (1 - tick / steps));
      if (tick >= steps) {
        try {
          if (seconds < (el.duration || Infinity)) {
            el.currentTime = seconds;
          }
        } catch {
          // ignore if metadata not loaded
        }
        jumped = true;
        tick = 0;
      }
    } else {
      el.volume = Math.min(targetVol, targetVol * (tick / steps));
      if (tick >= steps) {
        clearFade('music');
      }
    }
  }, stepMs);
}
