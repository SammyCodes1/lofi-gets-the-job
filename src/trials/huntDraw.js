import { drawLofi, drawLofiTop } from "../render/lofi.js";
import { drawButton, wrapText } from "../render/ui.js";
import { HUNT, INGREDIENT_KINDS, huntCamera } from "./huntSim.js";

const BURST = {
  carrot: "#f0a05a",
  mushroom: "#d7c4a8",
  fish: "#7eb6d6",
  spice: "#e07a7a",
  egg: "#f4efe4",
  herb: "#7dba8a",
};

let reduceMotion = false;
if (typeof window !== "undefined" && window.matchMedia) {
  reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function oval(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, Math.max(0.4, rx), Math.max(0.4, ry), 0, 0, Math.PI * 2);
}

export function ingredientColor(kind) {
  return BURST[kind] || "#f6f1e6";
}

export function drawIngredient(ctx, kind, x, y, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.lineWidth = 2;
  ctx.strokeStyle = "#1c3054";
  if (kind === "carrot") {
    ctx.fillStyle = "#f0a05a";
    ctx.beginPath();
    ctx.moveTo(0, -12);
    ctx.lineTo(7, 10);
    ctx.lineTo(-7, 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = "#3f7a45";
    ctx.beginPath();
    ctx.moveTo(-4, -12);
    ctx.lineTo(0, -18);
    ctx.lineTo(5, -11);
    ctx.stroke();
  } else if (kind === "mushroom") {
    ctx.fillStyle = "#f4efe4";
    ctx.fillRect(-3, -2, 6, 12);
    ctx.strokeRect(-3, -2, 6, 12);
    ctx.fillStyle = "#d7c4a8";
    oval(ctx, 0, -6, 11, 7);
    ctx.fill();
    ctx.stroke();
  } else if (kind === "fish") {
    ctx.fillStyle = "#7eb6d6";
    oval(ctx, 0, 0, 11, 6);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-10, 0);
    ctx.lineTo(-16, -6);
    ctx.lineTo(-16, 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#1c3054";
    oval(ctx, 5, -1, 1.3, 1.3);
    ctx.fill();
  } else if (kind === "spice") {
    ctx.fillStyle = "#f4efe4";
    ctx.beginPath();
    ctx.roundRect(-7, -6, 14, 16, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#e07a7a";
    ctx.fillRect(-7, -10, 14, 5);
    ctx.strokeRect(-7, -10, 14, 5);
    ctx.fillStyle = "#e8c56b";
    oval(ctx, 0, 2, 2, 2);
    ctx.fill();
  } else if (kind === "herb") {
    ctx.strokeStyle = "#2f6b3a";
    ctx.beginPath();
    ctx.moveTo(0, 10);
    ctx.quadraticCurveTo(2, 0, 0, -12);
    ctx.stroke();
    ctx.fillStyle = "#7dba8a";
    ctx.beginPath();
    ctx.ellipse(-6, -1, 7, 3.2, -0.7, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(6, -7, 7, 3.2, 0.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.fillStyle = "#f4efe4";
    oval(ctx, 0, 0, 8, 11);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#e8c56b";
    oval(ctx, -2, -3, 2, 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawTree(ctx, tree) {
  ctx.fillStyle = "#6b4a32";
  ctx.fillRect(tree.x - 4, tree.y + 8, 8, 14);
  ctx.fillStyle = "#16304f";
  ctx.beginPath();
  ctx.moveTo(tree.x, tree.y - 28);
  ctx.lineTo(tree.x - 18, tree.y + 8);
  ctx.lineTo(tree.x + 18, tree.y + 8);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#2a4f78";
  ctx.beginPath();
  ctx.moveTo(tree.x, tree.y - 40);
  ctx.lineTo(tree.x - 12, tree.y - 10);
  ctx.lineTo(tree.x + 12, tree.y - 10);
  ctx.closePath();
  ctx.fill();
}

function drawRock(ctx, rock) {
  ctx.fillStyle = "#8ea0b8";
  ctx.strokeStyle = "#5e708c";
  ctx.lineWidth = 2;
  oval(ctx, rock.x, rock.y, rock.r, rock.r * 0.72);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "rgba(246, 241, 230, 0.35)";
  oval(ctx, rock.x - 4, rock.y - 3, 5, 3);
  ctx.fill();
}

function drawSnowball(ctx, ball) {
  ctx.save();
  ctx.translate(ball.x, ball.y);
  ctx.rotate(ball.spin);
  ctx.fillStyle = "#f7fbff";
  ctx.strokeStyle = "#9eb0c8";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, HUNT.snowR, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = "#c5d4e6";
  ctx.beginPath();
  ctx.arc(0, 0, 10, 0.4, 2.2);
  ctx.stroke();
  ctx.restore();
}

export function drawHuntWorld(ctx, world, particles, shake = 0) {
  const cam = huntCamera(world);
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, HUNT.viewW, HUNT.viewH);
  ctx.clip();
  ctx.translate(-cam.x, -cam.y);
  if (shake > 0) {
    const amp = (reduceMotion ? 0.35 : 1) * shake;
    ctx.translate(Math.sin(world.elapsed * 46) * amp * 8, Math.cos(world.elapsed * 31) * amp * 3);
  }

  ctx.fillStyle = "#d5e3f4";
  ctx.fillRect(0, 0, HUNT.worldW, HUNT.worldH);
  ctx.fillStyle = "rgba(255, 255, 255, 0.45)";
  for (const patch of world.patches) {
    oval(ctx, patch.x, patch.y, patch.rx, patch.ry);
    ctx.fill();
  }
  ctx.strokeStyle = "#8ea4c4";
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, HUNT.worldW - 8, HUNT.worldH - 8);

  for (const item of world.ingredients) {
    if (item.got) continue;
    const bob = Math.sin(world.elapsed * 3 + item.phase) * (reduceMotion ? 0 : 4);
    const glow = ctx.createRadialGradient(item.x, item.y + bob, 2, item.x, item.y + bob, 28);
    glow.addColorStop(0, "rgba(255, 244, 220, 0.85)");
    glow.addColorStop(1, "rgba(255, 244, 220, 0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(item.x, item.y + bob, 28, 0, Math.PI * 2);
    ctx.fill();
    drawIngredient(ctx, item.kind, item.x, item.y + bob, 1.15);
  }

  for (const solid of world.obstacles) {
    if (solid.kind === "tree") drawTree(ctx, solid);
    else drawRock(ctx, solid);
  }
  for (const ball of world.snowballs) drawSnowball(ctx, ball);

  const blinking = world.hurt > 0 && Math.floor(world.elapsed * 8) % 2 === 0;
  if (!blinking) {
    drawLofiTop(ctx, world.x, world.y, {
      facing: world.facing,
      time: world.elapsed,
      moving: Math.hypot(world.vx, world.vy) > 12,
      scale: 1.55,
    });
  }
  particles.draw(ctx);
  ctx.restore();
}

export function drawHuntHud(ctx, world) {
  const shown = Math.max(0, Math.min(HUNT.time, Math.ceil(world.time - 1e-6)));
  const ratio = Math.max(0, Math.min(1, world.time / HUNT.time));
  const fill = world.time <= 10 ? "#e07a7a" : world.time <= 20 ? "#f0a05a" : "#9ecbff";
  ctx.save();
  ctx.fillStyle = "#1b2440";
  ctx.beginPath();
  ctx.roundRect(24, 18, 790, 18, 9);
  ctx.fill();
  const fillW = 790 * ratio;
  if (fillW >= 10) {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.roundRect(24, 18, fillW, 18, 9);
    ctx.fill();
  }

  ctx.fillStyle = "rgba(228, 235, 246, 0.94)";
  ctx.beginPath();
  ctx.roundRect(824, 14, 62, 26, 8);
  ctx.fill();
  ctx.fillStyle = "#1b2440";
  ctx.font = "700 16px Segoe UI, system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(`${shown}s`, 855, 27);

  const slot = 52;
  const gap = 10;
  const rowW = INGREDIENT_KINDS.length * slot + (INGREDIENT_KINDS.length - 1) * gap;
  const rowX = (HUNT.viewW - rowW) / 2;
  const rowY = 476;
  ctx.fillStyle = "rgba(16, 22, 40, 0.78)";
  ctx.beginPath();
  ctx.roundRect(rowX - 12, rowY - 8, rowW + 24, slot + 16, 14);
  ctx.fill();
  INGREDIENT_KINDS.forEach((kind, index) => {
    const item = world.ingredients.find((entry) => entry.kind === kind);
    const x = rowX + index * (slot + gap);
    ctx.beginPath();
    ctx.roundRect(x, rowY, slot, slot, 10);
    ctx.fillStyle = item?.got ? "#243056" : "rgba(27, 36, 64, 0.55)";
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = item?.got ? "#f0c27a" : "#9aafd8";
    ctx.stroke();
    ctx.globalAlpha = item?.got ? 1 : 0.38;
    drawIngredient(ctx, kind, x + slot / 2, rowY + slot / 2 + 2, 1);
    ctx.globalAlpha = 1;
  });
  ctx.restore();
}

export function drawStick(ctx, stick) {
  if (!stick) return;
  ctx.save();
  ctx.strokeStyle = "rgba(246, 241, 230, 0.7)";
  ctx.fillStyle = "rgba(20, 28, 52, 0.28)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(stick.ox, stick.oy, 54, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "rgba(240, 194, 122, 0.9)";
  ctx.beginPath();
  ctx.arc(stick.kx, stick.ky, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawHuntCard(ctx, world, buttons, hotId, pressedId) {
  ctx.fillStyle = "rgba(8, 6, 18, 0.58)";
  ctx.fillRect(0, 0, HUNT.viewW, HUNT.viewH);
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
  ctx.fillText("TRIAL ONE", 104, 112);

  ctx.fillStyle = "#f6f1e6";
  ctx.font = '32px "Palatino Linotype", Palatino, Georgia, serif';
  const headline = world.mode === "win" ? "The basket is full." : world.failLine;
  const lines = wrapText(ctx, headline, 460);
  lines.forEach((line, index) => ctx.fillText(line, 104, 164 + index * 38));

  const whole = world.mode === "win" ? Math.floor(world.time) : 0;
  ctx.font = "700 42px Segoe UI, system-ui, sans-serif";
  ctx.fillText(String(world.score), 104, 268);
  ctx.font = "16px Segoe UI, system-ui, sans-serif";
  ctx.fillStyle = "#d5def2";
  const detail = world.mode === "win"
    ? `${world.collected} gathered, ${whole} seconds left, ${world.hits} hits`
    : `Run score ${world.score}. This run is not saved.`;
  ctx.fillText(detail, 104, 300);
  ctx.restore();

  drawLofi(ctx, 760, 300, {
    anim: world.mode === "win" ? "happy" : "droop",
    time: world.elapsed,
    scale: 0.42,
  });

  for (const button of buttons) {
    drawButton(ctx, button, {
      hover: hotId === button.id,
      pressed: pressedId === button.id,
    });
  }
}
