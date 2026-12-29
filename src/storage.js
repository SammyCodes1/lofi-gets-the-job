const KEY = "lofi-gets-the-job";

const defaults = {
  mute: false,
  audioOffsetMs: 0,
  bestTotal: 0,
  scores: { hunt: 0, chop: 0, dish: 0 },
};

function num(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return 0;
  return Math.max(0, Math.floor(n));
}

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return structuredClone(defaults);
    const parsed = JSON.parse(raw);
    return {
      mute: Boolean(parsed.mute),
      audioOffsetMs: clampOffset(parsed.audioOffsetMs),
      bestTotal: num(parsed.bestTotal),
      scores: {
        hunt: num(parsed.scores?.hunt),
        chop: num(parsed.scores?.chop),
        dish: num(parsed.scores?.dish),
      },
    };
  } catch {
    return structuredClone(defaults);
  }
}

function clampOffset(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return 0;
  return Math.max(-150, Math.min(150, Math.round(n)));
}

export function createStorage() {
  const state = load();

  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch {
      // Private mode can reject storage. The session copy still works.
    }
  }

  return {
    get() {
      return {
        mute: state.mute,
        audioOffsetMs: state.audioOffsetMs,
        bestTotal: state.bestTotal,
        scores: { ...state.scores },
      };
    },
    setMute(mute) {
      state.mute = Boolean(mute);
      save();
    },
    setAudioOffset(ms) {
      state.audioOffsetMs = clampOffset(ms);
      save();
    },
    setScores(scores) {
      state.scores = {
        hunt: num(scores?.hunt),
        chop: num(scores?.chop),
        dish: num(scores?.dish),
      };
      save();
    },
    setBest(total) {
      state.bestTotal = num(total);
      save();
    },
  };
}
