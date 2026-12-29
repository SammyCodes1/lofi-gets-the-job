import { config } from "../../config.js";
import { drawButton, hitRect } from "../render/ui.js";

// The scene is entered at the start of the fade-in, so the hold includes that veil.
const HOLD = 2.32;

export const TRANSITIONS = {
  chop: {
    kicker: "Trial Two",
    title: "The Chopping Rhythm",
    line: "The knife has a tempo. Lofi hopes he does too.",
  },
  dish: {
    kicker: "Trial Three",
    title: "The Signature Dish",
    line: "Watch the shelf. The soup will not take notes.",
  },
};

const SKIP = { id: "skip", label: "Skip", x: 330, y: 424, w: 300, h: 48 };

export function createTransitionScene(card, onDone) {
  let time = 0;
  let left = false;
  let hot = false;
  let pressed = false;
  let armed = false;

  function leave() {
    if (left) return;
    if (onDone()) left = true;
  }

  return {
    name: "transition",
    enter() {
      time = 0;
      left = false;
      hot = false;
      pressed = false;
      armed = false;
    },
    pointerHot(point) {
      return hitRect(SKIP, point);
    },
    debugButtons() {
      return [{ ...SKIP }];
    },
    debugState() {
      return {
        time,
        kicker: card.kicker,
        title: card.title,
        line: card.line,
      };
    },
    update(dt, input) {
      time += dt;
      hot = hitRect(SKIP, input.pointer);
      pressed = hot && input.pointer.down;
      if (input.pointer.justDown && hot) armed = true;
      if (!input.pointer.down && !input.pointer.justUp) armed = false;
      const skipKey = input.wasPressed("Space") || input.wasPressed("Enter");
      // A tap anywhere skips. The mute control clears justUp before the scene sees it.
      if (time >= HOLD || skipKey || input.pointer.justUp) leave();
    },
    render(ctx) {
      const sky = ctx.createLinearGradient(0, 0, 0, config.height);
      sky.addColorStop(0, "#141228");
      sky.addColorStop(1, "#2c3f72");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, config.width, config.height);
      const glow = ctx.createRadialGradient(480, 250, 20, 480, 250, 280);
      glow.addColorStop(0, "rgba(255, 198, 110, 0.28)");
      glow.addColorStop(1, "rgba(255, 198, 110, 0)");
      ctx.fillStyle = glow;
      ctx.fillRect(200, 40, 560, 420);

      ctx.fillStyle = "#1b2440";
      ctx.strokeStyle = "#9aafd8";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(120, 118, 720, 250, 18);
      ctx.fill();
      ctx.stroke();

      ctx.textAlign = "center";
      ctx.textBaseline = "alphabetic";
      ctx.fillStyle = "#f0c27a";
      ctx.font = "700 13px Segoe UI, system-ui, sans-serif";
      ctx.fillText(card.kicker.toUpperCase(), 480, 168);
      ctx.fillStyle = "#f6f1e6";
      ctx.font = '36px "Palatino Linotype", Palatino, Georgia, serif';
      ctx.fillText(card.title, 480, 220);
      ctx.font = "22px Segoe UI, system-ui, sans-serif";
      ctx.fillStyle = "#d5def2";
      ctx.fillText(card.line, 480, 272);
      ctx.font = "16px Segoe UI, system-ui, sans-serif";
      ctx.fillStyle = "#8b95b0";
      ctx.fillText("Space, tap, or wait.", 480, 322);
      drawButton(ctx, SKIP, { hover: hot, pressed });
    },
  };
}
