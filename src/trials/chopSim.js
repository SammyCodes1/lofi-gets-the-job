// 90 BPM is 60/90 seconds, which is the 667 ms beat.
export const CHOP = {
  beat: 60 / 90,
  countIn: 4,
  notes: 12,
  travelBeats: 2,
  perfect: 0.07,
  good: 0.14,
  pass: 8,
  boardX: 360,
  boardY: 318,
  spawnX: 940,
};

export const CHOP_FAIL_LINES = [
  "The carrot survived. Lofi did not.",
  "Mochi heard every miss.",
  "Rhythm is a recipe too.",
  "The knife was early. The soup is late.",
  "Lofi chopped the air. The air is fine.",
  "Even the metronome looked away.",
  "Too sleepy for a steady beat.",
  "The board is fine. The timing is not.",
];

const KINDS = ["carrot", "mushroom", "fish", "spice", "egg"];

// 0.07 added to a whole beat can land one ulp past the stored 70 ms.
const WINDOW_SLACK = 1e-9;

function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function clampOffsetMs(ms) {
  const n = Number(ms);
  if (!Number.isFinite(n)) return 0;
  return Math.max(-150, Math.min(150, Math.round(n)));
}

// The bonus is 10 per chop already in the chain, and it stops growing at 100.
export function chopPoints(judgment, streak) {
  if (judgment === "miss") return 0;
  const base = judgment === "perfect" ? 100 : 60;
  const bonus = Math.min(100, Math.max(0, streak - 1) * 10);
  return base + bonus;
}

export function createChop(seed, offsetMs = 0) {
  const rng = mulberry32(seed);
  const kinds = ["carrot", "carrot", "carrot", "carrot"];
  for (let i = 0; i < 8; i++) kinds.push(KINDS[Math.floor(rng() * KINDS.length)]);
  if (kinds.slice(4).every((kind) => kind === "carrot")) kinds[11] = "mushroom";

  const notes = kinds.map((kind, index) => {
    const spawn = (CHOP.countIn + index) * CHOP.beat;
    return {
      index,
      kind,
      spawn,
      ideal: spawn + CHOP.travelBeats * CHOP.beat,
      judgment: "",
    };
  });

  return {
    seed,
    rng,
    time: 0,
    paused: false,
    offset: clampOffsetMs(offsetMs) / 1000,
    notes,
    streak: 0,
    score: 0,
    perfects: 0,
    goods: 0,
    misses: 0,
    emptyMisses: 0,
    mode: "play",
    failLine: "",
    nextTick: 0,
    lastDelta: 0,
  };
}

export function countdownLeft(world) {
  if (world.time >= CHOP.countIn * CHOP.beat) return 0;
  return CHOP.countIn - Math.floor(world.time / CHOP.beat);
}

export function notePosition(note, time) {
  if (note.judgment || time < note.spawn) return null;
  const travel = CHOP.travelBeats * CHOP.beat;
  const u = (time - note.spawn) / travel;
  return {
    x: CHOP.spawnX + (CHOP.boardX - CHOP.spawnX) * u,
    y: CHOP.boardY,
  };
}

function finish(world) {
  const hits = world.perfects + world.goods;
  world.mode = hits >= CHOP.pass ? "win" : "fail";
  if (world.mode === "fail") {
    const index = Math.floor(world.rng() * CHOP_FAIL_LINES.length);
    world.failLine = CHOP_FAIL_LINES[index];
  }
}

function lastBeat() {
  return CHOP.countIn + CHOP.notes - 1 + CHOP.travelBeats;
}

export function stepChop(world, dt) {
  const events = { ticks: [], judged: [] };
  if (world.mode !== "play" || world.paused) return events;
  const step = Math.max(0, dt);
  world.time += step;

  while (world.nextTick <= lastBeat()) {
    const when = world.nextTick * CHOP.beat + world.offset;
    if (when > world.time) break;
    // A scrub or a tick from before the clock starts should not dump a stack of sounds.
    const inside = when >= world.time - step - 0.0001;
    const opening = world.time <= step + 0.0001 && when >= -0.15;
    if (inside || opening) events.ticks.push(world.nextTick);
    world.nextTick += 1;
  }

  for (const note of world.notes) {
    if (note.judgment) continue;
    if (world.time <= note.ideal + world.offset + CHOP.good + WINDOW_SLACK) continue;
    note.judgment = "miss";
    world.streak = 0;
    world.misses += 1;
    events.judged.push({ note, kind: "miss", points: 0 });
  }

  if (world.notes.every((note) => note.judgment)) finish(world);
  return events;
}

export function chopAt(world, pressTime) {
  if (world.mode !== "play" || world.paused) return { kind: "ignore" };
  if (world.time < CHOP.countIn * CHOP.beat) return { kind: "ignore" };

  let best = null;
  let bestAbs = Infinity;
  for (const note of world.notes) {
    if (note.judgment) continue;
    const abs = Math.abs(pressTime - (note.ideal + world.offset));
    if (abs < bestAbs) {
      bestAbs = abs;
      best = note;
    }
  }

  if (!best || bestAbs > CHOP.good + WINDOW_SLACK) {
    world.streak = 0;
    world.emptyMisses += 1;
    world.lastDelta = best ? pressTime - (best.ideal + world.offset) : 0;
    return { kind: "empty" };
  }

  const delta = pressTime - (best.ideal + world.offset);
  const kind = Math.abs(delta) <= CHOP.perfect + WINDOW_SLACK ? "perfect" : "good";
  best.judgment = kind;
  world.streak += 1;
  world.lastDelta = delta;
  const points = chopPoints(kind, world.streak);
  world.score += points;
  if (kind === "perfect") world.perfects += 1;
  else world.goods += 1;
  return { kind, note: best, points, delta };
}

export function setChopOffset(world, ms) {
  world.offset = clampOffsetMs(ms) / 1000;
}

export function forceChop(world, kind) {
  if (world.mode !== "play") return;
  world.paused = false;
  for (const note of world.notes) {
    if (note.judgment) continue;
    if (kind === "win") {
      note.judgment = "perfect";
      world.streak += 1;
      world.perfects += 1;
      world.score += chopPoints("perfect", world.streak);
    } else {
      note.judgment = "miss";
      world.streak = 0;
      world.misses += 1;
    }
  }
  finish(world);
}

export function chopSnapshot(world) {
  return {
    mode: world.mode,
    time: world.time,
    paused: world.paused,
    offset: world.offset,
    score: world.score,
    streak: world.streak,
    perfects: world.perfects,
    goods: world.goods,
    misses: world.misses,
    emptyMisses: world.emptyMisses,
    failLine: world.failLine,
    countdown: countdownLeft(world),
    lastDelta: world.lastDelta,
    seed: world.seed,
    notes: world.notes.map((note) => ({
      index: note.index,
      kind: note.kind,
      spawn: note.spawn,
      ideal: note.ideal,
      judgment: note.judgment,
    })),
  };
}
