import { config } from "../../config.js";
import { mintBadge, scoreBlock } from "../sui/chain.js";
import { drawButton, hitRect, wrapText } from "../render/ui.js";

const MINT = { id: "mint", label: "Mint My Cook Badge", x: 180, y: 456, w: 280, h: 48 };
const SKIP = { id: "skip", label: "Skip For Now", x: 500, y: 456, w: 280, h: 48 };
const RETRY = { id: "retry", label: "Try Again", x: 180, y: 456, w: 280, h: 48 };
const BACK = { id: "back", label: "Back To Title", x: 180, y: 456, w: 280, h: 48 };
const NEED_WALLET = "A Sui wallet is needed to mint this badge.";

function drawBadge(ctx) {
  ctx.save();
  ctx.fillStyle = "#1b2440";
  ctx.strokeStyle = "#f0c27a";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(72, 78, 250, 300, 18);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(197, 188, 62, 0, Math.PI * 2);
  ctx.fillStyle = "#243056";
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#f6f1e6";
  ctx.beginPath();
  ctx.moveTo(172, 176);
  ctx.lineTo(197, 132);
  ctx.lineTo(222, 176);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(168, 176, 58, 10);
  ctx.fillStyle = "#f0c27a";
  ctx.font = "700 13px Segoe UI, system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.fillText("COOK BADGE", 197, 278);
  ctx.fillStyle = "#f6f1e6";
  ctx.font = '26px "Palatino Linotype", Palatino, Georgia, serif';
  ctx.fillText("Head Cook", 197, 314);
  ctx.restore();
}

export function createMintScene(game) {
  let scores = { hunt: 0, chop: 0, dish: 0 };
  let hotId = "";
  let pressedId = "";
  let armed = null;
  let status = "ready";
  let message = "";
  let busy = false;

  const scene = {
    name: "mint",
    enter() {
      hotId = "";
      pressedId = "";
      armed = null;
      status = "ready";
      message = "";
      busy = false;
      const saved = game.storage.get().scores;
      scores = { hunt: saved.hunt, chop: saved.chop, dish: saved.dish };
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
        busy,
        hunt: scores.hunt,
        chop: scores.chop,
        dish: scores.dish,
        connected: Boolean(game.walletSession()),
      };
    },
    update(dt, input) {
      const saved = game.storage.get().scores;
      scores = { hunt: saved.hunt, chop: saved.chop, dish: saved.dish };
      const blocked = scoreBlock(scores);
      if (!busy && blocked.length) {
        status = "blocked";
        message = blocked.join(" ");
      } else if (!busy && status === "blocked") {
        status = "ready";
        message = "";
      } else if (!busy && status === "need-wallet" && game.walletSession()) {
        status = "ready";
        message = "";
      }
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
      if (busy) return;
      if (input.pointer.justDown && hot) armed = hot;
      if (input.pointer.justUp && armed && hot && armed.id === hot.id) {
        const chosen = armed.id;
        armed = null;
        if (chosen === "skip") game.showResult(scores, null);
        else if (chosen === "back") game.playAgain();
        else if (chosen === "mint" || chosen === "retry") beginMint();
      } else if (!input.pointer.down && !input.pointer.justUp) {
        armed = null;
      }
    },
    render(ctx) {
      const sky = ctx.createLinearGradient(0, 0, 0, config.height);
      sky.addColorStop(0, "#141228");
      sky.addColorStop(1, "#6e82ad");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, config.width, config.height);
      ctx.fillStyle = "#e4ebf6";
      ctx.beginPath();
      ctx.moveTo(0, 390);
      ctx.lineTo(config.width, 372);
      ctx.lineTo(config.width, config.height);
      ctx.lineTo(0, config.height);
      ctx.fill();
      drawBadge(ctx);

      ctx.fillStyle = "#1b2440";
      ctx.strokeStyle = "#9aafd8";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(360, 78, 520, 300, 16);
      ctx.fill();
      ctx.stroke();
      ctx.textAlign = "left";
      ctx.textBaseline = "alphabetic";
      ctx.fillStyle = "#f0c27a";
      ctx.font = "700 13px Segoe UI, system-ui, sans-serif";
      ctx.fillText("MINT", 388, 112);
      ctx.fillStyle = "#f6f1e6";
      ctx.font = '28px "Palatino Linotype", Palatino, Georgia, serif';
      ctx.fillText("Cook Badge", 388, 150);
      const connected = game.walletLabel();
      ctx.font = "18px Segoe UI, system-ui, sans-serif";
      ctx.fillStyle = "#d5def2";
      ctx.fillText(connected === "Connect Wallet" ? NEED_WALLET : connected, 388, 184);
      const rows = [
        ["Hunt", scores.hunt],
        ["Chop", scores.chop],
        ["Dish", scores.dish],
        ["Total", scores.hunt + scores.chop + scores.dish],
      ];
      ctx.font = "600 18px Segoe UI, system-ui, sans-serif";
      rows.forEach((row, index) => {
        const y = 224 + index * 28;
        ctx.fillStyle = index === 3 ? "#f0c27a" : "#d5def2";
        ctx.fillText(row[0], 388, y);
        ctx.textAlign = "right";
        ctx.fillStyle = "#f6f1e6";
        ctx.fillText(String(row[1]), 848, y);
        ctx.textAlign = "left";
      });
      if (message && status !== "ready") {
        ctx.font = "16px Segoe UI, system-ui, sans-serif";
        ctx.fillStyle = "#f0c27a";
        const lines = wrapText(ctx, message, 480);
        lines.slice(0, 2).forEach((line, index) => ctx.fillText(line, 388, 348 + index * 20));
      }
      for (const button of buttons()) {
        drawButton(ctx, button, { hover: hotId === button.id, pressed: pressedId === button.id });
      }
    },
  };

  function buttons() {
    if (status === "blocked") return [BACK, SKIP];
    if (status === "error") return [RETRY, SKIP];
    return [MINT, SKIP];
  }

  async function beginMint() {
    if (busy) return;
    const lines = scoreBlock(scores);
    if (lines.length) {
      status = "blocked";
      message = lines.join(" ");
      return;
    }
    const session = game.walletSession();
    if (!session) {
      status = "need-wallet";
      message = NEED_WALLET;
      game.openWallet(scene, NEED_WALLET);
      return;
    }
    busy = true;
    status = "minting";
    message = "Sending the badge…";
    try {
      const minted = await mintBadge(session, scores);
      game.showResult(scores, minted);
    } catch (error) {
      status = "error";
      message = String(error?.message || "Something went wrong. Try again in a moment.");
    } finally {
      busy = false;
    }
  }

  return scene;
}
