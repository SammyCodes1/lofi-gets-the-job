// The image and the code face share one box and the same feet anchor,
// so a later official head does not move the body.
const HEAD_Y = -228;
const FACE_W = 80;
const FACE_H = 74;

const FUR = "#e7f1f8";
const EDGE = "#1c3054";
const BLUE = "#3c86d8";
const LID = "#245ea8";
const SKIN = "#f6e7d4";

let headImage = null;
let reduceMotion = false;

if (typeof window !== "undefined" && window.matchMedia) {
  const query = window.matchMedia("(prefers-reduced-motion: reduce)");
  reduceMotion = query.matches;
  query.addEventListener("change", () => {
    reduceMotion = query.matches;
  });
}

export function setLofiHead(image) {
  headImage = image && image.naturalWidth > 0 ? image : null;
}

export function lofiHeadMode() {
  return headImage ? "image" : "code";
}

function blinkAmount(time) {
  if (reduceMotion) return 0.15;
  const cycle = time % 3.6;
  if (cycle < 3.2) return 0;
  const u = (cycle - 3.2) / 0.28;
  return Math.sin(Math.min(1, u) * Math.PI);
}

function poseFor(anim, time) {
  const motion = reduceMotion ? 0 : 1;
  const blink = anim === "droop" ? 0.82 : blinkAmount(time);
  if (anim === "droop") {
    return { y: 12, squash: 0.94, arm: 0, leg: 0, lift: 0, blink, hat: false };
  }
  if (anim === "walk") {
    const step = Math.sin(time * 8) * motion;
    return { y: -Math.abs(step) * 8, squash: 1, arm: step * 0.45, leg: step, lift: 0, blink, hat: false };
  }
  if (anim === "happy") {
    const hop = Math.abs(Math.sin(time * 7)) * motion;
    return { y: -hop * 9, squash: 1, arm: 0, leg: 0, lift: 1, blink, hat: false };
  }
  const breathe = Math.sin(time * 1.7) * motion;
  return {
    y: breathe * 2.5,
    squash: 1 + breathe * 0.02,
    arm: breathe * 0.06,
    leg: 0,
    lift: 0,
    blink,
    hat: anim === "hat",
  };
}

function oval(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, Math.max(0.5, rx), Math.max(0.5, ry), 0, 0, Math.PI * 2);
}

function drawArm(ctx, side, pose) {
  // Canvas positive rotation swings a downward arm toward screen-left,
  // so the outward hang is the opposite sign from the shoulder side.
  const hang = -side * 0.62;
  const raised = -side * 2.2;
  const angle = hang + (raised - hang) * pose.lift + pose.arm * side;
  ctx.save();
  ctx.translate(side * 34, -158);
  ctx.rotate(angle);
  ctx.fillStyle = FUR;
  ctx.strokeStyle = EDGE;
  ctx.lineWidth = 3;
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(-8, 0);
  ctx.lineTo(-12, 34);
  ctx.lineTo(-9, 72);
  ctx.lineTo(9, 70);
  ctx.lineTo(11, 32);
  ctx.lineTo(8, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = BLUE;
  oval(ctx, 0, 82, 12, 9);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawLegs(ctx, pose) {
  for (const side of [-1, 1]) {
    const swing = pose.leg * side * 10;
    ctx.save();
    ctx.translate(side * 16 + swing, -118);
    ctx.fillStyle = FUR;
    ctx.strokeStyle = EDGE;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(-8, 0, 16, 92, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = BLUE;
    oval(ctx, side * 2, 96, 20, 10);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}

function drawTorso(ctx) {
  ctx.fillStyle = FUR;
  ctx.strokeStyle = EDGE;
  ctx.lineWidth = 3;
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(-14, -210);
  ctx.lineTo(-12, -196);
  ctx.lineTo(-26, -178);
  ctx.lineTo(-20, -156);
  ctx.lineTo(-28, -134);
  ctx.lineTo(-20, -114);
  ctx.lineTo(-24, -100);
  ctx.lineTo(24, -100);
  ctx.lineTo(20, -114);
  ctx.lineTo(28, -134);
  ctx.lineTo(20, -156);
  ctx.lineTo(26, -178);
  ctx.lineTo(12, -196);
  ctx.lineTo(14, -210);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = FUR;
  for (const [x, y] of [[-26, -150], [-24, -122], [26, -158], [24, -126]]) {
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.sign(x) * 12, y + 3);
    ctx.lineTo(x + Math.sign(x) * 2, y + 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.fillStyle = "#f7fbff";
  oval(ctx, 0, -146, 9, 14);
  ctx.fill();
}

function drawCodeFace(ctx, blink, talk) {
  ctx.fillStyle = SKIN;
  ctx.strokeStyle = EDGE;
  ctx.lineWidth = 3;
  oval(ctx, 0, HEAD_Y + 6, 36, 32);
  ctx.fill();
  ctx.stroke();

  const open = 1 - Math.min(1, 0.42 + blink * 0.7);
  ctx.fillStyle = "#1a2744";
  oval(ctx, -14, HEAD_Y + 2, 7, 3.2 * open + 0.4);
  ctx.fill();
  oval(ctx, 14, HEAD_Y + 2, 7, 3.2 * open + 0.4);
  ctx.fill();

  ctx.fillStyle = LID;
  oval(ctx, -14, HEAD_Y - 2, 13, 6 + blink * 4);
  ctx.fill();
  oval(ctx, 14, HEAD_Y - 2, 13, 6 + blink * 4);
  ctx.fill();

  ctx.fillStyle = BLUE;
  oval(ctx, 0, HEAD_Y + 14, 8, 6);
  ctx.fill();
  ctx.strokeStyle = EDGE;
  ctx.stroke();

  ctx.fillStyle = "#4a94e0";
  oval(ctx, 0, HEAD_Y + 28, talk ? 12 : 16, talk ? 8 : 5);
  ctx.fill();
  ctx.stroke();
}

function drawFace(ctx, blink, talk) {
  ctx.fillStyle = BLUE;
  ctx.strokeStyle = EDGE;
  ctx.lineWidth = 3;
  oval(ctx, -44, HEAD_Y + 4, 12, 16);
  ctx.fill();
  ctx.stroke();
  oval(ctx, 44, HEAD_Y + 4, 12, 16);
  ctx.fill();
  ctx.stroke();

  if (headImage) {
    ctx.drawImage(headImage, -FACE_W / 2, HEAD_Y - 30, FACE_W, FACE_H);
    return;
  }
  drawCodeFace(ctx, blink, talk);
}

function drawHat(ctx) {
  ctx.fillStyle = "#f7f4ee";
  ctx.strokeStyle = EDGE;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(-20, HEAD_Y - 78, 40, 48, 10);
  ctx.fill();
  ctx.stroke();
  oval(ctx, 0, HEAD_Y - 30, 30, 8);
  ctx.fill();
  ctx.stroke();
}

export function drawLofiTop(ctx, x, y, options = {}) {
  const facing = options.facing || 0;
  const time = options.time || 0;
  const moving = Boolean(options.moving);
  const blink = blinkAmount(time);
  const bob = reduceMotion || !moving ? 0 : Math.sin(time * 10) * 1.6;
  const scale = options.scale || 1;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.scale(scale, scale);
  ctx.fillStyle = "rgba(28, 40, 70, 0.25)";
  oval(ctx, 0, 10, 14, 6);
  ctx.fill();
  ctx.rotate(facing);
  ctx.fillStyle = BLUE;
  ctx.strokeStyle = EDGE;
  ctx.lineWidth = 2;
  oval(ctx, -12, -7, 5, 4);
  ctx.fill();
  ctx.stroke();
  oval(ctx, -12, 7, 5, 4);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = FUR;
  oval(ctx, -2, 0, 14, 12);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = SKIN;
  oval(ctx, 10, 0, 11, 10);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = BLUE;
  oval(ctx, 6, -10, 4, 5);
  ctx.fill();
  ctx.stroke();
  oval(ctx, 6, 10, 4, 5);
  ctx.fill();
  ctx.stroke();
  const eyeH = Math.max(0.7, 2.2 * (1 - 0.85 * blink));
  ctx.fillStyle = LID;
  oval(ctx, 12, -3.5, 4, eyeH);
  ctx.fill();
  oval(ctx, 12, 3.5, 4, eyeH);
  ctx.fill();
  ctx.fillStyle = BLUE;
  oval(ctx, 18, 0, 3, 2.4);
  ctx.fill();
  ctx.restore();
}

export function drawLofi(ctx, x, y, options = {}) {
  const pose = poseFor(options.anim || "idle", options.time || 0);
  const scale = options.scale || 1;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = "rgba(12, 16, 32, 0.28)";
  oval(ctx, 0, -2, 36, 10);
  ctx.fill();
  ctx.translate(0, pose.y);
  ctx.scale(1, pose.squash);
  drawLegs(ctx, pose);
  drawTorso(ctx);
  drawArm(ctx, -1, pose);
  drawArm(ctx, 1, pose);
  drawFace(ctx, pose.blink, Boolean(options.talk));
  if (pose.hat) drawHat(ctx);
  ctx.restore();
}
