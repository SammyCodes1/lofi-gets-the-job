import { config } from "../../config.js";
import { readLeaderboard } from "../sui/chain.js";
import { shortAddress } from "../sui/wallet.js";
import { drawButton, hitRect, wrapText } from "../render/ui.js";

const BACK = { id: "back", label: "Back", x: 180, y: 470, w: 280, h: 46 };
const RETRY = { id: "retry", label: "Try Again", x: 500, y: 470, w: 280, h: 46 };
const NOTE = "This board is public. A wallet is only for minting.";

export function createLeaderboardScene(game) {
  let rows = [];
  let status = "loading";
  let message = "Reading the board…";
  let hotId = "";
  let pressedId = "";
  let armed = null;
  let best = 0;
  let request = 0;

  function buttons() {
    return status === "error" ? [BACK, RETRY] : [BACK];
  }

  async function load() {
    const ticket = request + 1;
    request = ticket;
    status = "loading";
    message = "Reading the board…";
    try {
      const next = await readLeaderboard();
      if (ticket !== request) return;
      rows = next;
      status = "ready";
      message = rows.length ? "" : "No cooks on the board yet.";
    } catch (error) {
      if (ticket !== request) return;
      rows = [];
      status = "error";
      message = String(error?.message || "The network did not answer. Check your connection and try again.");
    }
  }

  return {
    name: "leaderboard",
    enter() {
      hotId = "";
      pressedId = "";
      armed = null;
      best = game.storage.get().bestTotal;
      rows = [];
      load();
    },
    pointerHot(point) {
      return buttons().some((button) => hitRect(button, point));
    },
    debugButtons() {
      return buttons().map((button) => ({ ...button }));
    },
    debugState() {
      return {
        status,
        message,
        best,
        rows: rows.map((row) => ({ player: row.player, total: row.total })),
      };
    },
    update(dt, input) {
      best = game.storage.get().bestTotal;
      const list = buttons();
      hotId = "";
      pressedId = "";
      let hot = null;
      for (const button of list) {
        if (!hitRect(button, input.pointer)) continue;
        hotId = button.id;
        hot = button;
        if (input.pointer.down) pressedId = button.id;
      }
      if (input.pointer.justDown && hot) armed = hot;
      if (input.pointer.justUp && armed && hot && armed.id === hot.id) {
        const chosen = armed.id;
        armed = null;
        if (chosen === "back") game.closeBoard();
        else if (chosen === "retry") load();
      } else if (!input.pointer.down && !input.pointer.justUp) {
        armed = null;
      }
    },
    render(ctx) {
      const sky = ctx.createLinearGradient(0, 0, 0, config.height);
      sky.addColorStop(0, "#141228");
      sky.addColorStop(1, "#2c3f72");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, config.width, config.height);

      ctx.textAlign = "left";
      ctx.textBaseline = "alphabetic";
      ctx.fillStyle = "#f6f1e6";
      ctx.font = '36px "Palatino Linotype", Palatino, Georgia, serif';
      ctx.fillText("Leaderboard", 72, 58);
      ctx.fillStyle = "#f0c27a";
      ctx.fillRect(72, 70, 72, 3);
      ctx.font = "16px Segoe UI, system-ui, sans-serif";
      ctx.fillStyle = "#d5def2";
      ctx.fillText(NOTE, 72, 98);
      const mine = best > 0 ? `Your best on this browser: ${best}` : "Your best on this browser: none yet.";
      ctx.fillText(mine, 72, 124);

      ctx.fillStyle = "#1b2440";
      ctx.strokeStyle = "#9aafd8";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(56, 146, 848, 300, 16);
      ctx.fill();
      ctx.stroke();

      ctx.font = "700 13px Segoe UI, system-ui, sans-serif";
      ctx.fillStyle = "#f0c27a";
      ctx.fillText("RANK", 84, 178);
      ctx.fillText("COOK", 180, 178);
      ctx.textAlign = "right";
      ctx.fillText("TOTAL", 860, 178);
      ctx.textAlign = "left";

      if (status !== "ready" || !rows.length) {
        ctx.font = "18px Segoe UI, system-ui, sans-serif";
        ctx.fillStyle = "#d5def2";
        const lines = wrapText(ctx, message, 720);
        lines.forEach((line, index) => ctx.fillText(line, 84, 230 + index * 26));
      } else {
        const you = (game.walletSession()?.address || "").toLowerCase();
        ctx.font = "18px Segoe UI, system-ui, sans-serif";
        rows.forEach((row, index) => {
          const y = 210 + index * 22;
          const mineRow = you && row.player.toLowerCase() === you;
          ctx.fillStyle = mineRow ? "#f0c27a" : "#f6f1e6";
          ctx.fillText(String(index + 1), 84, y);
          ctx.fillText(shortAddress(row.player), 180, y);
          ctx.textAlign = "right";
          ctx.fillText(String(row.total), 860, y);
          ctx.textAlign = "left";
        });
      }

      for (const button of buttons()) {
        drawButton(ctx, button, { hover: hotId === button.id, pressed: pressedId === button.id });
      }
    },
  };
}
