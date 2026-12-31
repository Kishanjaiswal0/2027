import { useEffect } from 'react';
import { CONFIG } from '../config';
import { useAppStore } from '../store';
import { MEMORY_FRAME_LAYOUT } from '../scenes/MemoriesGallery';

// Orchestrates "Play our story" automatically through ALL 6 scenes:
// 1. Love Island (Boat -> Photo Heart -> Villa door)
// 2. 2026 Gallery
// 3. Countdown ("Happy New Year Bachcha")
// 4. 2027 Cake Room
// 5. Our Memories (all 11 photos)
// 6. Rooftop Fireworks (peony/chrysanthemum/willow/crackle + grand finale + "I love / you / bachcha" + songCue=41s + hug & kiss!)
export default function StoryRunner() {
  const storyPlaying = useAppStore((s) => s.storyPlaying);

  useEffect(() => {
    if (!storyPlaying) return;
    const timers = [];
    const at = (ms, fn) => {
      timers.push(
        setTimeout(() => {
          if (useAppStore.getState().storyPlaying) fn();
        }, ms)
      );
    };

    const st = useAppStore.getState();

    // 1. Love Island boat arrival -> garden -> Photo Heart -> Beach Villa
    st.setScene('island', { islandPhase: 'boat' });
    st.setCaption(CONFIG.copy.islandCaption);

    at(8400, () => {
      const s = useAppStore.getState();
      s.setCoupleTransform([0, 0, 2.2], Math.PI);
      s.setCoupleAction('walk', 1800);
      s.setHeartFormed(true);
      s.setHeartCameraFocus(true);
      s.setCaption('All 11 of our memories, shaped just like my heart.');
    });

    at(12600, () => {
      const s = useAppStore.getState();
      s.setHeartCameraFocus(false);
      s.setCoupleTransform([0, 0, -4.4], Math.PI);
      s.setCoupleAction('walk', 2000);
      s.setVillaDoorOpen(true);
      s.setCaption('Welcome inside our villa…');
    });

    // 2. 2026 Gallery
    at(15000, () => {
      const s = useAppStore.getState();
      s.setScene('gallery', { pos: [0, 0, 2.8] });
      s.setCaption('2026 — Every moment led me to you');
    });
    at(16200, () => {
      const s = useAppStore.getState();
      s.setCoupleTransform([-1.5, 0, 0.8], -Math.PI * 0.7);
      s.setCoupleAction('walk', 1500);
    });
    at(18000, () => useAppStore.getState().openPhoto(CONFIG.photos[2]));
    at(20400, () => {
      const s = useAppStore.getState();
      s.closePhoto();
      s.setCoupleTransform([0.3, 0, -2.5], Math.PI);
      s.setCoupleAction('walk', 1400);
      s.setCaption(CONFIG.copy.doorLabel + '…');
    });

    // 3. Rich Countdown 10 -> 1 -> "Happy New Year Bachcha"
    at(22000, () => useAppStore.getState().setScene('countdown'));

    // 4. 2027 Cake Room
    at(35800, () => {
      const s = useAppStore.getState();
      s.setScene('room2027', { pos: [0, 0, 2.6] });
      s.resetCake();
      s.setCaption('2027 — Just Us');
    });
    at(37400, () => {
      const s = useAppStore.getState();
      s.setCoupleTransform([0, 0, 0.9], Math.PI);
      s.setCaption('Make a wish on our 2027 cake…');
    });
    const runCakeStep = (delayMs) => {
      at(delayMs, () => {
        const s = useAppStore.getState();
        const stage = s.advanceCake();
        const step = CONFIG.copy.cakeSteps[stage - 1];
        if (step) {
          s.setSpeech(step.speaker, step.bubble);
          s.setCaption(step.caption);
          if (stage >= 3) s.triggerHeartBurst('kiss');
        }
      });
    };
    runCakeStep(38800);
    runCakeStep(41400);
    runCakeStep(44000);
    runCakeStep(46600);

    // 5. Our Memories gallery (brief pause at all 16 photos)
    let t = 51600;
    at(t, () => {
      const s = useAppStore.getState();
      s.clearSpeech();
      s.setScene('memories', { pos: [0, 0, 6.2] });
      s.setCaption('Our Memories — All 16 Moments');
    });
    t += 1400;

    MEMORY_FRAME_LAYOUT.forEach((item, idx) => {
      at(t, () => {
        const s = useAppStore.getState();
        const p = CONFIG.photos[item.photoIndex];
        s.setCoupleTransform([item.near[0] * 0.55, 0, item.near[1]], Math.PI);
        s.setCoupleAction('walk', 850);
        if (p) s.setCaption(`${idx + 1}/16 — ${p.title}`);
      });
      t += 1550;
    });

    at(t, () => {
      const s = useAppStore.getState();
      s.setCoupleTransform([0, 0, -6.8], Math.PI);
      s.setCoupleAction('walk', 1300);
      s.setCaption('Up the stairs to the rooftop…');
    });
    t += 1500;

    // 6. Rooftop Realistic Fireworks + "I love / you / bachcha" + songCue=41 + Hug & Kiss!
    at(t, () => {
      useAppStore.getState().setScene('rooftop', { finaleMode: true, showBack: false });
    });
    at(t + 25000, () => {
      useAppStore.getState().stopStory();
    });

    return () => timers.forEach(clearTimeout);
  }, [storyPlaying]);

  return null;
}
