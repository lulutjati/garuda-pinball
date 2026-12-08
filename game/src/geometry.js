// Garuda Pinball — the table itself.
//
// Every wall, post, bumper, target, sensor and guide, in logical units
// (540x900). The orbit is an annulus: two polylines approximating the
// top half of two concentric circles, centre (270, 352). The ball is
// fired up the right-hand shooter lane, rounds the orbit, and comes
// down the left side to the flippers.

import { PHYS } from './config.js';

const W = PHYS.wallRest;
const G = PHYS.guideRest;

// A wall segment: { ax, ay, bx, by, rest, kind? }.
// kind 'sling' marks a slingshot kicker face (its stored outward
// normal nx, ny kicks the ball); kind 'gate' marks the one-way gate
// at the top of the shooter lane; kind 'target' marks a standup
// target face (its index into the targets array).
function seg(ax, ay, bx, by, rest = W, extra = {}) {
  return { ax, ay, bx, by, rest, ...extra };
}

// The orbit annulus, as two polylines over the top half of the circle
// (angles 180 to 360 degrees, where 270 is straight up).
function arcPolyline(cx, cy, r, a0deg, a1deg, stepDeg) {
  const pts = [];
  for (let a = a0deg; a <= a1deg + 1e-9; a += stepDeg) {
    const t = (a * Math.PI) / 180;
    pts.push({ x: cx + r * Math.cos(t), y: cy + r * Math.sin(t) });
  }
  return pts;
}

function polylineSegments(pts, rest) {
  const out = [];
  for (let i = 0; i + 1 < pts.length; i++) {
    out.push(seg(pts[i].x, pts[i].y, pts[i + 1].x, pts[i + 1].y, rest));
  }
  return out;
}

// A standup target: a short segment centred on (x, y) at an angle.
function targetSeg(x, y, deg, index) {
  const t = (deg * Math.PI) / 180;
  const dx = 12 * Math.cos(t);
  const dy = 12 * Math.sin(t);
  return seg(x - dx, y - dy, x + dx, y + dy, W, { kind: 'target', index });
}

export function buildTable() {
  const segments = [
    // Left side: outer wall, then the return guide to the left flipper.
    seg(12, 352, 12, 606),
    seg(12, 606, 174, 698, G, { kind: 'guide' }),
    // The orbit's inner wall hands the ball to this exit guide.
    seg(64, 352, 24, 462, G, { kind: 'guide' }),
    // Shooter lane: divider on the left, wall on the right, floor below.
    seg(476, 352, 476, 610),
    seg(528, 352, 528, 872),
    seg(476, 872, 528, 872, G, { kind: 'floor' }),
    // Right side: the funnel sends outlane balls to the drain, the
    // divider splits the inlane from the outlane, the guide feeds the
    // right flipper.
    seg(476, 610, 428, 690, G, { kind: 'guide' }),
    seg(442, 478, 442, 592),
    seg(442, 592, 368, 696, G, { kind: 'guide' }),
    // Rollover lane dividers at the top.
    seg(168, 177, 168, 238),
    seg(252, 151, 252, 238),
    // One-way gate at the top of the shooter lane: it only bites when
    // the ball is already inside the orbit, so a launch passes under it
    // but a ball on the table can never fall back into the lane.
    seg(476, 352, 450, 318, W, { kind: 'gate' }),
    // Ramp chute walls, funnelling a fast ball into the ramp trigger.
    seg(396, 470, 414, 430),
    seg(452, 462, 440, 424),
    // Slingshot triangles. The long lower edge of each is the kicker
    // face; its stored outward normal is what kicks the ball.
    seg(132, 540, 132, 606),
    seg(132, 606, 188, 620, W, { kind: 'sling', side: 'left', nx: -0.24, ny: 0.97 }),
    seg(188, 620, 132, 540),
    seg(408, 540, 408, 606),
    seg(408, 606, 352, 620, W, { kind: 'sling', side: 'right', nx: 0.24, ny: 0.97 }),
    seg(352, 620, 408, 540),
    // Spice targets on the midfield.
    targetSeg(124, 448, 20, 0),
    targetSeg(158, 462, 0, 1),
    targetSeg(192, 448, -20, 2),
    // The orbit annulus, outer wall then inner wall.
    ...polylineSegments(arcPolyline(270, 352, 258, 180, 360, 9), W),
    ...polylineSegments(arcPolyline(270, 352, 206, 180, 360, 9), W),
  ];

  // Round posts, then the volcano cone the ball must go around — or
  // over, on the ramp.
  const circles = [
    { x: 168, y: 238, r: 6, rest: PHYS.postRest, kind: 'post' },
    { x: 252, y: 238, r: 6, rest: PHYS.postRest, kind: 'post' },
    { x: 132, y: 540, r: 6, rest: PHYS.postRest, kind: 'post' },
    { x: 408, y: 540, r: 6, rest: PHYS.postRest, kind: 'post' },
    { x: 442, y: 478, r: 6, rest: PHYS.postRest, kind: 'post' },
    { x: 64, y: 352, r: 6, rest: PHYS.postRest, kind: 'post' },
    { x: 474, y: 608, r: 5, rest: PHYS.postRest, kind: 'post' },
    { x: 352, y: 205, r: 38, rest: W, kind: 'volcano' },
  ];

  // Three gold gongs, each with its own gong voice.
  const bumpers = [
    { x: 150, y: 330, r: 27, base: 196, label: 'GONG' },
    { x: 248, y: 300, r: 27, base: 220, label: 'GONG' },
    { x: 330, y: 368, r: 27, base: 175, label: 'GONG' },
  ];

  // Roll-over sensors. kind 'lane' is one of the three lantern lanes;
  // the others are the return, the right inlane and the right outlane.
  const sensors = [
    { id: 'laneL', kind: 'lane', lane: 0, x: 38, y: 300, r: 16 },
    { id: 'laneM', kind: 'lane', lane: 1, x: 210, y: 252, r: 15 },
    { id: 'laneR', kind: 'lane', lane: 2, x: 296, y: 246, r: 15 },
    { id: 'return', kind: 'return', x: 60, y: 622, r: 13 },
    { id: 'inlane', kind: 'inlane', x: 425, y: 548, r: 13 },
    { id: 'outlane', kind: 'outlane', x: 459, y: 540, r: 12 },
  ];

  return {
    width: 540,
    height: 900,
    orbit: { cx: 270, cy: 352, rIn: 206, rOut: 258 },
    segments,
    circles,
    bumpers,
    sensors,
    flippers: { left: { x: 196, y: 692 }, right: { x: 344, y: 692 } },
    volcano: { x: 352, y: 205, r: 38 },
  };
}
