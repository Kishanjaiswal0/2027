import { create } from 'zustand';
import { resetMusic } from './utils/audio';

export const SCENES = ['island', 'gallery', 'countdown', 'room2027', 'memories', 'rooftop'];

export const useAppStore = create((set, get) => ({
  // Experience lifecycle
  started: false,
  scene: 'island',
  storyPlaying: false,
  storyStep: 0,

  // Island arrival state
  islandPhase: 'boat', // 'boat' | 'landed'
  islandTitleVisible: false,
  heartFormed: false,
  heartCameraFocus: false,
  villaDoorOpen: false,

  // Smooth transition & "Fireworks" return stack
  transitionPhase: 'idle', // 'idle' | 'fadeOut' | 'fadeIn'
  returnTo: null,
  fireworksTrigger: 0,
  fireworksFinaleMode: true,
  showBackFromFireworks: false,

  // Adaptive quality for mid-range phones: 'high' | 'medium' | 'low'
  qualityTier: 'high',

  // Audio
  musicPlaying: false,

  // Couple state
  couplePos: [0, 0.25, 19.5],
  coupleYaw: Math.PI,
  coupleAction: 'sit', // 'idle' | 'walk' | 'hug' | 'kiss' | 'dance' | 'blow' | 'feed' | 'cream' | 'lookUp' | 'sit'
  actionTimer: 0,
  hugStartedAt: 0,
  creamOnNose: false,
  candlesLit: true,
  cakeCut: false,
  cakeStage: 0,
  sparklerActive: false,

  // Speech bubble above characters
  speech: null,

  // Countdown state
  countdownValue: 10,
  countdownActive: false,

  // Joystick / movement vector (-1..1)
  moveVec: { x: 0, y: 0 },

  // Proximity action prompt (gold button)
  nearbyAction: null,

  // Modals / overlays
  activePhoto: null,
  letterOpen: false,
  wishToast: null,
  caption: '',
  finalBanner: false,

  // 2D floating hearts trigger counter
  heartBurst: 0,
  heartKind: 'kiss',

  // Actions
  setStarted: (started) => set({ started }),
  setMusicPlaying: (musicPlaying) => set({ musicPlaying }),
  setQualityTier: (qualityTier) => set({ qualityTier }),
  setTransitionPhase: (transitionPhase) => set({ transitionPhase }),

  setIslandPhase: (islandPhase) => set({ islandPhase }),
  setIslandTitleVisible: (islandTitleVisible) => set({ islandTitleVisible }),
  setHeartFormed: (heartFormed) => set({ heartFormed }),
  setHeartCameraFocus: (heartCameraFocus) => set({ heartCameraFocus }),
  setVillaDoorOpen: (villaDoorOpen) => set({ villaDoorOpen }),

  setScene: (scene, options = {}) => {
    const startPos = {
      island: options.islandPhase === 'landed' ? [0, 0, 8.6] : [0, 0.25, 19.5],
      gallery: [0, 0, 2.8],
      countdown: [0, 0, 2.2],
      room2027: [0, 0, 2.8],
      memories: [0, 0, 6.2],
      rooftop: [0, 0, 1.5],
    };
    const startYaw = {
      island: options.yaw ?? (options.islandPhase === 'landed' ? Math.PI : Math.PI),
      gallery: Math.PI,
      countdown: Math.PI,
      room2027: Math.PI,
      memories: Math.PI,
      rooftop: Math.PI,
    };
    const captions = {
      island: 'Just you, me and the last hours of the year.',
      gallery: '2026 — Our Little Gallery',
      room2027: '2027 — Just Us',
      memories: 'Our Memories — All 16 Moments',
      rooftop: 'Eyes on the sky, Khushi',
    };
    set({
      scene,
      couplePos: options.pos || startPos[scene] || [0, 0, 2],
      coupleYaw: options.yaw ?? startYaw[scene] ?? Math.PI,
      coupleAction: options.action || (scene === 'island' && options.islandPhase !== 'landed' ? 'sit' : 'idle'),
      hugStartedAt: 0,
      actionTimer: 0,
      nearbyAction: null,
      activePhoto: null,
      letterOpen: false,
      speech: null,
      finalBanner: false,
      sparklerActive: scene === 'rooftop',
      fireworksFinaleMode: options.finaleMode ?? (scene === 'rooftop'),
      showBackFromFireworks: options.showBack ?? false,
      ...(scene === 'island'
        ? {
            islandPhase: options.islandPhase || 'boat',
            islandTitleVisible: false,
            heartFormed: options.islandPhase === 'landed',
            heartCameraFocus: false,
            villaDoorOpen: false,
          }
        : { islandTitleVisible: false, heartCameraFocus: false }),
      ...(scene === 'countdown'
        ? { countdownValue: 10, countdownActive: true }
        : { countdownActive: false }),
      ...(captions[scene] ? { caption: captions[scene] } : {}),
      ...(scene === 'rooftop' ? { fireworksTrigger: get().fireworksTrigger + 1 } : {}),
    });
  },

  // Smooth short walk-in transition through the wide opening villa door
  enterVilla: () => {
    const st = get();
    if (st.transitionPhase !== 'idle') return;
    set({
      villaDoorOpen: true,
      transitionPhase: 'fadeOut',
      coupleAction: 'walk',
      couplePos: [0, 0, -8.8],
      coupleYaw: Math.PI,
      nearbyAction: null,
    });
    setTimeout(() => {
      get().setScene('gallery', { pos: [0, 0, 2.8] });
      set({ transitionPhase: 'fadeIn' });
      setTimeout(() => set({ transitionPhase: 'idle' }), 600);
    }, 650);
  },

  // Exit house cleanly back onto Khushi's Island outside the villa
  exitHouse: () => {
    const st = get();
    if (st.transitionPhase !== 'idle') return;
    set({ transitionPhase: 'fadeOut', storyPlaying: false, activePhoto: null, letterOpen: false, speech: null });
    setTimeout(() => {
      get().setScene('island', {
        islandPhase: 'landed',
        pos: [0, 0, -5.2],
        yaw: 0,
      });
      set({
        villaDoorOpen: true,
        heartFormed: true,
        caption: "Back outside on Khushi's Island ♥",
        transitionPhase: 'fadeIn',
      });
      setTimeout(() => set({ transitionPhase: 'idle' }), 600);
    }, 550);
  },

  // Start everything completely over from the boat arrival, including resetting music.mp3 to 0:00!
  startAgain: async () => {
    set({
      transitionPhase: 'fadeOut',
      storyPlaying: false,
      storyStep: 0,
      activePhoto: null,
      letterOpen: false,
      speech: null,
      finalBanner: false,
      returnTo: null,
      showBackFromFireworks: false,
      cakeStage: 0,
      candlesLit: true,
      cakeCut: false,
      creamOnNose: false,
      wishToast: null,
      nearbyAction: null,
    });
    const ok = await resetMusic();
    setTimeout(() => {
      get().setScene('island', { islandPhase: 'boat' });
      set({ musicPlaying: ok, transitionPhase: 'fadeIn' });
      setTimeout(() => set({ transitionPhase: 'idle' }), 600);
    }, 500);
  },

  // Smooth fade-out while camera rises -> switch to rooftop fireworks show (works inside ANY room!)
  launchFireworksShow: () => {
    const st = get();
    if (st.transitionPhase !== 'idle') return;

    if (st.scene === 'rooftop') {
      set({
        fireworksTrigger: st.fireworksTrigger + 1,
        caption: 'Eyes on the sky, Khushi',
        finalBanner: false,
        coupleAction: 'lookUp',
        hugStartedAt: 0,
        actionTimer: 0,
      });
      return;
    }

    const savedSpot = {
      scene: st.scene,
      couplePos: [...st.couplePos],
      coupleYaw: st.coupleYaw,
      coupleAction: st.coupleAction === 'walk' || st.coupleAction === 'hug' ? 'idle' : st.coupleAction,
      caption: st.caption,
      countdownValue: st.countdownValue,
      countdownActive: st.countdownActive,
      islandPhase: st.islandPhase,
    };

    set({
      transitionPhase: 'fadeOut',
      returnTo: savedSpot,
      activePhoto: null,
      letterOpen: false,
      speech: null,
      storyPlaying: false,
    });

    setTimeout(() => {
      get().setScene('rooftop', {
        pos: [0, 0, 1.5],
        yaw: Math.PI,
        action: 'walk',
        finaleMode: false,
        showBack: true,
      });
      set({ transitionPhase: 'fadeIn' });
      setTimeout(() => set({ transitionPhase: 'idle' }), 650);
    }, 620);
  },

  returnFromFireworks: () => {
    const st = get();
    if (!st.returnTo || st.transitionPhase !== 'idle') return;
    const saved = st.returnTo;
    set({ transitionPhase: 'fadeOut' });

    setTimeout(() => {
      set({
        scene: saved.scene,
        couplePos: saved.couplePos,
        coupleYaw: saved.coupleYaw,
        coupleAction: saved.coupleAction || 'idle',
        caption: saved.caption,
        countdownValue: saved.countdownValue,
        countdownActive: saved.countdownActive,
        islandPhase: saved.islandPhase || 'landed',
        sparklerActive: false,
        showBackFromFireworks: false,
        returnTo: null,
        finalBanner: false,
        nearbyAction: null,
        transitionPhase: 'fadeIn',
      });
      setTimeout(() => set({ transitionPhase: 'idle' }), 650);
    }, 550);
  },

  setMoveVec: (x, y) => set({ moveVec: { x, y } }),
  setCoupleTransform: (couplePos, coupleYaw) => set({ couplePos, coupleYaw }),

  triggerHug: () => {
    const st = get();
    if (st.coupleAction === 'hug') return false;
    const now = performance.now();
    set({
      coupleAction: 'hug',
      hugStartedAt: now,
      actionTimer: now + 5000,
    });
    return true;
  },

  setCoupleAction: (coupleAction, duration = 0) => {
    if (coupleAction === 'hug') {
      get().triggerHug();
      return;
    }
    set({
      coupleAction,
      hugStartedAt: 0,
      actionTimer: duration > 0 ? performance.now() + duration : 0,
    });
  },

  triggerHeartBurst: (heartKind = 'kiss') =>
    set((s) => ({ heartBurst: s.heartBurst + 1, heartKind })),

  setNearbyAction: (nearbyAction) => {
    const prev = get().nearbyAction;
    if (prev?.id === nearbyAction?.id && prev?.label === nearbyAction?.label) return;
    set({ nearbyAction });
  },

  openPhoto: (activePhoto) => set({ activePhoto, letterOpen: false }),
  closePhoto: () => set({ activePhoto: null }),

  openLetter: () => set({ letterOpen: true, activePhoto: null }),
  closeLetter: () => set({ letterOpen: false }),

  setSpeech: (speaker, text) =>
    set({ speech: text ? { speaker, text, id: Date.now() } : null }),
  clearSpeech: () => set({ speech: null }),

  setCaption: (caption) => set({ caption }),
  setWishToast: (text) => set({ wishToast: text ? { id: Date.now(), text } : null }),
  setFinalBanner: (finalBanner) => set({ finalBanner }),

  setCountdownValue: (countdownValue) => set({ countdownValue }),
  setCountdownActive: (countdownActive) => set({ countdownActive }),

  advanceCake: () => {
    const next = Math.min(get().cakeStage + 1, 4);
    if (next === 1) {
      set({ cakeStage: 1, candlesLit: false, coupleAction: 'blow', actionTimer: performance.now() + 2600 });
    } else if (next === 2) {
      set({ cakeStage: 2, cakeCut: true, coupleAction: 'feed', actionTimer: performance.now() + 2600 });
    } else if (next === 3) {
      set({ cakeStage: 3, creamOnNose: true, coupleAction: 'cream', actionTimer: performance.now() + 2600 });
    } else {
      set({ cakeStage: 4 });
      get().triggerHug();
    }
    return next;
  },

  resetCake: () =>
    set({ cakeStage: 0, candlesLit: true, cakeCut: false, creamOnNose: false }),

  startStory: () => {
    set({
      storyPlaying: true,
      storyStep: 1,
      activePhoto: null,
      letterOpen: false,
      cakeStage: 0,
      candlesLit: true,
      cakeCut: false,
      creamOnNose: false,
      finalBanner: false,
      speech: null,
      returnTo: null,
      showBackFromFireworks: false,
    });
    get().setScene('island', { islandPhase: 'boat' });
  },

  stopStory: () => set({ storyPlaying: false, storyStep: 0 }),
  setStoryStep: (storyStep) => set({ storyStep }),
}));
