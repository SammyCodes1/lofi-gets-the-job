import { config } from "../../config.js";

export function hitRect(rect, point) {
  return (
    point.x >= rect.x &&
    point.x <= rect.x + rect.w &&
    point.y >= rect.y &&
    point.y <= rect.y + rect.h
  );
}

export function muteRect() {
  return {
    x: config.width - 16 - 44,
    y: 14,
    w: 44,
    h: 44,
  };
}

export function wrapText(ctx, text, maxWidth) {
  const words = String(text).split(" ");
  const lines = [];
  let line = "";
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(next).width > maxWidth) {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);
  return lines;
}

export function drawButton(ctx, button, state) {
  const { x, y, w, h, label } = button;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fillStyle = state.pressed ? "#15203c" : state.hover ? "#3a4d86" : "#243056";
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = state.pressed ? "#f0c27a" : state.hover ? "#f0c27a" : "#9aafd8";
  ctx.stroke();
  if (state.pressed) {
    ctx.fillStyle = "rgba(8, 6, 18, 0.28)";
    ctx.fill();
  }
  ctx.fillStyle = "#f6f1e6";
  ctx.font = "600 20px Segoe UI, system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, x + w / 2, y + h / 2 + (state.pressed ? 2 : 1));
  ctx.restore();
}

export function drawMute(ctx, muted, state) {
  const rect = muteRect();
  const cx = rect.x + rect.w / 2;
  const cy = rect.y + rect.h / 2;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(rect.x, rect.y, rect.w, rect.h, 10);
  ctx.fillStyle = state.pressed ? "#15203c" : state.hover ? "#3a4d86" : "rgba(20, 24, 48, 0.82)";
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = muted || state.hover ? "#f0c27a" : "#9aafd8";
  ctx.stroke();

  ctx.translate(cx, cy);
  if (state.pressed) ctx.translate(0, 1);
  ctx.fillStyle = muted ? "#f0c27a" : "#f6f1e6";
  ctx.fillRect(-10, -3, 5, 6);
  ctx.beginPath();
  ctx.moveTo(-5, -3);
  ctx.lineTo(2, -8);
  ctx.lineTo(2, 8);
  ctx.lineTo(-5, 3);
  ctx.closePath();
  ctx.fill();
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = muted ? "#f0c27a" : "#f6f1e6";
  ctx.lineCap = "round";
  if (muted) {
    ctx.beginPath();
    ctx.moveTo(5, -6);
    ctx.lineTo(12, 6);
    ctx.moveTo(12, -6);
    ctx.lineTo(5, 6);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(4, 0, 4, -Math.PI / 3, Math.PI / 3);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(4, 0, 7.5, -Math.PI / 3, Math.PI / 3);
    ctx.stroke();
  }
  ctx.restore();
}
