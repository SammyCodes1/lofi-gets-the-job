import { config } from "../../config.js";
import { drawButton, hitRect, wrapText } from "../render/ui.js";

export function createSoonScene({ message, onBack }) {
  const button = {
    id: "back",
    label: "Back To Title",
    x: (config.width - 300) / 2,
    y: 392,
    w: 300,
    h: 46,
  };
  let hot = false;
  let pressed = false;
  let armed = false;

  return {
    name: "soon",
    enter() {
      hot = false;
      pressed = false;
      armed = false;
    },
    exit() {},
    pointerHot(point) {
      return hitRect(button, point);
    },
    debugButtons() {
      return [{ ...button }];
    },
    update(dt, input) {
      hot = hitRect(button, input.pointer);
      pressed = hot && input.pointer.down;
      if (input.pointer.justDown && hot) armed = true;
      if (input.pointer.justUp && armed && hot) {
        armed = false;
        onBack();
      } else if (!input.pointer.down && !input.pointer.justUp) {
        armed = false;
      }
    },
    render(ctx) {
      const sky = ctx.createLinearGradient(0, 0, 0, config.height);
      sky.addColorStop(0, "#2a1a28");
      sky.addColorStop(1, "#4a3024");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, config.width, config.height);

      ctx.save();
      ctx.beginPath();
      ctx.arc(760, 210, 92, 0, Math.PI * 2);
      ctx.clip();
      ctx.fillStyle = "#1a2748";
      ctx.fillRect(640, 90, 240, 240);
      ctx.globalAlpha = 1;
      ctx.fillStyle = "#f3ead0";
      ctx.beginPath();
      ctx.arc(800, 176, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      ctx.globalAlpha = 1;
      ctx.strokeStyle = "#c9843a";
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.arc(760, 210, 96, 0, Math.PI * 2);
      ctx.stroke();

      ctx.save();
      ctx.fillStyle = "#f6f1e6";
      ctx.textAlign = "left";
      ctx.textBaseline = "alphabetic";
      ctx.font = '14px "Segoe UI", system-ui, sans-serif';
      ctx.fillText("FROSTY LADLE", 72, 128);
      ctx.font = '34px "Palatino Linotype", Palatino, Georgia, serif';
      const lines = wrapText(ctx, message, 520);
      lines.forEach((line, index) => {
        ctx.fillText(line, 72, 188 + index * 44);
      });
      ctx.restore();

      drawButton(ctx, button, { hover: hot, pressed });
    },
  };
}
