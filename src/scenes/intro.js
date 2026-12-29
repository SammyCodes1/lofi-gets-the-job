import { config } from "../../config.js";
import { createDialogue } from "../render/dialogue.js";
import { drawLofi } from "../render/lofi.js";
import { drawMochi } from "../render/mochi.js";

export const INTRO_LINES = [
  { speaker: "Lofi", text: "Yawn... Chef Mochi, I need a job. And soup." },
  { speaker: "Mochi", text: "Head cook? You look half asleep." },
  { speaker: "Lofi", text: "I cook better when I am sleepy. Mostly." },
  { speaker: "Mochi", text: "Three trials. No shortcuts, no naps." },
  { speaker: "Mochi", text: "Pass them and the hat is yours." },
];

const CAST = [
  { lofi: "idle", mochi: "neutral" },
  { lofi: "idle", mochi: "neutral" },
  { lofi: "idle", mochi: "neutral" },
  { lofi: "idle", mochi: "angry" },
  { lofi: "happy", mochi: "impressed" },
];

function makeFlakes() {
  const flakes = [];
  for (let i = 0; i < 28; i++) {
    flakes.push({
      x: Math.random() * config.width,
      y: Math.random() * 360,
      r: 1 + Math.random() * 1.6,
      s: 16 + Math.random() * 28,
      sway: Math.random() * 6,
    });
  }
  return flakes;
}

export function createIntroScene(game) {
  const flakes = makeFlakes();
  const dialogue = createDialogue(INTRO_LINES, () => game.introDone());
  let time = 0;

  function drawDiner(ctx) {
    ctx.fillStyle = "#1a2344";
    ctx.beginPath();
    ctx.roundRect(500, 118, 400, 274, 8);
    ctx.fill();
    ctx.fillStyle = "#12182e";
    ctx.beginPath();
    ctx.moveTo(490, 130);
    ctx.lineTo(700, 48);
    ctx.lineTo(910, 130);
    ctx.fill();
    const glow = ctx.createRadialGradient(640, 210, 8, 640, 210, 70);
    glow.addColorStop(0, "rgba(255, 198, 110, 0.95)");
    glow.addColorStop(1, "rgba(255, 198, 110, 0)");
    ctx.fillStyle = glow;
    ctx.fillRect(580, 150, 130, 120);
    ctx.fillStyle = "#ffc56a";
    ctx.fillRect(612, 186, 54, 40);
    ctx.fillStyle = "#8a4e28";
    ctx.fillRect(760, 214, 62, 120);
    ctx.fillStyle = "#f0c27a";
    ctx.fillRect(786, 268, 8, 8);
  }

  return {
    name: "intro",
    enter() {
      time = 0;
      dialogue.reset();
    },
    pointerHot() {
      return true;
    },
    debugState() {
      return dialogue.debug();
    },
    update(dt, input) {
      time += dt;
      for (const flake of flakes) {
        flake.y += flake.s * dt;
        flake.x += Math.sin(time + flake.sway) * 8 * dt;
        if (flake.y > 390) flake.y = -6;
      }
      dialogue.update(dt, input);
    },
    render(ctx) {
      const sky = ctx.createLinearGradient(0, 0, 0, 420);
      sky.addColorStop(0, "#141228");
      sky.addColorStop(1, "#6e82ad");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, config.width, config.height);
      ctx.fillStyle = "rgba(243, 234, 208, 0.9)";
      ctx.beginPath();
      ctx.arc(120, 78, 22, 0, Math.PI * 2);
      ctx.fill();
      for (const flake of flakes) {
        ctx.fillStyle = "rgba(247, 251, 255, 0.85)";
        ctx.beginPath();
        ctx.arc(flake.x, flake.y, flake.r, 0, Math.PI * 2);
        ctx.fill();
      }
      drawDiner(ctx);
      ctx.fillStyle = "#e4ebf6";
      ctx.beginPath();
      ctx.moveTo(0, 372);
      ctx.lineTo(config.width, 356);
      ctx.lineTo(config.width, 400);
      ctx.lineTo(0, 400);
      ctx.fill();

      const state = dialogue.debug();
      const cast = CAST[state.index] || CAST[0];
      const lofiTalks = state.speaker === "Lofi";
      drawLofi(ctx, 250, 392, {
        anim: cast.lofi,
        time,
        talk: lofiTalks && state.shown > 0,
      });
      drawMochi(ctx, 690, 398, {
        expression: cast.mochi,
        time,
        talk: !lofiTalks && state.shown > 0,
      });
      dialogue.render(ctx);
    },
  };
}
