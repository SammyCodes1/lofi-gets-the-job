import { config } from "../config.js";
import { createAudio } from "./audio.js";
import { createInput } from "./input.js";
import { createSceneManager } from "./sceneManager.js";
import { createStorage } from "./storage.js";
import { lofiHeadMode } from "./render/lofi.js";
import { drawMute, hitRect, muteRect } from "./render/ui.js";
import { createBootScene } from "./scenes/boot.js";
import { createHiringScene } from "./scenes/hiring.js";
import { createHowScene } from "./scenes/howto.js";
import { createIntroScene } from "./scenes/intro.js";
import { createLeaderboardScene } from "./scenes/leaderboard.js";
import { createMintScene } from "./scenes/mint.js";
import { createPickerScene } from "./scenes/picker.js";
import { createResultScene } from "./scenes/result.js";
import { createTitleScene } from "./scenes/title.js";
import { createWallet } from "./sui/wallet.js";
import { TRANSITIONS, createTransitionScene } from "./scenes/transition.js";
import { createChopScene } from "./trials/chopRhythm.js";
import { createDishScene } from "./trials/signatureDish.js";
import { createHuntScene } from "./trials/ingredientHunt.js";

const STEP = 1 / 60;
const MAX_STEPS = 5;

const canvas = document.querySelector("#game");
if (!canvas) throw new Error("Missing game canvas");
const ctx = canvas.getContext("2d");
if (!ctx) throw new Error("Canvas 2D is not available");

const storage = createStorage();
const input = createInput(canvas, config);
const manager = createSceneManager(config);
const audio = createAudio(canvas, () => storage.get().mute);

const wallet = createWallet();

const game = {
  storage,
  input,
  audio,
  walletLabel: () => wallet.label(),
  walletSession: () => wallet.session(),
  startIntro() {},
  startHow() {},
  finishBoot() {},
  introDone() {},
  howDone() {},
  huntDone() {},
  huntWon() {},
  chopDone() {},
  chopWon() {},
  dishDone() {},
  dishWon() {},
  hiringDone() {},
  openBoard() {},
  closeBoard() {},
  openWallet() {},
  showResult() {},
  takeResult() {
    return { scores: { hunt: 0, chop: 0, dish: 0 }, minted: null };
  },
  playAgain() {},
};

const title = createTitleScene(game);
const intro = createIntroScene(game);
const howto = createHowScene(game);
const boot = createBootScene(game);
const hunt = createHuntScene(game);
const chop = createChopScene(game);
const dish = createDishScene(game);
const hiring = createHiringScene(game);
const mint = createMintScene(game);
const result = createResultScene(game);
const board = createLeaderboardScene(game);
const toChop = createTransitionScene(TRANSITIONS.chop, () => manager.go(chop));
const toDish = createTransitionScene(TRANSITIONS.dish, () => manager.go(dish));

let boardBack = title;
let resultPayload = null;

game.startIntro = () => manager.go(intro);
game.startHow = () => manager.go(howto);
game.finishBoot = () => manager.go(title);
game.introDone = () => manager.go(hunt);
game.howDone = () => manager.go(title);
game.huntDone = () => manager.go(title);
game.huntWon = () => manager.go(toChop);
game.chopDone = () => manager.go(title);
game.chopWon = () => manager.go(toDish);
game.dishDone = () => manager.go(title);
game.dishWon = () => manager.go(hiring);
game.hiringDone = () => manager.go(mint);
game.playAgain = () => manager.go(title);
game.openBoard = (back) => {
  boardBack = back || title;
  return manager.go(board);
};
game.closeBoard = () => manager.go(boardBack || title);
game.openWallet = (back, note) => manager.go(createPickerScene({
  wallet,
  note: note || "",
  onBack: () => manager.go(back || title),
  onConnected: () => manager.go(back || title),
}));
game.showResult = (scores, minted) => {
  resultPayload = {
    scores: { hunt: scores.hunt, chop: scores.chop, dish: scores.dish },
    minted: minted || null,
  };
  return manager.go(result);
};
game.takeResult = () => resultPayload || {
  scores: { hunt: 0, chop: 0, dish: 0 },
  minted: null,
};

wallet.start();
manager.start(boot);

let muteHot = false;
let mutePressed = false;
let muteArmed = false;

function fit() {
  const dpr = window.devicePixelRatio || 1;
  const scale = Math.min(window.innerWidth / config.width, window.innerHeight / config.height);
  const cssW = Math.max(1, Math.floor(config.width * scale));
  const cssH = Math.max(1, Math.floor(config.height * scale));
  canvas.style.width = `${cssW}px`;
  canvas.style.height = `${cssH}px`;
  canvas.width = Math.max(1, Math.round(cssW * dpr));
  canvas.height = Math.max(1, Math.round(cssH * dpr));
  const hint = document.querySelector("#sideways");
  if (hint) {
    const portrait = window.innerHeight > window.innerWidth;
    hint.hidden = !(portrait && scale < 0.62);
  }
}

function watchResolution() {
  const media = window.matchMedia(`(resolution: ${window.devicePixelRatio}dppx)`);
  const onChange = () => {
    media.removeEventListener("change", onChange);
    fit();
    watchResolution();
  };
  media.addEventListener("change", onChange);
}

fit();
watchResolution();
window.addEventListener("resize", fit);
window.visualViewport?.addEventListener("resize", fit);

function update(dt) {
  const overMute = hitRect(muteRect(), input.pointer);
  if (input.pointer.justUp && muteArmed && overMute) {
    storage.setMute(!storage.get().mute);
    muteArmed = false;
    input.pointer.justUp = false;
  } else if (!input.pointer.down && !input.pointer.justUp) {
    muteArmed = false;
  }
  if (input.pointer.justDown && overMute) {
    muteArmed = true;
    input.consumePointer();
  }
  manager.update(dt, input);
  muteHot = overMute;
  mutePressed = muteHot && input.pointer.down;
  const hot = muteHot || manager.pointerHot(input.pointer);
  canvas.style.cursor = hot ? "pointer" : "default";
  input.endFrame();
}

function render() {
  frames += 1;
  ctx.setTransform(canvas.width / config.width, 0, 0, canvas.height / config.height, 0, 0);
  ctx.imageSmoothingEnabled = true;
  ctx.clearRect(0, 0, config.width, config.height);
  manager.render(ctx);
  // The mute control stays above the fade so it is visible on every scene.
  drawMute(ctx, storage.get().mute, { hover: muteHot, pressed: mutePressed });
}

let last = performance.now();
let acc = 0;
let frames = 0;

function frame(now) {
  let dt = (now - last) / 1000;
  last = now;
  if (document.hidden) {
    requestAnimationFrame(frame);
    return;
  }
  if (dt > 0.25) dt = 0.25;
  acc += dt;
  let steps = 0;
  while (acc >= STEP && steps < MAX_STEPS) {
    update(STEP);
    acc -= STEP;
    steps += 1;
  }
  if (steps === MAX_STEPS) acc = 0;
  audio.pump();
  render();
  requestAnimationFrame(frame);
}

document.addEventListener("visibilitychange", () => {
  last = performance.now();
  acc = 0;
});

globalThis.__lofi = {
  scene: () => manager.name,
  phase: () => manager.phase,
  muted: () => storage.get().mute,
  buttons: () => manager.debugButtons(),
  muteCenter: () => {
    const rect = muteRect();
    return { x: rect.x + rect.w / 2, y: rect.y + rect.h / 2 };
  },
  lastKey: () => input.lastKey(),
  pointerCount: () => input.pointerCount(),
  setOffset: (ms) => storage.setAudioOffset(ms),
  getOffset: () => storage.get().audioOffsetMs,
  setScores: (scores) => storage.setScores(scores),
  getState: () => storage.get(),
  frames: () => frames,
  headMode: () => lofiHeadMode(),
  state: () => manager.debugState(),
};

requestAnimationFrame(frame);
