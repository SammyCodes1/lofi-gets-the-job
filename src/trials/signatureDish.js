import { createParticles } from "../render/particles.js";
import { hitRect } from "../render/ui.js";
import { ingredientColor } from "./huntDraw.js";
import { DISH_SHELF, DISH_UI, drawDishCard, drawDishWorld } from "./dishDraw.js";
import {
  DISH,
  dishSnapshot,
  dishTap,
  createDish,
  forceDish,
  showAgain,
  stepDish,
} from "./dishSim.js";

const POT = { x: 610, y: 286 };

function buttonsFor(world) {
  if (!world) return [];
  if (world.mode === "fail") return [DISH_UI.retry, DISH_UI.back];
  if (world.mode === "win") return [DISH_UI.done];
  return [...DISH_SHELF, DISH_UI.hint];
}

function hintReady(world) {
  return world.phase === "turn" && !world.hints[world.round];
}

export function createDishScene(game) {
  const particles = createParticles();
  let world = null;
  let tries = 0;
  let stored = false;
  let ready = 0;
  let armed = "";
  let hotId = "";
  let pressedId = "";
  let clock = 0;
  let spark = 0;
  let shake = 0;
  const drops = [];
  const smoke = [];

  function fresh() {
    tries += 1;
    const seed = (Math.floor(Math.random() * 0x7fffffff) ^ (tries * 0x9e3779b1)) >>> 0;
    return createDish(seed);
  }

  function saveWin() {
    if (stored || world.mode !== "win") return;
    stored = true;
    const prev = game.storage.get();
    const scores = {
      hunt: prev.scores.hunt,
      chop: prev.scores.chop,
      dish: Math.max(prev.scores.dish, world.score),
    };
    game.storage.setScores(scores);
    const total = scores.hunt + scores.chop + scores.dish;
    if (total > prev.bestTotal) game.storage.setBest(total);
  }

  function puff() {
    for (let i = 0; i < 7; i++) {
      smoke.push({
        x: POT.x + (Math.random() - 0.5) * 36,
        y: POT.y - 10,
        vy: -28 - Math.random() * 36,
        life: 0.7,
        max: 0.7,
        r: 7 + Math.random() * 8,
      });
    }
    game.audio?.burp();
  }

  function choose(kind) {
    const button = DISH_SHELF.find((item) => item.id === kind);
    const result = dishTap(world, kind);
    if (result.result === "ignore") return;
    if (result.result === "wrong" || result.result === "fail") {
      shake = 0.22;
      puff();
      return;
    }
    if (button) {
      drops.push({
        kind,
        x: button.x + 28,
        y: button.y + 20,
        life: 0.32,
        max: 0.32,
      });
    }
  }

  function pressButtons(input, buttons) {
    hotId = "";
    pressedId = "";
    for (const button of buttons) {
      if (button.id === "hint" && !hintReady(world)) continue;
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
    name: "dish",
    enter() {
      world = fresh();
      stored = false;
      ready = 0;
      armed = "";
      hotId = "";
      pressedId = "";
      clock = 0;
      spark = 0;
      shake = 0;
      drops.length = 0;
      smoke.length = 0;
      particles.clear();
    },
    pointerHot(point) {
      return buttonsFor(world).some((button) => {
        if (button.id === "hint" && world && !hintReady(world)) return false;
        return hitRect(button, point);
      });
    },
    debugButtons() {
      return buttonsFor(world).map((button) => ({ ...button }));
    },
    debugState() {
      return world ? { ...dishSnapshot(world), shake } : null;
    },
    update(dt, input) {
      if (!world) return;
      clock += dt;
      for (const drop of drops) drop.life -= dt;
      for (let i = drops.length - 1; i >= 0; i--) {
        if (drops[i].life > 0) continue;
        particles.burst(POT.x, POT.y, ingredientColor(drops[i].kind));
        drops.splice(i, 1);
      }
      const rise = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches ? 0.15 : 1;
      for (const puff of smoke) {
        puff.life -= dt;
        puff.y += puff.vy * dt * rise;
      }
      for (let i = smoke.length - 1; i >= 0; i--) {
        if (smoke[i].life <= 0) smoke.splice(i, 1);
      }
      particles.update(dt);
      shake = Math.max(0, shake - dt);

      const force = globalThis.__lofiForce;
      if (force === "win" || force === "fail") {
        globalThis.__lofiForce = null;
        forceDish(world, force);
        saveWin();
      }

      if (world.mode !== "play") {
        const fired = pressButtons(input, buttonsFor(world));
        if (fired === "retry") this.enter();
        else if (fired === "next") game.dishWon();
        else if (fired === "back") game.dishDone();
        return;
      }

      if (ready < 0.35) {
        ready += dt;
        return;
      }

      const fired = pressButtons(input, buttonsFor(world));
      if (fired === "hint") showAgain(world);
      else if (fired) choose(fired);
      else if (input.wasPressed("KeyH")) showAgain(world);
      else {
        DISH.kinds.forEach((kind, index) => {
          if (input.wasPressed(`Digit${index + 1}`)) choose(kind);
        });
      }

      if (world.phase === "finale") {
        spark += dt;
        if (spark >= 0.22) {
          spark = 0;
          particles.burst(POT.x, POT.y - 20, "#f0c27a");
        }
      }

      const events = stepDish(world, dt);
      for (let i = 0; i < events.bells; i++) game.audio?.bell();
      saveWin();
    },
    render(ctx) {
      if (!world) return;
      const view = { drops, smoke, particles, clock, shake, ready: ready >= 0.35 };
      drawDishWorld(ctx, world, view, hotId, pressedId);
      if (world.mode !== "play") {
        drawDishCard(ctx, world, buttonsFor(world), hotId, pressedId);
      }
    },
  };
}
