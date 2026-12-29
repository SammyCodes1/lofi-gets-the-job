// The hunt names five foods. The shelf has six buttons, so the sixth is a sprig of herb.
export const DISH = {
  // A five-step order needs a beat longer than a glance.
  show: 0.9,
  finale: 2,
  rounds: [3, 4, 5],
  lives: 3,
  roundPoints: 150,
  lifePoints: 40,
  hintCost: 30,
  kinds: ["carrot", "mushroom", "fish", "spice", "egg", "herb"],
};

export const DISH_NAMES = {
  carrot: "Carrot",
  mushroom: "Mushroom",
  fish: "Fish",
  spice: "Spice",
  egg: "Egg",
  herb: "Herb",
};

export const DISH_FAIL_LINES = [
  "Mochi tasted patience. The soup did not.",
  "The pot remembers. Lofi did not.",
  "That was a brave soup. It was wrong.",
  "Three hats. None of them stuck.",
  "The recipe walked off without him.",
  "Mochi stirs. Lofi guesses.",
  "Even the herb looked unsure.",
  "Soup later. A nap first.",
];

function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeRecipe(rng, length) {
  const recipe = [];
  let previous = "";
  for (let i = 0; i < length; i++) {
    let kind = DISH.kinds[Math.floor(rng() * DISH.kinds.length)];
    let guard = 0;
    while (kind === previous && guard < 8) {
      kind = DISH.kinds[Math.floor(rng() * DISH.kinds.length)];
      guard += 1;
    }
    if (kind === previous) kind = DISH.kinds.find((item) => item !== previous);
    recipe.push(kind);
    previous = kind;
  }
  return recipe;
}

function beginShow(world) {
  world.phase = "show";
  world.showIndex = 0;
  world.showTime = 0;
  world.inputIndex = 0;
  world.pendingBell = true;
}

function fail(world) {
  world.mode = "fail";
  world.phase = "fail";
  const index = Math.floor(world.rng() * DISH_FAIL_LINES.length);
  world.failLine = DISH_FAIL_LINES[index];
}

export function createDish(seed) {
  const rng = mulberry32(seed);
  const world = {
    seed: seed >>> 0,
    rng,
    recipes: DISH.rounds.map((length) => makeRecipe(rng, length)),
    round: 0,
    phase: "show",
    showIndex: 0,
    showTime: 0,
    inputIndex: 0,
    lives: DISH.lives,
    hints: [false, false, false],
    cleared: 0,
    score: 0,
    lifeBonus: false,
    mode: "play",
    failLine: "",
    finale: 0,
    pendingBell: true,
  };
  return world;
}

export function shownKind(world) {
  if (world.phase !== "show") return "";
  return world.recipes[world.round]?.[world.showIndex] || "";
}

export function dishLine(world, ready) {
  if (!ready) return "Watch the shelf.";
  if (world.phase === "show") return DISH_NAMES[shownKind(world)] || "Watch.";
  if (world.phase === "turn") return "Your turn.";
  if (world.phase === "finale") return "Oh. It sparkles.";
  return "";
}

export function stepDish(world, dt) {
  const events = { bells: 0 };
  if (world.mode !== "play") return events;
  if (world.pendingBell) {
    world.pendingBell = false;
    events.bells += 1;
  }
  const step = Math.max(0, dt);
  if (world.phase === "show") {
    world.showTime += step;
    const recipe = world.recipes[world.round];
    while (world.showTime + 1e-9 >= DISH.show) {
      world.showTime -= DISH.show;
      world.showIndex += 1;
      if (world.showIndex >= recipe.length) {
        world.phase = "turn";
        world.showIndex = -1;
        world.showTime = 0;
        break;
      }
      events.bells += 1;
    }
  } else if (world.phase === "finale") {
    world.finale += step;
    if (world.finale + 1e-9 >= DISH.finale) {
      world.mode = "win";
      world.phase = "win";
    }
  }
  return events;
}

function scoreRound(world) {
  const hint = world.hints[world.round] ? DISH.hintCost : 0;
  world.score += DISH.roundPoints - hint;
  world.cleared += 1;
}

function enterFinale(world) {
  if (!world.lifeBonus) {
    world.score += DISH.lifePoints * world.lives;
    world.lifeBonus = true;
  }
  world.phase = "finale";
  world.finale = 0;
}

export function dishTap(world, kind) {
  if (world.mode !== "play" || world.phase !== "turn") return { result: "ignore" };
  if (!DISH.kinds.includes(kind)) return { result: "ignore" };
  const expected = world.recipes[world.round][world.inputIndex];
  if (kind !== expected) {
    world.lives -= 1;
    world.inputIndex = 0;
    if (world.lives <= 0) {
      fail(world);
      return { result: "fail" };
    }
    beginShow(world);
    return { result: "wrong" };
  }
  world.inputIndex += 1;
  if (world.inputIndex < world.recipes[world.round].length) return { result: "ok" };
  scoreRound(world);
  if (world.round >= DISH.rounds.length - 1) {
    enterFinale(world);
    return { result: "finale" };
  }
  world.round += 1;
  beginShow(world);
  return { result: "round" };
}

export function showAgain(world) {
  if (world.mode !== "play" || world.phase !== "turn") return false;
  if (world.hints[world.round]) return false;
  world.hints[world.round] = true;
  beginShow(world);
  return true;
}

export function forceDish(world, kind) {
  if (world.mode !== "play") return;
  if (kind !== "win") {
    world.lives = 0;
    fail(world);
    return;
  }
  while (world.cleared < DISH.rounds.length) {
    const hint = world.hints[world.cleared] ? DISH.hintCost : 0;
    world.score += DISH.roundPoints - hint;
    world.cleared += 1;
  }
  if (!world.lifeBonus) {
    world.score += DISH.lifePoints * world.lives;
    world.lifeBonus = true;
  }
  world.mode = "win";
  world.phase = "win";
}

export function dishSnapshot(world) {
  return {
    mode: world.mode,
    phase: world.phase,
    round: world.round,
    showIndex: world.showIndex,
    showTime: world.showTime,
    inputIndex: world.inputIndex,
    lives: world.lives,
    score: world.score,
    cleared: world.cleared,
    hints: world.hints.slice(),
    failLine: world.failLine,
    finale: world.finale,
    pendingBell: world.pendingBell,
    lifeBonus: world.lifeBonus,
    seed: world.seed,
    line: dishLine(world, true),
    recipes: world.recipes.map((recipe) => recipe.slice()),
  };
}
