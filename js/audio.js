// Procedural Web Audio API Engine — zero external audio files required
(function (global) {
  class AudioEngine {
    constructor() {
      this.ctx = null;
      this.muted = false;
      this.musicPlaying = false;
      this.musicTimer = null;
      this.stepIndex = 0;
      this.currentAct = 1;
    }

    init() {
      if (this.ctx) {
        if (this.ctx.state === 'suspended') this.ctx.resume();
        return;
      }
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.45;
      this.masterGain.connect(this.ctx.destination);

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = 0.28;
      this.musicGain.connect(this.masterGain);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = 0.7;
      this.sfxGain.connect(this.masterGain);
    }

    setMuted(muted) {
      this.muted = muted;
      if (this.masterGain && this.ctx) {
        this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.45, this.ctx.currentTime, 0.03);
      }
    }

    toggleMute() {
      this.setMuted(!this.muted);
      return this.muted;
    }

    setAct(act) {
      this.currentAct = act;
    }

    _tone(freq, duration, type = 'sine', gainVal = 0.25, dest = null, slideTo = null, delay = 0) {
      if (!this.ctx || this.muted) return;
      const now = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + duration);
      }
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(gainVal, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
      osc.connect(gain);
      gain.connect(dest || this.sfxGain);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    }

    playJump() {
      this._tone(240, 0.18, 'triangle', 0.3, this.sfxGain, 560);
    }

    playSlide() {
      this._tone(320, 0.14, 'sawtooth', 0.15, this.sfxGain, 110);
    }

    playLaneSwitch() {
      this._tone(380, 0.06, 'sine', 0.14, this.sfxGain, 480);
    }

    playCollect(combo = 1) {
      const pitchBoost = Math.min(combo - 1, 10) * 35;
      this._tone(660 + pitchBoost, 0.09, 'sine', 0.22);
      this._tone(990 + pitchBoost, 0.14, 'triangle', 0.18, this.sfxGain, null, 0.05);
    }

    playCoin(streak = 0) {
      const scale = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];
      const f = scale[streak % scale.length];
      this._tone(f, 0.08, 'sine', 0.24, this.sfxGain);
      this._tone(f * 2.0, 0.11, 'triangle', 0.14, this.sfxGain, null, 0.03);
    }

    playPowerup() {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((n, i) => {
        this._tone(n, 0.16, 'triangle', 0.24, this.sfxGain, null, i * 0.055);
      });
    }

    playShoot() {
      this._tone(720, 0.11, 'square', 0.12, this.sfxGain, 220);
    }

    playEnemyHit() {
      this._tone(220, 0.12, 'square', 0.25, this.sfxGain, 90);
      this._tone(440, 0.14, 'triangle', 0.2, this.sfxGain, 880, 0.03);
    }

    playDamage() {
      this._tone(140, 0.32, 'sawtooth', 0.35, this.sfxGain, 45);
      this._tone(95, 0.28, 'square', 0.25, this.sfxGain, 40, 0.04);
    }

    playShieldBreak() {
      this._tone(880, 0.22, 'sawtooth', 0.22, this.sfxGain, 220);
      this._tone(660, 0.24, 'triangle', 0.22, this.sfxGain, 180, 0.04);
    }

    playActTransition() {
      const notes = [440, 554.37, 659.25, 880];
      notes.forEach((n, i) => {
        this._tone(n, 0.26, 'triangle', 0.22, this.sfxGain, null, i * 0.07);
      });
    }

    playVictory() {
      const fanfare = [
        [523.25, 0], [659.25, 0.12], [783.99, 0.24],
        [1046.5, 0.38], [783.99, 0.56], [1046.5, 0.72]
      ];
      fanfare.forEach(([f, d]) => {
        this._tone(f, 0.35, 'triangle', 0.3, this.sfxGain, null, d);
        this._tone(f * 0.5, 0.35, 'sine', 0.2, this.sfxGain, null, d);
      });
    }

    playGameOver() {
      const notes = [392, 349.23, 311.13, 261.63];
      notes.forEach((n, i) => {
        this._tone(n, 0.28, 'sawtooth', 0.18, this.sfxGain, null, i * 0.14);
      });
    }

    startMusic() {
      this.init();
      if (this.musicPlaying) return;
      this.musicPlaying = true;
      this.stepIndex = 0;

      // Festive upbeat 16-step loop inspired by winter/arcade energy
      const melodies = {
        1: [659, 659, 659, 0, 659, 659, 659, 0, 659, 784, 523, 587, 659, 0, 0, 0], // Jingle Bells vibe
        2: [587, 659, 784, 880, 784, 659, 587, 0, 659, 784, 880, 1046, 880, 784, 659, 0], // Sakura Plaza synth
        3: [523, 0, 659, 784, 659, 0, 880, 784, 698, 659, 587, 523, 587, 659, 784, 0], // Acropolis heroic
        4: [784, 784, 880, 1046, 987, 880, 784, 659, 784, 880, 1046, 1175, 1046, 987, 880, 784] // AARBEE Finale
      };
      const bass = [131, 0, 196, 0, 165, 0, 196, 0, 175, 0, 196, 0, 147, 0, 196, 0];

      const tick = () => {
        if (!this.musicPlaying) return;
        const intervalMs = Math.max(125, 175 - (this.currentAct - 1) * 14);
        if (this.ctx && !this.muted) {
          const mel = melodies[this.currentAct] || melodies[1];
          const idx = this.stepIndex % 16;
          const note = mel[idx];
          const b = bass[idx];
          if (note > 0) {
            this._tone(note, 0.14, this.currentAct >= 3 ? 'sawtooth' : 'triangle', 0.11, this.musicGain);
          }
          if (b > 0) {
            this._tone(b, 0.16, 'sine', 0.18, this.musicGain);
          }
          // Sleigh bell hi-hat shimmer on off-beats
          if (idx % 2 === 1) {
            this._tone(2400 + (idx % 4) * 200, 0.035, 'sine', 0.035, this.musicGain);
          }
        }
        this.stepIndex++;
        this.musicTimer = setTimeout(tick, intervalMs);
      };
      tick();
    }

    stopMusic() {
      this.musicPlaying = false;
      if (this.musicTimer) {
        clearTimeout(this.musicTimer);
        this.musicTimer = null;
      }
    }
  }

  global.AudioEngine = AudioEngine;
})(window);
