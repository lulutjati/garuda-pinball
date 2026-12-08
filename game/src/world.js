// Garuda Pinball — the rules.
//
// World owns the table, the balls and the score. Physics lives in
// physics.js; this file decides what a bounce means: lanterns and the
// multiplier, spice targets, the volcano ramp and its locks, Eruption
// multiball with its jackpot, the Spirit Save, the plunger and the
// skill shot, end-of-ball bonus and the high score.
//
// The world is DOM-free on purpose: the same class runs in Node for
// simulation tests and in the browser for play.

import { PHYS, PLUNGER, RAMP, SCORE, RULES, STORAGE_KEY } from './config.js';
import { buildTable } from './geometry.js';
import {
  makeBall, ballSpeed, collideSegment, collideCircle,
  makeFlipper, updateFlipper, collideFlipper, integrate,
} from './physics.js';

function loadHi() {
  try {
    if (typeof localStorage === 'undefined') return 0;
    return Number(localStorage.getItem(STORAGE_KEY)) || 0;
  } catch {
    return 0;
  }
}

function saveHi(v) {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(STORAGE_KEY, String(v));
  } catch {
    // A browser that refuses storage still plays.
  }
}

function bezier(p, t) {
  const u = 1 - t;
  return {
    x: u * u * u * p[0].x + 3 * u * u * t * p[1].x + 3 * u * t * t * p[2].x + t * t * t * p[3].x,
    y: u * u * u * p[0].y + 3 * u * u * t * p[1].y + 3 * u * t * t * p[2].y + t * t * t * p[3].y,
  };
}

export class World {
  constructor() {
    this.table = buildTable();
    this.flippers = {
      left: makeFlipper(this.table.flippers.left.x, this.table.flippers.left.y, 'left'),
      right: makeFlipper(this.table.flippers.right.x, this.table.flippers.right.y, 'right'),
    };
    this.input = { left: false, right: false, plunger: false };
    this.balls = [];
    this.state = this.freshState();
    this.state.phase = 'attract';
    // Per-sensor cooldowns (seconds until the sensor can fire again)
    // and per-sensor "ball is inside" memory, so one pass fires once.
    this.sensorReadyAt = {};
    this.slingReadyAt = { left: 0, right: 0 };
    this.bumperReadyAt = [0, 0, 0];
    this.targetReadyAt = [0, 0, 0];
    this.pendingReleases = [];
  }

  freshState() {
    return {
      phase: 'attract', // attract | serve | play | gameover
      paused: false,
      time: 0,
      score: 0,
      hi: loadHi(),
      ball: 1,
      mult: 1,
      locks: 0,
      multiball: false,
      saveUsed: false,
      launchedAt: -1e9,
      charge: 0,
      combo: 1,
      lastRideAt: -1e9,
      skillArmed: false,
      targetsDown: [false, false, false],
      lanterns: [false, false, false],
      targetRelightAt: 0,
      bumperFlash: [0, 0, 0],
      slingFlash: { left: 0, right: 0 },
      banner: '',
      bannerT: 0,
      lastEvent: '',
    };
  }

  // --- public controls --------------------------------------------------

  startGame() {
    this.state = this.freshState();
    this.pendingReleases = [];
    this.state.phase = 'serve';
    this.serveBall(false);
  }

  setFlipper(side, down) {
    this.input[side] = down;
  }

  setPlunger(down) {
    if (this.state.phase !== 'serve') {
      this.input.plunger = false;
      return;
    }
    if (down && !this.input.plunger) this.state.charge = 0;
    if (!down && this.input.plunger) this.launch();
    this.input.plunger = down;
  }

  // --- serving and launching --------------------------------------------

  // Put a fresh ball in the plunger lane. keepMult is for a lock or a
  // save, where the same ball number continues and the multiplier
  // stays; a new ball number resets it. keepSave is only for the
  // Spirit Save itself, which must survive the re-serve that follows
  // it — every other serve hands the new ball a fresh save.
  serveBall(keepMult, keepSave = false) {
    const b = makeBall(PLUNGER.laneX, PLUNGER.restY);
    b.mode = 'serve';
    this.balls = [b];
    const s = this.state;
    s.phase = 'serve';
    s.charge = 0;
    if (!keepSave) s.saveUsed = false;
    s.skillArmed = false;
    if (!keepMult) s.mult = 1;
  }

  launch() {
    const s = this.state;
    const b = this.balls.find((x) => x.mode === 'serve');
    if (!b) return;
    const speed = PLUNGER.minSpeed + (PLUNGER.maxSpeed - PLUNGER.minSpeed) * s.charge;
    b.mode = 'play';
    b.vx = 0;
    b.vy = -speed;
    s.phase = 'play';
    s.launchedAt = s.time;
    s.skillArmed = true;
    s.charge = 0;
    s.lastEvent = 'launch';
  }

  // --- scoring helpers ---------------------------------------------------

  add(points) {
    this.state.score += Math.round(points);
  }

  setBanner(text, seconds = 1.6) {
    this.state.banner = text;
    this.state.bannerT = seconds;
  }

  // --- main loop ----------------------------------------------------------

  update(dt) {
    const s = this.state;
    if (s.paused) return;
    // Fixed 1/240 s substeps, however the caller slices its time.
    const n = Math.max(1, Math.ceil(dt / PHYS.step));
    const h = dt / n;
    for (let i = 0; i < n; i++) this.step(h);
    // Visual timers decay on frame time, not on substeps.
    s.bannerT = Math.max(0, s.bannerT - dt);
    for (let i = 0; i < 3; i++) s.bumperFlash[i] = Math.max(0, s.bumperFlash[i] - dt * 2.4);
    s.slingFlash.left = Math.max(0, s.slingFlash.left - dt * 3);
    s.slingFlash.right = Math.max(0, s.slingFlash.right - dt * 3);
  }

  step(h) {
    const s = this.state;
    s.time += h;

    // The plunger charges while it is held on a serve.
    if (s.phase === 'serve' && this.input.plunger) {
      s.charge = Math.min(1, s.charge + h / PLUNGER.chargeSeconds);
    }

    updateFlipper(this.flippers.left, this.input.left, h);
    updateFlipper(this.flippers.right, this.input.right, h);

    // The spice targets come back up together after the bank bonus.
    if (s.targetRelightAt && s.time >= s.targetRelightAt) {
      s.targetsDown = [false, false, false];
      s.targetRelightAt = 0;
    }

    // Locked balls are released on a stagger after an eruption.
    for (const rel of this.pendingReleases) {
      if (!rel.done && s.time >= rel.at) {
        rel.done = true;
        const b = makeBall(352, 182);
        b.vx = rel.vx;
        b.vy = rel.vy;
        b.grace = 0.25;
        this.balls.push(b);
      }
    }
    this.pendingReleases = this.pendingReleases.filter((r) => !r.done);

    for (const b of [...this.balls]) {
      if (b.mode === 'serve') {
        b.x = PLUNGER.laneX;
        b.y = PLUNGER.restY;
        b.vx = 0;
        b.vy = 0;
        continue;
      }
      if (b.mode === 'ride') {
        this.stepRide(b, h);
        continue;
      }
      this.stepBall(b, h);
    }

    // A ball that settled back in the shooter lane after a weak launch
    // is served again instead of soft-locking the game.
    for (const b of [...this.balls]) {
      if (
        b.mode === 'play' && s.phase === 'play'
        && b.x > PLUNGER.laneX - 23 && b.x < PLUNGER.laneX + 25
        && b.y > 840 && ballSpeed(b) < 80 && s.time - s.launchedAt > 0.5
      ) {
        this.balls = this.balls.filter((x) => x !== b);
        if (this.balls.length === 0) this.serveBall(true);
        s.lastEvent = 'reserve';
      }
    }
  }

  // --- one live ball, one fixed step --------------------------------------

  stepBall(b, h) {
    const s = this.state;
    const t = this.table;
    if (b.grace > 0) b.grace -= h;

    // The ramp trigger is checked on the ball's position before it
    // moves: at full speed it crosses the small trigger in a few
    // substeps, and checking after the move can step clean over it.
    this.checkRampTrigger(b);

    integrate(b, h);

    // Walls, guides and the gate.
    for (const seg of t.segments) {
      if (seg.kind === 'target') {
        if (s.targetsDown[seg.index]) continue;
        if (collideSegment(b, seg)) this.hitTarget(seg.index);
        continue;
      }
      if (seg.kind === 'gate') {
        const dx = b.x - t.orbit.cx;
        const dy = b.y - t.orbit.cy;
        if (dx * dx + dy * dy > 200 * 200) continue;
        collideSegment(b, seg);
        continue;
      }
      if (seg.kind === 'sling') {
        if (collideSegment(b, seg)) this.hitSling(b, seg);
        continue;
      }
      collideSegment(b, seg);
    }

    // Posts and the volcano cone.
    for (const c of t.circles) {
      if (c.kind === 'volcano' && b.grace > 0) continue;
      collideCircle(b, c.x, c.y, c.r, c.rest);
    }

    // Gongs: a hard reflect, then never slower than a firm ring.
    for (let i = 0; i < t.bumpers.length; i++) {
      const bp = t.bumpers[i];
      const hit = collideCircle(b, bp.x, bp.y, bp.r, 1.0);
      if (hit && s.time >= this.bumperReadyAt[i]) {
        this.bumperReadyAt[i] = s.time + 0.08;
        const sp = ballSpeed(b);
        if (sp < 430 && sp > 1) {
          b.vx = (b.vx / sp) * 430;
          b.vy = (b.vy / sp) * 430;
        }
        this.add(SCORE.bumper * s.mult);
        s.bumperFlash[i] = 1;
        s.lastEvent = `bumper${i}`;
      }
    }

    // Flippers.
    collideFlipper(b, this.flippers.left);
    collideFlipper(b, this.flippers.right);

    this.checkSensors(b);
    this.checkDrain(b);
  }

  // --- the volcano ramp ----------------------------------------------------

  checkRampTrigger(b) {
    const s = this.state;
    if (b.mode !== 'play') return;
    const dx = b.x - RAMP.entry.x;
    const dy = b.y - RAMP.entry.y;
    if (dx * dx + dy * dy > RAMP.entry.r * RAMP.entry.r) return;
    if (ballSpeed(b) <= RAMP.minSpeed || b.vy >= -RAMP.minUpSpeed) return;
    b.mode = 'ride';
    b.rideT = 0;
    b.scale = 0.85;
    s.lastEvent = 'ramp';
  }

  stepRide(b, h) {
    const s = this.state;
    b.rideT += h;
    const k = Math.min(1, b.rideT / RAMP.duration);
    const p = bezier(RAMP.bezier, k);
    b.x = p.x;
    b.y = p.y;
    if (k >= 1) this.finishRide(b);
  }

  finishRide(b) {
    const s = this.state;
    // Rides less than ten seconds apart raise the combo.
    if (s.time - s.lastRideAt < RULES.rampComboSeconds) s.combo += 1;
    else s.combo = 1;
    s.lastRideAt = s.time;

    if (s.multiball) {
      // A crater shot during Eruption is the jackpot, flat.
      this.add(SCORE.jackpot);
      this.setBanner('JACKPOT 25,000', 2);
      s.lastEvent = 'jackpot';
      this.exitRide(b);
      return;
    }

    this.add(SCORE.rampRide * s.combo * s.mult);

    if (s.locks < 2) {
      // The ball stays in the crater; a fresh ball is served.
      s.locks += 1;
      this.add(SCORE.lock * s.mult);
      this.setBanner(s.locks === 1 ? 'BALL LOCKED 1/2' : 'BALL LOCKED 2/2 — ERUPTION READY');
      s.lastEvent = 'lock';
      this.balls = this.balls.filter((x) => x !== b);
      this.serveBall(true);
      return;
    }

    // The third crater shot erupts: the locked balls come back on a
    // stagger and every ball in play is live until one is left.
    s.locks = 0;
    s.multiball = true;
    this.setBanner('ERUPTION!', 2.2);
    s.lastEvent = 'eruption';
    this.pendingReleases = [
      { at: s.time + 0.3, vx: -140, vy: -360, done: false },
      { at: s.time + 0.6, vx: 140, vy: -360, done: false },
    ];
    this.exitRide(b);
  }

  exitRide(b) {
    b.mode = 'play';
    b.x = RAMP.exit.x;
    b.y = RAMP.exit.y;
    b.vx = RAMP.exit.vx;
    b.vy = RAMP.exit.vy;
    b.scale = 1;
  }

  // --- targets, slings, sensors --------------------------------------------

  hitTarget(i) {
    const s = this.state;
    if (s.time < this.targetReadyAt[i]) return;
    this.targetReadyAt[i] = s.time + 0.1;
    s.targetsDown[i] = true;
    this.add(SCORE.target * s.mult);
    s.lastEvent = `target${i}`;
    if (s.targetsDown.every(Boolean)) {
      this.add(SCORE.targetBank);
      this.setBanner('SPICE BANK +5,000');
      s.targetRelightAt = s.time + RULES.targetRelightSeconds;
    }
  }

  hitSling(b, seg) {
    const s = this.state;
    if (s.time < this.slingReadyAt[seg.side]) return;
    this.slingReadyAt[seg.side] = s.time + 0.12;
    // The stored outward normal kicks the ball: 330 units/s on top of
    // the mild reflect the segment collision already gave it.
    b.vx += 330 * seg.nx;
    b.vy += 330 * seg.ny;
    this.add(SCORE.sling * s.mult);
    s.slingFlash[seg.side] = 1;
    s.lastEvent = `sling-${seg.side}`;
  }

  checkSensors(b) {
    const s = this.state;
    for (const sn of this.table.sensors) {
      const dx = b.x - sn.x;
      const dy = b.y - sn.y;
      const rr = sn.r + 4;
      if (dx * dx + dy * dy > rr * rr) continue;
      if (s.time < (this.sensorReadyAt[sn.id] || 0)) continue;
      this.sensorReadyAt[sn.id] = s.time + 0.5;

      // The skill shot: the first sensor after a launch is a lantern.
      if (s.skillArmed) {
        if (sn.kind === 'lane') {
          this.add(SCORE.skillShot * s.mult);
          this.setBanner('SKILL SHOT 7,500', 1.8);
        }
        s.skillArmed = false;
      }

      if (sn.kind === 'lane') {
        if (!s.lanterns[sn.lane]) {
          s.lanterns[sn.lane] = true;
          this.add(SCORE.rollover * s.mult);
          s.lastEvent = `lane${sn.lane}`;
          if (s.lanterns.every(Boolean)) {
            this.add(SCORE.laneComplete);
            s.mult = Math.min(RULES.maxMultiplier, s.mult + 1);
            s.lanterns = [false, false, false];
            this.setBanner(`MULTIPLIER x${s.mult}`);
          }
        }
      } else if (sn.kind === 'return') {
        this.add(SCORE.returnLane * s.mult);
        s.lastEvent = 'return';
      } else if (sn.kind === 'inlane') {
        this.add(SCORE.inlane * s.mult);
        s.lastEvent = 'inlane';
      } else if (sn.kind === 'outlane') {
        this.add(SCORE.outlane * s.mult);
        s.lastEvent = 'outlane';
      }
    }
  }

  // --- drains, bonus, game over ---------------------------------------------

  checkDrain(b) {
    const s = this.state;
    if (b.y <= RULES.drainY) return;
    if (s.phase !== 'play') return;

    // Multiball: one ball out is just one ball out, until one is left.
    if (s.multiball && this.balls.length > 1) {
      this.balls = this.balls.filter((x) => x !== b);
      if (this.balls.length === 1) {
        s.multiball = false;
        this.setBanner('BACK TO ONE BALL');
      }
      return;
    }

    // Spirit Save: a drain soon after a launch, once per ball, costs
    // nothing — the same ball is served again.
    if (!s.saveUsed && s.time - s.launchedAt <= RULES.saveWindowSeconds) {
      s.saveUsed = true;
      this.setBanner('SPIRIT SAVE', 1.8);
      s.lastEvent = 'save';
      this.balls = this.balls.filter((x) => x !== b);
      this.serveBall(true, true);
      return;
    }

    this.endBall(b);
  }

  endBall(b) {
    const s = this.state;
    this.balls = this.balls.filter((x) => x !== b);
    const targets = s.targetsDown.filter(Boolean).length;
    const lanterns = s.lanterns.filter(Boolean).length;
    const bonus = (targets * 500 + lanterns * 250) * s.mult;
    if (bonus > 0) {
      this.add(bonus);
      s.lastEvent = `bonus-${bonus}`;
    }
    if (s.ball >= RULES.ballsPerGame) {
      s.phase = 'gameover';
      if (s.score > s.hi) {
        s.hi = s.score;
        saveHi(s.hi);
      }
      s.lastEvent = 'gameover';
      return;
    }
    s.ball += 1;
    this.serveBall(false);
  }
}
