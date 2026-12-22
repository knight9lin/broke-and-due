// Broke & Due — Online Contextual UCB1 Multi-Armed Bandit AI Director & Behavioral Coping Profiler
// Genuine reinforcement-learning adversary that observes player habits in real time, adapts its tactics,
// exposes transparent Q-values & reasoning on HUD, and generates a post-run behavioral coping debrief.

export const AI_ARMS = [
  {
    id: 'PING_SWARM',
    label: 'Notification Swarm',
    short: 'Ping Swarm',
    desc: 'Dispatches homing red-dot group-chat & social notifications to break your Flow.',
  },
  {
    id: 'FLASH_BAIT',
    label: 'Impulse Delivery Bait',
    short: 'Flash Deal',
    desc: 'Spawns a glowing $11 Late-Night Boba / Takeout temptation trap on your path.',
  },
  {
    id: 'ROOMMATE_NOISE',
    label: 'Dorm Noise Wave',
    short: 'Dorm Noise',
    desc: 'Triggers a late-night speaker blast near Dorm 402 that drains Sanity unless shielded.',
  },
  {
    id: 'HALLWAY_CHATTER',
    label: 'Chatty Hallway NPC',
    short: 'Hallway NPC',
    desc: 'Deploys an autonomous steering classmate who intercepts you on the Quad walkways.',
  },
  {
    id: 'GROUP_FREELOADER',
    label: 'Group Project Flake',
    short: 'Team Flake',
    desc: 'A groupmate ghosts right before due time—raises assignment workload unless Flow >= 1.5x.',
  },
  {
    id: 'SURPRISE_BILL',
    label: 'Surprise Micro-Bill',
    short: 'Micro-Bill',
    desc: 'Unexpected real-life student cost (broken charger / printing fee) testing budget cushion.',
  },
];

export class AdaptiveAIDirector {
  constructor(rng = Math.random) {
    this.rng = rng;
    this.totalPulls = 0;
    this.arms = {};
    for (const arm of AI_ARMS) {
      this.arms[arm.id] = {
        ...arm,
        pulls: 0,
        rewardSum: 0,
        qValue: 0.5, // neutral optimistic prior
        lastContextScore: 0.5,
      };
    }

    // Live behavioral telemetry watched by the AI
    this.profile = {
      librarySeconds: 0,
      dormSeconds: 0,
      cafeSeconds: 0,
      canteenSeconds: 0,
      shieldBlocks: 0,
      pingHits: 0,
      baitsTaken: 0,
      baitsDodged: 0,
      napsTaken: 0,
      budgetMeals: 0,
      freelanceGigs: 0,
      npcSlows: 0,
    };

    this.decisionLog = [];
    this.lastDecision = {
      armId: null,
      reason: 'Observing your movement, focus rhythm, and spending habits…',
      ucbScore: 0,
      playerWeakness: 'Calibrating',
    };
  }

  observeStep(state, dt) {
    const z = state.currentZoneId;
    if (z === 'library') this.profile.librarySeconds += dt;
    else if (z === 'dorm') this.profile.dormSeconds += dt;
    else if (z === 'cafe') this.profile.cafeSeconds += dt;
    else if (z === 'canteen') this.profile.canteenSeconds += dt;
  }

  detectWeakness(state) {
    if (state.energy < 32) return 'Burnout Vulnerability (Low Energy)';
    if (state.wallet < 14) return 'Cash Crunch (Wallet < $14)';
    if (this.profile.baitsTaken > this.profile.baitsDodged && this.profile.baitsTaken >= 1) {
      return 'Impulse Spending Bias';
    }
    if (this.profile.shieldBlocks >= 3 && this.profile.pingHits === 0) {
      return 'Shield Master (Adapting Away From Pings)';
    }
    if (this.profile.librarySeconds > 12 && state.currentZoneId === 'library') {
      return 'Library Tunnel Vision';
    }
    if (state.sanity < 40) return 'High Stress / Low Sanity';
    return 'Balanced Pacing';
  }

  // Contextual affinity weight in [0, 1] based on player state & observed habits
  contextualAffinity(armId, state) {
    switch (armId) {
      case 'PING_SWARM': {
        // Strong when player is studying in Library with high combo, weakened if they repeatedly shield-block pings
        const inLib = state.currentZoneId === 'library' ? 0.35 : 0.1;
        const blockPenalty = Math.min(0.45, this.profile.shieldBlocks * 0.08);
        return Math.max(0.15, Math.min(1, 0.55 + inLib - blockPenalty));
      }
      case 'FLASH_BAIT': {
        // Strong when player is tired or has cash to burn, even stronger if they already fell for bait
        const tired = state.energy < 58 ? 0.3 : 0.05;
        const hasCash = state.wallet >= 11 ? 0.25 : -0.35;
        const impulseBoost = Math.min(0.3, this.profile.baitsTaken * 0.15);
        return Math.max(0.1, Math.min(1, 0.42 + tired + hasCash + impulseBoost));
      }
      case 'ROOMMATE_NOISE': {
        const inDorm = state.currentZoneId === 'dorm' ? 0.45 : 0.15;
        const lowSanity = state.sanity < 65 ? 0.2 : 0;
        return Math.max(0.15, Math.min(1, 0.35 + inDorm + lowSanity));
      }
      case 'HALLWAY_CHATTER': {
        // Strong when player is moving across walkways or heading to submit an almost-done assignment
        const carrying = state.assignmentProgress >= 75 ? 0.42 : 0.18;
        const outside = !state.currentZoneId ? 0.25 : 0.08;
        return Math.max(0.15, Math.min(1, 0.35 + carrying + outside));
      }
      case 'GROUP_FREELOADER': {
        const midWork = state.assignmentProgress >= 30 && state.assignmentProgress < 92 ? 0.38 : -0.25;
        return Math.max(0.05, Math.min(1, 0.38 + midWork));
      }
      case 'SURPRISE_BILL': {
        // Fair safeguard: don't spam micro-bills if player is already critically broke (< $9)
        if (state.wallet < 9) return 0.04;
        const comfortable = state.wallet >= 26 ? 0.34 : 0.12;
        return Math.max(0.05, Math.min(1, 0.32 + comfortable));
      }
      default:
        return 0.4;
    }
  }

  // Select the highest-scoring tactic via Contextual UCB1
  chooseNextAction(state) {
    this.totalPulls += 1;
    const c = 0.48; // exploration coefficient
    let bestArm = null;
    let bestScore = -Infinity;
    const ranked = [];

    for (const arm of Object.values(this.arms)) {
      const ctx = this.contextualAffinity(arm.id, state);
      arm.lastContextScore = Number(ctx.toFixed(2));
      const explore = c * Math.sqrt(Math.log(this.totalPulls + 1) / (arm.pulls + 1));
      const jitter = (this.rng() - 0.5) * 0.04;
      const ucb = arm.qValue * 0.52 + ctx * 0.48 + explore + jitter;

      ranked.push({ id: arm.id, short: arm.short, q: Number(arm.qValue.toFixed(2)), ctx: arm.lastContextScore, score: Number(ucb.toFixed(2)) });
      if (ucb > bestScore) {
        bestScore = ucb;
        bestArm = arm;
      }
    }

    bestArm.pulls += 1;
    ranked.sort((a, b) => b.score - a.score);
    const weakness = this.detectWeakness(state);
    const reason = this.explainChoice(bestArm.id, state, weakness);

    this.lastDecision = {
      armId: bestArm.id,
      label: bestArm.label,
      ucbScore: Number(bestScore.toFixed(2)),
      playerWeakness: weakness,
      reason,
      topArms: ranked.slice(0, 3),
    };

    this.decisionLog.unshift({
      timeSec: Math.round(state.elapsedSec),
      armId: bestArm.id,
      label: bestArm.label,
      reason,
    });
    if (this.decisionLog.length > 8) this.decisionLog.pop();

    return this.lastDecision;
  }

  // Online reward feedback: reward in [0, 1] where 1.0 = AI successfully disrupted player, 0.0 = player countered it cleanly
  recordOutcome(armId, reward, note = '') {
    const arm = this.arms[armId];
    if (!arm) return;
    const r = Math.max(0, Math.min(1, reward));
    arm.rewardSum += r;
    // Exponentially weighted moving average so the AI visibly adapts within a single 2–4 min run!
    const alpha = 0.35;
    arm.qValue = Number((arm.qValue * (1 - alpha) + r * alpha).toFixed(3));
    if (note && this.decisionLog[0] && this.decisionLog[0].armId === armId) {
      this.decisionLog[0].outcome = note;
    }
  }

  explainChoice(armId, state, weakness) {
    switch (armId) {
      case 'PING_SWARM':
        return `${weakness} → launching homing notification swarm to snap your ${state.flowMultiplier.toFixed(1)}× Flow.`;
      case 'FLASH_BAIT':
        return `Energy at ${Math.round(state.energy)}% with $${state.wallet.toFixed(0)} left → dropping $11 impulse takeout bait.`;
      case 'ROOMMATE_NOISE':
        return `Targeting Dorm/Quad sanity recovery with a late-night speaker blast.`;
      case 'HALLWAY_CHATTER':
        return `Assignment at ${Math.round(state.assignmentProgress)}% → routing a Chatty NPC onto your path to Exam Hall.`;
      case 'GROUP_FREELOADER':
        return `Mid-assignment crunch → testing whether your Flow shield can absorb a teammate flaking.`;
      case 'SURPRISE_BILL':
        return `Wallet cushion ($${state.wallet.toFixed(0)}) detected → triggering a realistic student surprise expense.`;
      default:
        return 'Adapting challenge vector to live telemetry.';
    }
  }

  generateCopingDebrief(state) {
    const p = this.profile;
    const totalPings = p.shieldBlocks + p.pingHits;
    const shieldRate = totalPings > 0 ? Math.round((p.shieldBlocks / totalPings) * 100) : 100;

    let archetype = 'Balanced Campus Survivor';
    if (p.shieldBlocks >= 5 && shieldRate >= 70) archetype = 'Deep-Work Shield Strategist';
    else if (p.budgetMeals >= 2 && p.baitsTaken === 0) archetype = 'Disciplined Budget Chef';
    else if (p.freelanceGigs >= 2) archetype = 'Hustle-Powered Crisis Solver';
    else if (p.baitsTaken >= 2) archetype = 'Impulse-Click Victim';
    else if (state.energy <= 10) archetype = 'All-Nighter Burnout Runner';

    const insights = [];
    if (p.shieldBlocks > 0) {
      insights.push(`You deflected ${p.shieldBlocks} notification pings (${shieldRate}% block rate) with Do-Not-Disturb Focus Shield—forcing the AI to lower Ping Swarm weight to Q=${this.arms.PING_SWARM.qValue.toFixed(2)}.`);
    } else if (p.pingHits > 0) {
      insights.push(`AI notifications landed ${p.pingHits} unblocked hits. Triggering SPACE Focus Shield right before Library sprints turns pings into free Flow progress.`);
    }

    if (p.baitsTaken > 0) {
      insights.push(`You clicked ${p.baitsTaken} impulse delivery trap(s), draining $${p.baitsTaken * 11}. Visiting Budget Canteen ($4) saves $7 per meal.`);
    } else {
      insights.push(`Zero impulse traps taken! Your budget discipline kept $${state.wallet.toFixed(2)} in your pocket.`);
    }

    if (p.napsTaken === 0 && state.energy < 25) {
      insights.push(`Skipping Dorm power naps caused late-run fatigue—short intentional rests actually finish assignments faster than exhausted grinding.`);
    } else {
      insights.push(`Completed ${state.assignmentsDone} assignment(s) across ${state.day} day(s) with peak Flow ${state.peakFlow.toFixed(1)}×.`);
    }

    return { archetype, shieldRate, insights };
  }
}
