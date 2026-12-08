// Garuda Pinball — staged scenes for screenshots.
//
// ?shot=title|play|multiball|gameover puts the table in a fixed,
// photogenic state so the screenshots are real renders of the game's
// own code. main.js calls stageShot() once, renders one frame and
// sets window.__shotReady, and never starts the game loop.

import { makeBall } from './physics.js';

function liveBall(world, x, y, vx, vy) {
  const b = makeBall(x, y);
  b.vx = vx;
  b.vy = vy;
  b.mode = 'play';
  return b;
}

export function stageShot(world, name) {
  switch (name) {
    case 'title':
      // Attract mode, as the player first sees it.
      return true;

    case 'play': {
      world.startGame();
      const s = world.state;
      s.score = 12400;
      s.lanterns[0] = true;
      s.phase = 'play';
      s.launchedAt = s.time - 100;
      s.bumperFlash[0] = 1;
      world.balls = [liveBall(world, 218, 318, 60, 90)];
      return true;
    }

    case 'multiball': {
      world.startGame();
      const s = world.state;
      s.score = 58750;
      s.mult = 3;
      s.multiball = true;
      s.phase = 'play';
      s.launchedAt = s.time - 100;
      s.locks = 0;
      world.balls = [
        liveBall(world, 218, 318, 120, 60),
        liveBall(world, 205, 595, -90, 140),
        liveBall(world, 150, 520, 40, -120),
      ];
      world.setBanner('ERUPTION!', 5);
      return true;
    }

    case 'gameover': {
      world.startGame();
      const s = world.state;
      s.score = 86420;
      s.hi = 86420;
      s.phase = 'gameover';
      world.balls = []; // the last ball has drained; the lane is empty
      return true;
    }

    default:
      return false;
  }
}
