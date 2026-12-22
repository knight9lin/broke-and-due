import { BrokeAndDueGame } from './engine/gameEngine.js';
import { renderGameCanvas } from './engine/renderer.js';
import { getZoneById } from './engine/worldMap.js';
import { soundEngine } from './engine/audio.js';
import { generateLiveLlmTwist } from './engine/llmDirector.js';

const STORAGE_KEY = 'broke_and_due_best_v1';

const els = {
  canvas: document.getElementById('gameCanvas'),
  modeBtns: document.querySelectorAll('[data-mode]'),
  muteBtn: document.getElementById('muteBtn'),
  restartBtn: document.getElementById('restartBtn'),
  walletCard: document.getElementById('walletCard'),
  walletVal: document.getElementById('walletVal'),
  walletBar: document.getElementById('walletBar'),
  energyVal: document.getElementById('energyVal'),
  energyBar: document.getElementById('energyBar'),
  sanityVal: document.getElementById('sanityVal'),
  sanityBar: document.getElementById('sanityBar'),
  dayLabel: document.getElementById('dayLabel'),
  clockVal: document.getElementById('clockVal'),
  dueSub: document.getElementById('dueSub'),
  scoreVal: document.getElementById('scoreVal'),
  bestSub: document.getElementById('bestSub'),
  toastStack: document.getElementById('toastStack'),
  startOverlay: document.getElementById('startOverlay'),
  playNowBtn: document.getElementById('playNowBtn'),
  endOverlay: document.getElementById('endOverlay'),
  endPill: document.getElementById('endPill'),
  endTitle: document.getElementById('endTitle'),
  endReason: document.getElementById('endReason'),
  archetypeBadge: document.getElementById('archetypeBadge'),
  debriefList: document.getElementById('debriefList'),
  playAgainBtn: document.getElementById('playAgainBtn'),
  tryChaosBtn: document.getElementById('tryChaosBtn'),
  zoneStatusPill: document.getElementById('zoneStatusPill'),
  shieldBtn: document.getElementById('shieldBtn'),
  zoneActionBtn: document.getElementById('zoneActionBtn'),
  ramenBtn: document.getElementById('ramenBtn'),
  swatBtn: document.getElementById('swatBtn'),
  aiPullsBadge: document.getElementById('aiPullsBadge'),
  weaknessVal: document.getElementById('weaknessVal'),
  aiReasonVal: document.getElementById('aiReasonVal'),
  armsList: document.getElementById('armsList'),
  aiLogList: document.getElementById('aiLogList'),
  llmUrl: document.getElementById('llmUrl'),
  llmModel: document.getElementById('llmModel'),
  llmKey: document.getElementById('llmKey'),
  llmTwistBtn: document.getElementById('llmTwistBtn'),
  llmStatus: document.getElementById('llmStatus'),
};

const ctx = els.canvas.getContext('2d');
let currentMode = 'survival';
let game = new BrokeAndDueGame(currentMode);
let started = false;
let endShown = false;
let lastFrameTs = performance.now();
let hudSyncTimer = 0;

function loadBestScores() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
  } catch {
    return {};
  }
}

function saveBestScore(modeId, score) {
  const bests = loadBestScores();
  if (score > (bests[modeId] || 0)) {
    bests[modeId] = score;
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(bests)); } catch {}
  }
  return bests[modeId] || 0;
}

function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function startRun(modeId = currentMode, autoStart = true) {
  currentMode = modeId;
  game = new BrokeAndDueGame(modeId);
  started = autoStart;
  endShown = false;
  els.modeBtns.forEach(b => b.classList.toggle('active', b.dataset.mode === modeId));
  els.startOverlay.classList.toggle('hidden', autoStart);
  els.endOverlay.classList.add('hidden');
  syncHud();
}

function syncHud() {
  const bests = loadBestScores();
  const best = Math.max(bests[currentMode] || 0, game.score);

  els.walletVal.textContent = `$${game.wallet.toFixed(2)}`;
  els.walletBar.style.width = `${Math.max(0, Math.min(100, (game.wallet / 50) * 100))}%`;
  els.walletCard.classList.toggle('danger', game.wallet < 12);

  els.energyVal.textContent = `${Math.round(game.energy)}%`;
  els.energyBar.style.width = `${Math.max(0, Math.min(100, game.energy))}%`;

  els.sanityVal.textContent = `${Math.round(game.sanity)}%`;
  els.sanityBar.style.width = `${Math.max(0, Math.min(100, game.sanity))}%`;

  els.dayLabel.textContent = `DAY ${Math.min(game.day, game.mode.totalDays)} / ${game.mode.totalDays}`;
  els.clockVal.textContent = `${Math.max(0, game.dayTimeLeft).toFixed(1)}s`;
  els.dueSub.textContent = `Assignments: ${game.assignmentsDone} / ${game.mode.targetAssignments} · Flow ${game.flowMultiplier.toFixed(1)}×`;

  els.scoreVal.textContent = String(game.score);
  els.bestSub.textContent = `Best: ${best} · Seed #${game.seed}`;

  // Context zone action button
  const zone = game.currentZoneId ? getZoneById(game.currentZoneId) : null;
  els.zoneStatusPill.textContent = zone ? `Zone: ${zone.name}` : (game.inShortcut ? 'Zone: Quad Shortcut (+32%)' : 'Zone: Campus Walkway');

  if (game.player.shieldTime > 0) {
    els.shieldBtn.textContent = `SHIELD ACTIVE (${game.player.shieldTime.toFixed(1)}s)`;
    els.shieldBtn.disabled = true;
  } else if (game.player.shieldCooldown > 0) {
    els.shieldBtn.textContent = `Shield (${game.player.shieldCooldown.toFixed(1)}s)`;
    els.shieldBtn.disabled = true;
  } else {
    els.shieldBtn.textContent = '[SPACE] Focus Shield';
    els.shieldBtn.disabled = false;
  }

  if (zone?.id === 'dorm') els.zoneActionBtn.textContent = '[E] Power Nap (+34E)';
  else if (zone?.id === 'canteen') els.zoneActionBtn.textContent = '[E] Meal Prep (-$4)';
  else if (zone?.id === 'cafe') els.zoneActionBtn.textContent = '[E] Bounty Gig (+$16)';
  else if (zone?.id === 'exam') els.zoneActionBtn.textContent = '[E] Submit Work';
  else if (zone?.id === 'library') els.zoneActionBtn.textContent = '[E] Study Shield';
  else els.zoneActionBtn.textContent = '[E] Walk Into Zone';

  els.ramenBtn.disabled = zone?.id !== 'dorm';
  els.swatBtn.textContent = `[F] Mute Ping (${game.pings.length})`;

  // Live Toasts
  els.toastStack.innerHTML = game.toasts.slice(0, 2).map(t =>
    `<div class="toast-pill t-${t.tone}">${esc(t.text)}</div>`
  ).join('');

  // Live AI Director Brain Panel
  const dec = game.ai.lastDecision;
  els.aiPullsBadge.textContent = `${game.ai.totalPulls} decisions`;
  els.weaknessVal.textContent = dec.playerWeakness || 'Calibrating…';
  els.aiReasonVal.textContent = dec.reason || '';

  const armRows = Object.values(game.ai.arms)
    .sort((a, b) => (b.qValue + b.lastContextScore) - (a.qValue + a.lastContextScore))
    .slice(0, 4);

  els.armsList.innerHTML = armRows.map(a => {
    const pct = Math.round(Math.min(100, (a.qValue * 0.55 + a.lastContextScore * 0.45) * 100));
    return `
      <div class="arm-row">
        <div class="arm-top">
          <span>${esc(a.short)} <small style="color:#64748b;">(×${a.pulls})</small></span>
          <span class="arm-q">Q=${a.qValue.toFixed(2)} · Ctx=${a.lastContextScore.toFixed(2)}</span>
        </div>
        <div class="arm-bar"><div class="arm-fill" style="width:${pct}%"></div></div>
      </div>
    `;
  }).join('');

  els.aiLogList.innerHTML = game.ai.decisionLog.length
    ? game.ai.decisionLog.slice(0, 3).map(l => `
        <div class="log-entry">
          <strong>${l.timeSec}s · ${esc(l.label)}</strong>: ${esc(l.reason)}
          ${l.outcome ? `<span class="log-out">↳ Outcome: ${esc(l.outcome)}</span>` : ''}
        </div>
      `).join('')
    : '<div class="log-entry">Waiting for first AI telemetry cycle (3s)…</div>';

  // End-of-Run Debrief Modal
  if (game.status !== 'playing' && !endShown) {
    endShown = true;
    const savedBest = saveBestScore(currentMode, game.score);
    const debrief = game.ai.generateCopingDebrief(game);
    els.endPill.textContent = game.status === 'won' ? 'FINALS WEEK SURVIVED!' : 'RUN ENDED · TRY AGAIN';
    els.endTitle.textContent = game.status === 'won'
      ? `Score ${game.score} (Best: ${savedBest})`
      : `Survived to Day ${Math.min(game.day, game.mode.totalDays)} · Score ${game.score}`;
    els.endReason.textContent = game.status === 'won'
      ? `Submitted all ${game.assignmentsDone} assignments with $${game.wallet.toFixed(2)} left and peak ${game.peakFlow.toFixed(1)}× Flow.`
      : game.lossReason;
    els.archetypeBadge.textContent = debrief.archetype;
    els.debriefList.innerHTML = debrief.insights.map(line => `<li>${esc(line)}</li>`).join('');
    els.endOverlay.classList.remove('hidden');
  }
}

function loop(ts) {
  const dt = Math.min(0.05, Math.max(0.001, (ts - lastFrameTs) / 1000));
  lastFrameTs = ts;

  if (started && game.status === 'playing') {
    game.step(dt);
    for (const ev of game.consumeAudioEvents()) soundEngine.play(ev);
  }

  renderGameCanvas(ctx, game);

  hudSyncTimer += dt;
  if (hudSyncTimer >= 0.12 || game.status !== 'playing') {
    hudSyncTimer = 0;
    syncHud();
  }
  requestAnimationFrame(loop);
}

// Input Listeners
window.addEventListener('keydown', (e) => {
  if (['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName)) return;
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
    e.preventDefault();
  }
  if (!started && ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
    started = true;
    els.startOverlay.classList.add('hidden');
    soundEngine.unlock();
  }
  game.activeKeys.add(e.code);
  if (e.code === 'Space') game.activateFocusShield();
  else if (e.code === 'KeyE') game.triggerZoneAction(false);
  else if (e.code === 'KeyR') game.triggerZoneAction(true);
  else if (e.code === 'KeyF') game.swatNearestPing();
});

window.addEventListener('keyup', (e) => {
  game.activeKeys.delete(e.code);
});

els.canvas.addEventListener('click', (e) => {
  soundEngine.unlock();
  if (!started) {
    started = true;
    els.startOverlay.classList.add('hidden');
  }
  const rect = els.canvas.getBoundingClientRect();
  const x = ((e.clientX - rect.left) / rect.width) * els.canvas.width;
  const y = ((e.clientY - rect.top) / rect.height) * els.canvas.height;
  game.setMoveTarget(x, y);
});

els.playNowBtn.addEventListener('click', () => {
  soundEngine.unlock();
  started = true;
  els.startOverlay.classList.add('hidden');
  syncHud();
});

els.restartBtn.addEventListener('click', () => startRun(currentMode, true));
els.playAgainBtn.addEventListener('click', () => startRun(currentMode, true));
els.tryChaosBtn.addEventListener('click', () => startRun('chaos', true));

els.modeBtns.forEach(btn => {
  btn.addEventListener('click', () => startRun(btn.dataset.mode, true));
});

els.muteBtn.addEventListener('click', () => {
  soundEngine.muted = !soundEngine.muted;
  els.muteBtn.textContent = `SFX: ${soundEngine.muted ? 'Off' : 'On'}`;
});

els.shieldBtn.addEventListener('click', () => { soundEngine.unlock(); game.activateFocusShield(); syncHud(); });
els.zoneActionBtn.addEventListener('click', () => { soundEngine.unlock(); game.triggerZoneAction(false); syncHud(); });
els.ramenBtn.addEventListener('click', () => { soundEngine.unlock(); game.triggerZoneAction(true); syncHud(); });
els.swatBtn.addEventListener('click', () => { soundEngine.unlock(); game.swatNearestPing(); syncHud(); });

els.llmTwistBtn.addEventListener('click', async () => {
  els.llmStatus.textContent = 'Requesting live LLM campus twist…';
  try {
    const twist = await generateLiveLlmTwist({
      endpoint: els.llmUrl.value,
      apiKey: els.llmKey.value,
      model: els.llmModel.value,
      gameState: game,
    });
    game.injectCustomLlmEvent(twist);
    els.llmStatus.textContent = `Injected: ${twist.headline}`;
    syncHud();
  } catch (err) {
    els.llmStatus.textContent = err.message;
  }
});

// Expose hook for automated browser playtesting & real-time video capture
window.__BROKE_AND_DUE__ = {
  getGame: () => game,
  startRun,
  syncHud,
  setStarted: (val) => { started = val; els.startOverlay.classList.toggle('hidden', val); },
};

syncHud();
requestAnimationFrame(loop);
