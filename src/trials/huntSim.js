// World rules for the ingredient hunt. The scene only draws and reads input.
export const HUNT = {
  worldW: 1600,
  worldH: 1200,
  viewW: 960,
  viewH: 540,
  playerR: 16,
  pickupR: 28,
  snowR: 22,
  // Fast enough that a first search of the field can finish inside the minute.
  speed: 200,
  accel: 860,
  knock: 60,
  hurt: 1,
  time: 60,
  hitTime: 4,
  snowSpeed: 78,
};

export const INGREDIENT_KINDS = ["carrot", "mushroom", "fish", "spice", "egg"];

export const FAIL_LINES = [
  "Lofi got lost in the snow.",
  "Mochi is still waiting.",
  "The carrot went that way. Probably.",
  "Snowballs: six. Lofi: cold.",
  "Soup later. Scarf first.",
  "Even the egg rolled off without him.",
  "Mochi taps the counter. The clock does not.",
  "Lofi sat down. The snow sat with him.",
];

export function huntScore(collected, timeLeft, hits) {
  const whole = Math.max(0, Math.floor(Number(timeLeft) || 0));
  const raw = collected * 100 + whole * 5 - hits * 25;
  return Math.max(0, raw);
}

function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function dist(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function approach(current, target, maxDelta) {
  if (current < target) return Math.min(current + maxDelta, target);
  if (current > target) return Math.max(current - maxDelta, target);
  return current;
}

function place(rng, rules, margin) {
  const maxX = HUNT.worldW - margin;
  const maxY = HUNT.worldH - margin;
  for (let i = 0; i < 140; i++) {
    const spot = {
      x: margin + rng() * (maxX - margin),
      y: margin + rng() * (maxY - margin),
    };
    if (rules.every((rule) => dist(spot, rule) >= rule.gap)) return spot;
  }
  return null;
}

function bounce(ball) {
  const min = HUNT.snowR;
  const maxX = HUNT.worldW - HUNT.snowR;
  const maxY = HUNT.worldH - HUNT.snowR;
  if (ball.x < min) {
    ball.x = min;
    ball.angle = Math.PI - ball.angle;
  } else if (ball.x > maxX) {
    ball.x = maxX;
    ball.angle = Math.PI - ball.angle;
  }
  if (ball.y < min) {
    ball.y = min;
    ball.angle = -ball.angle;
  } else if (ball.y > maxY) {
    ball.y = maxY;
    ball.angle = -ball.angle;
  }
}

function clampBody(body) {
  body.x = Math.max(body.r, Math.min(HUNT.worldW - body.r, body.x));
  body.y = Math.max(body.r, Math.min(HUNT.worldH - body.r, body.y));
}

function pushOut(body, solid) {
  let dx = body.x - solid.x;
  let dy = body.y - solid.y;
  let d = Math.hypot(dx, dy);
  const need = body.r + solid.r;
  if (d >= need) return;
  if (d < 0.0001) {
    dx = 1;
    dy = 0;
    d = 1;
  }
  const overlap = need - d;
  body.x += (dx / d) * overlap;
  body.y += (dy / d) * overlap;
}

function resolve(world) {
  const body = { x: world.x, y: world.y, r: HUNT.playerR };
  for (let pass = 0; pass < 2; pass++) {
    for (const solid of world.obstacles) pushOut(body, solid);
    clampBody(body);
  }
  world.x = body.x;
  world.y = body.y;
}

export function createHunt(seed) {
  const rng = mulberry32(seed);
  const start = { x: 800, y: 600 };
  const ingredients = [];
  for (const kind of INGREDIENT_KINDS) {
    const rules = [
      { ...start, gap: 300 },
      ...ingredients.map((item) => ({ x: item.x, y: item.y, gap: 300 })),
    ];
    const spot = place(rng, rules, 110);
    if (!spot) throw new Error(`No room for ${kind}`);
    ingredients.push({
      x: spot.x,
      y: spot.y,
      kind,
      got: false,
      phase: rng() * Math.PI * 2,
    });
  }

  const obstacles = [];
  const plan = [
    ["tree", 26, 9],
    ["rock", 20, 6],
  ];
  for (const [kind, radius, count] of plan) {
    for (let i = 0; i < count; i++) {
      const rules = [
        { ...start, gap: 170 },
        ...ingredients.map((item) => ({ x: item.x, y: item.y, gap: 150 })),
        ...obstacles.map((item) => ({ x: item.x, y: item.y, gap: 88 })),
      ];
      const spot = place(rng, rules, 56);
      if (!spot) continue;
      obstacles.push({ x: spot.x, y: spot.y, r: radius, kind });
    }
  }

  const snowballs = [];
  for (let i = 0; i < 6; i++) {
    const spot = place(rng, [{ ...start, gap: 240 }], HUNT.snowR + 10);
    if (!spot) throw new Error("No room for a snowball");
    snowballs.push({
      x: spot.x,
      y: spot.y,
      angle: rng() * Math.PI * 2,
      spin: rng() * Math.PI * 2,
    });
  }

  const patches = [];
  for (let i = 0; i < 18; i++) {
    patches.push({
      x: rng() * HUNT.worldW,
      y: rng() * HUNT.worldH,
      rx: 36 + rng() * 80,
      ry: 16 + rng() * 30,
    });
  }

  return {
    seed,
    rng,
    x: start.x,
    y: start.y,
    vx: 0,
    vy: 0,
    facing: Math.PI / 2,
    hurt: 0,
    hits: 0,
    time: HUNT.time,
    collected: 0,
    mode: "play",
    failLine: "",
    score: 0,
    elapsed: 0,
    ingredients,
    obstacles,
    snowballs,
    patches,
  };
}

function finish(world) {
  if (world.collected >= INGREDIENT_KINDS.length) {
    world.mode = "win";
    world.score = huntScore(world.collected, world.time, world.hits);
    return;
  }
  if (world.time <= 0) {
    world.mode = "fail";
    world.time = 0;
    world.score = huntScore(world.collected, 0, world.hits);
    const index = Math.floor(world.rng() * FAIL_LINES.length);
    world.failLine = FAIL_LINES[index];
  }
}

export function stepHunt(world, wish, dt) {
  const events = { picked: null, bumped: false };
  if (world.mode !== "play") return events;
  const step = Math.max(0, dt);
  world.elapsed += step;

  const len = Math.hypot(wish?.x || 0, wish?.y || 0);
  const nx = len > 0 ? wish.x / len : 0;
  const ny = len > 0 ? wish.y / len : 0;
  const maxA = HUNT.accel * step;
  world.vx = approach(world.vx, nx * HUNT.speed, maxA);
  world.vy = approach(world.vy, ny * HUNT.speed, maxA);
  if (len > 0.2) world.facing = Math.atan2(ny, nx);
  world.x += world.vx * step;
  world.y += world.vy * step;
  resolve(world);

  for (const item of world.ingredients) {
    if (item.got) continue;
    if (dist(world, item) > HUNT.pickupR) continue;
    item.got = true;
    world.collected += 1;
    events.picked = item;
  }

  // Each gathered ingredient makes every snowball 10% faster from then on.
  const speed = HUNT.snowSpeed * 1.1 ** world.collected;
  for (const ball of world.snowballs) {
    ball.x += Math.cos(ball.angle) * speed * step;
    ball.y += Math.sin(ball.angle) * speed * step;
    ball.spin += speed * step * 0.05;
    bounce(ball);
  }

  if (world.hurt > 0) {
    world.hurt = Math.max(0, world.hurt - step);
  } else {
    for (const ball of world.snowballs) {
      const d = dist(world, ball);
      if (d >= HUNT.playerR + HUNT.snowR) continue;
      world.hits += 1;
      world.time = Math.max(0, world.time - HUNT.hitTime);
      world.hurt = HUNT.hurt;
      const kx = d < 0.001 ? 1 : (world.x - ball.x) / d;
      const ky = d < 0.001 ? 0 : (world.y - ball.y) / d;
      world.x += kx * HUNT.knock;
      world.y += ky * HUNT.knock;
      world.vx = kx * 90;
      world.vy = ky * 90;
      resolve(world);
      events.bumped = true;
      break;
    }
  }

  world.time = Math.max(0, world.time - step);
  finish(world);
  return events;
}

export function huntCamera(world) {
  return {
    x: Math.max(0, Math.min(HUNT.worldW - HUNT.viewW, world.x - HUNT.viewW / 2)),
    y: Math.max(0, Math.min(HUNT.worldH - HUNT.viewH, world.y - HUNT.viewH / 2)),
  };
}

export function huntSnapshot(world) {
  return {
    mode: world.mode,
    time: world.time,
    collected: world.collected,
    hits: world.hits,
    score: world.score,
    x: world.x,
    y: world.y,
    failLine: world.failLine,
    seed: world.seed,
    obstacles: world.obstacles.length,
    snowballs: world.snowballs.map((ball) => ({ x: ball.x, y: ball.y })),
    ingredients: world.ingredients.map((item) => ({
      kind: item.kind,
      x: item.x,
      y: item.y,
      got: item.got,
    })),
  };
}
