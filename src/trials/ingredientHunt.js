import { createParticles } from "../render/particles.js";
import { hitRect } from "../render/ui.js";
import { drawHuntCard, drawHuntHud, drawHuntWorld, drawStick, ingredientColor } from "./huntDraw.js";
import { HUNT, createHunt, huntSnapshot, stepHunt } from "./huntSim.js";

const RETRY = { id: "retry", label: "Retry This Trial", x: 168, y: 424, w: 300, h: 48 };
const BACK = { id: "back", label: "Back To Title", x: 492, y: 424, w: 300, h: 48 };
const NEXT = { id: "next", label: "Continue", x: 330, y: 424, w: 300, h: 48 };

function buttonsFor(mode) {
  if (mode === "fail") return [RETRY, BACK];
  if (mode === "win") return [NEXT];
  return [];
}

function leftStick(input) {
  if (input.pointerCount() === 0) return null;
  const touch = input.pointers().find((item) => item.type === "touch" && item.originX < HUNT.viewW / 2);
  if (!touch) return null;
  const dx = touch.x - touch.originX;
  const dy = touch.y - touch.originY;
  const len = Math.hypot(dx, dy);
  const max = 54;
  const dead = 12;
  if (len < dead) {
    return { x: 0, y: 0, ox: touch.originX, oy: touch.originY, kx: touch.originX, ky: touch.originY };
  }
  const clamped = Math.min(len, max);
  const nx = dx / len;
  const ny = dy / len;
  const mag = (clamped - dead) / (max - dead);
  return {
    x: nx * mag,
    y: ny * mag,
    ox: touch.originX,
    oy: touch.originY,
    kx: touch.originX + nx * clamped,
    ky: touch.originY + ny * clamped,
  };
}

function wishFrom(input) {
  let x = 0;
  let y = 0;
  if (input.isDown("ArrowLeft") || input.isDown("KeyA")) x -= 1;
  if (input.isDown("ArrowRight") || input.isDown("KeyD")) x += 1;
  if (input.isDown("ArrowUp") || input.isDown("KeyW")) y -= 1;
  if (input.isDown("ArrowDown") || input.isDown("KeyS")) y += 1;
  const stick = leftStick(input);
  if (stick) {
    x += stick.x;
    y += stick.y;
  }
  const len = Math.hypot(x, y);
  if (len > 1) {
    x /= len;
    y /= len;
  }
  return { x, y, stick };
}

export function createHuntScene(game) {
  const particles = createParticles();
  const flakes = Array.from({ length: 16 }, () => ({
    x: Math.random() * HUNT.viewW,
    y: Math.random() * HUNT.viewH,
    r: 1.1 + Math.random() * 1.5,
    s: 14 + Math.random() * 22,
  }));
  let world = null;
  let tries = 0;
  let stored = false;
  let armed = "";
  let hotId = "";
  let pressedId = "";
  let stick = null;
  let shake = 0;

  function fresh() {
    tries += 1;
    for (let i = 0; i < 6; i++) {
      const seed = (Math.floor(Math.random() * 0x7fffffff) ^ (tries * 0x9e3779b1) ^ i) >>> 0;
      try {
        return createHunt(seed);
      } catch {
        // A crowded seed is skipped. The next one still has to fit the gaps.
      }
    }
    throw new Error("Hunt layout failed");
  }

  function saveWin() {
    if (stored || world.mode !== "win") return;
    stored = true;
    const prev = game.storage.get();
    const scores = {
      hunt: Math.max(prev.scores.hunt, world.score),
      chop: prev.scores.chop,
      dish: prev.scores.dish,
    };
    game.storage.setScores(scores);
    const total = scores.hunt + scores.chop + scores.dish;
    if (total > prev.bestTotal) game.storage.setBest(total);
  }

  return {
    name: "hunt",
    enter() {
      world = fresh();
      stored = false;
      armed = "";
      hotId = "";
      pressedId = "";
      stick = null;
      shake = 0;
      particles.clear();
    },
    pointerHot(point) {
      return buttonsFor(world?.mode).some((button) => hitRect(button, point));
    },
    debugButtons() {
      return buttonsFor(world?.mode).map((button) => ({ ...button }));
    },
    debugState() {
      return world ? { ...huntSnapshot(world), shake } : null;
    },
    update(dt, input) {
      if (!world) return;
      for (const flake of flakes) {
        flake.y += flake.s * dt;
        if (flake.y > HUNT.viewH + 6) {
          flake.y = -6;
          flake.x = Math.random() * HUNT.viewW;
        }
      }
      if (world.mode === "play" && world.elapsed < 0.35) {
        // Fade-in still ticks the scene, so the clock waits until the hunt is visible.
        world.elapsed += dt;
        stick = null;
      } else if (world.mode === "play") {
        // Headless tests set this to open a card without waiting out the clock.
        const force = globalThis.__lofiForce;
        if (force) {
          globalThis.__lofiForce = null;
          if (force === "win") {
            for (const item of world.ingredients) item.got = true;
            world.collected = world.ingredients.length;
          } else if (force === "fail") {
            world.time = 0;
          } else if (force === "bump" && world.snowballs.length) {
            // Headless tests overlap Lofi with a snowball so the hit is a real one.
            const ball = world.snowballs.find((item) => (
              world.obstacles.every((solid) => Math.hypot(item.x - solid.x, item.y - solid.y) > 90)
            )) || world.snowballs[0];
            world.x = ball.x;
            world.y = ball.y;
            world.vx = 0;
            world.vy = 0;
          } else if (typeof force.time === "number") {
            world.time = force.time;
          }
        }
        const wish = wishFrom(input);
        stick = wish.stick;
        const events = stepHunt(world, wish, dt);
        if (events.bumped) shake = 0.22;
        if (events.picked) {
          particles.burst(events.picked.x, events.picked.y, ingredientColor(events.picked.kind));
          game.audio?.pop();
        }
        saveWin();
      } else {
        world.elapsed += dt;
        stick = null;
        const buttons = buttonsFor(world.mode);
        hotId = "";
        pressedId = "";
        for (const button of buttons) {
          if (!hitRect(button, input.pointer)) continue;
          hotId = button.id;
          if (input.pointer.down) pressedId = button.id;
        }
        if (input.pointer.justDown && hotId) armed = hotId;
        if (input.pointer.justUp && armed && armed === hotId) {
          const chosen = armed;
          armed = "";
          if (chosen === "retry") this.enter();
          else if (chosen === "next") game.huntWon();
          else game.huntDone();
        } else if (!input.pointer.down && !input.pointer.justUp) {
          armed = "";
        }
      }
      shake = Math.max(0, shake - dt);
      particles.update(dt);
    },
    render(ctx) {
      if (!world) return;
      drawHuntWorld(ctx, world, particles, shake);
      ctx.fillStyle = "rgba(246, 241, 230, 0.8)";
      for (const flake of flakes) {
        ctx.beginPath();
        ctx.arc(flake.x, flake.y, flake.r, 0, Math.PI * 2);
        ctx.fill();
      }
      if (world.mode === "play") {
        drawHuntHud(ctx, world);
        drawStick(ctx, stick);
      } else {
        drawHuntCard(ctx, world, buttonsFor(world.mode), hotId, pressedId);
      }
    },
  };
}
