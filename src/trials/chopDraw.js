import { drawLofi } from "../render/lofi.js";
import { drawButton, wrapText } from "../render/ui.js";
import { drawIngredient } from "./huntDraw.js";
import { CHOP, countdownLeft, notePosition } from "./chopSim.js";

export const CHOP_UI = {
  pause: { id: "pause", label: "Pause", x: 24, y: 16, w: 112, h: 44 },
  resume: { id: "resume", label: "Resume", x: 180, y: 392, w: 280, h: 48 },
  leave: { id: "back", label: "Back To Title", x: 500, y: 392, w: 280, h: 48 },
  slider: { id: "slider", x: 180, y: 236, w: 600, h: 48 },
  retry: { id: "retry", label: "Retry This Trial", x: 168, y: 424, w: 300, h: 48 },
  back: { id: "back", label: "Back To Title", x: 492, y: 424, w: 300, h: 48 },
  done: { id: "next", label: "Continue", x: 330, y: 424, w: 300, h: 48 },
};

let reduceMotion = false;
if (typeof window !== "undefined" && window.matchMedia) {
  reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function pulseAt(time) {
  const phase = time / CHOP.beat - Math.floor(time / CHOP.beat);
  const raw = Math.pow(1 - phase, 3);
  return reduceMotion ? raw * 0.35 : raw;
}

export function drawChopWorld(ctx, world, view) {
  const shake = Math.sin(view.clock * 46) * view.shake * 8;
  ctx.save();
  ctx.translate(shake, 0);

  const wall = ctx.createLinearGradient(0, 0, 0, 360);
  wall.addColorStop(0, "#241c38");
  wall.addColorStop(1, "#3d3158");
  ctx.fillStyle = wall;
  ctx.fillRect(0, 0, 960, 540);

  const glow = ctx.createRadialGradient(180, 120, 10, 180, 140, 150);
  glow.addColorStop(0, "rgba(240, 194, 122, 0.55)");
  glow.addColorStop(1, "rgba(240, 194, 122, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(40, 40, 280, 200);
  ctx.fillStyle = "#f0c27a";
  ctx.fillRect(78, 78, 92, 58);
  ctx.fillStyle = "rgba(255, 236, 196, 0.35)";
  ctx.fillRect(86, 86, 76, 42);

  ctx.fillStyle = "#5c4634";
  ctx.fillRect(0, 348, 960, 192);
  ctx.fillStyle = "#c4a574";
  ctx.fillRect(0, 336, 960, 22);
  ctx.fillStyle = "#3a312c";
  ctx.fillRect(CHOP.boardX + 40, 352, 960, 28);

  ctx.fillStyle = "#e6c98a";
  ctx.strokeStyle = "#8a5a32";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(CHOP.boardX - 70, CHOP.boardY - 28, 140, 70, 12);
  ctx.fill();
  ctx.stroke();

  const pulse = pulseAt(world.time);
  ctx.strokeStyle = `rgba(240, 194, 122, ${0.35 + pulse * 0.6})`;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(CHOP.boardX, CHOP.boardY, 34 + pulse * 16, 0, Math.PI * 2);
  ctx.stroke();

  for (const note of world.notes) {
    const pos = notePosition(note, world.time);
    if (!pos || pos.x > 980) continue;
    const x = Math.max(CHOP.boardX - 24, pos.x);
    drawIngredient(ctx, note.kind, x, pos.y, 1.15);
  }

  for (const half of view.halves) {
    ctx.save();
    ctx.translate(half.x, half.y);
    ctx.rotate(half.spin);
    ctx.globalAlpha = Math.max(0, half.life / half.max);
    drawIngredient(ctx, half.kind, 0, 0, 0.7);
    ctx.restore();
  }
  ctx.globalAlpha = 1;

  const down = Math.sin(Math.min(1, view.knife) * Math.PI) * 54;
  ctx.save();
  ctx.translate(CHOP.boardX, CHOP.boardY - 92 + down);
  ctx.fillStyle = "#e8eef5";
  ctx.strokeStyle = "#1c3054";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(11, 8);
  ctx.lineTo(5, 58);
  ctx.lineTo(-5, 58);
  ctx.lineTo(-11, 8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#6b4a32";
  ctx.fillRect(-8, 54, 16, 16);
  ctx.strokeRect(-8, 54, 16, 16);
  ctx.restore();

  drawLofi(ctx, 150, 400, {
    anim: view.knife > 0.15 ? "happy" : "idle",
    time: view.clock,
    scale: 0.58,
  });

  for (const floater of view.floaters) {
    ctx.globalAlpha = Math.max(0, floater.life / floater.max);
    ctx.fillStyle = floater.color;
    ctx.font = "700 28px Segoe UI, system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(floater.text, floater.x, floater.y);
  }
  ctx.globalAlpha = 1;
  ctx.restore();
}

export function drawChopHud(ctx, world, hotId, pressedId) {
  ctx.save();
  ctx.fillStyle = "rgba(16, 18, 36, 0.78)";
  ctx.fillRect(0, 0, 960, 72);
  drawButton(ctx, CHOP_UI.pause, {
    hover: hotId === "pause",
    pressed: pressedId === "pause",
  });

  ctx.fillStyle = "#f6f1e6";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = "700 22px Segoe UI, system-ui, sans-serif";
  ctx.fillText(String(world.score), 470, 30);
  ctx.font = "14px Segoe UI, system-ui, sans-serif";
  ctx.fillStyle = "#d5def2";
  const judged = world.perfects + world.goods + world.misses;
  ctx.fillText(`${judged}/12 · 8 to pass`, 680, 30);
  if (world.streak >= 2) {
    ctx.fillStyle = "#f0c27a";
    ctx.font = "700 14px Segoe UI, system-ui, sans-serif";
    ctx.fillText(`Combo ${world.streak}`, 470, 54);
  }

  world.notes.forEach((note, index) => {
    const x = 400 + index * 18;
    ctx.beginPath();
    ctx.arc(x, 86, 5, 0, Math.PI * 2);
    ctx.fillStyle = note.judgment === "perfect"
      ? "#f0c27a"
      : note.judgment === "good"
        ? "#9ecbff"
        : note.judgment === "miss"
          ? "#e07a7a"
          : "rgba(246, 241, 230, 0.35)";
    ctx.fill();
  });

  const count = countdownLeft(world);
  if (count > 0) {
    ctx.fillStyle = "#f6f1e6";
    ctx.font = '84px "Palatino Linotype", Palatino, Georgia, serif';
    ctx.fillText(String(count), 480, 230);
  }
  ctx.restore();
}

export function drawChopPause(ctx, offsetMs, hotId, pressedId) {
  ctx.fillStyle = "rgba(8, 6, 18, 0.62)";
  ctx.fillRect(0, 0, 960, 540);
  ctx.save();
  ctx.fillStyle = "#1b2440";
  ctx.strokeStyle = "#9aafd8";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(120, 110, 720, 250, 18);
  ctx.fill();
  ctx.stroke();
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = "#f0c27a";
  ctx.font = "700 13px Segoe UI, system-ui, sans-serif";
  ctx.fillText("PAUSE", 160, 152);
  ctx.fillStyle = "#f6f1e6";
  ctx.font = '32px "Palatino Linotype", Palatino, Georgia, serif';
  ctx.fillText("Calibrate Audio Offset", 160, 196);
  ctx.font = "16px Segoe UI, system-ui, sans-serif";
  ctx.fillStyle = "#d5def2";
  ctx.fillText("Positive waits for late audio.", 160, 228);

  const track = CHOP_UI.slider;
  const t = (offsetMs + 150) / 300;
  const knob = track.x + t * track.w;
  ctx.fillStyle = "#15203c";
  ctx.beginPath();
  ctx.roundRect(track.x, track.y + 18, track.w, 8, 4);
  ctx.fill();
  ctx.fillStyle = "#f0c27a";
  ctx.beginPath();
  ctx.roundRect(track.x, track.y + 18, Math.max(8, t * track.w), 8, 4);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(knob, track.y + 22, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = "#f6f1e6";
  ctx.font = "700 16px Segoe UI, system-ui, sans-serif";
  ctx.textAlign = "right";
  ctx.textBaseline = "middle";
  const label = offsetMs > 0 ? `+${offsetMs} ms` : `${offsetMs} ms`;
  ctx.fillText(label, track.x + track.w, track.y + 48);

  drawButton(ctx, CHOP_UI.resume, { hover: hotId === "resume", pressed: pressedId === "resume" });
  drawButton(ctx, CHOP_UI.leave, { hover: hotId === "back", pressed: pressedId === "back" });
}

export function drawChopCard(ctx, world, buttons, hotId, pressedId) {
  ctx.fillStyle = "rgba(8, 6, 18, 0.58)";
  ctx.fillRect(0, 0, 960, 540);
  ctx.save();
  ctx.fillStyle = "#1b2440";
  ctx.strokeStyle = "#9aafd8";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(70, 72, 820, 312, 18);
  ctx.fill();
  ctx.stroke();
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = "#f0c27a";
  ctx.font = "700 13px Segoe UI, system-ui, sans-serif";
  ctx.fillText("TRIAL TWO", 104, 112);
  ctx.fillStyle = "#f6f1e6";
  ctx.font = '32px "Palatino Linotype", Palatino, Georgia, serif';
  const headline = world.mode === "win" ? "The knife kept time." : world.failLine;
  wrapText(ctx, headline, 560).forEach((line, index) => {
    ctx.fillText(line, 104, 164 + index * 38);
  });
  ctx.font = "700 42px Segoe UI, system-ui, sans-serif";
  ctx.fillText(String(world.score), 104, 268);
  ctx.font = "16px Segoe UI, system-ui, sans-serif";
  ctx.fillStyle = "#d5def2";
  const detail = world.mode === "win"
    ? `${world.perfects} perfect, ${world.goods} good, ${world.misses} miss`
    : `Run score ${world.score}. This run is not saved.`;
  ctx.fillText(detail, 104, 300);
  ctx.restore();

  drawLofi(ctx, 760, 300, {
    anim: world.mode === "win" ? "happy" : "droop",
    time: world.time,
    scale: 0.42,
  });
  for (const button of buttons) {
    drawButton(ctx, button, { hover: hotId === button.id, pressed: pressedId === button.id });
  }
}
