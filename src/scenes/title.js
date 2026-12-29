import { config } from "../../config.js";
import { drawButton, hitRect } from "../render/ui.js";

const TITLE = "Lofi Gets the Job";

function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeRidge(seed, base, amp, waves) {
  const pts = [];
  const steps = 28;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const y =
      base +
      Math.sin(t * Math.PI * waves + seed) * amp +
      Math.sin(t * Math.PI * waves * 2.1 + seed * 1.7) * amp * 0.35;
    pts.push({ x: t * config.width, y });
  }
  return pts;
}

function ridgeY(pts, x) {
  const steps = pts.length - 1;
  const f = Math.max(0, Math.min(0.999, x / config.width)) * steps;
  const i = Math.floor(f);
  const t = f - i;
  return pts[i].y * (1 - t) + pts[i + 1].y * t;
}

function drawLayer(ctx, pts, color, shift, extras) {
  const wrapped = ((shift % config.width) + config.width) % config.width;
  for (const base of [0, config.width]) {
    const ox = base - wrapped;
    ctx.beginPath();
    ctx.moveTo(ox, config.height);
    for (const point of pts) ctx.lineTo(point.x + ox, point.y);
    ctx.lineTo(config.width + ox, config.height);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
    if (extras) extras(ctx, ox);
  }
}

function drawPine(ctx, x, ground) {
  ctx.fillStyle = "#162038";
  ctx.beginPath();
  ctx.moveTo(x, ground - 46);
  ctx.lineTo(x - 10, ground - 20);
  ctx.lineTo(x + 10, ground - 20);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x, ground - 32);
  ctx.lineTo(x - 14, ground);
  ctx.lineTo(x + 14, ground);
  ctx.fill();
}

function drawDiner(ctx, x, ground) {
  const y = ground - 36;
  ctx.fillStyle = "#1a2038";
  ctx.fillRect(x, y, 74, 36);
  ctx.beginPath();
  ctx.moveTo(x - 8, y);
  ctx.lineTo(x + 37, y - 24);
  ctx.lineTo(x + 82, y);
  ctx.closePath();
  ctx.fill();
  const glow = ctx.createRadialGradient(x + 50, y + 16, 2, x + 50, y + 16, 36);
  glow.addColorStop(0, "rgba(255, 196, 110, 0.9)");
  glow.addColorStop(1, "rgba(255, 196, 110, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(x + 18, y - 8, 64, 48);
  ctx.fillStyle = "#ffc56a";
  ctx.fillRect(x + 42, y + 10, 18, 13);
  ctx.fillStyle = "#c9843a";
  ctx.fillRect(x + 18, y + 16, 12, 20);
}

function makeFlakes(count) {
  const rand = mulberry32(99);
  const flakes = [];
  for (let i = 0; i < count; i++) {
    flakes.push({
      x: rand() * config.width,
      y: rand() * config.height,
      z: rand(),
      r: 0.7 + rand() * 1.8,
      sway: rand() * Math.PI * 2,
    });
  }
  flakes.sort((a, b) => a.z - b.z);
  return flakes;
}

function layoutButtons() {
  const w = 280;
  const h = 46;
  const gap = 10;
  const labels = [
    ["play", "Play"],
    ["how", "How to Play"],
    ["board", "Leaderboard"],
    ["wallet", "Connect Wallet"],
  ];
  return labels.map(([id, label], index) => ({
    id,
    label,
    x: 72,
    y: 206 + index * (h + gap),
    w,
    h,
  }));
}

export function createTitleScene(game) {
  const far = makeRidge(12, 236, 26, 2.1);
  const mid = makeRidge(28, 312, 32, 2.5);
  const near = makeRidge(7, 386, 16, 3);
  const flakes = makeFlakes(78);
  const buttons = layoutButtons();
  const stars = [];
  const rand = mulberry32(4);
  for (let i = 0; i < 28; i++) {
    stars.push({ x: rand() * config.width, y: rand() * 220, p: rand() * Math.PI * 2 });
  }
  const pines = [470, 600, 900];
  let time = 0;
  let look = 0;
  let hotId = "";
  let pressedId = "";
  let armedId = "";
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let reduce = motion.matches;
  motion.addEventListener("change", () => {
    reduce = motion.matches;
  });

  function drawNearExtras(ctx, ox) {
    for (const pine of pines) drawPine(ctx, pine + ox, ridgeY(near, pine));
    drawDiner(ctx, 740 + ox, ridgeY(near, 740));
  }

  return {
    name: "title",
    enter() {},
    exit() {},
    pointerHot(point) {
      return buttons.some((button) => hitRect(button, point));
    },
    debugButtons() {
      return buttons.map((button) => ({ ...button }));
    },
    update(dt, input) {
      time += dt;
      const speed = reduce ? 0.35 : 1;
      for (const flake of flakes) {
        flake.y += (16 + flake.z * 42) * dt * speed;
        flake.x += Math.sin(time * 0.6 + flake.sway) * (8 + flake.z * 14) * dt;
        if (flake.y > config.height + 8) {
          flake.y = -8;
          flake.x = Math.random() * config.width;
        }
        if (flake.x < -12) flake.x = config.width + 12;
        if (flake.x > config.width + 12) flake.x = -12;
      }
      if (!reduce && input.pointer.x >= 0) {
        look = Math.max(-1, Math.min(1, (input.pointer.x - config.width / 2) / (config.width / 2)));
      } else {
        look = 0;
      }
      const walletButton = buttons.find((button) => button.id === "wallet");
      if (walletButton) walletButton.label = game.walletLabel();
      hotId = "";
      pressedId = "";
      for (const button of buttons) {
        if (!hitRect(button, input.pointer)) continue;
        hotId = button.id;
        if (input.pointer.down) pressedId = button.id;
      }
      // Activate on release so the pressed paint stays while the finger is down.
      if (input.pointer.justDown && hotId) armedId = hotId;
      if (input.pointer.justUp && armedId && armedId === hotId) {
        const chosen = armedId;
        armedId = "";
        if (chosen === "play") game.startIntro();
        else if (chosen === "how") game.startHow();
        else if (chosen === "board") game.openBoard();
        else if (chosen === "wallet") game.openWallet();
      } else if (!input.pointer.down && !input.pointer.justUp) {
        armedId = "";
      }
    },
    render(ctx) {
      const sky = ctx.createLinearGradient(0, 0, 0, 430);
      sky.addColorStop(0, "#141228");
      sky.addColorStop(0.55, "#2c3f72");
      sky.addColorStop(1, "#8e9ec4");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, config.width, config.height);

      const halo = ctx.createRadialGradient(760, 86, 8, 760, 86, 78);
      halo.addColorStop(0, "rgba(243, 234, 208, 0.9)");
      halo.addColorStop(0.35, "rgba(243, 234, 208, 0.2)");
      halo.addColorStop(1, "rgba(243, 234, 208, 0)");
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(760, 86, 78, 0, Math.PI * 2);
      ctx.fill();

      for (const star of stars) {
        const twinkle = reduce ? 0.7 : 0.45 + 0.4 * (0.5 + 0.5 * Math.sin(time * 1.4 + star.p));
        ctx.globalAlpha = twinkle;
        ctx.fillStyle = "#f4f0e4";
        ctx.fillRect(star.x, star.y, 2, 2);
      }
      ctx.globalAlpha = 1;

      const drift = reduce ? 0 : time;
      drawLayer(ctx, far, "#6d789e", drift * 6 + look * 8);
      drawLayer(ctx, mid, "#445488", drift * 14 + look * 16);
      drawLayer(ctx, near, "#2a365c", drift * 24 + look * 26, drawNearExtras);

      ctx.beginPath();
      ctx.moveTo(0, 430);
      for (let x = 0; x <= config.width; x += 32) {
        const y = 416 + Math.sin(x * 0.02 + (reduce ? 0 : time * 0.35)) * 3;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(config.width, config.height);
      ctx.lineTo(0, config.height);
      ctx.closePath();
      ctx.fillStyle = "#e4ebf6";
      ctx.fill();

      for (const flake of flakes) {
        ctx.globalAlpha = 0.35 + flake.z * 0.6;
        ctx.fillStyle = "#f7fbff";
        ctx.beginPath();
        ctx.arc(flake.x, flake.y, flake.r * (0.55 + flake.z), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      const vignette = ctx.createRadialGradient(480, 250, 160, 480, 270, 560);
      vignette.addColorStop(0, "rgba(0, 0, 0, 0)");
      vignette.addColorStop(1, "rgba(8, 6, 20, 0.38)");
      ctx.fillStyle = vignette;
      ctx.fillRect(0, 0, config.width, config.height);

      ctx.save();
      ctx.font = '56px "Palatino Linotype", Palatino, Georgia, serif';
      ctx.textAlign = "left";
      ctx.textBaseline = "alphabetic";
      const wordWidth = ctx.measureText(TITLE).width;
      ctx.fillStyle = "rgba(10, 8, 22, 0.35)";
      ctx.beginPath();
      ctx.roundRect(52, 68, wordWidth + 40, 78, 16);
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = "rgba(12, 10, 28, 0.45)";
      ctx.strokeText(TITLE, 72, 124);
      ctx.fillStyle = "#f6f1e6";
      ctx.fillText(TITLE, 72, 124);
      ctx.fillStyle = "#f0c27a";
      ctx.fillRect(72, 138, 72, 3);
      ctx.restore();

      for (const button of buttons) {
        drawButton(ctx, button, {
          hover: hotId === button.id,
          pressed: pressedId === button.id,
        });
      }

      ctx.save();
      ctx.font = '15px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = "left";
      ctx.textBaseline = "alphabetic";
      const credit = "Built for CLAY Hackathon III";
      const creditWidth = ctx.measureText(credit).width;
      // The vignette darkens the snow under this line, so it sits on its own chip.
      ctx.fillStyle = "rgba(228, 235, 246, 0.92)";
      ctx.beginPath();
      ctx.roundRect(60, 492, creditWidth + 24, 28, 8);
      ctx.fill();
      ctx.fillStyle = "#1b2440";
      ctx.fillText(credit, 72, 512);
      ctx.restore();
    },
  };
}
