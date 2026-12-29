// Pointer events cover mouse and touch together. Every active pointer is kept
// so a later left-thumb joystick can find itself without a second listener.
export function createInput(canvas, size) {
  const held = new Set();
  const justPressed = new Set();
  const active = new Map();
  const pointer = {
    x: -1,
    y: -1,
    down: false,
    justDown: false,
    justUp: false,
    type: "mouse",
  };
  let lastKey = "";

  function toLogical(event) {
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) {
      return { x: 0, y: 0 };
    }
    return {
      x: ((event.clientX - rect.left) / rect.width) * size.width,
      y: ((event.clientY - rect.top) / rect.height) * size.height,
    };
  }

  function remember(event) {
    const point = toLogical(event);
    const prev = active.get(event.pointerId);
    active.set(event.pointerId, {
      id: event.pointerId,
      x: point.x,
      y: point.y,
      originX: prev ? prev.originX : point.x,
      originY: prev ? prev.originY : point.y,
      type: event.pointerType || "mouse",
    });
    pointer.x = point.x;
    pointer.y = point.y;
    pointer.type = event.pointerType || "mouse";
  }

  function onDown(event) {
    if (event.button !== 0) return;
    remember(event);
    pointer.down = true;
    pointer.justDown = true;
    try {
      canvas.setPointerCapture(event.pointerId);
    } catch {
      // Synthetic events, and some browsers, reject capture.
    }
  }

  function onMove(event) {
    if (!active.has(event.pointerId) && event.pointerType === "touch") return;
    const point = toLogical(event);
    if (active.has(event.pointerId)) {
      const prev = active.get(event.pointerId);
      prev.x = point.x;
      prev.y = point.y;
    }
    pointer.x = point.x;
    pointer.y = point.y;
    pointer.type = event.pointerType || "mouse";
  }

  function onUp(event) {
    active.delete(event.pointerId);
    pointer.justUp = true;
    pointer.down = active.size > 0;
    const point = toLogical(event);
    pointer.x = point.x;
    pointer.y = point.y;
  }

  const block = new Set([
    "Space",
    "Enter",
    "ArrowUp",
    "ArrowDown",
    "ArrowLeft",
    "ArrowRight",
    "KeyW",
    "KeyA",
    "KeyS",
    "KeyD",
  ]);

  function onKeyDown(event) {
    lastKey = event.code;
    if (!held.has(event.code)) justPressed.add(event.code);
    held.add(event.code);
    if (block.has(event.code)) event.preventDefault();
  }

  function onKeyUp(event) {
    held.delete(event.code);
  }

  function onBlur() {
    held.clear();
    justPressed.clear();
    active.clear();
    pointer.down = false;
  }

  canvas.addEventListener("pointerdown", onDown);
  canvas.addEventListener("pointermove", onMove);
  canvas.addEventListener("pointerup", onUp);
  canvas.addEventListener("pointercancel", onUp);
  canvas.addEventListener("contextmenu", (event) => event.preventDefault());
  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);
  window.addEventListener("blur", onBlur);

  return {
    pointer,
    pointers() {
      return Array.from(active.values(), (item) => ({ ...item }));
    },
    pointerCount() {
      return active.size;
    },
    isDown(code) {
      return held.has(code);
    },
    wasPressed(code) {
      return justPressed.has(code);
    },
    lastKey() {
      return lastKey;
    },
    consumePointer() {
      pointer.justDown = false;
    },
    endFrame() {
      pointer.justDown = false;
      pointer.justUp = false;
      justPressed.clear();
    },
  };
}
