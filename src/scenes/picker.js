import { config } from "../../config.js";
import { explainWallet } from "../sui/wallet.js";
import { drawButton, hitRect, wrapText } from "../render/ui.js";

const BACK = { id: "back", label: "Back", x: 180, y: 456, w: 280, h: 48 };
const DISCONNECT = { id: "disconnect", label: "Disconnect", x: 500, y: 456, w: 280, h: 48 };

function clip(label) {
  const text = String(label || "Sui wallet");
  return text.length > 22 ? `${text.slice(0, 21)}…` : text;
}

export function createPickerScene({ wallet, note, onBack, onConnected }) {
  let hotId = "";
  let pressedId = "";
  let armed = null;
  let busy = false;
  let message = note || "";
  let rows = [];

  function controls() {
    const buttons = rows.map((row, index) => ({
      id: `w${index}`,
      label: clip(row.name),
      wallet: row.wallet,
      x: 330,
      y: 168 + index * 56,
      w: 300,
      h: 46,
    }));
    buttons.push({ ...BACK });
    if (wallet.snapshot().connected) buttons.push({ ...DISCONNECT });
    return buttons;
  }

  function refresh() {
    rows = wallet.list().slice(0, 4);
    const problem = wallet.snapshot().loadError;
    if (problem && !message) message = problem;
  }

  async function choose(button) {
    if (busy) return;
    if (button.id === "back") {
      onBack();
      return;
    }
    if (button.id === "disconnect") {
      busy = true;
      try {
        await wallet.disconnect();
        message = "Disconnected.";
      } catch (error) {
        message = explainWallet(error);
      } finally {
        busy = false;
      }
      return;
    }
    busy = true;
    message = "Opening the wallet…";
    try {
      await wallet.connect(button.wallet);
      onConnected();
    } catch (error) {
      message = explainWallet(error);
    } finally {
      busy = false;
    }
  }

  return {
    name: "picker",
    enter() {
      hotId = "";
      pressedId = "";
      armed = null;
      busy = false;
      message = note || "";
      refresh();
    },
    pointerHot(point) {
      return controls().some((button) => hitRect(button, point));
    },
    debugButtons() {
      return controls().map((button) => ({ id: button.id, label: button.label, x: button.x, y: button.y, w: button.w, h: button.h }));
    },
    debugState() {
      return {
        busy,
        message,
        connected: wallet.snapshot().connected,
        wallets: rows.map((row) => row.name),
        loadError: wallet.snapshot().loadError,
      };
    },
    update(dt, input) {
      refresh();
      const buttons = controls();
      hotId = "";
      pressedId = "";
      let hot = null;
      for (const button of buttons) {
        if (!hitRect(button, input.pointer)) continue;
        hotId = button.id;
        hot = button;
        if (input.pointer.down) pressedId = button.id;
      }
      if (input.pointer.justDown && hot) armed = hot;
      if (input.pointer.justUp && armed && hot && armed.id === hot.id) {
        const chosen = armed;
        armed = null;
        choose(chosen);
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

      ctx.fillStyle = "#f6f1e6";
      ctx.font = '36px "Palatino Linotype", Palatino, Georgia, serif';
      ctx.textAlign = "center";
      ctx.textBaseline = "alphabetic";
      ctx.fillText("Choose a wallet", config.width / 2, 78);
      ctx.fillStyle = "#f0c27a";
      ctx.fillRect(430, 92, 100, 3);

      ctx.font = "18px Segoe UI, system-ui, sans-serif";
      ctx.fillStyle = "#d5def2";
      if (message) {
        const lines = wrapText(ctx, message, 640);
        lines.forEach((line, index) => ctx.fillText(line, config.width / 2, 124 + index * 24));
      }
      if (!rows.length) {
        const lines = wrapText(ctx, "No Sui wallet found. Install Slush, then try again.", 520);
        lines.forEach((line, index) => ctx.fillText(line, config.width / 2, 220 + index * 28));
      }
      for (const button of controls()) {
        drawButton(ctx, button, { hover: hotId === button.id, pressed: pressedId === button.id });
      }
    },
  };
}
