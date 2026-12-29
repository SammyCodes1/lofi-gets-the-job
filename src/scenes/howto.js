import { config } from "../../config.js";
import { drawButton, hitRect } from "../render/ui.js";
import { drawLofi } from "../render/lofi.js";
import { drawMochi } from "../render/mochi.js";

export const HOW_PAGES = [
  {
    name: "The Ingredient Hunt",
    lines: [
      "Gather five ingredients before the clock hits zero.",
      "Snowballs steal seconds. Keep your distance.",
    ],
  },
  {
    name: "The Chopping Rhythm",
    lines: [
      "Chop when the ring pulses on the board.",
      "Perfect or Good counts. You need eight.",
    ],
  },
  {
    name: "The Signature Dish",
    lines: [
      "Watch Mochi, then tap the same order.",
      "Three hats are your lives. Hints cost points.",
    ],
  },
];

const FRAME = { x: 300, y: 108, w: 360, h: 188 };

function drawHunt(ctx, time) {
  ctx.fillStyle = "#8e9ec4";
  ctx.fillRect(FRAME.x, FRAME.y, FRAME.w, FRAME.h);
  ctx.fillStyle = "#e4ebf6";
  ctx.fillRect(FRAME.x, FRAME.y + 112, FRAME.w, FRAME.h - 112);
  drawLofi(ctx, FRAME.x + 108, FRAME.y + 162, { anim: "walk", time, scale: 0.46 });
  const colors = ["#f0a05a", "#d7c4a8", "#7eb6d6"];
  colors.forEach((color, index) => {
    const bob = Math.sin(time * 3 + index) * 4;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(FRAME.x + 210 + index * 44, FRAME.y + 78 + bob, 12, 0, Math.PI * 2);
    ctx.fill();
  });
}

function drawChop(ctx, time) {
  ctx.fillStyle = "#2a2030";
  ctx.fillRect(FRAME.x, FRAME.y, FRAME.w, FRAME.h);
  ctx.fillStyle = "#4a2e22";
  ctx.fillRect(FRAME.x, FRAME.y + 118, FRAME.w, 70);
  ctx.fillStyle = "#e6d3a4";
  ctx.beginPath();
  ctx.ellipse(FRAME.x + 190, FRAME.y + 126, 54, 18, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.translate(FRAME.x + 168, FRAME.y + 78);
  ctx.rotate(-0.7);
  ctx.fillStyle = "#d5dbe6";
  ctx.fillRect(0, 0, 78, 8);
  ctx.fillStyle = "#c9843a";
  ctx.fillRect(-14, -3, 16, 14);
  ctx.restore();
  const pulse = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(time * 6));
  ctx.strokeStyle = `rgba(240, 194, 122, ${pulse})`;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(FRAME.x + 190, FRAME.y + 126, 26 + pulse * 8, 0, Math.PI * 2);
  ctx.stroke();
}

function drawDish(ctx, time) {
  ctx.fillStyle = "#241c30";
  ctx.fillRect(FRAME.x, FRAME.y, FRAME.w, FRAME.h);
  drawMochi(ctx, FRAME.x + 78, FRAME.y + 162, {
    expression: "impressed",
    time,
    scale: 0.42,
  });
  ctx.fillStyle = "#2c3c62";
  ctx.beginPath();
  ctx.ellipse(FRAME.x + 230, FRAME.y + 124, 46, 28, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#f0a05a";
  ctx.beginPath();
  ctx.ellipse(FRAME.x + 230, FRAME.y + 116, 34, 16, 0, 0, Math.PI * 2);
  ctx.fill();
  const dots = ["#f0a05a", "#d7c4a8", "#7eb6d6", "#e8c56b", "#f4efe4", "#e07a7a"];
  dots.forEach((color, index) => {
    ctx.fillStyle = color;
    ctx.fillRect(FRAME.x + 168 + (index % 6) * 26, FRAME.y + 156, 16, 16);
  });
}

const PICTURES = [drawHunt, drawChop, drawDish];

export function createHowScene(game) {
  let page = 0;
  let time = 0;
  let hotId = "";
  let pressedId = "";
  let armedId = "";

  function buttons() {
    return [
      { id: "back", label: "Back", x: 180, y: 456, w: 220, h: 48 },
      { id: "next", label: page === HOW_PAGES.length - 1 ? "Done" : "Next", x: 560, y: 456, w: 220, h: 48 },
    ];
  }

  return {
    name: "howto",
    enter() {
      page = 0;
      time = 0;
      hotId = "";
      pressedId = "";
      armedId = "";
    },
    pointerHot(point) {
      return buttons().some((button) => hitRect(button, point));
    },
    debugButtons() {
      return buttons();
    },
    debugState() {
      return { page, pages: HOW_PAGES.length, name: HOW_PAGES[page].name };
    },
    update(dt, input) {
      time += dt;
      const controls = buttons();
      hotId = "";
      pressedId = "";
      for (const button of controls) {
        if (!hitRect(button, input.pointer)) continue;
        hotId = button.id;
        if (input.pointer.down) pressedId = button.id;
      }
      if (input.pointer.justDown && hotId) armedId = hotId;
      if (input.pointer.justUp && armedId && armedId === hotId) {
        const chosen = armedId;
        armedId = "";
        if (chosen === "back") {
          if (page === 0) game.howDone();
          else page -= 1;
        } else if (page === HOW_PAGES.length - 1) {
          game.howDone();
        } else {
          page += 1;
        }
      } else if (!input.pointer.down && !input.pointer.justUp) {
        armedId = "";
      }
    },
    render(ctx) {
      const sky = ctx.createLinearGradient(0, 0, 0, config.height);
      sky.addColorStop(0, "#141228");
      sky.addColorStop(1, "#243456");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, config.width, config.height);

      const info = HOW_PAGES[page];
      ctx.save();
      ctx.textAlign = "center";
      ctx.textBaseline = "alphabetic";
      ctx.fillStyle = "#f0c27a";
      ctx.font = "700 13px Segoe UI, system-ui, sans-serif";
      ctx.fillText("HOW TO PLAY", config.width / 2, 46);
      ctx.fillStyle = "#f6f1e6";
      ctx.font = '32px "Palatino Linotype", Palatino, Georgia, serif';
      ctx.fillText(info.name, config.width / 2, 88);
      ctx.restore();

      ctx.save();
      ctx.beginPath();
      ctx.roundRect(FRAME.x, FRAME.y, FRAME.w, FRAME.h, 14);
      ctx.clip();
      PICTURES[page](ctx, time);
      ctx.restore();
      ctx.strokeStyle = "#9aafd8";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(FRAME.x, FRAME.y, FRAME.w, FRAME.h, 14);
      ctx.stroke();

      ctx.fillStyle = "rgba(14, 16, 36, 0.88)";
      ctx.beginPath();
      ctx.roundRect(150, 316, 660, 96, 14);
      ctx.fill();
      ctx.save();
      ctx.textAlign = "center";
      ctx.textBaseline = "alphabetic";
      ctx.fillStyle = "#f6f1e6";
      ctx.font = "20px Segoe UI, system-ui, sans-serif";
      ctx.fillText(info.lines[0], config.width / 2, 356);
      ctx.fillText(info.lines[1], config.width / 2, 390);
      ctx.restore();

      for (const button of buttons()) {
        drawButton(ctx, button, {
          hover: hotId === button.id,
          pressed: pressedId === button.id,
        });
      }

      for (let i = 0; i < HOW_PAGES.length; i++) {
        ctx.beginPath();
        ctx.arc(config.width / 2 + (i - 1) * 18, 524, 4, 0, Math.PI * 2);
        ctx.fillStyle = i === page ? "#f0c27a" : "#9aafd8";
        ctx.fill();
      }
    },
  };
}
