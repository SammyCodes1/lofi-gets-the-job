import { config } from "../../config.js";
import { setLofiHead } from "../render/lofi.js";

const HEAD_URL = "assets/lofi-head.png";
const MAX_WAIT = 3;
const MIN_WAIT = 0.45;

function makeFlakes() {
  const flakes = [];
  for (let i = 0; i < 24; i++) {
    flakes.push({
      x: Math.random() * config.width,
      y: Math.random() * config.height,
      r: 1 + Math.random() * 1.8,
      s: 18 + Math.random() * 30,
    });
  }
  return flakes;
}

export function createBootScene(game) {
  const flakes = makeFlakes();
  let elapsed = 0;
  let settled = false;
  let image = null;
  let left = false;

  function begin() {
    settled = false;
    image = null;
    const img = new Image();
    img.onload = () => {
      image = img.naturalWidth > 0 ? img : null;
      settled = true;
    };
    img.onerror = () => {
      image = null;
      settled = true;
    };
    img.src = HEAD_URL;
  }

  return {
    name: "boot",
    enter() {
      elapsed = 0;
      left = false;
      begin();
    },
    debugState() {
      return {
        elapsed,
        settled,
        found: Boolean(image),
      };
    },
    update(dt) {
      elapsed += dt;
      for (const flake of flakes) {
        flake.y += flake.s * dt;
        if (flake.y > config.height + 4) flake.y = -4;
      }
      const waitedLongEnough = settled && elapsed >= MIN_WAIT;
      const timedOut = elapsed >= MAX_WAIT;
      if (left || (!waitedLongEnough && !timedOut)) return;
      left = true;
      setLofiHead(image);
      game.finishBoot();
    },
    render(ctx) {
      const sky = ctx.createLinearGradient(0, 0, 0, config.height);
      sky.addColorStop(0, "#141228");
      sky.addColorStop(1, "#2c3f72");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, config.width, config.height);
      for (const flake of flakes) {
        ctx.fillStyle = "rgba(247, 251, 255, 0.8)";
        ctx.beginPath();
        ctx.arc(flake.x, flake.y, flake.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.save();
      ctx.textAlign = "center";
      ctx.textBaseline = "alphabetic";
      ctx.font = '48px "Palatino Linotype", Palatino, Georgia, serif';
      ctx.fillStyle = "#f6f1e6";
      ctx.fillText("Lofi Gets the Job", config.width / 2, 210);
      ctx.font = "16px Segoe UI, system-ui, sans-serif";
      ctx.fillStyle = "#d5def2";
      const label = !settled ? "Looking for Lofi" : image ? "Found his face" : "Drawing him by hand";
      ctx.fillText(label, config.width / 2, 258);
      ctx.restore();

      const progress = settled ? 1 : Math.min(1, elapsed / MAX_WAIT);
      const bar = { x: 300, y: 300, w: 360, h: 12 };
      ctx.fillStyle = "rgba(20, 24, 48, 0.8)";
      ctx.beginPath();
      ctx.roundRect(bar.x, bar.y, bar.w, bar.h, 6);
      ctx.fill();
      ctx.fillStyle = "#f0c27a";
      ctx.beginPath();
      ctx.roundRect(bar.x, bar.y, Math.max(12, bar.w * progress), bar.h, 6);
      ctx.fill();
    },
  };
}
