// Garuda Pinball — tuning constants.
//
// A volcano-island pinball table: three gongs, a lava ramp up the crater,
// lantern rollover lanes and a three-ball Eruption multiball. Everything
// here is a number the table is built from; the rules live in world.js
// and the numbers are the ones the design spec fixed.

// Logical table size. The canvas is 720x1200 and the context is scaled
// by 4/3, so one logical unit is 4/3 of a screen pixel.
export const VIEW = { width: 540, height: 900, canvasWidth: 720, canvasHeight: 1200 };

// Physics: a fixed 1/240 s step, heavy gravity, a hard speed cap.
export const PHYS = {
  step: 1 / 240,
  gravity: 1500,
  ballRadius: 11,
  maxSpeed: 1750,
  // Restitution by surface: walls bounce, guides and the floor deaden.
  wallRest: 0.32,
  guideRest: 0.12,
  postRest: 0.45,
  // Walls are lines with a 2-unit half-thickness.
  segmentHalf: 2,
};

// Flippers: a capsule 62 long, radius 10. At rest the tips droop 29
// degrees below horizontal; a press swings them 31 degrees past
// horizontal, fast up and slower back down.
export const FLIPPER = {
  length: 62,
  radius: 10,
  restDroopDeg: 29,
  swingPastDeg: 31,
  upSpeed: 21, // rad/s
  downSpeed: 13, // rad/s
  rest: 0.3,
};

// Plunger: the ball waits in the right-hand lane and is fired straight
// up. Charge builds over 1.1 s from a soft lob to a full orbit shot.
export const PLUNGER = {
  laneX: 501,
  restY: 858,
  floorY: 872,
  chargeSeconds: 1.1,
  minSpeed: 420,
  maxSpeed: 1650,
};

// The volcano ramp: a fast upward pass through the trigger starts a
// 0.85 s ride over the crater on a cubic bezier.
export const RAMP = {
  entry: { x: 426, y: 432, r: 14 },
  minSpeed: 480,
  minUpSpeed: 120,
  duration: 0.85,
  bezier: [
    { x: 426, y: 432 },
    { x: 492, y: 318 },
    { x: 438, y: 196 },
    { x: 352, y: 205 },
  ],
  exit: { x: 300, y: 190, vx: -300, vy: 70 },
};

// Scoring. Every value is multiplied by the table multiplier unless the
// note says flat.
export const SCORE = {
  bumper: 100,
  sling: 50,
  returnLane: 150,
  inlane: 150,
  outlane: 100,
  rollover: 250,
  target: 500,
  targetBank: 5000, // all three spice targets down in one game
  laneComplete: 1500, // all three lanterns lit
  rampRide: 1000, // times the ramp combo
  lock: 2500,
  jackpot: 25000, // flat
  skillShot: 7500, // first sensor after a launch is a lantern lane
};

export const RULES = {
  ballsPerGame: 3,
  maxMultiplier: 5,
  saveWindowSeconds: 6, // Spirit Save: drain this soon after a launch
  rampComboSeconds: 10, // rides closer than this raise the combo
  targetRelightSeconds: 1.4,
  drainY: 884,
};

export const STORAGE_KEY = 'garuda-pinball-hi';
