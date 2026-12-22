import test from 'node:test';
import assert from 'node:assert/strict';
import { ZONES, getZoneById, getZoneCenter, getZoneAt, resolveObstacleCollision } from '../engine/worldMap.js';
import { AdaptiveAIDirector } from '../engine/aiDirector.js';
import { BrokeAndDueGame, getDailySeedNumber } from '../engine/gameEngine.js';

test('1. Campus world exposes 5 distinct explorable zones and prevents walking through central fountain', () => {
  assert.equal(ZONES.length, 5);
  const lib = getZoneById('library');
  const libC = getZoneCenter(lib);
  assert.equal(getZoneAt(libC.x, libC.y).id, 'library');

  // Fountain is at x:452..508, y:256..304 — pushing right into center should resolve outside
  const pushed = resolveObstacleCollision(462, 275, 14);
  assert.ok(pushed.x !== 462 || pushed.y !== 275, 'Collision resolver must displace player out of fountain');
});

test('2. Adaptive UCB1 AI Director updates Q-values online when player counters vs fails', () => {
  const ai = new AdaptiveAIDirector(() => 0.5);
  const mockState = {
    currentZoneId: 'library',
    energy: 80,
    sanity: 80,
    wallet: 40,
    flowMultiplier: 1.8,
    assignmentProgress: 45,
    elapsedSec: 12,
  };
  const d1 = ai.chooseNextAction(mockState);
  assert.ok(d1.armId);
  assert.ok(d1.topArms.length === 3);

  const beforeQ = ai.arms.PING_SWARM.qValue;
  ai.recordOutcome('PING_SWARM', 0.05, 'Blocked by shield');
  ai.recordOutcome('PING_SWARM', 0.05, 'Blocked by shield');
  assert.ok(ai.arms.PING_SWARM.qValue < beforeQ, 'Repeated shield blocks must reduce PING_SWARM Q-value');

  const beforeBaitQ = ai.arms.FLASH_BAIT.qValue;
  ai.recordOutcome('FLASH_BAIT', 0.95, 'Player fell for bait');
  assert.ok(ai.arms.FLASH_BAIT.qValue > beforeBaitQ, 'Successful impulse trap must raise FLASH_BAIT Q-value');
});

test('3. Studying in Quiet Library builds Flow multiplier & assignment progress, and Exam Hall submits cleanly', () => {
  const game = new BrokeAndDueGame('chaos', 20261222);
  const libC = getZoneCenter(getZoneById('library'));
  game.player.x = libC.x;
  game.player.y = libC.y;

  for (let i = 0; i < 200; i++) game.step(0.05); // 10 seconds of deep work
  assert.ok(game.assignmentProgress >= 95, `Expected near-complete assignment in Library, got ${game.assignmentProgress}`);
  assert.ok(game.flowMultiplier > 1.2, 'Flow multiplier should ramp in Library');

  // Force 100% and step into Exam Hall
  game.assignmentProgress = 100;
  const examC = getZoneCenter(getZoneById('exam'));
  game.player.x = examC.x;
  game.player.y = examC.y;
  game.step(0.05);
  assert.equal(game.assignmentsDone, 1);
  assert.ok(game.score >= 400);
});

test('4. Focus Shield (SPACE) turns incoming AI Notification Pings into Flow & assignment progress', () => {
  const game = new BrokeAndDueGame('survival', 12345);
  assert.equal(game.activateFocusShield(), true);
  game.pings.push({ x: game.player.x + 8, y: game.player.y, speed: 120, radius: 13, label: 'DM Ping', life: 5 });

  const prevProg = game.assignmentProgress;
  game.step(0.05);
  assert.equal(game.pings.length, 0, 'Ping should be deflected and consumed');
  assert.equal(game.ai.profile.shieldBlocks, 1);
  assert.ok(game.assignmentProgress > prevProg, 'Deflected ping should grant Flow progress');
});

test('5. Real-life budget loop: Budget Canteen ($4) & Freelance Cafe (+$16) update wallet & energy cleanly', () => {
  const game = new BrokeAndDueGame('survival', 555);
  game.energy = 45;
  const canteenC = getZoneCenter(getZoneById('canteen'));
  game.player.x = canteenC.x;
  game.player.y = canteenC.y;
  game.currentZoneId = 'canteen';

  const meal = game.triggerZoneAction();
  assert.equal(meal.ok, true);
  assert.equal(game.wallet, 38);
  assert.equal(game.energy, 83);

  game.player.actionCooldown = 0;
  const cafeC = getZoneCenter(getZoneById('cafe'));
  game.player.x = cafeC.x;
  game.player.y = cafeC.y;
  game.currentZoneId = 'cafe';

  const gig = game.triggerZoneAction();
  assert.equal(gig.ok, true);
  assert.equal(game.wallet, 54);
  assert.equal(game.energy, 65);
});

test('6. Impulse Delivery Bait drains $11 and trains AI Director when touched', () => {
  const game = new BrokeAndDueGame('survival', 999);
  game.baits.push({ x: game.player.x + 4, y: game.player.y, radius: 22, cost: 11, label: '$11 Boba', life: 5 });
  game.step(0.05);
  assert.equal(game.wallet, 31);
  assert.equal(game.ai.profile.baitsTaken, 1);
});

test('7. Daily Seed Challenge produces deterministic identical AI sequences for the same date', () => {
  const seed = getDailySeedNumber(new Date('2026-12-22T06:30:00Z'));
  assert.equal(seed, 20261222);
  const g1 = new BrokeAndDueGame('daily', seed);
  const g2 = new BrokeAndDueGame('daily', seed);
  for (let i = 0; i < 120; i++) {
    g1.step(0.05);
    g2.step(0.05);
  }
  assert.equal(g1.ai.lastDecision.armId, g2.ai.lastDecision.armId);
  assert.equal(g1.score, g2.score);
});

test('8. Behavioral Coping Debrief generates accurate archetype & actionable insights', () => {
  const game = new BrokeAndDueGame('survival', 777);
  game.ai.profile.shieldBlocks = 6;
  game.ai.profile.pingHits = 1;
  game.ai.profile.budgetMeals = 2;
  const debrief = game.ai.generateCopingDebrief(game);
  assert.equal(debrief.archetype, 'Deep-Work Shield Strategist');
  assert.equal(debrief.shieldRate, 86);
  assert.ok(debrief.insights.length >= 3);
});
