// Broke & Due — Core 60fps Campus Survival Simulation Engine
// Pure deterministic ES module (runs identically in browser & Node.js unit tests).

import {
  WORLD_WIDTH,
  WORLD_HEIGHT,
  ZONES,
  getZoneById,
  getZoneAt,
  getZoneCenter,
  isInShortcut,
  resolveObstacleCollision,
} from './worldMap.js';
import { AdaptiveAIDirector } from './aiDirector.js';

export const GAME_MODES = {
  survival: {
    id: 'survival',
    name: 'Finals Week Survival',
    tagline: 'Survive 4 assignments on $42 before the week runs out.',
    startWallet: 42,
    targetAssignments: 4,
    dayDurationSec: 42,
    totalDays: 5,
    aiIntervalSec: 6.2,
  },
  daily: {
    id: 'daily',
    name: 'Daily Seed Challenge',
    tagline: 'Same seeded chaos for everyone today—chase the high score.',
    startWallet: 40,
    targetAssignments: 4,
    dayDurationSec: 40,
    totalDays: 5,
    aiIntervalSec: 5.8,
  },
  chaos: {
    id: 'chaos',
    name: '90s Exam-Eve Crunch',
    tagline: 'One frantic night, $24 wallet, 2 assignments, 2× AI tempo.',
    startWallet: 24,
    targetAssignments: 2,
    dayDurationSec: 45,
    totalDays: 2,
    aiIntervalSec: 4.1,
  },
};

const ASSIGNMENT_TITLES = [
  'CS Algorithms Problem Set',
  'Operating Systems Lab Report',
  'Group Capstone Slide Deck',
  'Final Portfolio & Live Demo',
];

const PING_LABELS = [
  '20+ unread in Group Chat',
  'Short-video doomscroll',
  'Flash Sale: 40% OFF!',
  '"u up?" DM notification',
  'Campus Meme Thread',
];

const BILL_EVENTS = [
  { label: 'Broken USB-C Charger', cost: 7 },
  { label: 'Lab Printing & Binding Fee', cost: 4 },
  { label: 'Dorm Laundry Card Reload', cost: 5 },
  { label: 'Emergency Bus Fare', cost: 4 },
];

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function getDailySeedNumber(date = new Date()) {
  const str = date.toISOString().slice(0, 10).replace(/-/g, '');
  return parseInt(str, 10) || 20261222;
}

export class BrokeAndDueGame {
  constructor(modeId = 'survival', seed = null) {
    this.mode = GAME_MODES[modeId] || GAME_MODES.survival;
    this.seed = seed ?? (modeId === 'daily' ? getDailySeedNumber() : Math.floor(Math.random() * 999999));
    this.rng = mulberry32(this.seed);
    this.ai = new AdaptiveAIDirector(this.rng);
    this.reset();
  }

  reset() {
    this.rng = mulberry32(this.seed);
    this.ai = new AdaptiveAIDirector(this.rng);

    const dormCenter = getZoneCenter(getZoneById('dorm'));
    this.player = {
      x: dormCenter.x,
      y: dormCenter.y + 18,
      vx: 0,
      vy: 0,
      radius: 14,
      facing: 0,
      moveTarget: null, // optional mouse click-to-walk target
      shieldTime: 0,
      shieldCooldown: 0,
      slowTime: 0,
      actionCooldown: 0,
      stepPhase: 0,
    };

    this.status = 'playing'; // 'playing' | 'won' | 'lost'
    this.lossReason = '';
    this.elapsedSec = 0;
    this.day = 1;
    this.dayTimeLeft = this.mode.dayDurationSec;

    this.wallet = this.mode.startWallet;
    this.energy = 88;
    this.sanity = 86;
    this.flowMultiplier = 1.0;
    this.peakFlow = 1.0;

    this.assignmentsDone = 0;
    this.assignmentProgress = 0;
    this.currentAssignmentTitle = ASSIGNMENT_TITLES[0];
    this.score = 0;

    this.currentZoneId = 'dorm';
    this.inShortcut = false;

    this.pings = []; // homing notification drones
    this.baits = []; // impulse purchase traps on map
    this.npcs = []; // autonomous steering hallway chatter NPCs
    this.noiseWaves = []; // expanding acoustic hazards
    this.particles = [];
    this.floaters = [];
    this.toasts = [];
    this.audioEvents = [];
    this.screenShake = 0;

    this.aiTimer = 3.2; // first AI decision lands quickly so judges immediately see AI adaptation!
    this.activeKeys = new Set();
  }

  emitAudio(type) {
    this.audioEvents.push(type);
  }

  consumeAudioEvents() {
    const out = this.audioEvents.slice();
    this.audioEvents.length = 0;
    return out;
  }

  addFloater(x, y, text, color = '#f8fafc') {
    const safeY = y < 120 ? Math.max(96, y) : y;
    this.floaters.push({ x, y: safeY, text, color, life: 1.35, maxLife: 1.35 });
  }

  addBurst(x, y, color, count = 10) {
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + this.rng() * 0.4;
      const spd = 45 + this.rng() * 115;
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        color,
        size: 2.5 + this.rng() * 3,
        life: 0.45 + this.rng() * 0.3,
        maxLife: 0.75,
      });
    }
  }

  pushToast(text, tone = 'info') {
    this.toasts.unshift({ text, tone, life: 3.6 });
    if (this.toasts.length > 4) this.toasts.pop();
  }

  setMoveTarget(x, y) {
    if (this.status !== 'playing') return;
    // Check if user clicked directly on a flying Ping to swat it!
    for (let i = this.pings.length - 1; i >= 0; i--) {
      const p = this.pings[i];
      if (Math.hypot(p.x - x, p.y - y) <= p.radius + 18) {
        this.pings.splice(i, 1);
        this.score += 35;
        this.ai.profile.shieldBlocks += 1;
        this.ai.recordOutcome('PING_SWARM', 0.15, 'Swatted manually');
        this.addBurst(p.x, p.y, '#38bdf8', 9);
        this.addFloater(p.x, p.y - 8, 'SWATTED +35', '#38bdf8');
        this.emitAudio('shield');
        return;
      }
    }
    this.player.moveTarget = { x, y };
  }

  activateFocusShield() {
    if (this.status !== 'playing') return false;
    if (this.player.shieldCooldown > 0 || this.player.shieldTime > 0) return false;
    this.player.shieldTime = 2.8;
    this.player.shieldCooldown = 5.5;
    this.addBurst(this.player.x, this.player.y, '#38bdf8', 14);
    this.addFloater(this.player.x, this.player.y - 26, 'DND FOCUS SHIELD!', '#38bdf8');
    this.emitAudio('shield');
    return true;
  }

  swatNearestPing() {
    if (this.status !== 'playing' || !this.pings.length) return false;
    let bestIdx = -1;
    let bestDist = 135;
    for (let i = 0; i < this.pings.length; i++) {
      const d = Math.hypot(this.pings[i].x - this.player.x, this.pings[i].y - this.player.y);
      if (d < bestDist) {
        bestDist = d;
        bestIdx = i;
      }
    }
    if (bestIdx >= 0) {
      const p = this.pings.splice(bestIdx, 1)[0];
      this.score += 40;
      this.ai.profile.shieldBlocks += 1;
      this.ai.recordOutcome('PING_SWARM', 0.12, 'Dismissed with F');
      this.addBurst(p.x, p.y, '#38bdf8', 10);
      this.addFloater(p.x, p.y - 10, 'MUTED +40', '#38bdf8');
      this.emitAudio('shield');
      return true;
    }
    return false;
  }

  // Context-sensitive real-life coping action inside each campus zone (Key E or Action Button)
  triggerZoneAction(alt = false) {
    if (this.status !== 'playing') return { ok: false, msg: 'Run ended' };
    if (this.player.actionCooldown > 0) return { ok: false, msg: 'Cooling down…' };

    const z = this.currentZoneId;
    if (!z) return { ok: false, msg: 'Walk into a campus zone first.' };

    if (z === 'dorm') {
      if (alt) {
        if (this.wallet < 2.5) {
          this.pushToast('Not enough cash for $2.50 ramen—hit Bounty Cafe!', 'warn');
          return { ok: false, msg: 'Not enough cash' };
        }
        this.wallet = Number((this.wallet - 2.5).toFixed(2));
        this.energy = Math.min(100, this.energy + 24);
        this.sanity = Math.min(100, this.sanity + 6);
        this.player.actionCooldown = 1.4;
        this.ai.profile.budgetMeals += 1;
        this.addFloater(this.player.x, this.player.y - 20, 'RAMEN -$2.50 +24E', '#fbbf24');
        this.emitAudio('good');
        return { ok: true, msg: 'Cooked $2.50 dorm ramen.' };
      }
      // Power Nap (costs 4.5s off day clock, huge energy + sanity recovery)
      this.energy = Math.min(100, this.energy + 34);
      this.sanity = Math.min(100, this.sanity + 18);
      this.dayTimeLeft = Math.max(1, this.dayTimeLeft - 4.5);
      this.player.actionCooldown = 1.8;
      this.ai.profile.napsTaken += 1;
      this.addBurst(this.player.x, this.player.y, '#818cf8', 12);
      this.addFloater(this.player.x, this.player.y - 22, 'POWER NAP +34E +18S', '#a5b4fc');
      this.emitAudio('good');
      return { ok: true, msg: 'Took a restorative 20-min power nap.' };
    }

    if (z === 'canteen') {
      if (this.wallet < 4) {
        this.pushToast('Need $4 for budget meal prep—run a quick Cafe gig!', 'warn');
        return { ok: false, msg: 'Need $4' };
      }
      this.wallet = Number((this.wallet - 4).toFixed(2));
      this.energy = Math.min(100, this.energy + 38);
      this.sanity = Math.min(100, this.sanity + 14);
      this.score += 65;
      this.player.actionCooldown = 1.6;
      this.ai.profile.budgetMeals += 1;
      this.addBurst(this.player.x, this.player.y, '#fbbf24', 12);
      this.addFloater(this.player.x, this.player.y - 22, 'MEAL PREP -$4 +38E', '#fbbf24');
      this.emitAudio('good');
      return { ok: true, msg: 'Prepped a healthy $4 budget meal.' };
    }

    if (z === 'cafe') {
      if (this.energy < 16) {
        this.pushToast('Too exhausted to code a gig—take a Dorm Power Nap first!', 'warn');
        return { ok: false, msg: 'Too tired' };
      }
      this.wallet = Number((this.wallet + 16).toFixed(2));
      this.energy = Math.max(4, this.energy - 18);
      this.sanity = Math.max(6, this.sanity - 5);
      this.dayTimeLeft = Math.max(1, this.dayTimeLeft - 4.0);
      this.score += 110;
      this.player.actionCooldown = 2.0;
      this.ai.profile.freelanceGigs += 1;
      this.addBurst(this.player.x, this.player.y, '#f472b6', 14);
      this.addFloater(this.player.x, this.player.y - 22, 'FREELANCE +$16!', '#34d399');
      this.emitAudio('coin');
      return { ok: true, msg: 'Shipped a freelance bug fix for +$16!' };
    }

    if (z === 'exam') {
      return this.trySubmitAssignment();
    }

    if (z === 'library') {
      // Pressing E in Library triggers a Focus Burst / Shield!
      const ok = this.activateFocusShield();
      return { ok, msg: ok ? 'Activated Library DND Focus Shield!' : 'Shield recharging…' };
    }

    return { ok: false, msg: 'No zone action here.' };
  }

  trySubmitAssignment() {
    if (this.assignmentProgress < 100) {
      this.pushToast(`Assignment is ${Math.round(this.assignmentProgress)}% done—finish studying at the Library!`, 'info');
      return { ok: false, msg: 'Not 100% yet' };
    }
    this.assignmentsDone += 1;
    this.assignmentProgress = 0;
    const bonus = Math.round(350 + this.flowMultiplier * 90 + this.wallet * 4);
    this.score += bonus;
    this.sanity = Math.min(100, this.sanity + 20);
    this.energy = Math.min(100, this.energy + 12);
    this.player.actionCooldown = 1.0;

    this.addBurst(this.player.x, this.player.y, '#34d399', 22);
    this.addFloater(this.player.x, this.player.y - 26, `SUBMITTED! +${bonus}`, '#34d399');
    this.emitAudio('submit');

    if (this.assignmentsDone >= this.mode.targetAssignments) {
      this.status = 'won';
      this.score += Math.round(this.wallet * 15 + this.sanity * 5 + this.energy * 4);
      this.pushToast(`YOU SURVIVED FINALS WEEK WITH $${this.wallet.toFixed(2)} LEFT!`, 'win');
      return { ok: true, msg: 'All assignments submitted! You won!' };
    }

    this.currentAssignmentTitle = ASSIGNMENT_TITLES[this.assignmentsDone % ASSIGNMENT_TITLES.length];
    this.pushToast(`Submitted! Next up: ${this.currentAssignmentTitle}`, 'win');
    return { ok: true, msg: 'Assignment submitted!' };
  }

  executeAiDecision(decision) {
    const id = decision.armId;
    if (id === 'PING_SWARM') {
      const count = this.mode.id === 'chaos' ? 4 : 3;
      for (let i = 0; i < count; i++) {
        const edge = Math.floor(this.rng() * 4);
        const px = edge === 0 ? 18 : edge === 1 ? WORLD_WIDTH - 18 : 120 + this.rng() * (WORLD_WIDTH - 240);
        const py = edge === 2 ? 18 : edge === 3 ? WORLD_HEIGHT - 18 : 80 + this.rng() * (WORLD_HEIGHT - 160);
        this.pings.push({
          x: px,
          y: py,
          speed: 96 + this.day * 8 + this.rng() * 24,
          radius: 13,
          label: PING_LABELS[Math.floor(this.rng() * PING_LABELS.length)],
          life: 11,
        });
      }
      this.pushToast(`AI Director: Notification Swarm incoming! Hit SPACE for Focus Shield!`, 'warn');
      this.emitAudio('alert');
      return;
    }

    if (id === 'FLASH_BAIT') {
      // Spawn tempting $11 delivery deal near player's forward path
      const bx = Math.max(120, Math.min(WORLD_WIDTH - 120, this.player.x + (this.rng() - 0.5) * 260));
      const by = Math.max(110, Math.min(WORLD_HEIGHT - 110, this.player.y + (this.rng() - 0.5) * 190));
      this.baits.push({
        x: bx,
        y: by,
        radius: 22,
        cost: 11,
        label: '$11 Late-Night Boba + Fries',
        life: 10.5,
      });
      this.pushToast(`AI Bait: "$11 Flash Delivery" dropped on campus—dodge it to save cash!`, 'warn');
      this.emitAudio('alert');
      return;
    }

    if (id === 'ROOMMATE_NOISE') {
      const dormC = getZoneCenter(getZoneById('dorm'));
      this.noiseWaves.push({
        x: dormC.x + 20,
        y: dormC.y + 10,
        radius: 18,
        maxRadius: 230,
        speed: 95,
        hitPlayer: false,
      });
      this.pushToast(`AI Chaos: Roommate blasting music near Dorm 402!`, 'warn');
      this.emitAudio('alert');
      return;
    }

    if (id === 'HALLWAY_CHATTER') {
      // Spawn autonomous steering NPC near center Quad
      if (this.npcs.length < 2) {
        this.npcs.push({
          x: 370 + this.rng() * 220,
          y: 230 + this.rng() * 90,
          vx: 0,
          vy: 0,
          radius: 15,
          speed: 74 + this.day * 5,
          life: 14,
          label: 'Chatty Classmate',
        });
        this.pushToast(`AI NPC: Chatty Classmate patrolling the Quad—steer around!`, 'info');
      }
      return;
    }

    if (id === 'GROUP_FREELOADER') {
      if (this.flowMultiplier >= 1.5 || this.player.shieldTime > 0) {
        this.ai.recordOutcome('GROUP_FREELOADER', 0.1, 'Blocked by high Flow');
        this.addFloater(this.player.x, this.player.y - 24, 'FLOW RESISTED FLAKE!', '#38bdf8');
        this.pushToast(`Groupmate flaked—but your ${this.flowMultiplier.toFixed(1)}× Flow absorbed the hit!`, 'info');
      } else {
        this.assignmentProgress = Math.max(0, this.assignmentProgress - 14);
        this.sanity = Math.max(0, this.sanity - 8);
        this.ai.recordOutcome('GROUP_FREELOADER', 0.88, 'Drained 14% progress');
        this.addFloater(this.player.x, this.player.y - 24, 'TEAMMATE FLAKED -14%', '#f87171');
        this.pushToast(`Teammate ghosted on the group deck (-14% progress)! Build Flow >= 1.5× to resist!`, 'warn');
        this.emitAudio('hit');
      }
      return;
    }

    if (id === 'SURPRISE_BILL') {
      const ev = BILL_EVENTS[Math.floor(this.rng() * BILL_EVENTS.length)];
      this.wallet = Number((this.wallet - ev.cost).toFixed(2));
      this.ai.recordOutcome('SURPRISE_BILL', this.wallet < 12 ? 0.9 : 0.45, `-$${ev.cost} ${ev.label}`);
      this.addFloater(this.player.x, this.player.y - 24, `${ev.label} -$${ev.cost}`, '#fb7185');
      this.pushToast(`Surprise Expense: ${ev.label} (-$${ev.cost}). Keep a buffer via Bounty Cafe!`, 'warn');
      this.emitAudio('hit');
    }
  }

  injectCustomLlmEvent(eventObj) {
    if (!eventObj || this.status !== 'playing') return;
    const cost = Math.max(-10, Math.min(10, Number(eventObj.walletDelta) || 0));
    const energyD = Math.max(-18, Math.min(20, Number(eventObj.energyDelta) || 0));
    const sanityD = Math.max(-16, Math.min(20, Number(eventObj.sanityDelta) || 0));
    this.wallet = Number(Math.max(0, this.wallet + cost).toFixed(2));
    this.energy = Math.max(0, Math.min(100, this.energy + energyD));
    this.sanity = Math.max(0, Math.min(100, this.sanity + sanityD));
    this.pushToast(`Live LLM Event: ${eventObj.headline || 'Campus Twist'}`, 'info');
    this.addFloater(this.player.x, this.player.y - 28, eventObj.headline?.slice(0, 26) || 'LLM EVENT', '#c084fc');
  }

  step(rawDt) {
    if (this.status !== 'playing') return;
    const dt = Math.min(0.05, Math.max(0.001, rawDt));
    this.elapsedSec += dt;

    // Cooldowns
    if (this.player.shieldTime > 0) this.player.shieldTime = Math.max(0, this.player.shieldTime - dt);
    if (this.player.shieldCooldown > 0) this.player.shieldCooldown = Math.max(0, this.player.shieldCooldown - dt);
    if (this.player.slowTime > 0) this.player.slowTime = Math.max(0, this.player.slowTime - dt);
    if (this.player.actionCooldown > 0) this.player.actionCooldown = Math.max(0, this.player.actionCooldown - dt);
    if (this.screenShake > 0) this.screenShake = Math.max(0, this.screenShake - dt * 28);

    // 1. Player Movement (WASD / Arrows override click-to-move)
    let ix = 0;
    let iy = 0;
    if (this.activeKeys.has('KeyW') || this.activeKeys.has('ArrowUp')) iy -= 1;
    if (this.activeKeys.has('KeyS') || this.activeKeys.has('ArrowDown')) iy += 1;
    if (this.activeKeys.has('KeyA') || this.activeKeys.has('ArrowLeft')) ix -= 1;
    if (this.activeKeys.has('KeyD') || this.activeKeys.has('ArrowRight')) ix += 1;

    if (ix !== 0 || iy !== 0) {
      this.player.moveTarget = null;
      const len = Math.hypot(ix, iy);
      ix /= len;
      iy /= len;
    } else if (this.player.moveTarget) {
      const dx = this.player.moveTarget.x - this.player.x;
      const dy = this.player.moveTarget.y - this.player.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 8) {
        ix = dx / dist;
        iy = dy / dist;
      } else {
        this.player.moveTarget = null;
      }
    }

    this.inShortcut = isInShortcut(this.player.x, this.player.y);
    const fatigueFactor = this.energy < 20 ? 0.68 : 1.0;
    const slowFactor = this.player.slowTime > 0 ? 0.55 : 1.0;
    const shortcutBoost = this.inShortcut ? 1.32 : 1.0;
    const speed = 225 * fatigueFactor * slowFactor * shortcutBoost;

    this.player.vx = ix * speed;
    this.player.vy = iy * speed;
    if (Math.hypot(ix, iy) > 0.1) {
      this.player.facing = Math.atan2(iy, ix);
      this.player.stepPhase += dt * 11;
    }

    const nextPos = resolveObstacleCollision(
      this.player.x + this.player.vx * dt,
      this.player.y + this.player.vy * dt,
      this.player.radius
    );
    this.player.x = nextPos.x;
    this.player.y = nextPos.y;

    const zone = getZoneAt(this.player.x, this.player.y);
    this.currentZoneId = zone ? zone.id : null;

    // 2. Passive Study Progress & Energy/Sanity Physics
    const energyEfficiency = this.energy < 20 ? 0.45 : this.energy < 40 ? 0.78 : 1.0;
    if (this.currentZoneId === 'library') {
      // Deep work zone!
      const baseRate = this.mode.id === 'chaos' ? 14.5 : 10.8;
      this.assignmentProgress = Math.min(100, this.assignmentProgress + baseRate * this.flowMultiplier * energyEfficiency * dt);
      this.flowMultiplier = Math.min(2.6, this.flowMultiplier + 0.08 * dt);
      this.peakFlow = Math.max(this.peakFlow, this.flowMultiplier);
      this.energy = Math.max(0, this.energy - 3.6 * dt);
      this.sanity = Math.max(0, this.sanity - 1.1 * dt);
      this.score += Math.round(12 * this.flowMultiplier * dt);
    } else if (this.currentZoneId === 'dorm') {
      // Gentle dorm studying & sanity recovery
      this.assignmentProgress = Math.min(100, this.assignmentProgress + 3.4 * energyEfficiency * dt);
      this.energy = Math.max(0, this.energy - 1.1 * dt);
      this.sanity = Math.min(100, this.sanity + 2.2 * dt);
      this.flowMultiplier = Math.max(1.0, this.flowMultiplier - 0.12 * dt);
    } else if (this.currentZoneId === 'exam' && this.assignmentProgress >= 100) {
      // Auto-submit the moment you step into Exam Hall with 100% done!
      this.trySubmitAssignment();
    } else {
      this.energy = Math.max(0, this.energy - 1.9 * dt);
      this.flowMultiplier = Math.max(1.0, this.flowMultiplier - 0.15 * dt);
    }

    // 3. Day Clock Progression
    this.dayTimeLeft -= dt;
    if (this.dayTimeLeft <= 0) {
      this.day += 1;
      if (this.day > this.mode.totalDays) {
        this.status = 'lost';
        this.lossReason = `Finals week ended with ${this.assignmentsDone}/${this.mode.targetAssignments} assignments submitted.`;
        this.emitAudio('lose');
        return;
      }
      // Daily fixed student living expense ($3 basic transit/water)
      this.dayTimeLeft = this.mode.dayDurationSec;
      this.wallet = Number((this.wallet - 3).toFixed(2));
      this.pushToast(`Day ${this.day} begins! Daily living cost -$3.00`, 'info');
      this.addFloater(this.player.x, this.player.y - 26, `DAY ${this.day} (-$3)`, '#fbbf24');
    }

    // 4. Adaptive AI Director Tick
    this.ai.observeStep(this, dt);
    this.aiTimer -= dt;
    if (this.aiTimer <= 0) {
      const decision = this.ai.chooseNextAction(this);
      this.executeAiDecision(decision);
      this.aiTimer = Math.max(3.4, this.mode.aiIntervalSec - (this.day - 1) * 0.35);
    }

    // 5. Update Homing Notification Pings
    for (let i = this.pings.length - 1; i >= 0; i--) {
      const p = this.pings[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.pings.splice(i, 1);
        continue;
      }
      const dx = this.player.x - p.x;
      const dy = this.player.y - p.y;
      const dist = Math.hypot(dx, dy) || 1;
      p.x += (dx / dist) * p.speed * dt;
      p.y += (dy / dist) * p.speed * dt;

      const hitRadius = this.player.shieldTime > 0 ? this.player.radius + 26 : this.player.radius + p.radius;
      if (dist <= hitRadius) {
        this.pings.splice(i, 1);
        if (this.player.shieldTime > 0) {
          // SHIELD DEFLECT -> Turns distraction into Flow boost!
          this.ai.profile.shieldBlocks += 1;
          this.ai.recordOutcome('PING_SWARM', 0.05, 'Deflected by DND Shield');
          this.flowMultiplier = Math.min(2.6, this.flowMultiplier + 0.25);
          this.peakFlow = Math.max(this.peakFlow, this.flowMultiplier);
          this.assignmentProgress = Math.min(100, this.assignmentProgress + 4.5);
          this.score += 75;
          this.addBurst(p.x, p.y, '#38bdf8', 12);
          this.addFloater(p.x, p.y - 12, 'BLOCKED! +4.5% FLOW', '#38bdf8');
          this.emitAudio('shield');
        } else {
          // Unblocked doomscroll hit!
          this.ai.profile.pingHits += 1;
          this.ai.recordOutcome('PING_SWARM', 0.92, 'Broke player Flow');
          this.flowMultiplier = 1.0;
          this.sanity = Math.max(0, this.sanity - 11);
          this.energy = Math.max(0, this.energy - 5);
          this.screenShake = 8;
          this.addBurst(p.x, p.y, '#fb7185', 12);
          this.addFloater(this.player.x, this.player.y - 18, 'DOOMSCROLL -11S', '#fb7185');
          this.emitAudio('hit');
        }
      }
    }

    // 6. Update Impulse Delivery Baits
    for (let i = this.baits.length - 1; i >= 0; i--) {
      const b = this.baits[i];
      b.life -= dt;
      if (b.life <= 0) {
        this.baits.splice(i, 1);
        this.ai.profile.baitsDodged += 1;
        this.ai.recordOutcome('FLASH_BAIT', 0.1, 'Player resisted impulse');
        this.score += 55;
        this.addFloater(this.player.x, this.player.y - 18, 'RESISTED BAIT +55', '#34d399');
        continue;
      }
      if (Math.hypot(this.player.x - b.x, this.player.y - b.y) <= this.player.radius + b.radius) {
        this.baits.splice(i, 1);
        this.wallet = Number((this.wallet - b.cost).toFixed(2));
        this.energy = Math.min(100, this.energy + 12); // brief sugar rush
        this.sanity = Math.max(0, this.sanity - 8); // buyer's remorse
        this.ai.profile.baitsTaken += 1;
        this.ai.recordOutcome('FLASH_BAIT', 0.95, `Player spent $${b.cost}`);
        this.screenShake = 6;
        this.addBurst(b.x, b.y, '#fbbf24', 12);
        this.addFloater(b.x, b.y - 14, `IMPULSE -$${b.cost}!`, '#fb7185');
        this.emitAudio('hit');
      }
    }

    // 7. Update Dorm Noise Waves
    for (let i = this.noiseWaves.length - 1; i >= 0; i--) {
      const w = this.noiseWaves[i];
      w.radius += w.speed * dt;
      const dist = Math.hypot(this.player.x - w.x, this.player.y - w.y);
      if (!w.hitPlayer && Math.abs(dist - w.radius) < 18) {
        w.hitPlayer = true;
        if (this.player.shieldTime > 0 || this.currentZoneId === 'library') {
          this.ai.recordOutcome('ROOMMATE_NOISE', 0.1, 'Blocked by Shield/Library');
          this.addFloater(this.player.x, this.player.y - 18, 'NOISE CANCELED!', '#38bdf8');
        } else {
          this.sanity = Math.max(0, this.sanity - 10);
          this.ai.recordOutcome('ROOMMATE_NOISE', 0.85, 'Drained Dorm sanity');
          this.screenShake = 6;
          this.addFloater(this.player.x, this.player.y - 18, 'NOISE BLAST -10S', '#f472b6');
          this.emitAudio('hit');
        }
      }
      if (w.radius >= w.maxRadius) this.noiseWaves.splice(i, 1);
    }

    // 8. Update Autonomous Steering Hallway NPCs
    for (let i = this.npcs.length - 1; i >= 0; i--) {
      const n = this.npcs[i];
      n.life -= dt;
      if (n.life <= 0) {
        this.npcs.splice(i, 1);
        this.ai.recordOutcome('HALLWAY_CHATTER', 0.18, 'Evaded cleanly');
        continue;
      }
      const dx = this.player.x - n.x;
      const dy = this.player.y - n.y;
      const dist = Math.hypot(dx, dy) || 1;
      // Steer toward player only outside quiet library
      const chase = this.currentZoneId === 'library' ? -0.4 : 1.0;
      const pos = resolveObstacleCollision(n.x + (dx / dist) * n.speed * chase * dt, n.y + (dy / dist) * n.speed * chase * dt, n.radius);
      n.x = pos.x;
      n.y = pos.y;

      if (dist <= this.player.radius + n.radius) {
        this.npcs.splice(i, 1);
        if (this.player.shieldTime > 0) {
          this.ai.recordOutcome('HALLWAY_CHATTER', 0.08, 'Politely dodged');
          this.addFloater(this.player.x, this.player.y - 18, 'HEADPHONES ON!', '#38bdf8');
        } else {
          this.player.slowTime = 2.4;
          this.dayTimeLeft = Math.max(1, this.dayTimeLeft - 2.5);
          this.ai.profile.npcSlows += 1;
          this.ai.recordOutcome('HALLWAY_CHATTER', 0.85, 'Delayed player 2.5s');
          this.addFloater(this.player.x, this.player.y - 18, 'SMALL TALK -2.5s', '#fbbf24');
          this.emitAudio('hit');
        }
      }
    }

    // 9. Update Particles, Floaters & Toasts
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vx *= 0.94;
      pt.vy *= 0.94;
      pt.life -= dt;
      if (pt.life <= 0) this.particles.splice(i, 1);
    }
    for (let i = this.floaters.length - 1; i >= 0; i--) {
      const fl = this.floaters[i];
      fl.y = Math.max(92, fl.y - 20 * dt);
      fl.life -= dt;
      if (fl.life <= 0) this.floaters.splice(i, 1);
    }
    for (let i = this.toasts.length - 1; i >= 0; i--) {
      this.toasts[i].life -= dt;
      if (this.toasts[i].life <= 0) this.toasts.splice(i, 1);
    }

    // 10. Check Real-Life Failure Conditions
    if (this.wallet < 0) {
      this.status = 'lost';
      this.lossReason = 'BROKE! Your wallet hit $0 before finals ended. Cook at Canteen ($4) & pick up Bounty Cafe gigs!';
      this.emitAudio('lose');
    } else if (this.energy <= 0) {
      this.status = 'lost';
      this.lossReason = 'EXHAUSTION! Pulling all-nighters without Dorm power naps crashed your run.';
      this.emitAudio('lose');
    } else if (this.sanity <= 0) {
      this.status = 'lost';
      this.lossReason = 'BURNOUT! Unblocked pings & roommate noise drained your sanity to zero. Use SPACE Focus Shield!';
      this.emitAudio('lose');
    }
  }
}
