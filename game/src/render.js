// Garuda Pinball — the art.
//
// Everything is drawn on one canvas, no images: a volcano-island
// playfield in deep purple and lava orange, gold gongs, teal
// slingshots, bone flippers with red tips, and a golden sun medallion
// in the open midfield. render() paints one frame from a World.

import { VIEW } from './config.js';

const GOLD = '#ffc845';
const GOLD_DARK = '#c78f1d';
const LAVA = '#ff7b2f';
const TEAL = '#2b7a6e';
const BONE = '#e8dcc3';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawWall(ctx, s) {
  ctx.beginPath();
  ctx.moveTo(s.ax, s.ay);
  ctx.lineTo(s.bx, s.by);
  ctx.stroke();
}

function lavaCracks(ctx, t) {
  // A few jagged lava cracks across the lower playfield, breathing
  // with the volcano.
  ctx.save();
  ctx.strokeStyle = LAVA;
  ctx.lineWidth = 1.6;
  ctx.globalAlpha = 0.35 + 0.18 * Math.sin(t * 1.7);
  const cracks = [
    [[238, 560], [262, 596], [248, 632], [276, 664]],
    [[330, 540], [306, 580], [322, 614], [300, 650]],
    [[150, 660], [176, 686], [162, 712]],
  ];
  for (const c of cracks) {
    ctx.beginPath();
    ctx.moveTo(c[0][0], c[0][1]);
    for (let i = 1; i < c.length; i++) ctx.lineTo(c[i][0], c[i][1]);
    ctx.stroke();
  }
  ctx.restore();
}

function drawVolcano(ctx, w) {
  const { x, y, r } = w.table.volcano;
  const pulse = 0.5 + 0.5 * Math.sin(w.state.time * 2.2);
  // Glow.
  const glow = ctx.createRadialGradient(x, y, 4, x, y, r + 34);
  glow.addColorStop(0, `rgba(255, 123, 47, ${0.5 + 0.25 * pulse})`);
  glow.addColorStop(1, 'rgba(255, 123, 47, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y, r + 34, 0, Math.PI * 2);
  ctx.fill();
  // Cone.
  const cone = ctx.createRadialGradient(x - 8, y - 10, 4, x, y, r);
  cone.addColorStop(0, '#3a2b4d');
  cone.addColorStop(0.7, '#241631');
  cone.addColorStop(1, '#160d20');
  ctx.fillStyle = cone;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#6b4d8f';
  ctx.lineWidth = 2;
  ctx.stroke();
  // Crater: a lava pool that brightens with every lock.
  const lava = ctx.createRadialGradient(x, y, 2, x, y, 20);
  lava.addColorStop(0, '#ffd23e');
  lava.addColorStop(0.6, LAVA);
  lava.addColorStop(1, '#b3271e');
  ctx.fillStyle = lava;
  ctx.globalAlpha = 0.55 + 0.2 * pulse + 0.12 * w.state.locks;
  ctx.beginPath();
  ctx.arc(x, y, 17, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  // Lock lights around the crater rim.
  for (let i = 0; i < 2; i++) {
    const a = -Math.PI / 2 + (i === 0 ? -0.7 : 0.7);
    const lx = x + Math.cos(a) * (r + 7);
    const ly = y + Math.sin(a) * (r + 7);
    ctx.fillStyle = i < w.state.locks ? '#ffd23e' : 'rgba(255, 210, 62, 0.25)';
    ctx.beginPath();
    ctx.arc(lx, ly, 4, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawBumpers(ctx, w) {
  for (let i = 0; i < w.table.bumpers.length; i++) {
    const b = w.table.bumpers[i];
    const flash = w.state.bumperFlash[i];
    const g = ctx.createRadialGradient(b.x - 6, b.y - 8, 2, b.x, b.y, b.r);
    if (flash > 0.05) {
      g.addColorStop(0, '#fff6cf');
      g.addColorStop(0.5, '#ffe27a');
      g.addColorStop(1, GOLD_DARK);
    } else {
      g.addColorStop(0, '#ffe27a');
      g.addColorStop(0.55, GOLD);
      g.addColorStop(1, GOLD_DARK);
    }
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#7a5a10';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#5c3d05';
    ctx.beginPath();
    ctx.arc(b.x, b.y, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff2b0';
    ctx.beginPath();
    ctx.arc(b.x - 3, b.y - 4, 3, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawSlings(ctx, w) {
  const tris = [
    { pts: [[132, 540], [132, 606], [188, 620]], flash: w.state.slingFlash.left },
    { pts: [[408, 540], [408, 606], [352, 620]], flash: w.state.slingFlash.right },
  ];
  for (const t of tris) {
    ctx.beginPath();
    ctx.moveTo(t.pts[0][0], t.pts[0][1]);
    ctx.lineTo(t.pts[1][0], t.pts[1][1]);
    ctx.lineTo(t.pts[2][0], t.pts[2][1]);
    ctx.closePath();
    ctx.fillStyle = t.flash > 0.05 ? '#3aa08c' : TEAL;
    ctx.fill();
    ctx.strokeStyle = '#7fe0cd';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    // The kicker face glows when it fires.
    if (t.flash > 0.05) {
      ctx.save();
      ctx.globalAlpha = t.flash;
      ctx.strokeStyle = '#a9fff0';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(t.pts[1][0], t.pts[1][1]);
      ctx.lineTo(t.pts[2][0], t.pts[2][1]);
      ctx.stroke();
      ctx.restore();
    }
  }
}

function drawTargets(ctx, w) {
  const names = ['CLOVE', 'NUTMEG', 'CHILI'];
  for (const s of w.table.segments) {
    if (s.kind !== 'target') continue;
    const i = s.index;
    const down = w.state.targetsDown[i];
    const mx = (s.ax + s.bx) / 2;
    const my = (s.ay + s.by) / 2;
    const ang = Math.atan2(s.by - s.ay, s.bx - s.ax);
    ctx.save();
    ctx.translate(mx, my);
    ctx.rotate(ang);
    ctx.fillStyle = down ? 'rgba(120, 90, 40, 0.35)' : '#d94f2b';
    roundRect(ctx, -13, -9, 26, 18, 4);
    ctx.fill();
    ctx.strokeStyle = down ? '#5c4520' : '#ffd9a0';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();
    ctx.save();
    ctx.fillStyle = down ? 'rgba(255, 220, 160, 0.4)' : '#ffe9c4';
    ctx.font = 'bold 9px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(names[i], mx, my - 16);
    ctx.restore();
  }
}

function drawLanterns(ctx, w) {
  const spots = [
    { x: 38, y: 300, on: w.state.lanterns[0] },
    { x: 210, y: 252, on: w.state.lanterns[1] },
    { x: 296, y: 246, on: w.state.lanterns[2] },
  ];
  for (const s of spots) {
    if (s.on) {
      const glow = ctx.createRadialGradient(s.x, s.y, 2, s.x, s.y, 26);
      glow.addColorStop(0, 'rgba(255, 210, 62, 0.55)');
      glow.addColorStop(1, 'rgba(255, 210, 62, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(s.x, s.y, 26, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = s.on ? '#ffd23e' : 'rgba(255, 210, 62, 0.22)';
    ctx.strokeStyle = s.on ? '#fff2b0' : '#8a7420';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(s.x, s.y, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
}

function drawFlippers(ctx, w) {
  for (const side of ['left', 'right']) {
    const f = w.flippers[side];
    const tip = {
      x: f.px + 62 * Math.cos(f.angle),
      y: f.py + 62 * Math.sin(f.angle),
    };
    ctx.save();
    ctx.lineCap = 'round';
    // Bone bat with a red tip.
    ctx.strokeStyle = BONE;
    ctx.lineWidth = 20;
    ctx.beginPath();
    ctx.moveTo(f.px, f.py);
    ctx.lineTo(tip.x, tip.y);
    ctx.stroke();
    ctx.strokeStyle = '#d94f2b';
    ctx.lineWidth = 20;
    ctx.beginPath();
    ctx.moveTo(f.px + (tip.x - f.px) * 0.72, f.py + (tip.y - f.py) * 0.72);
    ctx.lineTo(tip.x, tip.y);
    ctx.stroke();
    ctx.fillStyle = '#3a2b4d';
    ctx.beginPath();
    ctx.arc(f.px, f.py, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawBall(ctx, b) {
  const r = b.r * (b.scale || 1);
  if (b.mode === 'ride') {
    // An offset shadow on the table while the ball rides over the crater.
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.beginPath();
    ctx.ellipse(b.x + 14, b.y + 26, r, r * 0.45, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  const g = ctx.createRadialGradient(b.x - 3, b.y - 4, 1, b.x, b.y, r);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(0.55, '#cfd6e4');
  g.addColorStop(1, '#6d7688');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(b.x, b.y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(20, 16, 32, 0.6)';
  ctx.lineWidth = 1;
  ctx.stroke();
}

function drawPlunger(ctx, w) {
  const s = w.state;
  // The plunger spring and handle in the shooter lane.
  ctx.strokeStyle = '#8a7bb0';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(501, 872);
  ctx.lineTo(501, 858 - s.charge * 26);
  ctx.stroke();
  ctx.fillStyle = '#e8dcc3';
  ctx.beginPath();
  ctx.arc(501, 858 - s.charge * 26, 5, 0, Math.PI * 2);
  ctx.fill();
  // Charge meter on the lane wall.
  if (s.phase === 'serve' && s.charge > 0) {
    const h = 120 * s.charge;
    ctx.fillStyle = '#3a2b4d';
    ctx.fillRect(532, 872 - 130, 6, 130);
    const grad = ctx.createLinearGradient(0, 872, 0, 872 - 130);
    grad.addColorStop(0, '#ffd23e');
    grad.addColorStop(1, '#ff5a1f');
    ctx.fillStyle = grad;
    ctx.fillRect(532, 872 - h, 6, h);
  }
}

function drawHud(ctx, w) {
  const s = w.state;
  // Top bar.
  ctx.fillStyle = 'rgba(10, 6, 18, 0.85)';
  ctx.fillRect(0, 0, VIEW.width, 64);
  ctx.fillStyle = '#8a7bb0';
  ctx.fillRect(0, 64, VIEW.width, 2);
  ctx.fillStyle = '#e8dcc3';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(`BALL ${s.phase === 'gameover' ? '—' : s.ball}/3`, 16, 22);
  ctx.fillText(`HI ${s.hi.toLocaleString('en-US')}`, 16, 44);
  ctx.fillStyle = GOLD;
  ctx.font = 'bold 30px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(s.score.toLocaleString('en-US'), VIEW.width / 2, 32);
  ctx.textAlign = 'right';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillStyle = s.mult > 1 ? '#ffd23e' : '#b9a8d8';
  ctx.fillText(`x${s.mult}`, VIEW.width - 16, 22);
  let sub = '';
  if (s.multiball) sub = 'MULTIBALL';
  else if (!s.saveUsed && s.phase === 'play') sub = 'SAVE READY';
  else if (s.locks === 2) sub = 'ERUPTION READY';
  else if (s.locks === 1) sub = 'LOCK 1/2';
  ctx.fillStyle = s.multiball ? '#ff7b2f' : '#b9a8d8';
  ctx.font = 'bold 12px sans-serif';
  ctx.fillText(sub, VIEW.width - 16, 44);
}

function drawBanner(ctx, w) {
  const s = w.state;
  if (!s.banner || s.bannerT <= 0) return;
  const a = Math.min(1, s.bannerT / 0.4);
  ctx.save();
  ctx.globalAlpha = a;
  ctx.fillStyle = 'rgba(10, 6, 18, 0.8)';
  const tw = ctx.measureText(s.banner).width;
  ctx.font = 'bold 26px sans-serif';
  const wdt = ctx.measureText(s.banner).width + 48;
  roundRect(ctx, VIEW.width / 2 - wdt / 2, 380, wdt, 52, 10);
  ctx.fill();
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = GOLD;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(s.banner, VIEW.width / 2, 407);
  ctx.restore();
}

function drawTitle(ctx, w) {
  ctx.fillStyle = 'rgba(10, 6, 18, 0.72)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = GOLD;
  ctx.font = 'bold 54px sans-serif';
  ctx.fillText('GARUDA', VIEW.width / 2, 300);
  ctx.fillText('PINBALL', VIEW.width / 2, 356);
  ctx.fillStyle = LAVA;
  ctx.font = 'bold 17px sans-serif';
  ctx.fillText('A VOLCANO-ISLAND TABLE', VIEW.width / 2, 396);
  ctx.fillStyle = '#e8dcc3';
  ctx.font = '15px sans-serif';
  ctx.fillText('Lock three balls in the crater', VIEW.width / 2, 470);
  ctx.fillText('to wake the Eruption multiball.', VIEW.width / 2, 492);
  ctx.fillText('Light all three lanterns to raise', VIEW.width / 2, 522);
  ctx.fillText('the multiplier to x5.', VIEW.width / 2, 544);
  const blink = 0.55 + 0.45 * Math.sin(w.state.time * 4);
  ctx.globalAlpha = blink;
  ctx.fillStyle = GOLD;
  ctx.font = 'bold 19px sans-serif';
  ctx.fillText('PRESS ENTER TO PLAY', VIEW.width / 2, 640);
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#b9a8d8';
  ctx.font = '13px sans-serif';
  ctx.fillText('Z / ← left flipper      / or → right flipper', VIEW.width / 2, 690);
  ctx.fillText('SPACE hold to charge, release to launch', VIEW.width / 2, 712);
  ctx.fillText('P pause      M mute', VIEW.width / 2, 734);
}

function drawGameOver(ctx, w) {
  ctx.fillStyle = 'rgba(10, 6, 18, 0.78)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = GOLD;
  ctx.font = 'bold 44px sans-serif';
  ctx.fillText('GAME OVER', VIEW.width / 2, 380);
  ctx.fillStyle = '#e8dcc3';
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText(w.state.score.toLocaleString('en-US'), VIEW.width / 2, 440);
  ctx.font = '15px sans-serif';
  ctx.fillStyle = w.state.score >= w.state.hi && w.state.score > 0 ? '#ffd23e' : '#b9a8d8';
  ctx.fillText(
    w.state.score >= w.state.hi && w.state.score > 0
      ? `NEW HIGH SCORE — ${w.state.hi.toLocaleString('en-US')}`
      : `HIGH SCORE ${w.state.hi.toLocaleString('en-US')}`,
    VIEW.width / 2, 478,
  );
  ctx.fillStyle = '#e8dcc3';
  ctx.font = 'bold 17px sans-serif';
  ctx.fillText('PRESS ENTER TO PLAY AGAIN', VIEW.width / 2, 560);
}

export function render(ctx, w) {
  const s = w.state;
  const t = w.table;

  // Playfield.
  const bg = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  bg.addColorStop(0, '#221636');
  bg.addColorStop(1, '#150d24');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  // Golden sun medallion in the open midfield.
  ctx.save();
  ctx.globalAlpha = 0.1;
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(270, 528, 46, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(270, 528, 34, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    ctx.beginPath();
    ctx.moveTo(270 + 50 * Math.cos(a), 528 + 50 * Math.sin(a));
    ctx.lineTo(270 + 60 * Math.cos(a), 528 + 60 * Math.sin(a));
    ctx.stroke();
  }
  ctx.restore();

  lavaCracks(ctx, s.time);
  drawVolcano(ctx, w);

  // Walls and guides.
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#5c4a7d';
  ctx.lineWidth = 4;
  for (const seg of t.segments) {
    if (seg.kind === 'target' || seg.kind === 'sling') continue;
    drawWall(ctx, seg);
  }
  // The orbit rails read as polished brass.
  ctx.strokeStyle = '#8a6d2f';
  ctx.lineWidth = 3;
  for (const seg of t.segments) {
    if (seg.kind) continue;
    const d = Math.hypot(seg.bx - seg.ax, seg.by - seg.ay);
    if (d < 45) drawWall(ctx, seg); // the arc chords
  }

  // Ramp label on the rail.
  ctx.save();
  ctx.translate(452, 372);
  ctx.rotate(0.5);
  ctx.fillStyle = '#c9b8e8';
  ctx.font = 'bold 10px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('VOLCANO RAMP', 0, 0);
  ctx.restore();

  // Posts.
  for (const c of t.circles) {
    if (c.kind !== 'post') continue;
    ctx.fillStyle = '#c9b8e8';
    ctx.beginPath();
    ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#5c4a7d';
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  drawLanterns(ctx, w);
  drawBumpers(ctx, w);
  drawSlings(ctx, w);
  drawTargets(ctx, w);
  drawFlippers(ctx, w);
  drawPlunger(ctx, w);

  for (const b of w.balls) drawBall(ctx, b);

  drawHud(ctx, w);
  drawBanner(ctx, w);

  if (s.phase === 'attract') drawTitle(ctx, w);
  if (s.phase === 'gameover') drawGameOver(ctx, w);
  if (s.paused && s.phase === 'play') {
    ctx.fillStyle = 'rgba(10, 6, 18, 0.6)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.fillStyle = '#e8dcc3';
    ctx.font = 'bold 30px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PAUSED', VIEW.width / 2, 450);
  }
}
