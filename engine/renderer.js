// Broke & Due — 60fps HTML5 Canvas Top-Down Campus Renderer
// Cozy twilight dorm/campus palette with clear visual affordances, pulsing objective beacons, and juicy VFX.

import { WORLD_WIDTH, WORLD_HEIGHT, ZONES, SHORTCUT_LANE, OBSTACLES } from './worldMap.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function renderGameCanvas(ctx, game) {
  const t = game.elapsedSec;
  ctx.save();

  // Screen shake on unblocked ping / impulse hit
  if (game.screenShake > 0.2) {
    const sx = (Math.sin(t * 95) * game.screenShake * 0.55);
    const sy = (Math.cos(t * 82) * game.screenShake * 0.55);
    ctx.translate(sx, sy);
  }

  // 1. Campus Twilight Courtyard Background + Subtle Tile Grid
  const bgGrad = ctx.createRadialGradient(WORLD_WIDTH * 0.5, WORLD_HEIGHT * 0.45, 60, WORLD_WIDTH * 0.5, WORLD_HEIGHT * 0.5, 620);
  bgGrad.addColorStop(0, '#182235');
  bgGrad.addColorStop(1, '#0e1421');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

  ctx.strokeStyle = 'rgba(148, 163, 184, 0.055)';
  ctx.lineWidth = 1;
  for (let gx = 0; gx <= WORLD_WIDTH; gx += 40) {
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, WORLD_HEIGHT);
    ctx.stroke();
  }
  for (let gy = 0; gy <= WORLD_HEIGHT; gy += 40) {
    ctx.beginPath();
    ctx.moveTo(0, gy);
    ctx.lineTo(WORLD_WIDTH, gy);
    ctx.stroke();
  }

  // 2. Paved Campus Walkways connecting all 5 zones cleanly
  ctx.fillStyle = '#1f293c';
  // Horizontal upper & lower boulevards
  roundRect(ctx, 130, 186, 700, 44, 14);
  ctx.fill();
  roundRect(ctx, 130, 330, 700, 44, 14);
  ctx.fill();
  // Vertical east, west & central exam path
  roundRect(ctx, 130, 140, 46, 260, 14);
  ctx.fill();
  roundRect(ctx, 784, 140, 46, 260, 14);
  ctx.fill();
  roundRect(ctx, 456, 132, 48, 240, 14);
  ctx.fill();

  // 3. Quad Express Shortcut Lane (high-speed center zone)
  const sc = SHORTCUT_LANE;
  ctx.save();
  roundRect(ctx, sc.x, sc.y, sc.w, sc.h, 16);
  ctx.fillStyle = game.inShortcut ? 'rgba(251, 191, 36, 0.14)' : 'rgba(251, 191, 36, 0.065)';
  ctx.fill();
  ctx.setLineDash([7, 6]);
  ctx.strokeStyle = game.inShortcut ? 'rgba(251, 191, 36, 0.65)' : 'rgba(251, 191, 36, 0.28)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = 'rgba(253, 224, 71, 0.68)';
  ctx.font = '700 10.5px "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('⚡ QUAD SHORTCUT (+32% SPEED)', sc.x + sc.w / 2, sc.y + sc.h - 9);
  ctx.restore();

  // 4. Five Explorable Campus Zones
  for (const z of ZONES) {
    const isCurrent = game.currentZoneId === z.id;
    const isExamReady = z.id === 'exam' && game.assignmentProgress >= 100;

    ctx.save();
    roundRect(ctx, z.x, z.y, z.w, z.h, 16);
    ctx.fillStyle = z.floor;
    ctx.fill();

    // Pulsing highlight when player is inside OR Exam Hall is ready for submission!
    if (isExamReady) {
      const pulse = 0.55 + Math.sin(t * 7) * 0.35;
      ctx.shadowColor = '#34d399';
      ctx.shadowBlur = 22 * pulse;
      ctx.strokeStyle = '#34d399';
      ctx.lineWidth = 3.2;
    } else if (isCurrent) {
      ctx.shadowColor = z.accent;
      ctx.shadowBlur = 16;
      ctx.strokeStyle = z.accent;
      ctx.lineWidth = 2.6;
    } else {
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.24)';
      ctx.lineWidth = 1.4;
    }
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Zone interior atmospheric furniture props (gives real game personality!)
    drawZoneProps(ctx, z, t);

    // Header pill strip inside zone
    roundRect(ctx, z.x + 10, z.y + 10, z.w - 20, 26, 8);
    ctx.fillStyle = 'rgba(11, 16, 27, 0.72)';
    ctx.fill();

    ctx.fillStyle = z.accent;
    ctx.font = '800 12px "Segoe UI", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(z.name.toUpperCase(), z.x + 19, z.y + 27);

    // Action cue pill at bottom of zone
    const cue = isExamReady
      ? '✓ WALK IN TO SUBMIT!'
      : z.id === 'dorm'
        ? '[E] Nap +34E  ·  [R] Ramen -$2.5'
        : z.id === 'library'
          ? 'AUTO STUDY 2.3×  ·  [SPACE] Shield'
          : z.id === 'canteen'
            ? '[E] Meal Prep -$4 (+38E)'
            : z.id === 'cafe'
              ? '[E] Quick Gig +$16 (-18E)'
              : 'Deliver 100% Assignments';

    roundRect(ctx, z.x + 10, z.y + z.h - 30, z.w - 20, 22, 6);
    ctx.fillStyle = isExamReady ? 'rgba(52, 211, 153, 0.24)' : 'rgba(15, 23, 42, 0.72)';
    ctx.fill();
    ctx.fillStyle = isExamReady ? '#6ee7b7' : '#cbd5e1';
    ctx.font = '700 10.5px Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(cue, z.x + z.w / 2, z.y + z.h - 15);
    ctx.restore();
  }

  // 5. Campus Obstacles (Animated Courtyard Fountain & Planter Hedges)
  for (const ob of OBSTACLES) {
    ctx.save();
    if (ob.kind === 'fountain') {
      roundRect(ctx, ob.x, ob.y, ob.w, ob.h, 14);
      ctx.fillStyle = '#0e3a52';
      ctx.fill();
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2;
      ctx.stroke();
      // Animated water ripple
      const rip = 6 + ((t * 14) % 14);
      ctx.beginPath();
      ctx.arc(ob.x + ob.w / 2, ob.y + ob.h / 2, rip, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(125, 211, 252, ${Math.max(0.1, 1 - rip / 20)})`;
      ctx.lineWidth = 1.6;
      ctx.stroke();
    } else {
      roundRect(ctx, ob.x, ob.y, ob.w, ob.h, 8);
      ctx.fillStyle = '#14382c';
      ctx.fill();
      ctx.strokeStyle = '#10b98166';
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }
    ctx.restore();
  }

  // 6. Click-to-walk breadcrumb indicator
  if (game.player.moveTarget) {
    const mt = game.player.moveTarget;
    ctx.save();
    ctx.setLineDash([5, 5]);
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(game.player.x, game.player.y);
    ctx.lineTo(mt.x, mt.y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.arc(mt.x, mt.y, 6 + Math.sin(t * 8) * 1.5, 0, Math.PI * 2);
    ctx.strokeStyle = '#38bdf8';
    ctx.stroke();
    ctx.restore();
  }

  // 7. Expanding Dorm Noise Waves
  for (const w of game.noiseWaves) {
    const alpha = Math.max(0, 1 - w.radius / w.maxRadius);
    ctx.save();
    ctx.beginPath();
    ctx.arc(w.x, w.y, w.radius, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(244, 114, 182, ${alpha * 0.85})`;
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.restore();
  }

  // 8. Impulse Delivery Baits ($11 Boba/Takeout traps)
  for (const b of game.baits) {
    const pulse = 1 + Math.sin(t * 9) * 0.09;
    ctx.save();
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.radius * pulse, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(251, 191, 36, 0.22)';
    ctx.fill();
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 2.4;
    ctx.stroke();

    ctx.fillStyle = '#fef3c7';
    ctx.font = '800 11px Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`-$${b.cost}`, b.x, b.y + 4);

    ctx.fillStyle = '#fde68a';
    ctx.font = '700 10px "Segoe UI", sans-serif';
    ctx.fillText('IMPULSE BAIT', b.x, b.y - b.radius - 6);
    ctx.restore();
  }

  // 9. Autonomous Steering Chatty Hallway NPCs
  for (const n of game.npcs) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(n.x, n.y, n.radius, 0, Math.PI * 2);
    ctx.fillStyle = '#ea580c';
    ctx.fill();
    ctx.strokeStyle = '#fed7aa';
    ctx.lineWidth = 2;
    ctx.stroke();
    // Speech bubble
    roundRect(ctx, n.x - 42, n.y - 36, 84, 17, 6);
    ctx.fillStyle = 'rgba(255, 247, 237, 0.94)';
    ctx.fill();
    ctx.fillStyle = '#9a3412';
    ctx.font = '700 9.5px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('"hey quick chat!"', n.x, n.y - 24);
    ctx.restore();
  }

  // 10. Homing Red-Dot Notification Pings
  for (const p of game.pings) {
    ctx.save();
    ctx.shadowColor = '#f43f5e';
    ctx.shadowBlur = 14;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
    ctx.fillStyle = '#e11d48';
    ctx.fill();
    ctx.strokeStyle = '#ffe4e6';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.shadowBlur = 0;

    ctx.fillStyle = '#fff';
    ctx.font = '900 12px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('!', p.x, p.y + 4.5);
    ctx.restore();
  }

  // 11. Student Player Character + DND Focus Shield Dome
  const pl = game.player;
  const bob = Math.sin(pl.stepPhase) * 2;
  ctx.save();

  // Focus Shield active dome
  if (pl.shieldTime > 0) {
    const shGrad = ctx.createRadialGradient(pl.x, pl.y, 12, pl.x, pl.y, 40);
    shGrad.addColorStop(0, 'rgba(56, 189, 248, 0.08)');
    shGrad.addColorStop(1, 'rgba(56, 189, 248, 0.38)');
    ctx.beginPath();
    ctx.arc(pl.x, pl.y, 38 + Math.sin(t * 16) * 2, 0, Math.PI * 2);
    ctx.fillStyle = shGrad;
    ctx.fill();
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }

  // Drop shadow
  ctx.beginPath();
  ctx.ellipse(pl.x, pl.y + 13, 13, 5.5, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
  ctx.fill();

  // Backpack
  ctx.fillStyle = '#0284c7';
  roundRect(ctx, pl.x - 12, pl.y - 7 + bob, 24, 15, 6);
  ctx.fill();

  // Body / Head
  ctx.beginPath();
  ctx.arc(pl.x, pl.y - 2 + bob, 12, 0, Math.PI * 2);
  ctx.fillStyle = '#f8fafc';
  ctx.fill();
  ctx.strokeStyle = pl.shieldTime > 0 ? '#38bdf8' : '#0f172a';
  ctx.lineWidth = 2.4;
  ctx.stroke();

  // Eyes oriented toward facing direction
  const ex = Math.cos(pl.facing) * 3.5;
  const ey = Math.sin(pl.facing) * 2.5;
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(pl.x - 3 + ex, pl.y - 3 + ey + bob, 2, 0, Math.PI * 2);
  ctx.arc(pl.x + 3 + ex, pl.y - 3 + ey + bob, 2, 0, Math.PI * 2);
  ctx.fill();

  // Mini Flow badge cleanly BELOW player shadow so floating combat text above player never collides!
  if (game.flowMultiplier > 1.08) {
    roundRect(ctx, pl.x - 30, pl.y + 18, 60, 16, 8);
    ctx.fillStyle = 'rgba(14, 165, 233, 0.92)';
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = '800 10px Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`FLOW ${game.flowMultiplier.toFixed(1)}×`, pl.x, pl.y + 29.5);
  }
  ctx.restore();

  // 12. Particles
  for (const pt of game.particles) {
    const a = Math.max(0, pt.life / pt.maxLife);
    ctx.save();
    ctx.globalAlpha = a;
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 13. Floating Status Text
  for (const fl of game.floaters) {
    const a = Math.max(0, fl.life / fl.maxLife);
    ctx.save();
    ctx.globalAlpha = a;
    ctx.font = '800 13px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#020617';
    ctx.fillText(fl.text, fl.x + 1, fl.y + 1);
    ctx.fillStyle = fl.color;
    ctx.fillText(fl.text, fl.x, fl.y);
    ctx.restore();
  }

  // 14. In-Canvas Assignment Progress Ribbon at Top Center
  ctx.save();
  roundRect(ctx, 290, 524, 380, 26, 9);
  ctx.fillStyle = 'rgba(11, 16, 27, 0.88)';
  ctx.fill();
  ctx.strokeStyle = game.assignmentProgress >= 100 ? '#34d399' : 'rgba(148, 163, 184, 0.3)';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  const barW = Math.round((Math.min(100, game.assignmentProgress) / 100) * 372);
  if (barW > 0) {
    roundRect(ctx, 294, 528, barW, 18, 6);
    ctx.fillStyle = game.assignmentProgress >= 100 ? 'rgba(52, 211, 153, 0.55)' : 'rgba(56, 189, 248, 0.42)';
    ctx.fill();
  }

  ctx.fillStyle = '#f8fafc';
  ctx.font = '800 11px Consolas, monospace';
  ctx.textAlign = 'center';
  const taskText = game.assignmentProgress >= 100
    ? `✓ ${game.currentAssignmentTitle} READY — DELIVER TO EXAM HALL!`
    : `${game.currentAssignmentTitle}: ${Math.round(game.assignmentProgress)}%`;
  ctx.fillText(taskText, 480, 541);
  ctx.restore();

  ctx.restore();
}

function drawZoneProps(ctx, z, t) {
  ctx.save();
  ctx.globalAlpha = 0.72;
  if (z.id === 'dorm') {
    // Cozy dorm bed + desk lamp glow
    roundRect(ctx, z.x + 22, z.y + 52, 54, 68, 8);
    ctx.fillStyle = '#3730a3';
    ctx.fill();
    roundRect(ctx, z.x + 28, z.y + 58, 42, 16, 4);
    ctx.fillStyle = '#c7d2fe';
    ctx.fill();
    // Study desk + warm glow
    roundRect(ctx, z.x + 132, z.y + 54, 68, 34, 6);
    ctx.fillStyle = '#475569';
    ctx.fill();
    const lg = ctx.createRadialGradient(z.x + 186, z.y + 66, 2, z.x + 186, z.y + 66, 28);
    lg.addColorStop(0, 'rgba(253, 224, 71, 0.55)');
    lg.addColorStop(1, 'rgba(253, 224, 71, 0)');
    ctx.fillStyle = lg;
    ctx.beginPath();
    ctx.arc(z.x + 186, z.y + 66, 28, 0, Math.PI * 2);
    ctx.fill();
  } else if (z.id === 'library') {
    // Oak bookshelves + glowing study tables
    for (let i = 0; i < 3; i++) {
      roundRect(ctx, z.x + 20 + i * 64, z.y + 48, 52, 16, 4);
      ctx.fillStyle = '#334155';
      ctx.fill();
    }
    roundRect(ctx, z.x + 42, z.y + 84, 140, 44, 8);
    ctx.fillStyle = '#1e3a5f';
    ctx.fill();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.4)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  } else if (z.id === 'canteen') {
    // Serving counter + stools
    roundRect(ctx, z.x + 24, z.y + 50, 184, 24, 6);
    ctx.fillStyle = '#78350f';
    ctx.fill();
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.arc(z.x + 48 + i * 44, z.y + 94, 10, 0, Math.PI * 2);
      ctx.fillStyle = '#b45309';
      ctx.fill();
    }
  } else if (z.id === 'cafe') {
    // Espresso counter + neon laptop booths
    roundRect(ctx, z.x + 24, z.y + 50, 184, 24, 6);
    ctx.fillStyle = '#701a75';
    ctx.fill();
    for (let i = 0; i < 3; i++) {
      roundRect(ctx, z.x + 36 + i * 58, z.y + 88, 36, 20, 5);
      ctx.fillStyle = '#4a1d4f';
      ctx.fill();
    }
  } else if (z.id === 'exam') {
    // Drop-off arch pillars
    roundRect(ctx, z.x + 30, z.y + 48, 164, 22, 6);
    ctx.fillStyle = '#065f46';
    ctx.fill();
    const glow = 0.4 + Math.sin(t * 4) * 0.2;
    ctx.fillStyle = `rgba(52, 211, 153, ${glow})`;
    ctx.fillRect(z.x + 48, z.y + 56, 128, 6);
  }
  ctx.restore();
}
