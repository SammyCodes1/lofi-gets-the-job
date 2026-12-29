// 72 BPM sits off the 90 BPM chop tick, so the pad does not fight the metronome.
const BEAT = 60 / 72;

// Resume on the real gesture. The game loop runs later, outside that gesture.
export function createAudio(canvas, isMuted) {
  let ctx = null;
  let master = null;
  let nextBeat = 0;

  function context() {
    if (typeof AudioContext === "undefined") return null;
    if (!ctx) ctx = new AudioContext();
    return ctx;
  }

  function ensureMaster() {
    if (!ctx || master) return;
    master = ctx.createGain();
    master.gain.setValueAtTime(1, ctx.currentTime);
    master.connect(ctx.destination);
  }

  function unlock() {
    try {
      const audio = context();
      // Resume only on the gesture. Later chops must not call resume on their own.
      if (audio && audio.state === "suspended") audio.resume().catch(() => {});
    } catch {
      // A missing audio device should not stop the game.
    }
  }

  canvas.addEventListener("pointerdown", unlock);
  window.addEventListener("keydown", unlock);

  function blip({ freq, endFreq, dur, type, peak }) {
    if (isMuted()) return;
    try {
      const audio = context();
      if (!audio) return;
      const t = audio.currentTime;
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      osc.type = type || "sine";
      osc.frequency.setValueAtTime(freq, t);
      if (endFreq) osc.frequency.exponentialRampToValueAtTime(Math.max(1, endFreq), t + dur);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(peak, t + Math.min(0.012, dur * 0.4));
      gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(gain);
      ensureMaster();
      gain.connect(master);
      osc.start(t);
      osc.stop(t + dur + 0.02);
    } catch {
      // Ignore blocked or missing audio and keep the trial running.
    }
  }

  function tone(freq, when, dur, peak) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, when);
    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.exponentialRampToValueAtTime(peak, when + Math.min(0.05, dur * 0.3));
    gain.gain.exponentialRampToValueAtTime(0.0001, when + dur);
    osc.connect(gain);
    gain.connect(master);
    osc.start(when);
    osc.stop(when + dur + 0.02);
  }

  return {
    pop() {
      blip({ freq: 560, endFreq: 280, dur: 0.12, peak: 0.16 });
    },
    tick() {
      blip({ freq: 880, dur: 0.045, peak: 0.045 });
    },
    perfect() {
      blip({ freq: 620, endFreq: 980, dur: 0.09, peak: 0.12 });
    },
    good() {
      blip({ freq: 470, dur: 0.08, peak: 0.09 });
    },
    miss() {
      blip({ freq: 150, endFreq: 90, dur: 0.12, type: "triangle", peak: 0.07 });
    },
    bell() {
      blip({ freq: 784, dur: 0.16, peak: 0.07 });
      blip({ freq: 1176, dur: 0.2, peak: 0.04 });
    },
    burp() {
      blip({ freq: 110, endFreq: 55, dur: 0.18, type: "triangle", peak: 0.08 });
    },
    // Schedule only while the context is already running. Never resume from here.
    pump() {
      try {
        if (!ctx || ctx.state !== "running") return;
        ensureMaster();
        const now = ctx.currentTime;
        master.gain.setValueAtTime(isMuted() ? 0 : 1, now);
        if (nextBeat < now) nextBeat = now + 0.03;
        const horizon = now + 0.28;
        let scheduled = 0;
        while (nextBeat < horizon && scheduled < 3) {
          tone(196, nextBeat, BEAT * 1.7, 0.011);
          tone(247, nextBeat, BEAT * 1.7, 0.007);
          tone(392, nextBeat, 0.07, 0.014);
          nextBeat += BEAT;
          scheduled += 1;
        }
      } catch {
        // Keep the frame going when the device rejects another node.
      }
    },
  };
}
