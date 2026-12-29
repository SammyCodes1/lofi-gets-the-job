const EDGE = "#1c3054";
const DOUGH = "#fff3e2";
const APRON = "#f0c27a";

let reduceMotion = false;

if (typeof window !== "undefined" && window.matchMedia) {
  const query = window.matchMedia("(prefers-reduced-motion: reduce)");
  reduceMotion = query.matches;
  query.addEventListener("change", () => {
    reduceMotion = query.matches;
  });
}

function oval(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
}

function drawEyes(ctx, expression) {
  if (expression === "impressed") {
    for (const sx of [-16, 16]) {
      ctx.fillStyle = "#fffdf8";
      oval(ctx, sx, -18, 8, 9);
      ctx.fill();
      ctx.strokeStyle = EDGE;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = EDGE;
      ctx.beginPath();
      ctx.arc(sx, -17, 3.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#fff";
      ctx.fillRect(sx + 1, -21, 2, 3);
    }
    return;
  }
  if (expression === "angry") {
    ctx.strokeStyle = EDGE;
    ctx.lineWidth = 3;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-26, -30);
    ctx.lineTo(-8, -22);
    ctx.moveTo(26, -30);
    ctx.lineTo(8, -22);
    ctx.stroke();
    ctx.fillStyle = EDGE;
    ctx.fillRect(-22, -18, 12, 3.5);
    ctx.fillRect(10, -18, 12, 3.5);
    return;
  }
  ctx.fillStyle = EDGE;
  oval(ctx, -16, -18, 8, 3.4);
  ctx.fill();
  oval(ctx, 16, -18, 8, 3.4);
  ctx.fill();
}

function drawMouth(ctx, expression, talk, time) {
  ctx.strokeStyle = "#6a4a38";
  ctx.fillStyle = "#6a4a38";
  ctx.lineWidth = 2;
  ctx.lineCap = "round";
  const wobble = talk && !reduceMotion ? Math.sin(time * 14) * 1.2 : 0;
  ctx.beginPath();
  ctx.moveTo(-8, 2 + wobble);
  ctx.quadraticCurveTo(-4, 6 + wobble, 0, 2 + wobble);
  ctx.moveTo(8, 2 + wobble);
  ctx.quadraticCurveTo(4, 6 + wobble, 0, 2 + wobble);
  ctx.stroke();
  if (expression === "angry") {
    ctx.beginPath();
    ctx.moveTo(-7, 14);
    ctx.quadraticCurveTo(0, 8, 7, 14);
    ctx.stroke();
    return;
  }
  const drop = expression === "impressed" ? 7 : 3;
  ctx.beginPath();
  ctx.moveTo(-7, 12);
  ctx.quadraticCurveTo(0, 12 + drop, 7, 12);
  ctx.stroke();
}

function drawToque(ctx) {
  ctx.fillStyle = "#f7f4ee";
  ctx.strokeStyle = EDGE;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-18, -46);
  ctx.lineTo(-20, -96);
  ctx.quadraticCurveTo(0, -118, 20, -96);
  ctx.lineTo(18, -46);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#ebe4d8";
  ctx.fillRect(-22, -52, 44, 12);
  ctx.strokeRect(-22, -52, 44, 12);
}

export function drawMochi(ctx, x, y, options = {}) {
  const expression = options.expression || "neutral";
  const time = options.time || 0;
  const scale = options.scale || 1;
  const breathe = reduceMotion ? 0 : Math.sin(time * 2);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = "rgba(12, 16, 32, 0.28)";
  oval(ctx, 0, -2, 42, 11);
  ctx.fill();
  ctx.translate(0, breathe * 1.6);

  ctx.fillStyle = DOUGH;
  ctx.strokeStyle = EDGE;
  ctx.lineWidth = 3;
  oval(ctx, -62, -58, 12, 9);
  ctx.fill();
  ctx.stroke();
  oval(ctx, 62, -58, 12, 9);
  ctx.fill();
  ctx.stroke();

  ctx.translate(0, -78);
  ctx.beginPath();
  ctx.arc(0, 0, 54, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "rgba(226, 132, 132, 0.8)";
  oval(ctx, -24, -8, 7, 5);
  ctx.fill();
  oval(ctx, 24, -8, 7, 5);
  ctx.fill();

  ctx.fillStyle = APRON;
  ctx.strokeStyle = EDGE;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-18, 18);
  ctx.lineTo(-24, 46);
  ctx.lineTo(24, 46);
  ctx.lineTo(18, 18);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = "#e2b15a";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-14, 4);
  ctx.lineTo(-16, 18);
  ctx.moveTo(14, 4);
  ctx.lineTo(16, 18);
  ctx.stroke();

  drawEyes(ctx, expression);
  drawMouth(ctx, expression, Boolean(options.talk), time);
  drawToque(ctx);
  ctx.restore();
}
