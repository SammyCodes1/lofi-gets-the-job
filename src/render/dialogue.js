import { config } from "../../config.js";

const BOX = { x: 36, y: 400, w: config.width - 72, h: 124 };

function advancePressed(input) {
  if (input.wasPressed("Space") || input.wasPressed("Enter")) return true;
  if (!input.pointer.justUp) return false;
  const x = input.pointer.x;
  const y = input.pointer.y;
  return x >= 0 && y >= 0 && x <= config.width && y <= config.height;
}

export function createDialogue(lines, onDone) {
  for (const line of lines) {
    if (line.text.length > 90) {
      throw new Error(`Dialogue line is ${line.text.length} characters`);
    }
  }

  let index = 0;
  let shown = 0;
  let time = 0;
  let finished = false;
  const reduce = typeof window !== "undefined"
    && window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;

  function length() {
    return lines[index].text.length;
  }

  return {
    reset() {
      index = 0;
      shown = 0;
      time = 0;
      finished = false;
    },
    debug() {
      return {
        index,
        shown: Math.floor(shown),
        length: length(),
        done: finished,
        speaker: lines[index].speaker,
      };
    },
    update(dt, input) {
      time += dt;
      if (finished) return;
      const speed = reduce ? 1000 : 46;
      const doneTyping = shown >= length();
      if (!doneTyping) shown = Math.min(length(), shown + dt * speed);
      if (!advancePressed(input)) return;
      if (shown < length()) {
        shown = length();
        return;
      }
      if (index < lines.length - 1) {
        index += 1;
        shown = 0;
        return;
      }
      finished = true;
      onDone?.();
    },
    render(ctx) {
      const line = lines[index];
      const complete = shown >= line.text.length;
      ctx.save();
      ctx.fillStyle = "rgba(14, 16, 36, 0.92)";
      ctx.beginPath();
      ctx.roundRect(BOX.x, BOX.y, BOX.w, BOX.h, 16);
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = "#9aafd8";
      ctx.stroke();

      ctx.textAlign = "left";
      ctx.textBaseline = "alphabetic";
      ctx.font = "700 14px Segoe UI, system-ui, sans-serif";
      ctx.fillStyle = "#f0c27a";
      ctx.fillText(line.speaker.toUpperCase(), BOX.x + 24, BOX.y + 30);
      ctx.fillRect(BOX.x + 24, BOX.y + 38, 42, 2);

      ctx.font = "22px Segoe UI, system-ui, sans-serif";
      ctx.fillStyle = "#f6f1e6";
      const text = line.text.slice(0, Math.floor(shown));
      ctx.fillText(text, BOX.x + 24, BOX.y + 74);

      if (complete) {
        const bob = reduce ? 0 : Math.sin(time * 5) * 3;
        ctx.fillStyle = "#f0c27a";
        ctx.beginPath();
        const tipX = BOX.x + BOX.w - 28;
        const tipY = BOX.y + BOX.h - 28 + bob;
        ctx.moveTo(tipX - 10, tipY - 6);
        ctx.lineTo(tipX, tipY);
        ctx.lineTo(tipX - 10, tipY + 6);
        ctx.fill();
        if (index === 0) {
          ctx.font = "13px Segoe UI, system-ui, sans-serif";
          ctx.fillStyle = "#c9d2ea";
          ctx.fillText("Tap, Space, or Enter", BOX.x + 24, BOX.y + BOX.h - 18);
        }
      }
      ctx.restore();
    },
  };
}
