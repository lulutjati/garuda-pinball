// Garuda Pinball — the physics engine.
//
// A fixed-step (1/240 s) circle-and-segment engine: gravity, a speed
// cap, walls as thick lines, round posts, bumpers that kick, and
// flippers as moving capsules whose swing donates its surface speed to
// the ball. DOM-free, so Node can run the same code the browser plays.

import { PHYS, FLIPPER } from './config.js';

export function makeBall(x, y) {
  return {
    x, y,
    vx: 0, vy: 0,
    r: PHYS.ballRadius,
    // 'serve' waits pinned in the plunger lane, 'play' is live,
    // 'ride' is on the volcano ramp's bezier.
    mode: 'play',
    rideT: 0,
    scale: 1,
    // Seconds during which the volcano cone does not collide with
    // this ball (a ball just released from a lock starts inside it).
    grace: 0,
  };
}

export function ballSpeed(b) {
  return Math.hypot(b.vx, b.vy);
}

// --- segments -----------------------------------------------------------

function closestOnSegment(px, py, s) {
  const dx = s.bx - s.ax;
  const dy = s.by - s.ay;
  const len2 = dx * dx + dy * dy;
  let t = len2 === 0 ? 0 : ((px - s.ax) * dx + (py - s.ay) * dy) / len2;
  t = Math.max(0, Math.min(1, t));
  return { x: s.ax + t * dx, y: s.ay + t * dy, t };
}

// Push the ball out of a wall segment and reflect the part of its
// velocity that runs into the wall. Returns the contact normal, or
// null when the ball never touched the segment.
export function collideSegment(ball, s) {
  const c = closestOnSegment(ball.x, ball.y, s);
  let nx = ball.x - c.x;
  let ny = ball.y - c.y;
  const minDist = ball.r + PHYS.segmentHalf;
  const d = Math.hypot(nx, ny);
  if (d >= minDist) return null;
  if (d < 1e-6) {
    // Dead centre on the line: fall back to the segment's own normal.
    const len = Math.hypot(s.bx - s.ax, s.by - s.ay) || 1;
    nx = -(s.by - s.ay) / len;
    ny = (s.bx - s.ax) / len;
  } else {
    nx /= d;
    ny /= d;
  }
  const push = minDist - d;
  ball.x += nx * push;
  ball.y += ny * push;
  const vn = ball.vx * nx + ball.vy * ny;
  if (vn < 0) {
    const j = (1 + s.rest) * vn;
    ball.vx -= j * nx;
    ball.vy -= j * ny;
  }
  return { nx, ny, t: c.t };
}

// --- circles ------------------------------------------------------------

// Same idea for a round collider (a post, the volcano, a bumper).
// Returns the contact normal, or null.
export function collideCircle(ball, cx, cy, r, rest) {
  let nx = ball.x - cx;
  let ny = ball.y - cy;
  const minDist = ball.r + r;
  const d = Math.hypot(nx, ny);
  if (d >= minDist || d < 1e-6) return null;
  nx /= d;
  ny /= d;
  const push = minDist - d;
  ball.x += nx * push;
  ball.y += ny * push;
  const vn = ball.vx * nx + ball.vy * ny;
  if (vn < 0) {
    const j = (1 + rest) * vn;
    ball.vx -= j * nx;
    ball.vy -= j * ny;
  }
  return { nx, ny };
}

// --- flippers -----------------------------------------------------------

// A flipper is a capsule from its pivot to its tip. Angles are measured
// from the +x axis with y pointing down, so the left flipper rests at
// +29 degrees (tip drooping) and swings to -31 degrees (tip raised);
// the right flipper mirrors it.
export function makeFlipper(px, py, side) {
  const droop = (FLIPPER.restDroopDeg * Math.PI) / 180;
  const past = (FLIPPER.swingPastDeg * Math.PI) / 180;
  const rest = side === 'left' ? droop : Math.PI - droop;
  const active = side === 'left' ? -past : Math.PI + past;
  return { px, py, side, angle: rest, rest, active, omega: 0 };
}

export function flipperTip(f) {
  return {
    x: f.px + FLIPPER.length * Math.cos(f.angle),
    y: f.py + FLIPPER.length * Math.sin(f.angle),
  };
}

export function updateFlipper(f, pressed, dt) {
  const target = pressed ? f.active : f.rest;
  const speed = pressed ? FLIPPER.upSpeed : FLIPPER.downSpeed;
  const diff = target - f.angle;
  const step = speed * dt;
  if (Math.abs(diff) <= step) {
    f.angle = target;
    f.omega = 0;
  } else {
    f.angle += Math.sign(diff) * step;
    f.omega = Math.sign(diff) * speed;
  }
}

// Collide the ball with the flipper capsule. The bat is moving, so the
// bounce is computed against the surface's own velocity at the contact
// point: a rising bat donates |omega| times the contact's distance
// from the pivot — that is the snap that launches the ball.
export function collideFlipper(ball, f) {
  const tip = flipperTip(f);
  const c = closestOnSegment(ball.x, ball.y, { ax: f.px, ay: f.py, bx: tip.x, by: tip.y });
  let nx = ball.x - c.x;
  let ny = ball.y - c.y;
  const minDist = ball.r + FLIPPER.radius;
  const d = Math.hypot(nx, ny);
  if (d >= minDist) return null;
  if (d < 1e-6) {
    nx = -Math.sin(f.angle);
    ny = Math.cos(f.angle);
  } else {
    nx /= d;
    ny /= d;
  }
  const push = minDist - d;
  ball.x += nx * push;
  ball.y += ny * push;
  // Surface velocity at the contact point: omega cross the radius.
  const rx = c.x - f.px;
  const ry = c.y - f.py;
  const svx = f.omega * -ry;
  const svy = f.omega * rx;
  const rvx = ball.vx - svx;
  const rvy = ball.vy - svy;
  const vn = rvx * nx + rvy * ny;
  if (vn < 0) {
    const j = (1 + FLIPPER.rest) * vn;
    ball.vx = svx + (rvx - j * nx);
    ball.vy = svy + (rvy - j * ny);
  }
  return { nx, ny };
}

// --- integration --------------------------------------------------------

// One fixed step of free flight: gravity, the speed cap, then motion.
export function integrate(ball, dt) {
  ball.vy += PHYS.gravity * dt;
  const s = ballSpeed(ball);
  if (s > PHYS.maxSpeed) {
    ball.vx = (ball.vx / s) * PHYS.maxSpeed;
    ball.vy = (ball.vy / s) * PHYS.maxSpeed;
  }
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
}
