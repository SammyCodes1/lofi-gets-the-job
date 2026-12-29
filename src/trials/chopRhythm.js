import { createParticles } from "../render/particles.js";
import { hitRect } from "../render/ui.js";
import { ingredientColor } from "./huntDraw.js";
import {
  CHOP_UI,
  drawChopCard,
  drawChopHud,
  drawChopPause,
  drawChopWorld,
} from "./chopDraw.js";
import {
  chopAt,
  chopSnapshot,
  createChop,
  forceChop,
  setChopOffset,
  stepChop,
} from "./chopSim.js";

const FLOAT_COLOR = {
  perfect: "#f0c27a",
  good: "#9ecbff",
  miss: "#e07a7a",
  empty: "#e07a7a",
};

function buttonsFor(world) {
  if (!world) return [];
  if (world.mode === "fail") return [CHOP_UI.retry, CHOP_UI.back];
  if (world.mode === "win") return [CHOP_UI.done];
  if (world.paused) return [CHOP_UI.slider, CHOP_UI.resume, CHOP_UI.leave];
  return [CHOP_UI.pause];
}

function offsetFromX(x) {
  const track = CHOP_UI.slider;
  const t = (x - track.x) / track.w;
  return Math.round(-150 + Math.max(0, Math.min(1, t)) * 300);
}

export function createChopScene(game) {
  const particles = createParticles();
  let world = null;
  let tries = 0;
  let stored = false;
  let ready = 0;
  let armed = "";
  let hotId = "";
  let pressedId = "";
  let dragging = false;
  let knife = 0;
  let shake = 0;
  let clock = 0;
  const floaters = [];
  const halves = [];

  function fresh() {
    tries += 1;
    const seed = (Math.floor(Math.random() * 0x7fffffff) ^ (tries * 0x85ebca6b)) >>> 0;
    const offset = game.storage.get().audioOffsetMs;
    return createChop(seed, offset);
  }

  function saveWin() {
    if (stored || world.mode !== "win") return;
    stored = true;
    const prev = game.storage.get();
    const scores = {
      hunt: prev.scores.hunt,
      chop: Math.max(prev.scores.chop, world.score),
      dish: prev.scores.dish,
    };
    game.storage.setScores(scores);
    const total = scores.hunt + scores.chop + scores.dish;
    if (total > prev.bestTotal) game.storage.setBest(total);
  }

  function floater(kind) {
    const text = kind === "perfect" ? "Perfect" : kind === "good" ? "Good" : "Miss";
    floaters.push({
      text,
      x: 360,
      y: 250,
      life: 0.6,
      max: 0.6,
      color: FLOAT_COLOR[kind] || "#f6f1e6",
    });
  }

  function onChop() {
    const result = chopAt(world, world.time);
    if (result.kind === "ignore") return;
    knife = 1;
    if (result.kind === "empty") {
      shake = 0.16;
      floater("empty");
      game.audio?.miss();
      return;
    }
    floater(result.kind);
    if (result.kind === "perfect") game.audio?.perfect();
    else if (result.kind === "good") game.audio?.good();
    else game.audio?.miss();
    if (result.note && result.kind !== "miss") {
      particles.burst(360, 318, ingredientColor(result.note.kind));
      halves.push(
        { kind: result.note.kind, x: 348, y: 318, vx: -90, vy: -40, spin: -0.4, life: 0.45, max: 0.45 },
        { kind: result.note.kind, x: 372, y: 318, vx: 90, vy: -24, spin: 0.4, life: 0.45, max: 0.45 },
      );
    }
  }

  function pressButtons(input, buttons) {
    hotId = "";
    pressedId = "";
    for (const button of buttons) {
      if (button.id === "slider") continue;
      if (!hitRect(button, input.pointer)) continue;
      hotId = button.id;
      if (input.pointer.down) pressedId = button.id;
    }
    if (input.pointer.justDown && hotId) armed = hotId;
    let fired = "";
    if (input.pointer.justUp && armed && armed === hotId) {
      fired = armed;
      armed = "";
    } else if (!input.pointer.down && !input.pointer.justUp) {
      armed = "";
    }
    return fired;
  }

  return {
    name: "chop",
    enter() {
      world = fresh();
      stored = false;
      ready = 0;
      armed = "";
      hotId = "";
      pressedId = "";
      dragging = false;
      knife = 0;
      shake = 0;
      clock = 0;
      floaters.length = 0;
      halves.length = 0;
      particles.clear();
    },
    pointerHot(point) {
      return buttonsFor(world).some((button) => button.id !== "slider" && hitRect(button, point));
    },
    debugButtons() {
      return buttonsFor(world).map((button) => ({ ...button }));
    },
    debugState() {
      return world ? chopSnapshot(world) : null;
    },
    update(dt, input) {
      if (!world) return;
      clock += dt;
      knife = Math.max(0, knife - dt / 0.14);
      shake = Math.max(0, shake - dt);
      for (const item of floaters) {
        item.life -= dt;
        item.y -= 26 * dt;
      }
      for (let i = floaters.length - 1; i >= 0; i--) {
        if (floaters[i].life <= 0) floaters.splice(i, 1);
      }
      for (const half of halves) {
        half.life -= dt;
        half.x += half.vx * dt;
        half.y += half.vy * dt;
        half.vy += 280 * dt;
        half.spin += dt * 2;
      }
      for (let i = halves.length - 1; i >= 0; i--) {
        if (halves[i].life <= 0) halves.splice(i, 1);
      }
      particles.update(dt);

      const force = globalThis.__lofiForce;
      if (force === "win" || force === "fail") {
        globalThis.__lofiForce = null;
        forceChop(world, force);
        saveWin();
      }

      if (world.mode !== "play") {
        const fired = pressButtons(input, buttonsFor(world));
        if (fired === "retry") this.enter();
        else if (fired === "next") game.chopWon();
        else if (fired === "back") game.chopDone();
        return;
      }

      if (ready < 0.35) {
        ready += dt;
        return;
      }

      if (world.paused) {
        const track = CHOP_UI.slider;
        if (input.pointer.justDown && hitRect(track, input.pointer)) dragging = true;
        if (dragging && input.pointer.down) {
          const ms = offsetFromX(input.pointer.x);
          game.storage.setAudioOffset(ms);
          setChopOffset(world, ms);
        }
        if (!input.pointer.down) dragging = false;
        const fired = pressButtons(input, buttonsFor(world));
        if (fired === "resume" || input.wasPressed("Escape")) world.paused = false;
        else if (fired === "back") game.chopDone();
        return;
      }

      const fired = pressButtons(input, buttonsFor(world));
      if (fired === "pause" || input.wasPressed("Escape")) {
        world.paused = true;
      } else if (input.wasPressed("Space")) {
        onChop();
      } else if (input.pointer.justUp && !hitRect(CHOP_UI.pause, input.pointer)) {
        onChop();
      }

      const events = stepChop(world, dt);
      if (events.ticks.length) game.audio?.tick();
      for (const judged of events.judged) {
        floater("miss");
        game.audio?.miss();
      }
      saveWin();
    },
    render(ctx) {
      if (!world) return;
      const view = { knife, shake, clock, floaters, halves };
      drawChopWorld(ctx, world, view);
      if (world.mode === "play" && !world.paused) {
        drawChopHud(ctx, world, hotId, pressedId);
      } else if (world.paused) {
        drawChopPause(ctx, Math.round(world.offset * 1000), hotId, pressedId);
      } else {
        drawChopCard(ctx, world, buttonsFor(world), hotId, pressedId);
      }
    },
  };
}
