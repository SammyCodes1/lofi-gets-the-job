import { drawMochi } from "../render/mochi.js";
import { drawButton, wrapText } from "../render/ui.js";
import { drawIngredient, ingredientColor } from "./huntDraw.js";
import { DISH, DISH_NAMES, dishLine, shownKind } from "./dishSim.js";

export const DISH_SHELF = DISH.kinds.map((kind, index) => ({
  id: kind,
  label: DISH_NAMES[kind],
  x: 18 + index * 156,
  y: 456,
  w: 148,
  h: 70,
}));

export const DISH_UI = {
  hint: { id: "hint", label: "Show Again", x: 292, y: 384, w: 210, h: 46 },
  retry: { id: "retry", label: "Retry This Trial", x: 168, y: 424, w: 300, h: 48 },
  back: { id: "back", label: "Back To Title", x: 492, y: 424, w: 300, h: 48 },
  done: { id: "next", label: "Continue", x: 330, y: 424, w: 300, h: 48 },
};

const POT = { x: 610, y: 286 };

let reduceMotion = false;
if (typeof window !== "undefined" && window.matchMedia) {
  reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function hintReady(world) {
  return world.phase === "turn" && !world.hints[world.round];
}

function drawKitchen(ctx) {
  const wall = ctx.createLinearGradient(0, 0, 0, 420);
  wall.addColorStop(0, "#241c38");
  wall.addColorStop(1, "#3d3158");
  ctx.fillStyle = wall;
  ctx.fillRect(0, 0, 960, 420);
  const glow = ctx.createRadialGradient(640, 150, 10, 640, 170, 180);
  glow.addColorStop(0, "rgba(255, 196, 120, 0.45)");
  glow.addColorStop(1, "rgba(255, 196, 120, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(460, 40, 360, 260);
  ctx.fillStyle = "#c4a574";
  ctx.fillRect(0, 408, 960, 22);
  ctx.fillStyle = "#6a432c";
  ctx.fillRect(0, 430, 960, 110);
}

function drawPot(ctx, world, clock) {
  const glowStrength = world.phase === "finale" || world.phase === "win" ? 0.85 : 0.28;
  const pulse = reduceMotion ? 0 : Math.sin(clock * 3) * 0.08;
  const soup = ctx.createRadialGradient(POT.x, POT.y - 8, 8, POT.x, POT.y, 90);
  soup.addColorStop(0, `rgba(240, 194, 122, ${glowStrength + pulse})`);
  soup.addColorStop(1, "rgba(240, 194, 122, 0)");
  ctx.fillStyle = soup;
  ctx.beginPath();
  ctx.arc(POT.x, POT.y, 96, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#8a5a3a";
  ctx.strokeStyle = "#1c3054";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(POT.x, POT.y + 18, 78, 46, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#f0a05a";
  ctx.beginPath();
  ctx.ellipse(POT.x, POT.y + 4, 62, 24, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#6b3a28";
  ctx.beginPath();
  ctx.ellipse(POT.x, POT.y - 6, 70, 16, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = "#d7c4a8";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(POT.x - 78, POT.y + 10, 14, Math.PI * 0.4, Math.PI * 1.4);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(POT.x + 78, POT.y + 10, 14, Math.PI * 1.6, Math.PI * 0.6);
  ctx.stroke();
}

function drawHat(ctx, x, y, live) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = live ? "#f7f4ee" : "#5c6578";
  ctx.strokeStyle = "#1c3054";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-10, 10);
  ctx.lineTo(-6, -8);
  ctx.lineTo(6, -8);
  ctx.lineTo(10, 10);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillRect(-12, 8, 24, 5);
  ctx.strokeRect(-12, 8, 24, 5);
  if (live) {
    ctx.fillStyle = "#f0c27a";
    ctx.fillRect(-8, 0, 16, 3);
  }
  ctx.restore();
}

function drawShelf(ctx, lit, hotId, pressedId) {
  for (const button of DISH_SHELF) {
    const pressed = pressedId === button.id;
    const hover = hotId === button.id;
    const on = lit === button.id;
    ctx.beginPath();
    ctx.roundRect(button.x, button.y, button.w, button.h, 12);
    ctx.fillStyle = pressed ? "#15203c" : hover || on ? "#3a4d86" : "#243056";
    ctx.fill();
    if (pressed) {
      ctx.fillStyle = "rgba(8, 6, 18, 0.28)";
      ctx.fill();
    }
    ctx.lineWidth = on ? 3 : 2;
    ctx.strokeStyle = on || pressed ? "#f0c27a" : "#9aafd8";
    ctx.stroke();
    if (on && !reduceMotion) {
      ctx.fillStyle = ingredientColor(button.id);
      ctx.globalAlpha = 0.35;
      ctx.beginPath();
      ctx.arc(button.x + 28, button.y + 36, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    drawIngredient(ctx, button.id, button.x + 28, button.y + 36, 1.05);
    ctx.fillStyle = "#f6f1e6";
    ctx.font = "600 16px Segoe UI, system-ui, sans-serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(button.label, button.x + 50, button.y + button.h / 2 + (pressed ? 2 : 0));
  }
}

function drawBubble(ctx, text) {
  ctx.fillStyle = "rgba(14, 16, 36, 0.92)";
  ctx.strokeStyle = "#9aafd8";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(196, 78, 280, 62, 14);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#f6f1e6";
  ctx.font = "22px Segoe UI, system-ui, sans-serif";
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText(text, 216, 109);
}

function drawPips(ctx, world) {
  const recipe = world.recipes[world.round] || [];
  const done = world.phase === "turn" ? world.inputIndex : world.phase === "show" ? 0 : recipe.length;
  recipe.forEach((_, index) => {
    ctx.beginPath();
    ctx.arc(POT.x - (recipe.length - 1) * 8 + index * 16, 236, 5, 0, Math.PI * 2);
    ctx.fillStyle = index < done ? "#f0c27a" : "#8b95b0";
    ctx.fill();
  });
}

export function drawDishWorld(ctx, world, view, hotId, pressedId) {
  const amp = (reduceMotion ? 0.35 : 1) * (view.shake || 0);
  ctx.save();
  if (amp > 0) ctx.translate(Math.sin(view.clock * 46) * amp * 8, 0);
  drawKitchen(ctx);
  drawPot(ctx, world, view.clock);
  for (const drop of view.drops) {
    const u = 1 - drop.life / drop.max;
    const x = drop.x + (POT.x - drop.x) * u;
    const y = drop.y + (POT.y - drop.y) * u - Math.sin(u * Math.PI) * 36;
    drawIngredient(ctx, drop.kind, x, y, 1);
  }
  for (const puff of view.smoke) {
    ctx.globalAlpha = Math.max(0, puff.life / puff.max) * 0.45;
    ctx.fillStyle = "#c5cad6";
    ctx.beginPath();
    ctx.arc(puff.x, puff.y, puff.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  view.particles.draw(ctx);
  const expression = world.phase === "finale" ? "impressed" : view.smoke.length ? "angry" : "neutral";
  drawMochi(ctx, 132, 392, {
    expression,
    time: view.clock,
    scale: 0.52,
    talk: world.phase === "show" && view.ready,
  });
  if (view.ready) drawBubble(ctx, dishLine(world, true));
  else drawBubble(ctx, "Watch the shelf.");

  ctx.fillStyle = "#f6f1e6";
  ctx.font = "700 18px Segoe UI, system-ui, sans-serif";
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.fillText(String(world.score), 28, 36);
  ctx.font = "16px Segoe UI, system-ui, sans-serif";
  ctx.fillStyle = "#d5def2";
  ctx.fillText(`Round ${world.round + 1} of 3`, 28, 58);
  for (let i = 0; i < DISH.lives; i++) drawHat(ctx, 742 + i * 36, 28, i < world.lives);

  if (world.phase === "show" && view.ready) {
    ctx.fillStyle = "#f6f1e6";
    ctx.font = '28px "Palatino Linotype", Palatino, Georgia, serif';
    ctx.textAlign = "center";
    ctx.fillText(DISH_NAMES[shownKind(world)] || "", POT.x, 210);
  }
  if (world.phase === "turn") {
    ctx.fillStyle = "#f0c27a";
    ctx.font = "700 22px Segoe UI, system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("Your Turn", POT.x, 210);
  }
  if (world.mode === "play" && world.phase !== "finale") drawPips(ctx, world);
  if (world.mode === "play") {
    const lit = view.ready ? shownKind(world) : "";
    drawShelf(ctx, lit, hotId, pressedId);
    const hint = DISH_UI.hint;
    if (hintReady(world)) {
      drawButton(ctx, hint, { hover: hotId === "hint", pressed: pressedId === "hint" });
    } else {
      ctx.fillStyle = "#1a2036";
      ctx.strokeStyle = "#5c6578";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(hint.x, hint.y, hint.w, hint.h, 10);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#8b95b0";
      ctx.font = "600 18px Segoe UI, system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("Show Again", hint.x + hint.w / 2, hint.y + hint.h / 2);
    }
  }
  ctx.restore();
}

export function drawDishCard(ctx, world, buttons, hotId, pressedId) {
  ctx.fillStyle = "rgba(8, 6, 18, 0.58)";
  ctx.fillRect(0, 0, 960, 540);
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
  ctx.fillText("TRIAL THREE", 104, 112);
  ctx.fillStyle = "#f6f1e6";
  ctx.font = '32px "Palatino Linotype", Palatino, Georgia, serif';
  const headline = world.mode === "win" ? "The soup glows." : world.failLine;
  wrapText(ctx, headline, 520).forEach((line, index) => {
    ctx.fillText(line, 104, 164 + index * 38);
  });
  ctx.font = "700 42px Segoe UI, system-ui, sans-serif";
  ctx.fillText(String(world.score), 104, 268);
  ctx.font = "16px Segoe UI, system-ui, sans-serif";
  ctx.fillStyle = "#d5def2";
  const hints = world.hints.filter(Boolean).length;
  const hatLabel = world.lives === 1 ? "1 hat left" : `${world.lives} hats left`;
  const hintLabel = hints === 1 ? "1 hint" : `${hints} hints`;
  const detail = world.mode === "win"
    ? `${world.cleared} rounds, ${hatLabel}, ${hintLabel}`
    : `Run score ${world.score}. This run is not saved.`;
  ctx.fillText(detail, 104, 300);
  drawMochi(ctx, 760, 300, {
    expression: world.mode === "win" ? "impressed" : "angry",
    time: world.finale,
    scale: 0.46,
  });
  for (const button of buttons) {
    drawButton(ctx, button, { hover: hotId === button.id, pressed: pressedId === button.id });
  }
}
