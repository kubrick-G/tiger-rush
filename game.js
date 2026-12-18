(() => {
  "use strict";

  const TILE = 40;
  const COLS = 25;
  const ROWS = 17;

  // Map legend:
  // # = Building / Wall
  // . = Lit Road (Police/Vet/Res can walk; Drone sees here unless Blackout)
  // , = Dark Alley (Police Jeep CANNOT enter; Drone blind here)
  // ~ = Monsoon Puddle (Washes active scent trail clean)
  // F = Fuse Box (12s Quadrant Blackout)
  // D = Stray Dog / Bush Decoy (Sends fake WhatsApp ping across map)
  // K = Sanctuary Clue (3 needed to unlock Gate)
  // G = Guindy Sanctuary Gate (Win exit once 3/3 Clues collected)
  // S = Tiger Start | P = Police Start | V = Vet Start | R = Resident Start
  const RAW_MAP = [
    "#########################",
    "#K..F....~.....~....F..G#",
    "#.###.###.##.##.###.###.#",
    "#....D......P......D....#",
    "#.#,#.#.####.####.#.#,#.#",
    "#.,,,.#.#.......#.#.,,,.#",
    "#.#,#.#.#.##,##.#.#.#,#.#",
    "#S..~.......R.......~...#",
    "#.#,#.#.#.##,##.#.#.#,#.#",
    "#.,,,.#.#...V...#.#.,,,.#",
    "#.#,#.#.####.####.#.#,#.#",
    "#..D.~.............~.D..#",
    "#.###.###.##.##.###.###.#",
    "#F..,,,.....K.....,,,..F#",
    "#.###.###.##.##.###.###.#",
    "#..R.....~.....~.....R.K#",
    "#########################"
  ];

  const CLUE_META = [
    { label: "RESERVOIR WATER", icon: "💧" },
    { label: "GUINDY THICKET", icon: "🌿" },
    { label: "FOREST TRAIL", icon: "🐾" }
  ];

  const DIRS = {
    up: { x: 0, y: -1 },
    down: { x: 0, y: 1 },
    left: { x: -1, y: 0 },
    right: { x: 1, y: 0 }
  };
  const DIR_LIST = [DIRS.up, DIRS.down, DIRS.left, DIRS.right];

  // DOM refs
  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");

  const startOverlay = document.getElementById("startOverlay");
  const endOverlay = document.getElementById("endOverlay");
  const helpOverlay = document.getElementById("helpOverlay");
  const alertBanner = document.getElementById("alertBanner");

  const phaseLabel = document.getElementById("phaseLabel");
  const phaseDot = document.getElementById("phaseDot");
  const timerBox = document.getElementById("timerBox");
  const cluesValue = document.getElementById("cluesValue");
  const evadesValue = document.getElementById("evadesValue");
  const scentValue = document.getElementById("scentValue");
  const dashFill = document.getElementById("dashFill");

  const endEyebrow = document.getElementById("endEyebrow");
  const endTitle = document.getElementById("endTitle");
  const endDesc = document.getElementById("endDesc");
  const summaryGrid = document.getElementById("summaryGrid");

  const startStandardBtn = document.getElementById("startStandardBtn");
  const startDemoBtn = document.getElementById("startDemoBtn");
  const restartBtn = document.getElementById("restartBtn");
  const menuBtn = document.getElementById("menuBtn");
  const muteBtn = document.getElementById("muteBtn");
  const helpBtn = document.getElementById("helpBtn");
  const closeHelpBtn = document.getElementById("closeHelpBtn");

  // --- Lightweight Web Audio Synthesizer ---
  class SoundFX {
    constructor() {
      this.ctx = null;
      this.muted = false;
    }
    unlock() {
      if (!this.ctx && (window.AudioContext || window.webkitAudioContext)) {
        const AC = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AC();
      }
      if (this.ctx && this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
    }
    tone(freq, dur, type = "sine", vol = 0.08, slideTo = null) {
      if (this.muted || !this.ctx) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + dur);
      gain.gain.setValueAtTime(vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + dur);
    }
    clue() {
      this.tone(523.25, 0.1, "triangle", 0.1);
      setTimeout(() => this.tone(659.25, 0.12, "triangle", 0.1), 70);
      setTimeout(() => this.tone(783.99, 0.18, "triangle", 0.11), 140);
    }
    wash() {
      this.tone(420, 0.18, "sine", 0.08, 190);
    }
    blackout() {
      this.tone(240, 0.28, "sawtooth", 0.07, 65);
    }
    decoy() {
      this.tone(640, 0.09, "square", 0.05, 880);
      setTimeout(() => this.tone(720, 0.11, "square", 0.05, 520), 90);
    }
    alert() {
      this.tone(880, 0.08, "square", 0.05);
      setTimeout(() => this.tone(1100, 0.12, "square", 0.05), 85);
    }
    dash() {
      this.tone(190, 0.16, "triangle", 0.09, 440);
    }
    evade() {
      this.tone(330, 0.14, "sawtooth", 0.09, 660);
      setTimeout(() => this.tone(550, 0.22, "triangle", 0.09, 280), 110);
    }
    win() {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
        setTimeout(() => this.tone(f, 0.22, "triangle", 0.11), idx * 95);
      });
    }
    lose() {
      [392, 349.23, 293.66, 220].forEach((f, idx) => {
        setTimeout(() => this.tone(f, 0.24, "sawtooth", 0.07), idx * 110);
      });
    }
  }
  const sfx = new SoundFX();

  // --- Game State ---
  let state = null;
  let lastDuration = 120;
  let rafId = null;
  let lastFrameTime = 0;

  const keys = {
    up: false,
    down: false,
    left: false,
    right: false,
    shift: false
  };
  let desiredDir = null;

  function key(c, r) {
    return `${c},${r}`;
  }

  function tileCenter(c, r) {
    return { x: c * TILE + TILE / 2, y: r * TILE + TILE / 2 };
  }

  function worldToTile(x, y) {
    return {
      col: Math.max(0, Math.min(COLS - 1, Math.floor(x / TILE))),
      row: Math.max(0, Math.min(ROWS - 1, Math.floor(y / TILE)))
    };
  }

  function getQuadrant(col, row) {
    const east = col >= 12 ? 1 : 0;
    const south = row >= 8 ? 2 : 0;
    return east + south; // 0: NW, 1: NE, 2: SW, 3: SE
  }

  function isWalkableFor(tileChar, role) {
    if (tileChar === "#") return false;
    if (tileChar === "G" && role !== "tiger") return false;
    if (role === "police" && tileChar === ",") return false; // Jeep cannot fit narrow dark alleys
    return true;
  }

  function bfsNextDir(fromCol, fromRow, toCol, toRow, role, grid) {
    if (fromCol === toCol && fromRow === toRow) return null;
    const visited = new Uint8Array(COLS * ROWS);
    const parent = new Int16Array(COLS * ROWS).fill(-1);
    const queue = [];

    const startIdx = fromRow * COLS + fromCol;
    const targetIdx = toRow * COLS + toCol;
    visited[startIdx] = 1;
    queue.push(startIdx);

    let head = 0;
    let found = false;
    while (head < queue.length) {
      const curr = queue[head++];
      if (curr === targetIdx) {
        found = true;
        break;
      }
      const c = curr % COLS;
      const r = Math.floor(curr / COLS);
      for (const d of DIR_LIST) {
        const nc = c + d.x;
        const nr = r + d.y;
        if (nc < 0 || nc >= COLS || nr < 0 || nr >= ROWS) continue;
        const nIdx = nr * COLS + nc;
        if (visited[nIdx]) continue;
        if (!isWalkableFor(grid[nr][nc], role)) continue;
        visited[nIdx] = 1;
        parent[nIdx] = curr;
        queue.push(nIdx);
      }
    }

    if (!found) return null;
    let step = targetIdx;
    while (parent[step] !== -1 && parent[step] !== startIdx) {
      step = parent[step];
    }
    const sc = step % COLS;
    const sr = Math.floor(step / COLS);
    return { x: sc - fromCol, y: sr - fromRow };
  }

  function createMatch(durationSec) {
    lastDuration = durationSec;
    const grid = RAW_MAP.map((row) => row.split(""));

    let tigerStart = { col: 1, row: 7 };
    let policeStart = { col: 12, row: 3 };
    let vetStart = { col: 12, row: 9 };
    const residentStarts = [];
    const clues = [];
    const fuses = [];
    const decoys = [];
    let gatePos = { col: 23, row: 1 };

    let clueIdx = 0;
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const ch = grid[r][c];
        if (ch === "S") {
          tigerStart = { col: c, row: r };
          grid[r][c] = ".";
        } else if (ch === "P") {
          policeStart = { col: c, row: r };
          grid[r][c] = ".";
        } else if (ch === "V") {
          vetStart = { col: c, row: r };
          grid[r][c] = ".";
        } else if (ch === "R") {
          residentStarts.push({ col: c, row: r });
          grid[r][c] = ".";
        } else if (ch === "K") {
          const meta = CLUE_META[clueIdx % CLUE_META.length];
          clues.push({ col: c, row: r, collected: false, label: meta.label, icon: meta.icon });
          clueIdx++;
          grid[r][c] = ".";
        } else if (ch === "F") {
          fuses.push({ col: c, row: r, quadrant: getQuadrant(c, r), cooldown: 0 });
          grid[r][c] = ".";
        } else if (ch === "D") {
          decoys.push({ col: c, row: r, cooldown: 0 });
          grid[r][c] = ".";
        } else if (ch === "G") {
          gatePos = { col: c, row: r };
        }
      }
    }

    const tPos = tileCenter(tigerStart.col, tigerStart.row);
    const pPos = tileCenter(policeStart.col, policeStart.row);
    const vPos = tileCenter(vetStart.col, vetStart.row);

    const residents = residentStarts.map((rs, idx) => {
      const rp = tileCenter(rs.col, rs.row);
      return {
        x: rp.x,
        y: rp.y,
        dir: idx % 2 === 0 ? DIRS.left : DIRS.right,
        speed: 68,
        alertCd: 0,
        target: null
      };
    });

    // Rain particles
    const rainDrops = Array.from({ length: 110 }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      len: 10 + Math.random() * 14,
      speed: 420 + Math.random() * 240
    }));

    state = {
      status: "playing", // playing | won | lost
      paused: false,
      awaitingFirstMove: true,
      duration: durationSec,
      timeLeft: durationSec,
      elapsed: 0,
      phase: 1,
      grid,
      gatePos,
      gateOpen: false,
      clues,
      fuses,
      decoys,
      blackouts: [0, 0, 0, 0], // seconds remaining per quadrant
      scentMap: new Map(), // key -> { col, row, age, maxLife }
      lastScentTileKey: key(tigerStart.col, tigerStart.row),
      tiger: {
        x: tPos.x,
        y: tPos.y,
        dir: null,
        facing: DIRS.right,
        baseSpeed: 174,
        prowling: false,
        dashTimer: 0,
        dashCooldown: 0,
        evades: 1,
        graceTimer: 0,
        animPhase: 0
      },
      police: {
        x: pPos.x,
        y: pPos.y,
        dir: DIRS.left,
        baseSpeed: 132,
        mode: "PATROL", // PATROL | TRACKING | ALERT
        target: null,
        alertTimer: 0
      },
      vet: {
        x: vPos.x,
        y: vPos.y,
        dir: DIRS.up,
        baseSpeed: 118,
        mode: "AMBUSH",
        target: null
      },
      drone: {
        x: 18 * TILE + TILE / 2,
        y: 2 * TILE + TILE / 2,
        vx: 90,
        vy: 60,
        lock: 0, // 0..1
        spotting: false,
        target: null,
        alertTimer: 0,
        patrolAngle: 0
      },
      heli: {
        active: false,
        x: 500,
        y: 340,
        t: 0
      },
      residents,
      phase3ResidentSpawned: false,
      pings: [], // { x, y, life, maxLife, kind: 'alert'|'decoy', label }
      ripples: [], // { x, y, r, maxR, color, life, maxLife }
      floaters: [], // { x, y, text, color, life }
      rainDrops,
      alertBannerTimer: 0,
      stats: {
        clues: 0,
        trailsWashed: 0,
        blackoutsUsed: 0,
        decoysUsed: 0,
        alertsTriggered: 0
      }
    };

    desiredDir = null;
    updateHud();
  }

  function nearestWalkableTile(col, row, role) {
    if (isWalkableFor(state.grid[row][col], role)) return { col, row };
    const visited = new Uint8Array(COLS * ROWS);
    const queue = [[col, row]];
    visited[row * COLS + col] = 1;
    let head = 0;
    while (head < queue.length) {
      const [c, r] = queue[head++];
      for (const d of DIR_LIST) {
        const nc = c + d.x;
        const nr = r + d.y;
        if (nc < 0 || nc >= COLS || nr < 0 || nr >= ROWS) continue;
        const idx = nr * COLS + nc;
        if (visited[idx]) continue;
        if (isWalkableFor(state.grid[nr][nc], role)) return { col: nc, row: nr };
        visited[idx] = 1;
        queue.push([nc, nr]);
      }
    }
    return { col, row };
  }

  function showBanner(msg, tone = "danger", duration = 2.6) {
    alertBanner.textContent = msg;
    alertBanner.className = "alert-banner";
    if (tone === "calm") alertBanner.classList.add("calm");
    else if (tone === "warn") alertBanner.classList.add("warn");
    alertBanner.classList.remove("hidden");
    if (state) state.alertBannerTimer = duration;
  }

  function addFloater(x, y, text, color = "#fbbf24") {
    state.floaters.push({ x, y, text, color, life: 1.25 });
  }

  function addRipple(x, y, color, maxR = 64) {
    state.ripples.push({ x, y, r: 6, maxR, color, life: 0.65, maxLife: 0.65 });
  }

  function triggerPing(col, row, kind, label) {
    const pos = tileCenter(col, row);
    state.pings.push({ x: pos.x, y: pos.y, life: 6.0, maxLife: 6.0, kind, label });
    // Direct Police (snapped to nearest road) & Drone to investigate ping
    state.police.target = nearestWalkableTile(col, row, "police");
    state.police.mode = "ALERT";
    state.police.alertTimer = 6.5;

    state.drone.target = { x: pos.x, y: pos.y };
    state.drone.alertTimer = 5.5;
  }

  // --- Smooth Grid Movement (Frame-rate independent, zero center-snap loops) ---
  function moveGridActor(actor, speed, role, chooseDirFn, dt) {
    let remaining = speed * dt;
    let safety = 0;
    while (remaining > 0.001 && safety++ < 12) {
      const t = worldToTile(actor.x, actor.y);
      const center = tileCenter(t.col, t.row);
      const curKey = key(t.col, t.row);

      // Allow instant 180-degree reversal for player mid-corridor
      if (role === "tiger" && desiredDir && actor.dir) {
        if (desiredDir.x === -actor.dir.x && desiredDir.y === -actor.dir.y) {
          actor.dir = desiredDir;
          actor.lastTurnKey = null;
        }
      }

      const dir = actor.dir || { x: 0, y: 0 };
      const ahead = (center.x - actor.x) * dir.x + (center.y - actor.y) * dir.y;
      const offAxis = Math.abs((center.x - actor.x) * dir.y) + Math.abs((center.y - actor.y) * dir.x);

      const atCenter = Math.abs(ahead) <= 0.01 && offAxis <= 0.01;
      const crossingCenter = ahead > 0.01 && ahead <= remaining;

      if ((atCenter && actor.lastTurnKey !== curKey) || crossingCenter) {
        if (crossingCenter) remaining -= ahead;
        actor.x = center.x;
        actor.y = center.y;
        actor.lastTurnKey = curKey;

        const nextDir = chooseDirFn(t.col, t.row, actor.dir);
        if (nextDir) {
          const nc = t.col + nextDir.x;
          const nr = t.row + nextDir.y;
          if (nc >= 0 && nc < COLS && nr >= 0 && nr < ROWS) {
            const tileChar = state.grid[nr][nc];
            const gateBlocked = role === "tiger" && tileChar === "G" && !state.gateOpen;
            if (!gateBlocked && isWalkableFor(tileChar, role)) {
              actor.dir = nextDir;
            }
          }
        }

        if (!actor.dir) break;
        const fc = t.col + actor.dir.x;
        const fr = t.row + actor.dir.y;
        const nextBlocked =
          fc < 0 ||
          fc >= COLS ||
          fr < 0 ||
          fr >= ROWS ||
          (role === "tiger" && state.grid[fr][fc] === "G" && !state.gateOpen) ||
          !isWalkableFor(state.grid[fr][fc], role);
        if (nextBlocked) {
          actor.lastTurnKey = null;
          break;
        }
        if (crossingCenter) continue;
      }

      // If parked at center facing a blocked tile, wait until a valid turn opens
      if (atCenter) {
        const fc = t.col + dir.x;
        const fr = t.row + dir.y;
        const blocked =
          fc < 0 ||
          fc >= COLS ||
          fr < 0 ||
          fr >= ROWS ||
          (role === "tiger" && state.grid[fr][fc] === "G" && !state.gateOpen) ||
          !isWalkableFor(state.grid[fr][fc], role);
        if (blocked) {
          actor.lastTurnKey = null;
          break;
        }
      }

      const distLimit = ahead > 0.01 ? ahead : TILE;
      const step = Math.min(remaining, distLimit, 8);
      actor.x += actor.dir.x * step;
      actor.y += actor.dir.y * step;
      remaining -= step;
    }
  }

  function pickTigerDir(col, row, curDir) {
    // Prefer desiredDir if open; otherwise keep curDir if open
    const candidates = [desiredDir, curDir].filter(Boolean);
    for (const d of candidates) {
      const nc = col + d.x;
      const nr = row + d.y;
      if (nc >= 0 && nc < COLS && nr >= 0 && nr < ROWS) {
        const ch = state.grid[nr][nc];
        if (ch === "G" && !state.gateOpen) continue;
        if (isWalkableFor(ch, "tiger")) return d;
      }
    }
    return curDir;
  }

  function findAdjacentScent(col, row, curDir, role) {
    const curDot = state.scentMap.get(key(col, row));
    const curAge = curDot ? curDot.age : Infinity;
    let best = null;
    let bestAge = curAge; // Only move toward strictly fresher pugmarks

    for (const d of DIR_LIST) {
      const nc = col + d.x;
      const nr = row + d.y;
      if (nc < 0 || nc >= COLS || nr < 0 || nr >= ROWS) continue;
      if (!isWalkableFor(state.grid[nr][nc], role)) continue;
      const dot = state.scentMap.get(key(nc, nr));
      if (!dot) continue;
      const isReverse = curDir && d.x === -curDir.x && d.y === -curDir.y;
      if (dot.age < bestAge && (!isReverse || curAge === Infinity)) {
        bestAge = dot.age;
        best = d;
      }
    }
    return best;
  }

  function pickRandomOpenDir(col, row, curDir, role) {
    const valid = [];
    for (const d of DIR_LIST) {
      const nc = col + d.x;
      const nr = row + d.y;
      if (nc < 0 || nc >= COLS || nr < 0 || nr >= ROWS) continue;
      if (isWalkableFor(state.grid[nr][nc], role)) valid.push(d);
    }
    if (valid.length === 0) return curDir;
    const nonReverse = valid.filter((d) => !(d.x === -curDir.x && d.y === -curDir.y));
    const pool = nonReverse.length > 0 ? nonReverse : valid;
    return pool[Math.floor(Math.random() * pool.length)];
  }

  function updatePhaseAndClock(dt) {
    state.timeLeft = Math.max(0, state.timeLeft - dt);
    state.elapsed += dt;

    const progress = state.elapsed / state.duration;
    let nextPhase = 1;
    if (progress >= 0.67) nextPhase = 3;
    else if (progress >= 0.33) nextPhase = 2;

    if (nextPhase !== state.phase) {
      state.phase = nextPhase;
      if (nextPhase === 2) {
        showBanner("PHASE 2: DRIZZLE — SCENT LASTS 12s · RESIDENTS WAKING", "warn", 3.4);
        sfx.alert();
      } else if (nextPhase === 3) {
        showBanner("PHASE 3: DAWN BREAKS — SCENT PERMANENT + CHOPPER SWEEP!", "danger", 3.8);
        sfx.alert();
        state.heli.active = true;
        if (!state.phase3ResidentSpawned) {
          state.phase3ResidentSpawned = true;
          const rp = tileCenter(12, 5);
          state.residents.push({
            x: rp.x,
            y: rp.y,
            dir: DIRS.left,
            speed: 78,
            alertCd: 0,
            target: null
          });
        }
      }
    }

    if (state.timeLeft <= 0) {
      endMatch(false, "SUNRISE LOCKDOWN", "Dawn broke across Chennai before you reached the Guindy Forest Reserve.");
    }
  }

  function currentScentMaxLife() {
    if (state.phase === 1) return 5.5;
    if (state.phase === 2) return 12.0;
    return 9999; // Permanent in Dawn phase!
  }

  function updateTiger(dt) {
    const t = state.tiger;
    t.prowling = keys.shift;

    if (t.dashCooldown > 0) t.dashCooldown = Math.max(0, t.dashCooldown - dt);
    if (t.dashTimer > 0) t.dashTimer = Math.max(0, t.dashTimer - dt);
    if (t.graceTimer > 0) t.graceTimer = Math.max(0, t.graceTimer - dt);

    let speed = t.baseSpeed;
    if (t.dashTimer > 0) speed *= 1.85;
    else if (t.prowling) speed *= 0.58;

    const prevX = t.x;
    const prevY = t.y;
    moveGridActor(t, speed, "tiger", pickTigerDir, dt);
    if (Math.hypot(t.x - prevX, t.y - prevY) > 0.2) {
      t.facing = t.dir;
      t.animPhase += dt * (t.dashTimer > 0 ? 18 : 10);
    }

    const tile = worldToTile(t.x, t.y);
    const ch = state.grid[tile.row][tile.col];

    // Drop or wash scent trail when entering a tile
    const k = key(tile.col, tile.row);
    if (ch === "~") {
      if (state.scentMap.size > 0) {
        state.scentMap.clear();
        state.stats.trailsWashed++;
        sfx.wash();
        addRipple(t.x, t.y, "#22d3ee", 58);
        addFloater(t.x, t.y - 14, "TRAIL WASHED!", "#22d3ee");
      }
      state.lastScentTileKey = k;
    } else if (k !== state.lastScentTileKey) {
      state.lastScentTileKey = k;
      if (!t.prowling || t.dashTimer > 0) {
        state.scentMap.set(k, {
          col: tile.col,
          row: tile.row,
          age: 0,
          maxLife: currentScentMaxLife()
        });
      }
    }

    // Collect Sanctuary Clues
    for (const clue of state.clues) {
      if (!clue.collected && clue.col === tile.col && clue.row === tile.row) {
        clue.collected = true;
        state.stats.clues++;
        sfx.clue();
        addRipple(t.x, t.y, "#10b981", 72);
        addFloater(t.x, t.y - 16, `${clue.icon} ${clue.label}!`, "#34d399");

        if (state.stats.clues === state.clues.length) {
          state.gateOpen = true;
          showBanner("ALL 3 CLUES FOUND — GUINDY GATE (NE) UNLOCKED!", "calm", 4.0);
        }
      }
    }

    // Trigger Fuse Box Blackout
    for (const fuse of state.fuses) {
      if (fuse.cooldown <= 0 && fuse.col === tile.col && fuse.row === tile.row) {
        fuse.cooldown = 26;
        state.blackouts[fuse.quadrant] = 12;
        state.stats.blackoutsUsed++;
        sfx.blackout();
        addRipple(t.x, t.y, "#f59e0b", 95);
        addFloater(t.x, t.y - 16, "⚡ SECTOR BLACKOUT (12s)", "#fbbf24");
      }
    }

    // Trigger Decoy Fake Ping
    for (const decoy of state.decoys) {
      if (decoy.cooldown <= 0 && decoy.col === tile.col && decoy.row === tile.row) {
        decoy.cooldown = 20;
        state.stats.decoysUsed++;
        // Fire fake WhatsApp ping in opposite quadrant
        const targetCol = tile.col < 12 ? 21 : 3;
        const targetRow = tile.row < 8 ? 13 : 3;
        triggerPing(targetCol, targetRow, "decoy", "DECOY SIGHTING");
        sfx.decoy();
        addRipple(t.x, t.y, "#c084fc", 68);
        addFloater(t.x, t.y - 16, "🐕 FAKE PING SENT!", "#d8b4fe");
      }
    }

    // Check Win Gate
    if (state.gateOpen && tile.col === state.gatePos.col && tile.row === state.gatePos.row) {
      endMatch(
        true,
        "ESCAPED TO GUINDY FOREST!",
        "You slipped past Chennai's task force and vanished safely into the sanctuary."
      );
    }
  }

  function updatePolice(dt) {
    const p = state.police;
    if (p.alertTimer > 0) p.alertTimer = Math.max(0, p.alertTimer - dt);

    const pTile = worldToTile(p.x, p.y);
    const onScent = state.scentMap.has(key(pTile.col, pTile.row));
    let speed = p.baseSpeed + (state.phase - 1) * 14;

    if (onScent) {
      p.mode = "TRACKING";
      speed *= 1.28;
    } else if (p.alertTimer > 0 && p.target) {
      p.mode = "ALERT";
      speed *= 1.15;
    } else {
      p.mode = "PATROL";
    }

    moveGridActor(
      p,
      speed,
      "police",
      (col, row, curDir) => {
        const scentDir = findAdjacentScent(col, row, curDir, "police");
        if (scentDir) return scentDir;
        if (p.mode === "ALERT" && p.target) {
          if (col === p.target.col && row === p.target.row) {
            p.alertTimer = 0;
          } else {
            const d = bfsNextDir(col, row, p.target.col, p.target.row, "police", state.grid);
            if (d) return d;
          }
        }
        return pickRandomOpenDir(col, row, curDir, "police");
      },
      dt
    );
  }

  function updateVet(dt) {
    const v = state.vet;
    const tTile = worldToTile(state.tiger.x, state.tiger.y);
    const vTile = worldToTile(v.x, v.y);

    // Pinky-style ambush: aim 4 tiles ahead of tiger unless very close
    const distTiles = Math.hypot(tTile.col - vTile.col, tTile.row - vTile.row);
    let goalCol = tTile.col;
    let goalRow = tTile.row;
    if (distTiles > 4.5) {
      goalCol = Math.max(1, Math.min(COLS - 2, tTile.col + state.tiger.facing.x * 4));
      goalRow = Math.max(1, Math.min(ROWS - 2, tTile.row + state.tiger.facing.y * 4));
      // Fallback to tiger tile if projected tile is a wall
      if (!isWalkableFor(state.grid[goalRow][goalCol], "vet")) {
        goalCol = tTile.col;
        goalRow = tTile.row;
      }
    }

    const speed = v.baseSpeed + (state.phase - 1) * 12;
    moveGridActor(
      v,
      speed,
      "vet",
      (col, row, curDir) => {
        const d = bfsNextDir(col, row, goalCol, goalRow, "vet", state.grid);
        return d || pickRandomOpenDir(col, row, curDir, "vet");
      },
      dt
    );
  }

  function updateResidents(dt) {
    const tPos = state.tiger;
    const tTile = worldToTile(tPos.x, tPos.y);
    const tigerBlackedOut = state.blackouts[getQuadrant(tTile.col, tTile.row)] > 0;

    for (const res of state.residents) {
      if (res.alertCd > 0) res.alertCd = Math.max(0, res.alertCd - dt);

      moveGridActor(
        res,
        res.speed,
        "resident",
        (col, row, curDir) => pickRandomOpenDir(col, row, curDir, "resident"),
        dt
      );

      // Residents trigger a non-violent WhatsApp Sighting Ring if Tiger comes too close in lit areas
      const d = Math.hypot(res.x - tPos.x, res.y - tPos.y);
      const sightRadius = tPos.prowling ? TILE * 1.35 : TILE * 2.35;
      if (d < sightRadius && !tigerBlackedOut && res.alertCd <= 0 && tPos.graceTimer <= 0) {
        res.alertCd = 8.5;
        state.stats.alertsTriggered++;
        triggerPing(tTile.col, tTile.row, "alert", "WHATSAPP ALERT!");
        sfx.alert();
        addRipple(res.x, res.y, "#f43f5e", 82);
        addFloater(res.x, res.y - 16, "📱 SPOTTED!", "#fb7185");
        showBanner("RESIDENT WHATSAPP ALERT — POLICE & DRONE CONVERGING!", "danger", 2.4);
      }
    }
  }

  function updateDroneAndHeli(dt) {
    const dr = state.drone;
    if (dr.alertTimer > 0) dr.alertTimer = Math.max(0, dr.alertTimer - dt);

    // Drone flies over walls smoothly
    if (dr.alertTimer > 0 && dr.target) {
      const dx = dr.target.x - dr.x;
      const dy = dr.target.y - dr.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 8) {
        const sp = 148;
        dr.x += (dx / dist) * sp * dt;
        dr.y += (dy / dist) * sp * dt;
      } else {
        dr.alertTimer = 0;
      }
    } else {
      dr.patrolAngle += dt * (0.55 + (state.phase - 1) * 0.14);
      const tx = canvas.width * 0.5 + Math.cos(dr.patrolAngle) * 330;
      const ty = canvas.height * 0.5 + Math.sin(dr.patrolAngle * 1.45) * 210;
      const dx = tx - dr.x;
      const dy = ty - dr.y;
      const dist = Math.hypot(dx, dy) || 1;
      const sp = 122 + (state.phase - 1) * 14;
      dr.x += (dx / dist) * Math.min(dist, sp * dt);
      dr.y += (dy / dist) * Math.min(dist, sp * dt);
    }

    // Helicopter sweeps during Phase 3
    if (state.heli.active) {
      state.heli.t += dt * 0.8;
      state.heli.x = canvas.width * 0.5 + Math.sin(state.heli.t) * 380;
      state.heli.y = canvas.height * 0.5 + Math.cos(state.heli.t * 0.7) * 230;
    }

    // Check Drone / Heli line-of-sight on Lit Roads
    const tTile = worldToTile(state.tiger.x, state.tiger.y);
    const tileChar = state.grid[tTile.row][tTile.col];
    const inAlley = tileChar === ",";
    const inBlackout = state.blackouts[getQuadrant(tTile.col, tTile.row)] > 0;
    const exposed = !inAlley && !inBlackout;

    const droneDist = Math.hypot(dr.x - state.tiger.x, dr.y - state.tiger.y);
    const droneRadius = TILE * 2.35;

    if (exposed && droneDist < droneRadius && state.tiger.graceTimer <= 0) {
      dr.spotting = true;
      dr.lock = Math.min(1, dr.lock + dt / 2.2);
      // Drone follows while locked
      dr.target = { x: state.tiger.x, y: state.tiger.y };
      dr.alertTimer = 1.5;
      if (dr.lock >= 1) {
        handleContainment("DRONE THERMAL LOCK");
      }
    } else {
      dr.spotting = false;
      dr.lock = Math.max(0, dr.lock - dt * 0.75);
    }

    // Helicopter spotlight tags tiger for Police/Drone if exposed
    if (state.heli.active && exposed) {
      const heliDist = Math.hypot(state.heli.x - state.tiger.x, state.heli.y - state.tiger.y);
      if (heliDist < TILE * 2.6 && state.pings.length < 3) {
        const lastPing = state.pings[state.pings.length - 1];
        if (!lastPing || lastPing.life < 4.5) {
          triggerPing(tTile.col, tTile.row, "alert", "CHOPPER SPOTLIGHT!");
        }
      }
    }
  }

  function handleContainment(sourceLabel) {
    const t = state.tiger;
    if (t.graceTimer > 0) return;

    if (t.evades > 0) {
      t.evades--;
      t.graceTimer = 2.6;
      t.dashTimer = 0.65;
      state.drone.lock = 0;
      sfx.evade();
      addRipple(t.x, t.y, "#fbbf24", 90);
      addFloater(t.x, t.y - 18, "🛡️ SLIPPED THE NET!", "#fbbf24");
      showBanner(`CLOSE CALL (${sourceLabel}) — 1× ADRENALINE ESCAPE!`, "warn", 2.8);
      return;
    }

    endMatch(
      false,
      "SAFELY CONTAINED!",
      `The response team enclosed the tiger peacefully (${sourceLabel}).`
    );
  }

  function checkGroundCaptures() {
    if (state.tiger.graceTimer > 0) return;
    const hitRadius = TILE * 0.56;
    if (Math.hypot(state.police.x - state.tiger.x, state.police.y - state.tiger.y) < hitRadius) {
      handleContainment("POLICE CORDON");
      return;
    }
    if (Math.hypot(state.vet.x - state.tiger.x, state.vet.y - state.tiger.y) < hitRadius) {
      handleContainment("VET TRANQ NET");
    }
  }

  function updateTimersAndEffects(dt) {
    // Scent decay
    for (const [k, dot] of state.scentMap.entries()) {
      dot.age += dt;
      if (dot.age >= dot.maxLife) state.scentMap.delete(k);
    }

    // Blackout sectors & fuse/decoy cooldowns
    for (let i = 0; i < 4; i++) {
      if (state.blackouts[i] > 0) state.blackouts[i] = Math.max(0, state.blackouts[i] - dt);
    }
    for (const f of state.fuses) {
      if (f.cooldown > 0) f.cooldown = Math.max(0, f.cooldown - dt);
    }
    for (const d of state.decoys) {
      if (d.cooldown > 0) d.cooldown = Math.max(0, d.cooldown - dt);
    }

    // Pings, ripples, floaters, rain
    state.pings = state.pings.filter((p) => {
      p.life -= dt;
      return p.life > 0;
    });
    state.ripples = state.ripples.filter((r) => {
      r.life -= dt;
      r.r = r.maxR * (1 - r.life / r.maxLife);
      return r.life > 0;
    });
    state.floaters = state.floaters.filter((f) => {
      f.life -= dt;
      f.y -= 24 * dt;
      return f.life > 0;
    });

    if (state.phase < 3) {
      const rainSpeedScale = state.phase === 1 ? 1 : 0.65;
      for (const r of state.rainDrops) {
        r.y += r.speed * rainSpeedScale * dt;
        r.x -= 95 * dt;
        if (r.y > canvas.height) {
          r.y = -20;
          r.x = Math.random() * (canvas.width + 120);
        }
      }
    }

    if (state.alertBannerTimer > 0) {
      state.alertBannerTimer -= dt;
      if (state.alertBannerTimer <= 0) alertBanner.classList.add("hidden");
    }
  }

  function updateHud() {
    if (!state) return;
    const secs = Math.ceil(state.timeLeft);
    const m = String(Math.floor(secs / 60)).padStart(2, "0");
    const s = String(secs % 60).padStart(2, "0");
    timerBox.textContent = `${m}:${s}`;
    timerBox.classList.toggle("urgent", secs <= 30);

    if (state.phase === 1) {
      phaseLabel.textContent = "PHASE 1 · MIDNIGHT MONSOON";
      phaseDot.style.background = "#06b6d4";
      phaseDot.style.boxShadow = "0 0 8px #06b6d4";
    } else if (state.phase === 2) {
      phaseLabel.textContent = "PHASE 2 · DRIZZLE & ALERTS";
      phaseDot.style.background = "#f59e0b";
      phaseDot.style.boxShadow = "0 0 8px #f59e0b";
    } else {
      phaseLabel.textContent = "PHASE 3 · DAWN & CHOPPER";
      phaseDot.style.background = "#f43f5e";
      phaseDot.style.boxShadow = "0 0 8px #f43f5e";
    }

    cluesValue.textContent = `${state.stats.clues} / 3`;
    cluesValue.style.color = state.gateOpen ? "#34d399" : "#f8fafc";
    evadesValue.textContent = state.tiger.evades > 0 ? "🛡️ READY" : "USED";
    evadesValue.style.color = state.tiger.evades > 0 ? "#fbbf24" : "#94a3b8";
    scentValue.textContent = `${state.scentMap.size}`;

    const dashReadyPct = Math.round(((6 - state.tiger.dashCooldown) / 6) * 100);
    dashFill.style.width = `${Math.max(0, Math.min(100, dashReadyPct))}%`;
  }

  function endMatch(won, title, desc) {
    state.status = won ? "won" : "lost";
    if (won) sfx.win();
    else sfx.lose();

    endEyebrow.textContent = won ? "VICTORY · GUINDY SANCTUARY REACHED" : "CONTAINED · OPERATION COMPLETE";
    endEyebrow.style.color = won ? "#34d399" : "#fb7185";
    endTitle.textContent = title;
    endTitle.style.color = won ? "#ecfdf5" : "#ffe4e6";
    endDesc.textContent = desc;

    const elapsedStr = `${Math.round(state.elapsed)}s`;
    summaryGrid.innerHTML = `
      <div class="summary-box"><div class="val">${elapsedStr}</div><div class="lbl">SURVIVED</div></div>
      <div class="summary-box"><div class="val">${state.stats.clues}/3</div><div class="lbl">CLUES FOUND</div></div>
      <div class="summary-box"><div class="val">${state.stats.trailsWashed}</div><div class="lbl">TRAILS WASHED</div></div>
      <div class="summary-box"><div class="val">${state.stats.blackoutsUsed + state.stats.decoysUsed}</div><div class="lbl">TRICKS USED</div></div>
    `;

    endOverlay.classList.remove("hidden");
  }

  function drawRoundRect(x, y, w, h, r) {
    if (ctx.roundRect) {
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, r);
      return;
    }
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  // --- Rendering ---
  function render() {
    if (!state) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Base phase tint
    ctx.fillStyle = state.phase === 3 ? "#0c1222" : "#060b14";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Draw Tiles
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const ch = state.grid[r][c];
        const x = c * TILE;
        const y = r * TILE;
        const quad = getQuadrant(c, r);
        const blackedOut = state.blackouts[quad] > 0;

        if (ch === "#") {
          // Solid Chennai city block / building
          ctx.fillStyle = "#19263d";
          ctx.fillRect(x, y, TILE, TILE);
          ctx.fillStyle = "#111b2e";
          ctx.fillRect(x + 4, y + 4, TILE - 8, TILE - 8);
          ctx.strokeStyle = "#334155";
          ctx.lineWidth = 1.2;
          ctx.strokeRect(x + 1, y + 1, TILE - 2, TILE - 2);
        } else if (ch === ",") {
          // Narrow dark alley (safe from Police Jeep & Drone)
          ctx.fillStyle = blackedOut ? "#04120c" : "#071c13";
          ctx.fillRect(x, y, TILE, TILE);
          ctx.strokeStyle = "rgba(16, 185, 129, 0.25)";
          ctx.lineWidth = 1;
          ctx.strokeRect(x + 2, y + 2, TILE - 4, TILE - 4);
        } else if (ch === "~") {
          // Monsoon puddle
          ctx.fillStyle = blackedOut ? "#061621" : "#092a38";
          ctx.fillRect(x, y, TILE, TILE);
          ctx.fillStyle = "rgba(34, 211, 238, 0.38)";
          ctx.beginPath();
          ctx.ellipse(x + TILE / 2, y + TILE / 2, 13, 9, 0.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = "rgba(103, 232, 249, 0.72)";
          ctx.lineWidth = 1.5;
          ctx.stroke();
        } else if (ch === "G") {
          ctx.fillStyle = state.gateOpen ? "#064e3b" : "#3f1d28";
          ctx.fillRect(x, y, TILE, TILE);
          ctx.strokeStyle = state.gateOpen ? "#34d399" : "#fb7185";
          ctx.lineWidth = 2.5;
          ctx.strokeRect(x + 2, y + 2, TILE - 4, TILE - 4);
          if (state.gateOpen) {
            const gPulse = 0.5 + 0.5 * Math.sin(performance.now() * 0.008);
            ctx.strokeStyle = `rgba(52, 211, 153, ${0.45 + gPulse * 0.55})`;
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.arc(x + TILE / 2, y + TILE / 2, 16 + gPulse * 6, 0, Math.PI * 2);
            ctx.stroke();
          }
          ctx.font = "18px sans-serif";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(state.gateOpen ? "🌲" : "🚧", x + TILE / 2, y + TILE / 2);
        } else {
          // Open lit city road (darker asphalt channel so walls stand out!)
          ctx.fillStyle = blackedOut ? "#05070c" : state.phase === 3 ? "#0e1525" : "#0a0f1a";
          ctx.fillRect(x, y, TILE, TILE);
          if (!blackedOut) {
            ctx.fillStyle = "rgba(251, 191, 36, 0.06)";
            ctx.beginPath();
            ctx.arc(x + TILE / 2, y + TILE / 2, 12, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
    }

    // Quadrant Blackout Visual Wash
    const quadRects = [
      [0, 0, 12 * TILE, 8 * TILE],
      [12 * TILE, 0, 13 * TILE, 8 * TILE],
      [0, 8 * TILE, 12 * TILE, 9 * TILE],
      [12 * TILE, 8 * TILE, 13 * TILE, 9 * TILE]
    ];
    for (let i = 0; i < 4; i++) {
      if (state.blackouts[i] > 0) {
        const [qx, qy, qw, qh] = quadRects[i];
        ctx.fillStyle = "rgba(2, 6, 15, 0.5)";
        ctx.fillRect(qx, qy, qw, qh);
        ctx.strokeStyle = "rgba(245, 158, 11, 0.45)";
        ctx.lineWidth = 2;
        ctx.strokeRect(qx + 2, qy + 2, qw - 4, qh - 4);
      }
    }

    // Render Reverse Dots (Scent / Pugmark Trail!)
    for (const dot of state.scentMap.values()) {
      const p = tileCenter(dot.col, dot.row);
      const lifeRatio = dot.maxLife > 100 ? 1 : Math.max(0.15, 1 - dot.age / dot.maxLife);
      ctx.save();
      ctx.globalAlpha = lifeRatio * 0.92;
      ctx.fillStyle = "#f59e0b";
      ctx.shadowColor = "#f59e0b";
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 4.8, 0, Math.PI * 2);
      ctx.fill();
      // Tiny toe prints
      ctx.shadowBlur = 0;
      ctx.beginPath();
      ctx.arc(p.x - 4, p.y - 5, 1.8, 0, Math.PI * 2);
      ctx.arc(p.x + 4, p.y - 5, 1.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Sanctuary Clues
    const pulse = 0.5 + 0.5 * Math.sin(performance.now() * 0.006);
    for (const clue of state.clues) {
      if (clue.collected) continue;
      const p = tileCenter(clue.col, clue.row);
      ctx.save();
      ctx.strokeStyle = `rgba(52, 211, 153, ${0.4 + pulse * 0.5})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 13 + pulse * 3, 0, Math.PI * 2);
      ctx.stroke();
      ctx.font = "18px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(clue.icon, p.x, p.y + 1);
      ctx.restore();
    }

    // Fuse Boxes
    for (const fuse of state.fuses) {
      const p = tileCenter(fuse.col, fuse.row);
      ctx.save();
      ctx.globalAlpha = fuse.cooldown > 0 ? 0.25 : 1;
      ctx.fillStyle = "#451a03";
      ctx.strokeStyle = "#f59e0b";
      ctx.lineWidth = 1.5;
      drawRoundRect(p.x - 11, p.y - 11, 22, 22, 5);
      ctx.fill();
      ctx.stroke();
      ctx.font = "14px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("⚡", p.x, p.y + 1);
      ctx.restore();
    }

    // Decoys
    for (const decoy of state.decoys) {
      const p = tileCenter(decoy.col, decoy.row);
      ctx.save();
      ctx.globalAlpha = decoy.cooldown > 0 ? 0.25 : 1;
      ctx.fillStyle = "#2e1065";
      ctx.strokeStyle = "#c084fc";
      ctx.lineWidth = 1.5;
      drawRoundRect(p.x - 11, p.y - 11, 22, 22, 5);
      ctx.fill();
      ctx.stroke();
      ctx.font = "14px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("🐕", p.x, p.y + 1);
      ctx.restore();
    }

    // Ripples
    for (const rip of state.ripples) {
      ctx.save();
      ctx.globalAlpha = rip.life / rip.maxLife;
      ctx.strokeStyle = rip.color;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(rip.x, rip.y, rip.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Sighting Pings
    for (const ping of state.pings) {
      const wave = (performance.now() * 0.04) % 28;
      ctx.save();
      ctx.globalAlpha = Math.min(1, ping.life / 2);
      ctx.strokeStyle = ping.kind === "decoy" ? "#c084fc" : "#f43f5e";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(ping.x, ping.y, 10 + wave, 0, Math.PI * 2);
      ctx.stroke();
      ctx.font = "bold 10px sans-serif";
      ctx.fillStyle = ping.kind === "decoy" ? "#e9d5ff" : "#fecdd3";
      ctx.textAlign = "center";
      ctx.fillText(ping.label, ping.x, ping.y - 18);
      ctx.restore();
    }

    // Residents
    for (const res of state.residents) {
      ctx.save();
      ctx.fillStyle = "#fde047";
      ctx.beginPath();
      ctx.arc(res.x, res.y, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.font = "12px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("📱", res.x, res.y);
      ctx.restore();
    }

    // Vet Team
    {
      const v = state.vet;
      ctx.save();
      ctx.fillStyle = "#065f46";
      ctx.strokeStyle = "#34d399";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(v.x, v.y, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.font = "15px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("🥅", v.x, v.y + 1);
      ctx.restore();
    }

    // Police Jeep
    {
      const p = state.police;
      const flashRed = Math.floor(performance.now() / 160) % 2 === 0;
      ctx.save();
      ctx.fillStyle = "#1e293b";
      ctx.strokeStyle = p.mode === "PATROL" ? "#60a5fa" : flashRed ? "#f43f5e" : "#3b82f6";
      ctx.lineWidth = p.mode === "PATROL" ? 2 : 3;
      drawRoundRect(p.x - 14, p.y - 12, 28, 24, 6);
      ctx.fill();
      ctx.stroke();
      ctx.font = "16px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("🚓", p.x, p.y + 1);
      ctx.restore();
    }

    // Tiger (Player)
    {
      const t = state.tiger;
      ctx.save();
      if (t.graceTimer > 0 && Math.floor(t.graceTimer * 12) % 2 === 0) {
        ctx.globalAlpha = 0.45;
      } else if (t.prowling) {
        ctx.globalAlpha = 0.68;
      }

      // Aura
      ctx.fillStyle = t.prowling
        ? "rgba(16, 185, 129, 0.2)"
        : t.dashTimer > 0
        ? "rgba(251, 146, 60, 0.35)"
        : "rgba(245, 158, 11, 0.22)";
      ctx.beginPath();
      ctx.arc(t.x, t.y, t.prowling ? 15 : 19, 0, Math.PI * 2);
      ctx.fill();

      ctx.font = t.prowling ? "20px sans-serif" : "24px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("🐯", t.x, t.y + 1);

      if (t.prowling) {
        ctx.font = "bold 9px sans-serif";
        ctx.fillStyle = "#6ee7b7";
        ctx.fillText("PROWL", t.x, t.y - 19);
      }
      ctx.restore();
    }

    // Drone Vision Cone & Body
    {
      const dr = state.drone;
      ctx.save();
      const grad = ctx.createRadialGradient(dr.x, dr.y, 10, dr.x, dr.y, TILE * 2.35);
      grad.addColorStop(0, dr.spotting ? "rgba(244, 63, 94, 0.34)" : "rgba(6, 182, 212, 0.22)");
      grad.addColorStop(1, "rgba(6, 182, 212, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(dr.x, dr.y, TILE * 2.35, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = dr.spotting ? "#fb7185" : "rgba(34, 211, 238, 0.55)";
      ctx.lineWidth = 1.5;
      ctx.setLineDash([6, 4]);
      ctx.stroke();
      ctx.setLineDash([]);

      // Drone lock progress ring around Tiger
      if (dr.lock > 0.02) {
        ctx.strokeStyle = "#f43f5e";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(state.tiger.x, state.tiger.y, 24, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * dr.lock);
        ctx.stroke();
      }

      ctx.font = "18px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("🚁", dr.x, dr.y);
      ctx.restore();
    }

    // Phase 3 Chopper Spotlight
    if (state.heli.active) {
      const h = state.heli;
      ctx.save();
      const grad = ctx.createRadialGradient(h.x, h.y, 12, h.x, h.y, TILE * 2.7);
      grad.addColorStop(0, "rgba(254, 240, 138, 0.35)");
      grad.addColorStop(1, "rgba(254, 240, 138, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(h.x, h.y, TILE * 2.7, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Monsoon Rain Overlay (Phase 1 & 2)
    if (state.phase < 3) {
      ctx.save();
      ctx.strokeStyle = state.phase === 1 ? "rgba(125, 211, 252, 0.25)" : "rgba(125, 211, 252, 0.12)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      for (const r of state.rainDrops) {
        ctx.moveTo(r.x, r.y);
        ctx.lineTo(r.x - 4, r.y + r.len);
      }
      ctx.stroke();
      ctx.restore();
    }

    // Floating Text Popups
    for (const fl of state.floaters) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, fl.life);
      ctx.font = "bold 12px sans-serif";
      ctx.fillStyle = fl.color;
      ctx.textAlign = "center";
      ctx.shadowColor = "#000";
      ctx.shadowBlur = 4;
      ctx.fillText(fl.text, fl.x, fl.y);
      ctx.restore();
    }
  }

  // --- Game Loop ---
  function loop(now) {
    const dt = Math.min(0.05, (now - lastFrameTime) / 1000 || 0.016);
    lastFrameTime = now;

    if (state && state.status === "playing" && !state.paused) {
      if (state.awaitingFirstMove) {
        for (const r of state.rainDrops) {
          r.y += r.speed * dt;
          r.x -= 95 * dt;
          if (r.y > canvas.height) {
            r.y = -20;
            r.x = Math.random() * (canvas.width + 120);
          }
        }
      } else {
        updatePhaseAndClock(dt);
        if (state.status === "playing") {
          updateTiger(dt);
          updatePolice(dt);
          updateVet(dt);
          updateResidents(dt);
          updateDroneAndHeli(dt);
          checkGroundCaptures();
          updateTimersAndEffects(dt);
          updateHud();
        }
      }
    }
    render();
    rafId = requestAnimationFrame(loop);
  }

  // --- Input & UI Events ---
  function startGame(durationSec) {
    sfx.unlock();
    if (document.activeElement && document.activeElement.blur) {
      document.activeElement.blur();
    }
    startOverlay.classList.add("hidden");
    endOverlay.classList.add("hidden");
    helpOverlay.classList.add("hidden");
    createMatch(durationSec);
    showBanner("PRESS WASD OR ARROW KEYS TO BEGIN", "calm", 10);
  }

  function clearKeys() {
    keys.up = false;
    keys.down = false;
    keys.left = false;
    keys.right = false;
    keys.shift = false;
  }

  window.addEventListener("blur", clearKeys);

  window.addEventListener("keydown", (e) => {
    const code = e.code;
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(code)) {
      e.preventDefault();
    }
    sfx.unlock();

    if (code === "Escape") {
      if (!helpOverlay.classList.contains("hidden")) {
        helpOverlay.classList.add("hidden");
        if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
        if (state && state.status === "playing") state.paused = false;
      } else if (state && state.status === "playing") {
        state.paused = true;
        helpOverlay.classList.remove("hidden");
      }
      return;
    }

    const activateMove = (d) => {
      desiredDir = d;
      if (state && state.status === "playing" && !state.paused && state.awaitingFirstMove) {
        state.awaitingFirstMove = false;
        state.tiger.dir = d;
        showBanner("PHASE 1: MIDNIGHT MONSOON — RAIN WASHES SCENT IN 5s", "calm", 3.2);
      }
    };

    if (code === "KeyW" || code === "ArrowUp") {
      keys.up = true;
      activateMove(DIRS.up);
    } else if (code === "KeyS" || code === "ArrowDown") {
      keys.down = true;
      activateMove(DIRS.down);
    } else if (code === "KeyA" || code === "ArrowLeft") {
      keys.left = true;
      activateMove(DIRS.left);
    } else if (code === "KeyD" || code === "ArrowRight") {
      keys.right = true;
      activateMove(DIRS.right);
    } else if (code === "ShiftLeft" || code === "ShiftRight") {
      keys.shift = true;
    } else if (code === "KeyM") {
      sfx.muted = !sfx.muted;
      muteBtn.textContent = sfx.muted ? "🔇" : "🔊";
    } else if (code === "Space") {
      if (!helpOverlay.classList.contains("hidden")) {
        helpOverlay.classList.add("hidden");
        if (state && state.status === "playing") state.paused = false;
      } else if (!startOverlay.classList.contains("hidden")) {
        startGame(120);
      } else if (!endOverlay.classList.contains("hidden")) {
        startGame(lastDuration);
      } else if (
        state &&
        state.status === "playing" &&
        !state.paused &&
        !state.awaitingFirstMove &&
        state.tiger.dashCooldown <= 0
      ) {
        state.tiger.dashTimer = 0.42;
        state.tiger.dashCooldown = 6;
        sfx.dash();
        addRipple(state.tiger.x, state.tiger.y, "#fb923c", 48);
      }
    } else if (code === "KeyR" && !endOverlay.classList.contains("hidden")) {
      startGame(lastDuration);
    }
  });

  window.addEventListener("keyup", (e) => {
    if (e.code === "KeyW" || e.code === "ArrowUp") keys.up = false;
    else if (e.code === "KeyS" || e.code === "ArrowDown") keys.down = false;
    else if (e.code === "KeyA" || e.code === "ArrowLeft") keys.left = false;
    else if (e.code === "KeyD" || e.code === "ArrowRight") keys.right = false;
    else if (e.code === "ShiftLeft" || e.code === "ShiftRight") keys.shift = false;
  });

  startStandardBtn.addEventListener("click", () => startGame(120));
  startDemoBtn.addEventListener("click", () => startGame(90));
  restartBtn.addEventListener("click", () => startGame(lastDuration));
  menuBtn.addEventListener("click", () => {
    endOverlay.classList.add("hidden");
    alertBanner.classList.add("hidden");
    startOverlay.classList.remove("hidden");
  });
  muteBtn.addEventListener("click", () => {
    sfx.unlock();
    sfx.muted = !sfx.muted;
    muteBtn.textContent = sfx.muted ? "🔇" : "🔊";
    muteBtn.blur();
  });
  helpBtn.addEventListener("click", () => {
    if (state && state.status === "playing") state.paused = true;
    helpOverlay.classList.remove("hidden");
    helpBtn.blur();
  });
  closeHelpBtn.addEventListener("click", () => {
    helpOverlay.classList.add("hidden");
    closeHelpBtn.blur();
    if (state && state.status === "playing") state.paused = false;
  });

  // Boot initial preview backdrop behind Start Overlay
  createMatch(120);
  state.status = "idle";
  lastFrameTime = performance.now();
  rafId = requestAnimationFrame(loop);
})();
