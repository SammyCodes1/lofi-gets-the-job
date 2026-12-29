import { config } from "../../config.js";
import { drawLofi } from "../render/lofi.js";
import { drawMochi } from "../render/mochi.js";
import { drawButton, hitRect } from "../render/ui.js";

const NEXT = { id: "next", label: "Continue", x: 330, y: 424, w: 300, h: 48 };
const COLORS = ["#f0c27a", "#7dba8a", "#9ecbff", "#e07a7a", "#f6f1e6", "#3c86d8"];
const LINE = "Head cook of the Frosty Ladle.";

function makeConfetti() {
  const bits = [];
  for (let i = 0; i < 54; i++) {
    bits.push({
      x: Math.random() * config.width,
      // Some bits are already in frame so the fall reads the moment the scene opens.
      y: i < 28 ? Math.random() * 260 : -24 - Math.random() * 220,
      vx: (Math.random() - 0.5) * 36,
      vy: 48 + Math.random() * 70,
      spin: Math.random() * Math.PI,
      vr: (Math.random() - 0.5) * 3,
      w: 7 + Math.random() * 5,
      h: 4 + Math.random() * 3,
      color: COLORS[i % COLORS.length],
    });
  }
  return bits;
}

export function createHiringScene(game) {
  let time = 0;
  let bits = [];
  let scores = { hunt: 0, chop: 0, dish: 0 };
  let total = 0;
  let hot = false;
  let pressed = false;
  let armed = false;
  let left = false;

  function drawDiner(ctx) {
    ctx.fillStyle = "#1a2344";
    ctx.beginPath();
    ctx.roundRect(28, 188, 210, 168, 8);
    ctx.fill();
    ctx.fillStyle = "#12182e";
    ctx.beginPath();
    ctx.moveTo(16, 198);
    ctx.lineTo(133, 132);
    ctx.lineTo(250, 198);
    ctx.fill();
    const glow = ctx.createRadialGradient(110, 252, 6, 110, 252, 56);
    glow.addColorStop(0, "rgba(255, 198, 110, 0.95)");
    glow.addColorStop(1, "rgba(255, 198, 110, 0)");
    ctx.fillStyle = glow;
    ctx.fillRect(70, 214, 90, 68);
    ctx.fillStyle = "#ffc56a";
    ctx.fillRect(88, 232, 38, 26);
  }

  return {
    name: "hiring",
    enter() {
      time = 0;
      bits = makeConfetti();
      hot = false;
      pressed = false;
      armed = false;
      left = false;
      const prev = game.storage.get();
      scores = {
        hunt: prev.scores.hunt,
        chop: prev.scores.chop,
        dish: prev.scores.dish,
      };
      total = scores.hunt + scores.chop + scores.dish;
      game.storage.setBest(Math.max(prev.bestTotal, total));
      game.audio?.bell();
    },
    pointerHot(point) {
      return hitRect(NEXT, point);
    },
    debugButtons() {
      return [{ ...NEXT }];
    },
    debugState() {
      const saved = game.storage.get();
      return {
        hunt: scores.hunt,
        chop: scores.chop,
        dish: scores.dish,
        total,
        best: saved.bestTotal,
        line: LINE,
      };
    },
    update(dt, input) {
      time += dt;
      const slow = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches ? 0.25 : 1;
      for (const bit of bits) {
        bit.y += bit.vy * dt * slow;
        bit.x += bit.vx * dt;
        bit.spin += bit.vr * dt;
        if (bit.y > config.height + 12) {
          bit.y = -12;
          bit.x = Math.random() * config.width;
        }
      }
      hot = hitRect(NEXT, input.pointer);
      pressed = hot && input.pointer.down;
      if (input.pointer.justDown && hot) armed = true;
      if (input.pointer.justUp && armed && hot) {
        armed = false;
        if (!left && game.hiringDone()) left = true;
      } else if (!input.pointer.down && !input.pointer.justUp) {
        armed = false;
      }
    },
    render(ctx) {
      const sky = ctx.createLinearGradient(0, 0, 0, 420);
      sky.addColorStop(0, "#141228");
      sky.addColorStop(1, "#6e82ad");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, config.width, config.height);
      drawDiner(ctx);
      ctx.fillStyle = "#e4ebf6";
      ctx.beginPath();
      ctx.moveTo(0, 372);
      ctx.lineTo(config.width, 356);
      ctx.lineTo(config.width, config.height);
      ctx.lineTo(0, config.height);
      ctx.fill();

      drawMochi(ctx, 250, 392, {
        expression: "impressed",
        time,
        scale: 0.72,
        talk: time < 1.4,
      });
      drawLofi(ctx, 470, 386, { anim: "hat", time, scale: 0.78 });

      for (const bit of bits) {
        ctx.save();
        ctx.translate(bit.x, bit.y);
        ctx.rotate(bit.spin);
        ctx.fillStyle = bit.color;
        ctx.fillRect(-bit.w / 2, -bit.h / 2, bit.w, bit.h);
        ctx.restore();
      }

      ctx.fillStyle = "#1b2440";
      ctx.strokeStyle = "#9aafd8";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(560, 48, 360, 250, 16);
      ctx.fill();
      ctx.stroke();
      ctx.textAlign = "left";
      ctx.textBaseline = "alphabetic";
      ctx.fillStyle = "#f0c27a";
      ctx.font = "700 13px Segoe UI, system-ui, sans-serif";
      ctx.fillText("HIRING CEREMONY", 584, 80);
      ctx.fillStyle = "#f6f1e6";
      ctx.font = '28px "Palatino Linotype", Palatino, Georgia, serif';
      ctx.fillText("The hat fits.", 584, 118);
      ctx.font = "18px Segoe UI, system-ui, sans-serif";
      ctx.fillStyle = "#d5def2";
      ctx.fillText(LINE, 584, 148);
      const rows = [
        ["Hunt", scores.hunt],
        ["Chop", scores.chop],
        ["Dish", scores.dish],
      ];
      ctx.font = "600 18px Segoe UI, system-ui, sans-serif";
      rows.forEach((row, index) => {
        const y = 182 + index * 26;
        ctx.fillStyle = "#d5def2";
        ctx.fillText(row[0], 584, y);
        ctx.fillStyle = "#f6f1e6";
        ctx.textAlign = "right";
        ctx.fillText(String(row[1]), 888, y);
        ctx.textAlign = "left";
      });
      ctx.fillStyle = "#f0c27a";
      ctx.font = "700 20px Segoe UI, system-ui, sans-serif";
      ctx.fillText("Total", 584, 272);
      ctx.textAlign = "right";
      ctx.fillText(String(total), 888, 272);
      ctx.textAlign = "left";
      drawButton(ctx, NEXT, { hover: hot, pressed });
    },
  };
}
