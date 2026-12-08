// Garuda Pinball — keyboard and mouse.
//
// Left flipper: ArrowLeft, A or Z. Right flipper: ArrowRight, D or /.
// Plunger: Space or ArrowDown, hold to charge, release to fire. Enter
// starts, P pauses, M mutes. The mouse works too: the left and right
// halves of the table are the flippers, and holding anywhere while a
// ball is served charges the plunger.

export function bindInput(world, sound, canvas) {
  const key = (e) => e.code;

  const press = (code, down) => {
    switch (code) {
      case 'ArrowLeft':
      case 'KeyA':
      case 'KeyZ':
        world.setFlipper('left', down);
        break;
      case 'ArrowRight':
      case 'KeyD':
      case 'Slash':
        world.setFlipper('right', down);
        break;
      case 'Space':
      case 'ArrowDown':
        world.setPlunger(down);
        break;
      default:
        break;
    }
  };

  window.addEventListener('keydown', (e) => {
    if (['Space', 'ArrowLeft', 'ArrowRight', 'ArrowDown'].includes(e.code)) e.preventDefault();
    if (e.repeat) return;
    if (e.code === 'Enter') {
      if (world.state.phase === 'attract' || world.state.phase === 'gameover') {
        sound.ensure();
        sound.startMusic();
        world.startGame();
      }
      return;
    }
    if (e.code === 'KeyP') {
      if (world.state.phase === 'play' || world.state.phase === 'serve') {
        world.state.paused = !world.state.paused;
      }
      return;
    }
    if (e.code === 'KeyM') {
      sound.setMuted(!sound.muted);
      return;
    }
    press(key(e), true);
  });

  window.addEventListener('keyup', (e) => press(key(e), false));

  // Mouse: halves are flippers; a hold while serving charges the
  // plunger, and releasing it fires.
  let mouseSide = null;
  canvas.addEventListener('mousedown', (e) => {
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    if (world.state.phase === 'serve') {
      world.setPlunger(true);
      mouseSide = 'plunger';
      return;
    }
    mouseSide = x < rect.width / 2 ? 'left' : 'right';
    world.setFlipper(mouseSide, true);
  });
  window.addEventListener('mouseup', () => {
    if (mouseSide === 'plunger') world.setPlunger(false);
    else if (mouseSide) world.setFlipper(mouseSide, false);
    mouseSide = null;
  });
}
