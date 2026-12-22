// Broke & Due — Procedural Web Audio Synthesizer (Zero External Audio Assets)

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  unlock() {
    if (this.muted) return;
    if (!this.ctx && typeof window !== 'undefined') {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  tone(freq, dur, type = 'sine', gainVal = 0.09, delay = 0) {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainVal, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  play(event) {
    this.unlock();
    switch (event) {
      case 'shield':
        this.tone(540, 0.09, 'triangle', 0.08, 0);
        this.tone(820, 0.14, 'sine', 0.08, 0.05);
        break;
      case 'good':
        this.tone(440, 0.1, 'sine', 0.08, 0);
        this.tone(660, 0.16, 'sine', 0.08, 0.07);
        break;
      case 'coin':
        this.tone(880, 0.08, 'triangle', 0.08, 0);
        this.tone(1320, 0.18, 'sine', 0.09, 0.06);
        break;
      case 'submit':
        this.tone(523.25, 0.11, 'triangle', 0.1, 0);
        this.tone(659.25, 0.11, 'triangle', 0.1, 0.08);
        this.tone(783.99, 0.16, 'triangle', 0.1, 0.16);
        this.tone(1046.5, 0.28, 'sine', 0.11, 0.24);
        break;
      case 'alert':
        this.tone(360, 0.08, 'sawtooth', 0.045, 0);
        this.tone(420, 0.09, 'sawtooth', 0.045, 0.07);
        break;
      case 'hit':
        this.tone(175, 0.16, 'sawtooth', 0.09, 0);
        this.tone(125, 0.2, 'triangle', 0.08, 0.05);
        break;
      case 'lose':
        this.tone(330, 0.16, 'sawtooth', 0.07, 0);
        this.tone(247, 0.18, 'sawtooth', 0.07, 0.14);
        this.tone(185, 0.32, 'sawtooth', 0.07, 0.3);
        break;
      default:
        break;
    }
  }
}

export const soundEngine = new SoundEngine();
