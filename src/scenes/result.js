import { config } from "../../config.js";
import { shortAddress } from "../sui/wallet.js";
import { drawLofi } from "../render/lofi.js";
import { drawButton, hitRect } from "../render/ui.js";

const SHARE = { id: "share", label: "Share", x: 48, y: 456, w: 270, h: 48 };
const AGAIN = { id: "again", label: "Play Again", x: 345, y: 456, w: 270, h: 48 };
const BOARD = { id: "board", label: "Leaderboard", x: 642, y: 456, w: 270, h: 48 };
const VIEW = { id: "view", label: "View Transaction", x: 520, y: 300, w: 270, h: 46 };

function shareText(total) {
  return `Lofi Gets the Job. I scored ${total} at the Frosty Ladle. CLAY Hackathon III.`;
}

function postUrl(text) {
  return `https://x.com/intent/post?text=${encodeURIComponent(text)}`;
}

function openPost(text) {
  const opened = window.open(postUrl(text), "_blank", "noopener,noreferrer");
  if (opened) return "Opening a post…";
  return "";
}

function phoneShare() {
  const coarse = window.matchMedia?.("(pointer: coarse)")?.matches;
  return Boolean(coarse && typeof navigator.share === "function");
}

async function shareScore(total) {
  const text = shareText(total);
  if (phoneShare()) {
    try {
      await navigator.share({ title: "Lofi Gets the Job", text });
      return "Shared.";
    } catch (error) {
      if (error?.name === "AbortError") return "";
    }
  }
  const opened = openPost(text);
  if (opened) return opened;
  try {
    await navigator.clipboard.writeText(text);
    return "Copied the score.";
  } catch {
    return "The share did not open. Try again.";
  }
}

export function createResultScene(game) {
  let scores = { hunt: 0, chop: 0, dish: 0 };
  let minted = null;
  let hotId = "";
  let pressedId = "";
  let armed = null;
  let note = "";
  let noteTime = 0;
  let time = 0;
  let busy = false;

  const scene = {
    name: "result",
    enter() {
      const payload = game.takeResult();
      scores = payload.scores;
      minted = payload.minted;
      hotId = "";
      pressedId = "";
      armed = null;
      note = "";
      noteTime = 0;
      time = 0;
      busy = false;
    },
    pointerHot(point) {
      return buttons().some((button) => hitRect(button, point));
    },
    debugButtons() {
      return buttons().map((button) => ({ ...button }));
    },
    debugState() {
      return {
        digest: minted?.digest || "",
        badgeId: minted?.badgeId || "",
        total: scores.hunt + scores.chop + scores.dish,
        note,
        hunt: scores.hunt,
        chop: scores.chop,
        dish: scores.dish,
      };
    },
    update(dt, input) {
      time += dt;
      if (noteTime > 0) {
        noteTime -= dt;
        if (noteTime <= 0) note = "";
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
        if (chosen === "again") game.playAgain();
        else if (chosen === "board") game.openBoard(scene);
        else if (chosen === "view" && minted?.digest) {
          window.open(`${config.explorerBaseUrl}${minted.digest}`, "_blank", "noopener,noreferrer");
        } else if (chosen === "share") {
          busy = true;
          shareScore(scores.hunt + scores.chop + scores.dish).then((text) => {
            note = text;
            noteTime = text ? 2.6 : 0;
            busy = false;
          });
        }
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
      ctx.moveTo(0, 400);
      ctx.lineTo(config.width, 384);
      ctx.lineTo(config.width, config.height);
      ctx.lineTo(0, config.height);
      ctx.fill();
      drawLofi(ctx, 150, 392, { anim: minted ? "hat" : "idle", time, scale: 0.7 });

      ctx.fillStyle = "#1b2440";
      ctx.strokeStyle = minted ? "#f0c27a" : "#9aafd8";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(280, 48, 620, 340, 16);
      ctx.fill();
      ctx.stroke();
      ctx.textAlign = "left";
      ctx.textBaseline = "alphabetic";
      ctx.fillStyle = "#f0c27a";
      ctx.font = "700 13px Segoe UI, system-ui, sans-serif";
      ctx.fillText(minted ? "BADGE MINTED" : "SAVED HERE", 312, 84);
      ctx.fillStyle = "#f6f1e6";
      ctx.font = '32px "Palatino Linotype", Palatino, Georgia, serif';
      ctx.fillText(minted ? "The badge is yours." : "The hat still fits.", 312, 126);
      ctx.font = "18px Segoe UI, system-ui, sans-serif";
      ctx.fillStyle = "#d5def2";
      const line = minted
        ? "Head Cook of the Frosty Ladle."
        : "Skipped for now. The scores stay on this browser.";
      ctx.fillText(line, 312, 160);
      const rows = [
        ["Hunt", scores.hunt],
        ["Chop", scores.chop],
        ["Dish", scores.dish],
        ["Total", scores.hunt + scores.chop + scores.dish],
      ];
      ctx.font = "600 18px Segoe UI, system-ui, sans-serif";
      rows.forEach((row, index) => {
        const y = 200 + index * 26;
        ctx.fillStyle = index === 3 ? "#f0c27a" : "#d5def2";
        ctx.fillText(row[0], 312, y);
        ctx.textAlign = "right";
        ctx.fillStyle = "#f6f1e6";
        ctx.fillText(String(row[1]), 860, y);
        ctx.textAlign = "left";
      });
      if (minted?.digest) {
        ctx.fillStyle = "#d5def2";
        ctx.font = "16px Segoe UI, system-ui, sans-serif";
        ctx.fillText(shortAddress(minted.digest), 312, 328);
      }
      if (note) {
        ctx.fillStyle = "#f0c27a";
        ctx.font = "16px Segoe UI, system-ui, sans-serif";
        ctx.fillText(note, 312, 360);
      }
      for (const button of buttons()) {
        drawButton(ctx, button, { hover: hotId === button.id, pressed: pressedId === button.id });
      }
    },
  };

  function buttons() {
    const list = [SHARE, AGAIN, BOARD];
    if (minted?.digest) list.push(VIEW);
    return list;
  }

  return scene;
}
