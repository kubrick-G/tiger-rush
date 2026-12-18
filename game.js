const $ = (s) => document.querySelector(s),
  canvas = $("canvas"),
  ctx = canvas.getContext("2d");

const sprites = [
  "cast",
  "map",
  "jeep",
  "tiger",
  "police",
  "ranger",
  "tiger-y",
  "police-y",
  "ranger-y"
].map((name) => {
  const img = new Image();
  img.src = "assets/" + name + ".webp";
  return img;
});
const [cast, park, jeep] = sprites;

const landscape = document.createElement("canvas");
landscape.width = 1350;
landscape.height = 1050;

// Align each planting bed and path to its corresponding walkable boundaries.
function preparePark() {
  const bg = landscape.getContext("2d");
  const rows = [0, 58, 141, 186, 273, 318, 405, 466];
  const outer = [0, 46, 229, 257, 344, 372, 556, 600];
  const middle = [0, 46, 135, 156, 444, 467, 556, 600];
  for (let r = 0; r < 7; r++) {
    if (r % 2 === 0) {
      bg.drawImage(
        park,
        0,
        (rows[r] * park.height) / 466,
        park.width,
        ((rows[r + 1] - rows[r]) * park.height) / 466,
        0,
        r * 150,
        1350,
        150
      );
      continue;
    }
    const src = r === 3 ? middle : outer;
    const dst = r === 3 ? [0, 1, 2, 3, 6, 7, 8, 9] : [0, 1, 3, 4, 5, 6, 8, 9];
    for (let k = 1; k < src.length; k++) {
      bg.drawImage(
        park,
        (src[k - 1] * park.width) / 600,
        (rows[r] * park.height) / 466,
        ((src[k] - src[k - 1]) * park.width) / 600,
        ((rows[r + 1] - rows[r]) * park.height) / 466,
        dst[k - 1] * 150,
        r * 150,
        (dst[k] - dst[k - 1]) * 150,
        150
      );
    }
  }
}
park.onload = preparePark;
if (park.complete && park.naturalWidth) preparePark();

function sprite(index, w, h) {
  if (!cast.naturalWidth) return;
  const size = cast.naturalWidth / 3;
  ctx.drawImage(
    cast,
    (index % 3) * size,
    Math.floor(index / 3) * size,
    size,
    size,
    -w / 2,
    -h / 2,
    w,
    h
  );
}

const caughtRoar = new Audio("assets/tiger-caught.mp3");
caughtRoar.volume = 0.72;
const escapeMeow = new Audio("assets/cat-escape.mp3");
escapeMeow.volume = 0.78;
let tigerMotion;

function playEndClip(clip) {
  if (muted) return;
  clip.currentTime = 0;
  clip.play().catch(() => {});
}

// Audio setup (unlocked on first interaction regardless of mute state)
let audio,
  sfxBus,
  muted = false;
function ensureAudio() {
  if (!audio && (window.AudioContext || window.webkitAudioContext)) {
    const AC = window.AudioContext || window.webkitAudioContext;
    audio = new AC();
  }
  if (audio && audio.state === "suspended") {
    audio.resume().catch(() => {});
  }
  if (audio && !sfxBus) {
    sfxBus = audio.createGain();
    sfxBus.connect(audio.destination);
  }
}

function killSfxBus() {
  if (sfxBus && audio) {
    try {
      sfxBus.gain.setValueAtTime(0, audio.currentTime);
      sfxBus.disconnect();
    } catch (_) {}
    sfxBus = null;
  }
}

// Natural dry dirt/gravel footsteps (pure shaped noise + micro-grit, zero drum sine tones)
const steps = [];
function footfall(paw, volume, pan) {
  if (!audio || !sfxBus || muted || volume < 0.02) return;
  const kind = (paw ? 0 : 4) + Math.floor(Math.random() * 4);
  if (!steps[kind]) {
    const rate = audio.sampleRate;
    const dur = paw ? 0.095 : 0.11;
    const buf = audio.createBuffer(1, Math.floor(rate * dur), rate);
    const samples = buf.getChannelData(0);
    let brown = 0;
    let lastNoise = 0;
    for (let i = 0; i < samples.length; i++) {
      const t = i / rate;
      const white = Math.random() * 2 - 1;
      brown = (brown + 0.08 * white) / 1.08;
      const highGrit = white - lastNoise;
      lastNoise = white;
      // Soft two-part heel/pad -> toe brush envelope
      const heel = Math.exp(-Math.pow((t - 0.014) / 0.011, 2));
      const toe = 0.65 * Math.exp(-Math.pow((t - 0.048) / 0.018, 2));
      const env = Math.min(1, t * 280) * (heel + toe);
      const texture = paw
        ? brown * 1.9 + white * 0.28 + (Math.random() < 0.04 ? highGrit * 0.35 : 0)
        : brown * 1.1 + white * 0.55 + (Math.random() < 0.12 ? highGrit * 0.7 : 0);
      samples[i] = Math.max(-1, Math.min(1, texture * env));
    }
    steps[kind] = buf;
  }
  const src = audio.createBufferSource(),
    filter = audio.createBiquadFilter(),
    gain = audio.createGain(),
    stereo = audio.createStereoPanner();
  src.buffer = steps[kind];
  src.playbackRate.value = 0.88 + Math.random() * 0.24;
  filter.type = "bandpass";
  filter.frequency.value = paw ? 460 + Math.random() * 140 : 880 + Math.random() * 260;
  filter.Q.value = paw ? 0.7 : 0.9;
  gain.gain.value = volume;
  stereo.pan.value = Math.max(-1, Math.min(1, pan));
  src.connect(filter).connect(gain).connect(stereo).connect(sfxBus);
  src.start();
}

function stride(actor, point, fast, paw = false) {
  const dx = point.x - actor.lastX,
    dy = point.y - actor.lastY;
  actor.lastX = point.x;
  actor.lastY = point.y;
  const distance = Math.hypot(dx, dy);
  actor.moving = distance > 0.0001;
  if (!actor.moving) return;
  actor.vertical = Math.abs(dy) > Math.abs(dx);
  actor.up = dy < 0;
  if (!actor.vertical) actor.flip = dx < 0;
  actor.fast = fast;
  const before = actor.phase;
  actor.phase += distance / (paw ? (fast ? 1.85 : 1.52) : fast ? 1.34 : 0.89);
  if (Math.floor(before * 2) !== Math.floor(actor.phase * 2)) {
    footfall(paw, paw ? 0.2 : 0.15 / (1 + dist(cub, point) * 0.7), (point.x - 4) / 6);
  }
}

// Crop boundaries measured per row to keep the full silhouette in each pose.
const cuts = [
  [
    [0, 76, 152, 227, 302, 378, 452, 528, 600],
    [0, 74, 149, 224, 301, 376, 451, 527, 600]
  ],
  [
    [0, 75, 150, 225, 300, 375, 454, 523, 600],
    [0, 72, 151, 225, 300, 378, 452, 524, 600]
  ],
  [
    [0, 75, 150, 225, 300, 375, 450, 525, 600],
    [0, 75, 150, 225, 300, 375, 450, 525, 600]
  ]
];

function gait(actor, kind) {
  if (actor.vertical) {
    const sheet = sprites[6 + kind];
    if (!sheet.naturalWidth) return;
    const col = actor.moving ? Math.floor(actor.phase * 6) % 6 : 0;
    const w = sheet.naturalWidth / 6,
      h = sheet.naturalHeight / 2;
    const offset =
      kind === 2 ? (actor.up ? [10, 8, 4, 0, -6, -12] : [16, 12, 10, 6, 2, -2])[col] : 0;
    ctx.save();
    if (kind === 1) {
      ctx.beginPath();
      ctx.ellipse(0, 0, 21, 48, 0, 0, Math.PI * 2);
      ctx.clip();
    }
    ctx.drawImage(sheet, (col + 0.12 + offset / 100) * w, actor.up ? h : 0, 0.76 * w, h, -26, -46, 52, 92);
    ctx.restore();
    return;
  }
  const image = sprites[3 + kind];
  if (!image.naturalWidth) return;
  const row = actor.fast && actor.moving ? 1 : 0;
  const frame = actor.moving ? Math.floor(actor.phase * 8) % 8 : 2;
  const edges = cuts[kind][row],
    scale = image.naturalWidth / 600;
  const width = edges[frame + 1] - edges[frame];
  const size = kind ? 1 : 1.46;
  ctx.save();
  if (actor.flip) ctx.scale(-1, 1);
  ctx.drawImage(
    image,
    edges[frame] * scale,
    (row * image.height) / 2,
    width * scale,
    image.height / 2,
    (-width * size) / 2,
    -50 * size,
    width * size,
    100 * size
  );
  ctx.restore();
}

function chirp(notes, length = 0.09, wave = "sine") {
  ensureAudio();
  if (muted || !audio || !sfxBus) return;
  notes.forEach((n, i) => {
    const t = audio.currentTime + i * length,
      o = audio.createOscillator(),
      g = audio.createGain();
    o.type = wave;
    o.frequency.setValueAtTime(n, t);
    g.gain.setValueAtTime(0.001, t);
    g.gain.exponentialRampToValueAtTime(0.08, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.001, t + length * 1.35);
    o.connect(g).connect(sfxBus);
    o.start(t);
    o.stop(t + length * 1.45);
  });
}

$("#sound").onclick = (e) => {
  ensureAudio();
  muted = !muted;
  caughtRoar.muted = muted;
  escapeMeow.muted = muted;
  e.currentTarget.classList.toggle("muted", muted);
  e.currentTarget.setAttribute("aria-label", muted ? "Enable sounds" : "Mute sounds");
  e.currentTarget.blur();
  chirp([440, 880]);
};

// Grid helpers (9x7 Vandalur hedge maze)
const x = (i) => i % 9,
  y = (i) => Math.floor(i / 9),
  pos = (i) => ({ x: x(i), y: y(i) });
const walls = new Set([10, 11, 13, 15, 16, 28, 30, 31, 32, 34, 46, 47, 49, 51, 52]);
const open = (i) => i >= 0 && i < 63 && !walls.has(i);
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const visitors = [46, 16].map((i) => ({ ...pos(i), scared: false }));

// Option A Tactical Map Features (none overlap stars, start 54, or gate 8)
const PUDDLE_TILES = new Set([25, 38]);
const FUSE_TILE = 20;
const DECOY_TILE = 60;

let frame, drone, held;
const directions = {
  ArrowLeft: -1,
  ArrowRight: 1,
  ArrowUp: -9,
  ArrowDown: 9,
  KeyW: -9,
  KeyS: 9,
  KeyA: -1,
  KeyD: 1
};

function steer(i, d) {
  if (open(i + d) && Math.abs(x(i) - x(i + d)) <= 1) path.push(i + d);
}

let running = false,
  paused = false,
  level = 0,
  goal = 3,
  lives = 1,
  stars,
  cub,
  path,
  guards,
  previous,
  chase,
  shield,
  alarm,
  timeLeft;

// Option A state: Reverse Scent Trail, Prowl, Dash, Blackout Fuse, Decoy Ping, Rain, Floaters
let scentMap = new Map(),
  lastScentTile = 54,
  shiftHeld = false,
  prowlToggle = false,
  dashTimer = 0,
  dashCooldown = 0,
  blackoutTimer = 0,
  fuseCooldown = 0,
  decoyCooldown = 0,
  rainDrops = [],
  floaters = [],
  ripples = [],
  decoyPing = null,
  statusMsg = "",
  statusTimer = 0;

function screen(id) {
  for (const el of document.querySelectorAll("main,section")) el.hidden = el.id !== id;
}

function stop() {
  killSfxBus();
  caughtRoar.pause();
  caughtRoar.currentTime = 0;
  escapeMeow.pause();
  escapeMeow.currentTime = 0;
  running = false;
  paused = false;
  cancelAnimationFrame(frame);
}

function menu() {
  stop();
  $("#pauseOverlay").hidden = true;
  screen("menu");
  chirp([660, 440]);
}

function setPaused(next) {
  if (!running) return;
  paused = next;
  $("#pauseOverlay").hidden = !paused;
  if (!paused) previous = performance.now();
}

$("#home").onclick = $("#choose").onclick = $("#pauseMenuBtn").onclick = menu;
$("#pauseBtn").onclick = (e) => {
  e.currentTarget.blur();
  setPaused(!paused);
};
$("#resumeBtn").onclick = () => setPaused(false);
$("#prowlBtn").onclick = (e) => {
  prowlToggle = !prowlToggle;
  e.currentTarget.classList.toggle("active", prowlToggle);
  e.currentTarget.setAttribute("aria-pressed", String(prowlToggle));
  e.currentTarget.blur();
};
$("#retry").onclick = () => begin(level);
document.querySelectorAll("#menu button").forEach((el, i) => (el.onclick = () => begin(i)));

function addFloater(px, py, text, color = "#ffcc35") {
  floaters.push({ x: px, y: py, text, color, life: 1.25 });
}

function addRipple(px, py, color, maxR = 68) {
  ripples.push({ x: px, y: py, r: 10, maxR, color, life: 0.65, maxLife: 0.65 });
}

function setStatus(text, duration = 2.6) {
  statusMsg = text;
  statusTimer = duration;
}

function isProwling() {
  return (shiftHeld || prowlToggle) && dashTimer <= 0;
}

function syncProwlButton() {
  const active = isProwling();
  $("#prowlBtn").classList.toggle("active", active);
  $("#prowlBtn").setAttribute("aria-pressed", String(prowlToggle));
}

function begin(i) {
  ensureAudio();
  stop();
  level = i;
  goal = 3 + i * 3;
  lives = 1;
  stars = new Set(
    [
      [56, 22, 6],
      [36, 0, 21, 58, 42, 6],
      [36, 0, 3, 21, 24, 58, 62, 42, 6]
    ][i]
  );
  visitors.forEach((v) => (v.scared = false));
  tigerMotion = { lastX: 0, lastY: 6, phase: 0 };
  held = null;
  shiftHeld = false;
  prowlToggle = false;
  syncProwlButton();
  drone = i === 2 ? pos(13) : null;
  cub = pos(54);
  path = [];
  chase = shield = alarm = 0;
  scentMap = new Map();
  lastScentTile = 54;
  dashTimer = 0;
  dashCooldown = 0;
  blackoutTimer = 0;
  fuseCooldown = 0;
  decoyCooldown = 0;
  floaters = [];
  ripples = [];
  decoyPing = null;
  statusMsg = "";
  statusTimer = 0;
  rainDrops = Array.from({ length: 70 }, () => ({
    x: Math.random() * 900,
    y: Math.random() * 700,
    len: 10 + Math.random() * 14,
    speed: 380 + Math.random() * 200
  }));

  // Patrol endpoints, sprite and starting position along each lane.
  guards = [
    [18, 26, 1, 0.72],
    [3, 57, 2, 0.1],
    [36, 44, 3, 0.68],
    [5, 59, 4, 0.32]
  ]
    .slice(0, 2 + i)
    .map(([a, b, img, p]) => ({
      ...pos(a + Math.round(dist(pos(a), pos(b)) * p) * (x(a) === x(b) ? 9 : 1)),
      a,
      b,
      img,
      end: b,
      angle: x(a) === x(b) ? Math.PI / 2 : 0,
      tracking: false
    }));
  for (const g of guards) Object.assign(g, { lastX: g.x, lastY: g.y, phase: g.img / 5 });

  timeLeft = [120, 105, 90][i];
  previous = performance.now();
  $("#pauseOverlay").hidden = true;
  screen("play");
  running = true;
  paused = false;
  tick(previous);
}

function finish(title, won = false) {
  if (!running) return;
  stop();
  screen("result");
  $("#result").classList.toggle("won", won);
  const portrait = $(".face").getContext("2d");
  portrait.clearRect(0, 0, 360, 360);
  const size = cast.naturalWidth / 3;
  if (size) portrait.drawImage(cast, won ? 2 * size : size, 0, size, size, 0, 0, 360, 360);
  $("h2").textContent = title;
  $("#result p").textContent = "★ " + (goal - stars.size) + " / " + goal + "  ·  " + ["Easy", "Medium", "Hard"][level];
  playEndClip(won ? escapeMeow : caughtRoar);
  if (won) {
    for (let i = 0; i < 45; i++) {
      const piece = document.createElement("div");
      piece.style.cssText =
        "position:fixed;pointer-events:none;width:11px;height:16px;top:-20px;left:" +
        Math.random() * 98 +
        "%;background:" +
        ["gold", "coral", "aqua", "white"][i % 4];
      document.body.append(piece);
      piece.animate(
        [{ transform: "none" }, { transform: "translateY(110vh) rotate(720deg)" }],
        { duration: 1300 + Math.random() * 1900, delay: Math.random() * 500 }
      ).onfinish = () => piece.remove();
    }
  }
}

// Shortest path from the next tile center. Never cut across a hedge on retarget.
function go(to) {
  if (!running || paused || !open(to)) return;
  const from = path[0] ?? Math.round(cub.x) + 9 * Math.round(cub.y);
  path = route(from, to);
}

function route(from, to) {
  if (!open(from) || !open(to)) return [from];
  const q = [from],
    parent = new Map([[from, null]]);
  for (const v of q) {
    if (v === to) break;
    for (const n of [v - 9, v + 1, v - 1, v + 9]) {
      if (open(n) && Math.abs(x(v) - x(n)) <= 1 && !parent.has(n)) {
        parent.set(n, v);
        q.push(n);
      }
    }
  }
  if (!parent.has(to)) return [from];
  const tiles = [];
  for (let v = to; v !== null; v = parent.get(v)) tiles.unshift(v);
  return tiles;
}

function findFresherScentNeighbor(tileIdx, guard) {
  const curDot = scentMap.get(tileIdx);
  const curAge = curDot ? curDot.age : Infinity;
  let bestTile = null;
  let bestAge = curAge;

  for (const n of [tileIdx - 9, tileIdx + 1, tileIdx - 1, tileIdx + 9]) {
    if (!open(n) || Math.abs(x(tileIdx) - x(n)) > 1) continue;
    const dot = scentMap.get(n);
    if (!dot) continue;
    // Prevent reversing back toward older pugmarks on the trail
    const isBacktrack = guard.prevTile === n && curAge < Infinity;
    if (dot.age < bestAge && !isBacktrack) {
      bestAge = dot.age;
      bestTile = n;
    }
  }
  return bestTile;
}

canvas.onpointerdown = (e) => {
  ensureAudio();
  if (!running || paused) return;
  held = null;
  const r = canvas.getBoundingClientRect();
  go(Math.floor((9 * (e.clientX - r.left)) / r.width) + 9 * Math.floor((7 * (e.clientY - r.top)) / r.height));
};

window.onkeydown = (e) => {
  ensureAudio();
  if (e.code === "KeyM") {
    $("#sound").click();
    return;
  }
  if (!running) return;

  if (e.code === "Escape") {
    e.preventDefault();
    setPaused(!paused);
    return;
  }
  if (paused) return;

  if (e.code === "ShiftLeft" || e.code === "ShiftRight") {
    shiftHeld = true;
    syncProwlButton();
    return;
  }
  if (e.code === "Space") {
    e.preventDefault();
    if (dashCooldown <= 0) {
      dashTimer = 0.42;
      dashCooldown = 5.5;
      chirp([260, 520], 0.06, "triangle");
      addRipple(50 + cub.x * 100, 50 + cub.y * 100, "#ff9f43", 58);
      syncProwlButton();
    }
    return;
  }

  const d = directions[e.code];
  if (!d) return;
  e.preventDefault();
  if (e.repeat) return;
  held = e.code;
  const v = path[0] ?? Math.round(cub.x) + 9 * Math.round(cub.y);
  path = dist(cub, pos(v)) > 0 ? [v] : [];
  steer(v, d);
};

window.onkeyup = (e) => {
  if (held === e.code) held = null;
  if (e.code === "ShiftLeft" || e.code === "ShiftRight") {
    shiftHeld = false;
    syncProwlButton();
  }
};

window.onblur = () => {
  held = null;
  shiftHeld = false;
  syncProwlButton();
};

function currentScentMaxLife(left) {
  if (left > 60) return 5.5;
  if (left > 30) return 10.0;
  return 9999; // Permanent in final 30s!
}

function step(dt, left) {
  const prevPhaseFinal = left + dt > 30 && left <= 30;
  if (prevPhaseFinal) {
    setStatus("Final 30s · Scent permanent & patrols faster!", 3.2);
    chirp([660, 880], 0.08, "square");
  }

  chase = Math.max(0, chase - dt);
  shield = Math.max(0, shield - dt);
  dashTimer = Math.max(0, dashTimer - dt);
  dashCooldown = Math.max(0, dashCooldown - dt);
  blackoutTimer = Math.max(0, blackoutTimer - dt);
  fuseCooldown = Math.max(0, fuseCooldown - dt);
  decoyCooldown = Math.max(0, decoyCooldown - dt);
  statusTimer = Math.max(0, statusTimer - dt);

  for (const [k, dot] of scentMap.entries()) {
    dot.age += dt;
    if (dot.age >= dot.maxLife) scentMap.delete(k);
  }
  if (decoyPing) {
    decoyPing.life -= dt;
    if (decoyPing.life <= 0) decoyPing = null;
  }
  floaters = floaters.filter((f) => {
    f.life -= dt;
    f.y -= 26 * dt;
    return f.life > 0;
  });
  ripples = ripples.filter((r) => {
    r.life -= dt;
    r.r = r.maxR * (1 - r.life / r.maxLife);
    return r.life > 0;
  });
  if (left > 30) {
    for (const r of rainDrops) {
      r.y += r.speed * dt;
      r.x -= 85 * dt;
      if (r.y > 700) {
        r.y = -20;
        r.x = Math.random() * 980;
      }
    }
  }

  // Carry unused travel through turns even on low frame rates.
  const prowling = isProwling();
  let tigerRate = [3.4, 3.1, 2.95][level];
  if (dashTimer > 0) tigerRate *= 1.65;
  else if (prowling) tigerRate *= 0.65;
  let move = dt * tigerRate;

  while (path.length && move > 0) {
    const i = path[0],
      next = pos(i),
      d = dist(cub, next);
    if (d <= move) {
      cub = next;
      path.shift();
      move -= d;
      if (!path.length && held) steer(i, directions[held]);

      // Option A: Scent trail vs Puddle wash vs Fuse Blackout vs Decoy
      if (PUDDLE_TILES.has(i)) {
        if (scentMap.size > 0) {
          scentMap.clear();
          guards.forEach((g) => (g.tracking = false));
          chirp([480, 260], 0.08, "sine");
          addRipple(50 + cub.x * 100, 50 + cub.y * 100, "#7dd3fc", 82);
          addFloater(50 + cub.x * 100, 34 + cub.y * 100, "Trail washed", "#bae6fd");
          setStatus("Puddle washed your scent trail", 2.4);
        }
        lastScentTile = i;
      } else if (i !== lastScentTile) {
        const dx = x(i) - x(lastScentTile);
        const dy = y(i) - y(lastScentTile);
        const angle = Math.atan2(dy, dx) + Math.PI / 2;
        lastScentTile = i;
        if (!prowling) {
          scentMap.set(i, { age: 0, maxLife: currentScentMaxLife(left), angle });
        }
      }

      if (i === FUSE_TILE && fuseCooldown <= 0) {
        blackoutTimer = 7.0;
        fuseCooldown = 22.0;
        chirp([220, 110], 0.14, "sawtooth");
        addRipple(50 + cub.x * 100, 50 + cub.y * 100, "#fbbf24", 112);
        addFloater(50 + cub.x * 100, 34 + cub.y * 100, "Blackout · 7s", "#fde68a");
        setStatus("Power cut — patrol cones halved", 2.8);
      }

      if (i === DECOY_TILE && decoyCooldown <= 0) {
        decoyCooldown = 18.0;
        const lureTile = cub.y >= 4 ? 18 : 36;
        const lp = pos(lureTile);
        decoyPing = { x: lp.x, y: lp.y, life: 5.5 };
        guards.forEach((g) => {
          g.post = lureTile;
          g.tracking = false;
        });
        chirp([580, 820, 520], 0.07, "square");
        addRipple(50 + cub.x * 100, 50 + cub.y * 100, "#e2e8f0", 86);
        addFloater(50 + cub.x * 100, 34 + cub.y * 100, "Patrols lured away", "#fef3c7");
        setStatus("Decoy tripped — patrols diverted", 2.6);
      }

      if (stars.delete(i)) {
        chase = [6, 7, 8][level];
        alarm = 0;
        shield = Math.max(shield, [0.55, 0.45, 0.35][level]);
        chirp(stars.size ? [784, 1047, 1319] : [659, 784, 1047, 1319, 1568]);
      }
      if (i === 8 && !stars.size) return finish("Free at last!", true);
    } else {
      cub.x += ((next.x - cub.x) * move) / d;
      cub.y += ((next.y - cub.y) * move) / d;
      break;
    }
  }

  stride(tigerMotion, cub, chase > 0 || dashTimer > 0, true);

  // Scared visitors behind hedges (suppressed during blackout)
  for (const v of visitors) {
    const distance = dist(v, cub);
    const alertDist = blackoutTimer > 0 ? 0.95 : prowling ? 1.15 : 1.53;
    if (!v.scared && distance < alertDist && (cub.x > 0 || cub.y < 6)) {
      v.scared = true;
      const posts = v.x === 1 ? [45, 37] : [17, 25];
      guards[0].post = posts[0];
      guards[1].post = posts[1];
      chirp([610, 980, 790], 0.065, "triangle");
      setStatus("Visitor spotted you! Officers converging!", 2.4);
    } else if (distance > 1.85) v.scared = false;
  }

  let seen = false;
  if (drone) {
    const target = blackoutTimer > 0 ? pos(13) : chase ? cub : pos(13);
    const gap = dist(drone, target);
    const fraction = Math.min(1, (dt * (chase && blackoutTimer <= 0 ? 1.52 : 1.15)) / (gap || 1));
    drone.x += (target.x - drone.x) * fraction;
    drone.y += (target.y - drone.y) * fraction;
    seen = blackoutTimer <= 0 && chase > 0 && dist(drone, cub) < 0.72;
  }

  for (const g of guards) {
    // Replan at intersections so guards follow scent dots, posts, or chase without cutting hedges
    if (!g.next) {
      const here = Math.round(g.x) + 9 * Math.round(g.y);
      if (here === g.end) g.end = g.end === g.a ? g.b : g.a;
      if (here === g.post) g.post = null;

      const scentNext = !g.post ? findFresherScentNeighbor(here, g) : null;
      if (scentNext !== null) {
        g.tracking = true;
        g.prevTile = here;
        g.next = pos(scentNext);
      } else {
        g.tracking = false;
        const target = g.post ?? (chase ? Math.round(cub.x) + 9 * Math.round(cub.y) : g.end);
        if (here !== target) {
          const r = route(here, target);
          if (r.length > 1) {
            g.prevTile = here;
            g.next = pos(r[1]);
          }
        }
      }
    }

    if (g.next) {
      const gap = dist(g, g.next);
      const speed = g.post
        ? [2.9, 2.2, 2.15][level]
        : g.tracking
        ? [2.95, 2.45, 2.35][level]
        : chase
        ? [3.2, 2.45, 2.2][level]
        : 0.72 + level * 0.34;
      const strideStep = dt * speed * (left <= 30 ? 1.22 : 1);
      g.angle = Math.atan2(g.next.y - g.y, g.next.x - g.x);
      if (gap <= strideStep) {
        Object.assign(g, g.next);
        g.next = null;
      } else {
        g.x += strideStep * Math.cos(g.angle);
        g.y += strideStep * Math.sin(g.angle);
      }
    }

    if (g.img !== 3) stride(g, g, !!(chase || g.post || g.tracking));

    const baseRange = chase ? 1.15 + level * 0.12 : 1.7 + level * 0.3;
    g.range = blackoutTimer > 0 ? baseRange * 0.5 : baseRange;
    const d = dist(cub, g);
    const dot = (cub.x - g.x) * Math.cos(g.angle) + (cub.y - g.y) * Math.sin(g.angle);
    if (d < 0.54 || (d < g.range && dot > d * Math.cos(0.43) && clear(g, cub))) seen = true;
  }

  if (seen && !shield) {
    if (!alarm) chirp([220, 370, 220], 0.075, "triangle");
    alarm += dt / [0.58, 0.6, 1.02][level];
    if (alarm >= 1) {
      if (--lives === 0) return finish("Caught!");
      shield = 3;
      alarm = 0;
      chirp([360, 180, 90], 0.13);
    }
  } else alarm = 0;
}

function clear(g, t) {
  for (let i = 1; i <= 12; i++) {
    const a = Math.round(g.x + ((t.x - g.x) * i) / 12),
      b = Math.round(g.y + ((t.y - g.y) * i) / 12);
    if (a < 0 || a > 8 || !open(a + 9 * b)) return false;
  }
  return true;
}

function tick(now) {
  if (!running) return;
  if (!paused) {
    const dt = Math.min(0.06, (now - previous) / 1000);
    previous = now;
    timeLeft = Math.max(0, timeLeft - dt);
    if (timeLeft <= 0) return finish("Time’s up!");
    step(dt, timeLeft);
    if (!running) return;
  } else {
    previous = now;
  }

  $("#score").textContent = "★ " + (goal - stars.size) + "/" + goal;
  $("#life").textContent = ["EASY", "MEDIUM", "HARD"][level];
  $("#time").textContent =
    Math.floor(Math.ceil(timeLeft) / 60) + ":" + String(Math.ceil(timeLeft) % 60).padStart(2, "0");

  const trackingCount = guards.filter((g) => g.tracking).length;
  const msg = alarm
    ? "In sight — Run!"
    : statusTimer > 0
    ? statusMsg
    : !stars.size
    ? "Gate unlocked — head to EXIT"
    : blackoutTimer > 0
    ? `Blackout active (${Math.ceil(blackoutTimer)}s) — move freely`
    : trackingCount > 0
    ? "Guards on your scent — cross a puddle"
    : chase
    ? "Star alert — patrols converging"
    : isProwling()
    ? "Prowling — no scent trail"
    : timeLeft <= 30
    ? "Final 30s — scent permanent & faster patrols"
    : "Tap or WASD · Shift: Prowl · Puddles wash scent";
  if ($("#hint").textContent !== msg) $("#hint").textContent = msg;

  draw(now / 1000);
  frame = requestAnimationFrame(tick);
}

function rect(a, b, w, h, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(a, b, w, h, r);
  ctx.fill();
}

function circle(a, b, r, color) {
  ctx.beginPath();
  ctx.arc(a, b, r, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
}

function label(str, a, b, size, color = "white") {
  ctx.font = "900 " + size + "px Arial";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = color;
  ctx.fillText(str, a, b);
}

function drawPawIcon(cx, cy, s, fill) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.ellipse(0, 2.2 * s, 4.2 * s, 3.2 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  [
    [-4.2, -1.6],
    [-1.5, -3.5],
    [1.5, -3.5],
    [4.2, -1.6]
  ].forEach(([tx, ty]) => {
    ctx.beginPath();
    ctx.arc(tx * s, ty * s, 1.55 * s, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.restore();
}

function star(a, b) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const angle = (i * Math.PI) / 5 - Math.PI / 2,
      r = i % 2 ? 17 : 34;
    ctx.lineTo(a + r * Math.cos(angle), b + r * Math.sin(angle));
  }
  ctx.closePath();
  ctx.lineJoin = "round";
  ctx.strokeStyle = "#9a4806";
  ctx.lineWidth = 8;
  ctx.stroke();
  ctx.strokeStyle = "#fff5a0";
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.fillStyle = "#ffcb05";
  ctx.fill();
}

function draw(t) {
  const c = ctx;
  c.drawImage(landscape, 0, 0, 900, 700);

  // Subtle dark wash during Fuse Blackout
  if (blackoutTimer > 0) {
    c.fillStyle = "rgba(4, 12, 22, 0.44)";
    c.fillRect(0, 0, 900, 700);
  }

  // Top-right EXIT Gate
  rect(805, 15, 88, 70, 6, stars.size ? "#182421ee" : "#00724e");
  label("EXIT", 849, 37, 23);
  if (stars.size) {
    c.strokeStyle = "#ffab65";
    c.lineWidth = 3;
    c.beginPath();
    c.arc(849, 62, 7, Math.PI, 0);
    c.stroke();
    rect(839, 62, 20, 13, 2, "#ffab65");
  } else label("↗", 849, 65, 31);

  // Natural Rainwater Puddles (mud rim + reflective water + soft ripple)
  for (const pi of PUDDLE_TILES) {
    const px = 50 + x(pi) * 100,
      py = 50 + y(pi) * 100;
    const shimmer = 0.5 + 0.5 * Math.sin(t * 2.4 + pi);
    c.save();
    c.translate(px, py);
    c.fillStyle = "rgba(92, 64, 40, 0.35)";
    c.beginPath();
    c.ellipse(0, 2, 34, 22, 0.14, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = "rgba(45, 98, 114, 0.72)";
    c.strokeStyle = "rgba(186, 230, 253, 0.55)";
    c.lineWidth = 1.8;
    c.beginPath();
    c.ellipse(0, 0, 29, 18, 0.14, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    c.strokeStyle = `rgba(224, 242, 254, ${0.18 + shimmer * 0.25})`;
    c.lineWidth = 1.2;
    c.beginPath();
    c.ellipse(-4, -3, 15 + shimmer * 4, 7 + shimmer * 2, 0.14, 0, Math.PI * 2);
    c.stroke();
    c.restore();
  }

  // Park Electrical Junction Box (Fuse)
  {
    const fx = 50 + x(FUSE_TILE) * 100,
      fy = 50 + y(FUSE_TILE) * 100;
    const ready = fuseCooldown <= 0;
    c.save();
    c.translate(fx, fy);
    c.globalAlpha = ready ? 1 : 0.42;
    c.shadowColor = "rgba(0,0,0,0.45)";
    c.shadowBlur = 5;
    c.shadowOffsetY = 3;
    rect(-18, -18, 36, 36, 5, "#2b3732");
    c.shadowBlur = 0;
    c.shadowOffsetY = 0;
    c.strokeStyle = "#52665d";
    c.lineWidth = 2;
    c.stroke();
    // Bolt vector
    c.fillStyle = ready ? "#fbbf24" : "#94a3b8";
    c.beginPath();
    c.moveTo(2, -10);
    c.lineTo(-6, 1);
    c.lineTo(-1, 1);
    c.lineTo(-3, 10);
    c.lineTo(6, -1);
    c.lineTo(1, -1);
    c.closePath();
    c.fill();
    // Status LED
    circle(11, -11, 2.5, ready ? "#f59e0b" : "#475569");
    c.restore();
  }

  // Rustling Decoy Shrub + Brass Lure Bell
  {
    const dx = 50 + x(DECOY_TILE) * 100,
      dy = 50 + y(DECOY_TILE) * 100;
    const ready = decoyCooldown <= 0;
    const sway = ready ? Math.sin(t * 3.5) * 0.08 : 0;
    c.save();
    c.translate(dx, dy);
    c.globalAlpha = ready ? 1 : 0.45;
    c.shadowColor = "rgba(0,0,0,0.4)";
    c.shadowBlur = 5;
    c.shadowOffsetY = 3;
    circle(-9, 3, 12, "#1f3d27");
    circle(9, 4, 11, "#264a2f");
    circle(0, -6, 13, "#2f5e39");
    circle(-3, 0, 10, "#3b7345");
    c.shadowBlur = 0;
    c.shadowOffsetY = 0;
    // Small brass bell
    c.rotate(sway);
    c.fillStyle = ready ? "#fbbf24" : "#94a3b8";
    c.beginPath();
    c.moveTo(-6, 4);
    c.quadraticCurveTo(-5, -6, 0, -6);
    c.quadraticCurveTo(5, -6, 6, 4);
    c.closePath();
    c.fill();
    circle(0, 6, 2.2, ready ? "#d97706" : "#64748b");
    c.restore();
  }

  // Scent / Pugmark Impressions (directional paw prints on dirt)
  for (const [tileIdx, dot] of scentMap.entries()) {
    const sx = 50 + x(tileIdx) * 100,
      sy = 50 + y(tileIdx) * 100;
    const fade = dot.maxLife > 100 ? 1 : Math.max(0.24, 1 - dot.age / dot.maxLife);
    c.save();
    c.translate(sx, sy);
    c.rotate(dot.angle || 0);
    c.globalAlpha = fade * 0.85;
    drawPawIcon(0, 0, 1.55, "#6b2b0a");
    drawPawIcon(0, 0, 1.15, "#ea580c");
    c.restore();
  }

  // Decoy Lure Ping
  if (decoyPing) {
    const px = 50 + decoyPing.x * 100,
      py = 50 + decoyPing.y * 100;
    const wave = (t * 54) % 36;
    c.save();
    c.globalAlpha = Math.min(1, decoyPing.life / 2);
    c.strokeStyle = "#fde68a";
    c.lineWidth = 2.5;
    c.beginPath();
    c.arc(px, py, 14 + wave, 0, Math.PI * 2);
    c.stroke();
    label("DECOY", px, py - 28, 12, "#fef3c7");
    c.restore();
  }

  // Guard Raycast Cones
  for (const g of guards) {
    c.beginPath();
    c.moveTo(50 + g.x * 100, 50 + g.y * 100);
    for (let j = -16; j <= 16; j++) {
      const ang = g.angle + (j * 0.43) / 16;
      let r = 0;
      while (r < g.range) {
        const u = g.x + r * Math.cos(ang),
          v = g.y + r * Math.sin(ang);
        if (u < -0.5 || u > 8.5 || v < -0.5 || v > 6.5 || !open(Math.round(u) + 9 * Math.round(v))) break;
        r += 0.05;
      }
      c.lineTo(50 + 100 * (g.x + r * Math.cos(ang)), 50 + 100 * (g.y + r * Math.sin(ang)));
    }
    c.closePath();
    c.fillStyle = blackoutTimer > 0 ? "#fa373344" : "#fa373374";
    c.fill();
    c.strokeStyle = "#ee4933";
    c.lineWidth = 3;
    c.stroke();
  }

  // Tap-to-move Path Dots
  for (const i of path) circle(50 + x(i) * 100, 50 + y(i) * 100, 9, "#008d96");

  // Stars (in open tiles)
  for (const i of stars) {
    if (guards.some((g) => dist(g, pos(i)) < 0.68)) continue;
    const a = 50 + x(i) * 100,
      b = 50 + y(i) * 100;
    if (!level && i === stars.values().next().value) {
      circle(a, b, 44 + 4 * Math.sin(t * 5), "#fff9");
    }
    star(a, b + 4 * Math.sin(t * 4 + i));
  }

  // Guards (Police, Ranger, Jeep)
  for (const g of guards) {
    const a = 50 + g.x * 100,
      b = 50 + g.y * 100;
    c.save();
    c.translate(a, b);
    c.shadowColor = "#1c100ae6";
    c.shadowBlur = 7;
    c.shadowOffsetY = 5;
    if (g.img === 3) {
      c.rotate(g.angle - Math.PI / 2);
      if (jeep.naturalWidth) c.drawImage(jeep, -48, -48, 96, 96);
    } else {
      gait(g, g.img === 2 ? 2 : 1);
      if (g.img === 4) {
        c.strokeStyle = "#273528";
        c.lineWidth = 3;
        c.beginPath();
        const side = g.flip ? -1 : 1;
        c.moveTo(9 * side, 0);
        c.lineTo(31 * side, -30);
        c.stroke();
        c.beginPath();
        c.ellipse(35 * side, -35, 10, 14, 0.5 * side, 0, Math.PI * 2);
        c.fillStyle = "#ffffff77";
        c.fill();
        c.stroke();
      }
    }
    c.restore();

    if (g.post || g.tracking || chase) {
      const badgeColor = g.post ? "#1766c7" : g.tracking ? "#d97706" : "#c71b22";
      circle(a + 25, b - 23, 15, badgeColor);
      if (g.tracking && !g.post) {
        drawPawIcon(a + 25, b - 23, 1.5, "#fffbeb");
      } else {
        label(g.post ? "⚑" : "!", a + 25, b - 22, 24);
      }
    }
  }

  // Mini stars if guard stands over one
  for (const i of stars) {
    if (guards.some((g) => dist(g, pos(i)) < 0.68)) {
      c.save();
      c.translate(74 + x(i) * 100, 24 + y(i) * 100);
      c.scale(0.65, 0.65);
      star(0, 0);
      c.restore();
    }
  }

  // Visitors behind hedges
  for (const v of visitors) {
    c.save();
    c.translate(50 + 100 * v.x, 50 + 100 * v.y);
    if (v.scared) {
      c.translate(2 * Math.sin(t * 26), -4);
      c.scale(1.11, 1.11);
    }
    c.save();
    c.beginPath();
    c.arc(0, 0, 39, 0, Math.PI * 2);
    c.clip();
    c.fillStyle = "#1b2a20aa";
    c.fillRect(-40, -40, 80, 80);
    sprite(v.scared ? 7 : 6, 86, 86);
    c.restore();
    if (v.scared) {
      circle(31, -29, 15, "#df3321");
      label("!", 31, -27, 25);
    }
    c.restore();
  }

  // Hard Mode Drone
  if (drone) {
    const u = 50 + 100 * drone.x,
      v = 50 + 100 * drone.y;
    const lift = Math.min(v - 40, 22 + 5 * Math.sin(t * 6));
    circle(u, v, 36, "#25224242");
    if (chase && blackoutTimer <= 0) circle(u, v, 72, "#ff333335");
    c.save();
    c.translate(u, v - lift);
    c.globalAlpha = blackoutTimer > 0 ? 0.55 : 1;
    c.shadowColor = "white";
    c.shadowBlur = 6;
    sprite(8, 94, 94);
    c.restore();
  }

  // Ripples
  for (const rip of ripples) {
    c.save();
    c.globalAlpha = rip.life / rip.maxLife;
    c.strokeStyle = rip.color;
    c.lineWidth = 3;
    c.beginPath();
    c.arc(rip.x, rip.y, rip.r, 0, Math.PI * 2);
    c.stroke();
    c.restore();
  }

  // Tiger
  const a = cub.x * 100 + 50,
    b = cub.y * 100 + 50;
  c.save();
  c.translate(a, b);
  const prowling = isProwling();
  if (prowling) c.globalAlpha = 0.72;
  c.strokeStyle = alarm
    ? "#ff3728"
    : dashTimer > 0
    ? "#fb923c"
    : prowling
    ? "#86efac"
    : shield
    ? "#73ebff"
    : "rgba(255, 246, 212, 0.85)";
  c.lineWidth = prowling ? 2.5 : 3;
  if (prowling) c.setLineDash([7, 5]);
  c.beginPath();
  c.arc(0, 0, 44, 0, Math.PI * 2);
  c.stroke();
  c.setLineDash([]);
  c.shadowColor = "#291407";
  c.shadowBlur = 6;
  c.shadowOffsetY = 4;
  gait(tigerMotion, 0);
  c.restore();

  if (prowling) label("PROWL", a, b - 52, 11, "#bbf7d0");
  if (alarm) {
    rect(a - 40, b + 30, 80, 14, 7, "white");
    rect(a - 38, b + 32, 76 * alarm, 10, 5, "#d62822");
  }

  // Light Monsoon Rain before Final 30s
  if (timeLeft > 30) {
    c.save();
    c.strokeStyle = timeLeft > 60 ? "rgba(147, 197, 253, 0.25)" : "rgba(147, 197, 253, 0.12)";
    c.lineWidth = 1.4;
    c.beginPath();
    for (const r of rainDrops) {
      c.moveTo(r.x, r.y);
      c.lineTo(r.x - 4, r.y + r.len);
    }
    c.stroke();
    c.restore();
  }

  // Floating Text Popups
  for (const fl of floaters) {
    c.save();
    c.globalAlpha = Math.min(1, fl.life);
    c.shadowColor = "#000";
    c.shadowBlur = 6;
    label(fl.text, fl.x, fl.y, 16, fl.color);
    c.restore();
  }
}
