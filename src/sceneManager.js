const FADE_SECONDS = 0.32;

function quiet(input) {
  return {
    pointer: {
      x: input.pointer.x,
      y: input.pointer.y,
      down: false,
      justDown: false,
      justUp: false,
      type: input.pointer.type,
    },
    pointers: () => input.pointers(),
    pointerCount: () => 0,
    isDown: () => false,
    wasPressed: () => false,
    lastKey: () => input.lastKey(),
    consumePointer() {},
    endFrame() {},
  };
}

export function createSceneManager({ width, height }) {
  let current = null;
  let next = null;
  let phase = "idle";
  let fade = 0;

  return {
    get phase() {
      return phase;
    },
    get name() {
      return current?.name ?? "";
    },
    start(scene) {
      current = scene;
      next = null;
      phase = "idle";
      fade = 0;
      scene.enter?.();
    },
    go(scene) {
      if (phase !== "idle" || !scene || scene === current) return false;
      next = scene;
      phase = "out";
      return true;
    },
    pointerHot(point) {
      if (phase !== "idle") return false;
      return Boolean(current?.pointerHot?.(point));
    },
    debugButtons() {
      return current?.debugButtons?.() ?? [];
    },
    debugState() {
      return current?.debugState?.() ?? null;
    },
    update(dt, input) {
      if (phase === "out") {
        fade = Math.min(1, fade + dt / FADE_SECONDS);
        if (fade >= 1) {
          fade = 1;
          current?.exit?.();
          current = next;
          next = null;
          current?.enter?.();
          phase = "in";
        }
      } else if (phase === "in") {
        fade = Math.max(0, fade - dt / FADE_SECONDS);
        if (fade <= 0) {
          fade = 0;
          phase = "idle";
        }
      }
      // Clicks are dropped for the whole fade so they cannot hit the scene under the veil.
      const live = phase === "idle" ? input : quiet(input);
      current?.update?.(dt, live);
    },
    render(ctx) {
      current?.render?.(ctx);
      if (fade <= 0) return;
      ctx.fillStyle = `rgba(8, 6, 18, ${fade})`;
      ctx.fillRect(0, 0, width, height);
    },
  };
}
