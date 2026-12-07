// Centralized Hybrid CC0 Audio + Procedural Web Audio API Engine
// Uses local CC0 1.0 OGG/MP3 packs from ./assets/packs/ with Web Audio synthesis fallback.
(function (global) {
  const PREF_KEY = 'aarbbee_audio_pref_v2';

  const CC0_SFX_MAP = {
    jump: './assets/packs/oga-8bit-sfx/Jump__001.ogg',
    collect: './assets/packs/oga-8bit-sfx/Pickup__004.ogg',
    powerup: './assets/packs/oga-8bit-sfx/Powerup__002.ogg',
    hurt: './assets/packs/oga-8bit-sfx/Ouch__002.ogg',
    interact: './assets/packs/oga-8bit-sfx/Menu__001.ogg',
    actTransition: './assets/packs/kenney-music-jingles/jingles_NES06.ogg',
    stageClear: './assets/packs/kenney-music-jingles/jingles_NES06.ogg',
    victory: './assets/packs/kenney-music-jingles/jingles_NES03.ogg',
    celebration: './assets/packs/kenney-music-jingles/jingles_NES13.ogg',
    giftOpen: './assets/packs/kenney-music-jingles/jingles_NES10.ogg',
  };

  const CC0_MUSIC_TRACKS = {
    home: './assets/packs/oga-christmas-music/JingleBells_0.mp3',
    1: './assets/packs/oga-christmas-music/JingleBells_0.mp3',
    2: './assets/packs/oga-christmas-music/christmass_0.mp3',
    3: './assets/packs/oga-christmas-music/christmass_0.mp3',
    4: './assets/packs/oga-christmas-music/JingleBells_0.mp3',
  };

  class AudioEngine {
    constructor() {
      this.ctx = null;
      this.muted = false;
      this.musicEnabled = true;
      this.sfxEnabled = true;
      this.masterVolume = 0.75;
      this.musicVolume = 0.70;
      this.sfxVolume = 0.85;
      this.musicMode = 'cc0'; // 'cc0' | 'synth'
      this.reducedMotion = false;

      this.musicPlaying = false;
      this.musicPaused = false;
      this.musicContext = 'home'; // 'home' | 'gameplay' | 'boss'
      this.musicTimer = null;
      this.stepIndex = 0;
      this.currentAct = 1;

      this.bgAudioEl = null;
      this.activeTrackUrl = null;
      this.decodedBuffers = new Map();
      this.loadingBuffers = new Set();
      this.failedBuffers = new Set();
      this.lastSfxAt = new Map();
      this.unlocked = false;

      this._loadPrefs();
    }

    get volume() {
      return this.masterVolume;
    }

    set volume(val) {
      if (typeof val === 'number') {
        this.masterVolume = Math.max(0, Math.min(1, val));
      }
    }

    _loadPrefs() {
      try {
        const raw = localStorage.getItem(PREF_KEY) || localStorage.getItem('aarbbee_audio_pref_v1');
        if (!raw) return;
        const prefs = JSON.parse(raw);
        if (typeof prefs.muted === 'boolean') this.muted = prefs.muted;
        if (typeof prefs.musicEnabled === 'boolean') this.musicEnabled = prefs.musicEnabled;
        if (typeof prefs.sfxEnabled === 'boolean') this.sfxEnabled = prefs.sfxEnabled;
        if (typeof prefs.masterVolume === 'number') {
          this.masterVolume = Math.max(0, Math.min(1, prefs.masterVolume));
        } else if (typeof prefs.volume === 'number') {
          this.masterVolume = Math.max(0, Math.min(1, prefs.volume));
        }
        if (typeof prefs.musicVolume === 'number') {
          this.musicVolume = Math.max(0, Math.min(1, prefs.musicVolume));
        }
        if (typeof prefs.sfxVolume === 'number') {
          this.sfxVolume = Math.max(0, Math.min(1, prefs.sfxVolume));
        }
        if (prefs.musicMode === 'cc0' || prefs.musicMode === 'synth') this.musicMode = prefs.musicMode;
        if (typeof prefs.reducedMotion === 'boolean') this.reducedMotion = prefs.reducedMotion;
      } catch {
        // ignore storage errors
      }
    }

    _savePrefs() {
      try {
        localStorage.setItem(
          PREF_KEY,
          JSON.stringify({
            muted: this.muted,
            musicEnabled: this.musicEnabled,
            sfxEnabled: this.sfxEnabled,
            masterVolume: this.masterVolume,
            musicVolume: this.musicVolume,
            sfxVolume: this.sfxVolume,
            musicMode: this.musicMode,
            reducedMotion: this.reducedMotion,
          })
        );
      } catch {
        // ignore storage errors
      }
    }

    getSettings() {
      return {
        muted: this.muted,
        musicEnabled: this.musicEnabled,
        sfxEnabled: this.sfxEnabled,
        masterVolume: this.masterVolume,
        musicVolume: this.musicVolume,
        sfxVolume: this.sfxVolume,
        volume: this.masterVolume,
        musicMode: this.musicMode,
        reducedMotion: this.reducedMotion,
      };
    }

    applySettings({
      muted,
      musicEnabled,
      sfxEnabled,
      masterVolume,
      musicVolume,
      sfxVolume,
      volume,
      musicMode,
      reducedMotion,
    } = {}) {
      if (typeof muted === 'boolean') this.muted = muted;
      if (typeof musicEnabled === 'boolean') this.musicEnabled = musicEnabled;
      if (typeof sfxEnabled === 'boolean') this.sfxEnabled = sfxEnabled;
      if (typeof masterVolume === 'number') this.masterVolume = Math.max(0, Math.min(1, masterVolume));
      else if (typeof volume === 'number') this.masterVolume = Math.max(0, Math.min(1, volume));
      if (typeof musicVolume === 'number') this.musicVolume = Math.max(0, Math.min(1, musicVolume));
      if (typeof sfxVolume === 'number') this.sfxVolume = Math.max(0, Math.min(1, sfxVolume));
      if (musicMode === 'cc0' || musicMode === 'synth') this.musicMode = musicMode;
      if (typeof reducedMotion === 'boolean') this.reducedMotion = reducedMotion;

      this._savePrefs();
      this._syncGains();

      if (!this.musicEnabled || this.muted) {
        this._haltMusicChannels();
      } else if (this.musicPlaying && !this.musicPaused) {
        this._restartMusicChannel();
      }
    }

    _effectiveMusicGain() {
      if (this.muted || !this.musicEnabled) return 0;
      const contextScale = this.musicContext === 'home' ? 0.34 : 0.44;
      const pauseScale = this.musicPaused ? 0.25 : 1.0;
      return Math.max(0, Math.min(1, this.masterVolume * this.musicVolume * contextScale * pauseScale));
    }

    _effectiveSfxGain() {
      if (this.muted || !this.sfxEnabled) return 0;
      return Math.max(0, Math.min(1, this.masterVolume * this.sfxVolume * 0.9));
    }

    _syncGains() {
      const mGain = this._effectiveMusicGain();
      const sGain = this._effectiveSfxGain();
      if (this.masterGain && this.ctx) {
        this.masterGain.gain.setTargetAtTime(this.muted ? 0 : this.masterVolume, this.ctx.currentTime, 0.03);
      }
      if (this.sfxGain && this.ctx) {
        this.sfxGain.gain.setTargetAtTime(this.sfxEnabled ? this.sfxVolume * 0.85 : 0, this.ctx.currentTime, 0.02);
      }
      if (this.musicGain && this.ctx) {
        const ctxScale = this.musicContext === 'home' ? 0.26 : 0.36;
        const pauseScale = this.musicPaused ? 0.25 : 1.0;
        this.musicGain.gain.setTargetAtTime(
          this.musicEnabled ? this.musicVolume * ctxScale * pauseScale : 0,
          this.ctx.currentTime,
          0.03
        );
      }
      if (this.bgAudioEl) {
        this.bgAudioEl.volume = mGain;
      }
      void sGain;
    }

    init() {
      this.unlocked = true;
      if (this.ctx) {
        if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
        this._preloadSfxBuffers();
        return;
      }
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : this.masterVolume;
      this.masterGain.connect(this.ctx.destination);

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = this.musicEnabled ? this.musicVolume * 0.34 : 0;
      this.musicGain.connect(this.masterGain);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = this.sfxEnabled ? this.sfxVolume * 0.85 : 0;
      this.sfxGain.connect(this.masterGain);

      this._preloadSfxBuffers();
    }

    unlockAndStartHomeMusic() {
      if (this.unlocked && this.musicPlaying) return;
      this.init();
      this.setMusicContext('home');
      this.startMusic();
    }

    _preloadSfxBuffers() {
      if (!this.ctx || typeof fetch !== 'function') return;
      Object.values(CC0_SFX_MAP).forEach((url) => this._loadBuffer(url));
    }

    _loadBuffer(url) {
      if (!url || !this.ctx || this.decodedBuffers.has(url) || this.loadingBuffers.has(url) || this.failedBuffers.has(url)) {
        return;
      }
      this.loadingBuffers.add(url);
      fetch(url)
        .then((res) => {
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          return res.arrayBuffer();
        })
        .then((arr) => this.ctx.decodeAudioData(arr))
        .then((audioBuf) => {
          this.decodedBuffers.set(url, audioBuf);
        })
        .catch(() => {
          this.failedBuffers.add(url);
        })
        .finally(() => {
          this.loadingBuffers.delete(url);
        });
    }

    _playBuffer(key, volScale = 0.72, rate = 1.0) {
      if (this.muted || !this.sfxEnabled) return false;
      const url = CC0_SFX_MAP[key];
      if (!url) return false;
      this.init();
      if (!this.ctx) return false;

      const buf = this.decodedBuffers.get(url);
      if (buf) {
        try {
          const src = this.ctx.createBufferSource();
          const gain = this.ctx.createGain();
          src.buffer = buf;
          src.playbackRate.value = Math.max(0.7, Math.min(1.5, rate));
          gain.gain.setValueAtTime(Math.max(0.001, Math.min(1, volScale)), this.ctx.currentTime);
          src.connect(gain);
          gain.connect(this.sfxGain || this.masterGain || this.ctx.destination);
          src.start(0);
          return true;
        } catch {
          return false;
        }
      }
      this._loadBuffer(url);
      return false;
    }

    _canTriggerSfx(key, minGapMs = 45) {
      if (this.muted || !this.sfxEnabled) return false;
      const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
      const prevMs = this.lastSfxAt.get(key) || 0;
      if (nowMs - prevMs < minGapMs) return false;
      this.lastSfxAt.set(key, nowMs);
      return true;
    }

    setMuted(muted) {
      this.muted = Boolean(muted);
      this._savePrefs();
      this._syncGains();
      if (this.muted) {
        this._haltMusicChannels();
      } else if (this.musicEnabled && this.musicPlaying && !this.musicPaused) {
        this._restartMusicChannel();
      }
    }

    toggleMute() {
      this.setMuted(!this.muted);
      return this.muted;
    }

    setPaused(paused) {
      this.musicPaused = Boolean(paused);
      this._syncGains();
      if (this.musicPaused) {
        if (this.bgAudioEl && !this.bgAudioEl.paused) {
          this.bgAudioEl.pause();
        }
      } else if (this.musicPlaying && this.musicEnabled && !this.muted) {
        this._restartMusicChannel();
      }
    }

    setMusicContext(context) {
      const next = context === 'boss' || context === 'gameplay' ? context : 'home';
      const changed = next !== this.musicContext;
      this.musicContext = next;
      if (changed && this.musicPlaying && this.musicEnabled && !this.muted) {
        this._restartMusicChannel();
      } else {
        this._syncGains();
      }
    }

    setAct(act) {
      const nextAct = act || 1;
      const changed = nextAct !== this.currentAct;
      this.currentAct = nextAct;
      if (changed && this.musicPlaying && this.musicContext === 'gameplay' && this.musicMode === 'cc0' && this.musicEnabled && !this.muted) {
        const desiredUrl = CC0_MUSIC_TRACKS[this.currentAct] || CC0_MUSIC_TRACKS[1];
        if (desiredUrl !== this.activeTrackUrl) {
          this._startCc0Track(desiredUrl);
        }
      }
    }

    _tone(freq, duration, type = 'sine', gainVal = 0.25, dest = null, slideTo = null, delay = 0) {
      if (!this.ctx || this.muted || !freq) return;
      if (dest !== this.musicGain && !this.sfxEnabled) return;
      const now = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + duration);
      }
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(Math.max(0.002, gainVal), now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
      osc.connect(gain);
      gain.connect(dest || this.sfxGain || this.ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    }

    playInteract() {
      if (!this._canTriggerSfx('interact', 45)) return;
      if (this._playBuffer('interact', 0.65)) return;
      this._tone(523.25, 0.06, 'triangle', 0.2, this.sfxGain);
      this._tone(659.25, 0.08, 'triangle', 0.18, this.sfxGain, null, 0.05);
    }

    playJump() {
      if (!this._canTriggerSfx('jump', 55)) return;
      if (this._playBuffer('jump', 0.65)) return;
      this._tone(240, 0.18, 'triangle', 0.3, this.sfxGain, 560);
    }

    playSlide() {
      if (!this._canTriggerSfx('slide', 70)) return;
      this.init();
      this._tone(320, 0.14, 'sawtooth', 0.16, this.sfxGain, 110);
    }

    playLaneSwitch() {
      if (!this._canTriggerSfx('lane', 40)) return;
      this.init();
      this._tone(380, 0.06, 'sine', 0.14, this.sfxGain, 480);
    }

    playCollect(combo = 1) {
      if (!this._canTriggerSfx('collect', 45)) return;
      const rate = 1.0 + Math.min(combo - 1, 8) * 0.035;
      if (this._playBuffer('collect', 0.68, rate)) return;
      const pitchBoost = Math.min(combo - 1, 10) * 35;
      this._tone(660 + pitchBoost, 0.09, 'sine', 0.22, this.sfxGain);
      this._tone(990 + pitchBoost, 0.14, 'triangle', 0.18, this.sfxGain, null, 0.05);
    }

    playCoin(streak = 0) {
      if (!this._canTriggerSfx('coin', 40)) return;
      this.init();
      const scale = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];
      const f = scale[streak % scale.length];
      this._tone(f, 0.08, 'sine', 0.24, this.sfxGain);
      this._tone(f * 2.0, 0.11, 'triangle', 0.14, this.sfxGain, null, 0.03);
    }

    playPowerup() {
      if (!this._canTriggerSfx('powerup', 70)) return;
      if (this._playBuffer('powerup', 0.72)) return;
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((n, i) => {
        this._tone(n, 0.16, 'triangle', 0.24, this.sfxGain, null, i * 0.055);
      });
    }

    playNitro() {
      if (!this._canTriggerSfx('nitro', 90)) return;
      this._playBuffer('powerup', 0.78, 1.18);
      this._tone(330, 0.08, 'sine', 0.2, this.sfxGain, 780);
      this._tone(523.25, 0.14, 'triangle', 0.22, this.sfxGain, 1046.5, 0.05);
    }

    playSlam() {
      if (!this._canTriggerSfx('slam', 90)) return;
      this.init();
      this._tone(180, 0.18, 'sawtooth', 0.28, this.sfxGain, 55);
      this._tone(110, 0.24, 'triangle', 0.24, this.sfxGain, 42, 0.03);
    }

    playShoot() {
      if (!this._canTriggerSfx('shoot', 50)) return;
      this.init();
      this._tone(720, 0.11, 'square', 0.12, this.sfxGain, 220);
    }

    playEnemyHit() {
      if (!this._canTriggerSfx('enemyHit', 45)) return;
      this.init();
      this._tone(220, 0.12, 'square', 0.25, this.sfxGain, 90);
      this._tone(440, 0.14, 'triangle', 0.2, this.sfxGain, 880, 0.03);
    }

    playEnemyDefeat() {
      if (!this._canTriggerSfx('enemyDefeat', 55)) return;
      this.init();
      this._tone(260, 0.08, 'sawtooth', 0.2, this.sfxGain);
      this._tone(440, 0.09, 'square', 0.18, this.sfxGain, null, 0.05);
      this._tone(680, 0.14, 'triangle', 0.2, this.sfxGain, null, 0.1);
    }

    playDamage() {
      if (!this._canTriggerSfx('hurt', 90)) return;
      if (this._playBuffer('hurt', 0.75)) return;
      this._tone(140, 0.32, 'sawtooth', 0.35, this.sfxGain, 45);
      this._tone(95, 0.28, 'square', 0.25, this.sfxGain, 40, 0.04);
    }

    playShieldBreak() {
      if (!this._canTriggerSfx('shieldBreak', 90)) return;
      this.init();
      this._tone(880, 0.22, 'sawtooth', 0.22, this.sfxGain, 220);
      this._tone(660, 0.24, 'triangle', 0.22, this.sfxGain, 180, 0.04);
    }

    playActTransition() {
      if (!this._canTriggerSfx('actTransition', 150)) return;
      if (this._playBuffer('actTransition', 0.78)) return;
      const notes = [440, 554.37, 659.25, 880];
      notes.forEach((n, i) => {
        this._tone(n, 0.26, 'triangle', 0.22, this.sfxGain, null, i * 0.07);
      });
    }

    playStageClear() {
      if (!this._canTriggerSfx('stageClear', 150)) return;
      if (this._playBuffer('stageClear', 0.8)) return;
      [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
        this._tone(f, 0.14, 'triangle', 0.22, this.sfxGain, null, idx * 0.08);
      });
    }

    playBossAttack() {
      if (!this._canTriggerSfx('bossAttack', 110)) return;
      this.init();
      this._tone(165, 0.14, 'sawtooth', 0.24, this.sfxGain, 110);
      this._tone(130, 0.2, 'sawtooth', 0.22, this.sfxGain, 80, 0.08);
    }

    playBossHit() {
      if (!this._canTriggerSfx('bossHit', 45)) return;
      this.init();
      this._tone(190, 0.09, 'square', 0.24, this.sfxGain, 95);
      this._tone(340, 0.1, 'triangle', 0.18, this.sfxGain, 620, 0.02);
    }

    playBossDefeat() {
      if (!this._canTriggerSfx('bossDefeat', 200)) return;
      if (this._playBuffer('victory', 0.85)) return;
      [220, 330, 440, 523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
        this._tone(f, 0.2, 'triangle', 0.26, this.sfxGain, null, idx * 0.09);
      });
    }

    playQuizCorrect() {
      if (!this._canTriggerSfx('quizCorrect', 90)) return;
      if (this._playBuffer('actTransition', 0.78)) return;
      [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
        this._tone(f, 0.14, 'triangle', 0.22, this.sfxGain, null, idx * 0.06);
      });
    }

    playQuizWrong() {
      if (!this._canTriggerSfx('quizWrong', 90)) return;
      if (this._playBuffer('hurt', 0.72)) return;
      this._tone(220, 0.14, 'sawtooth', 0.18, this.sfxGain);
      this._tone(165, 0.2, 'sawtooth', 0.18, this.sfxGain, null, 0.1);
    }

    playGiftOpen() {
      if (!this._canTriggerSfx('giftOpen', 120)) return;
      if (this._playBuffer('giftOpen', 0.82)) return;
      this.playVictory();
    }

    playCelebration() {
      if (!this._canTriggerSfx('celebration', 150)) return;
      if (this._playBuffer('celebration', 0.82)) return;
      this.playVictory();
    }

    playVictory() {
      if (!this._canTriggerSfx('victory', 180)) return;
      if (this._playBuffer('victory', 0.82)) return;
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
      if (!this._canTriggerSfx('gameover', 180)) return;
      this.init();
      const notes = [392, 349.23, 311.13, 261.63];
      notes.forEach((n, i) => {
        this._tone(n, 0.28, 'sawtooth', 0.18, this.sfxGain, null, i * 0.14);
      });
    }

    _haltMusicChannels() {
      if (this.musicTimer) {
        clearTimeout(this.musicTimer);
        this.musicTimer = null;
      }
      if (this.bgAudioEl) {
        this.bgAudioEl.pause();
      }
    }

    _startCc0Track(url) {
      if (typeof Audio === 'undefined' || !url) {
        this._startSynthLoop();
        return;
      }
      if (this.musicTimer) {
        clearTimeout(this.musicTimer);
        this.musicTimer = null;
      }
      if (this.bgAudioEl && this.activeTrackUrl === url) {
        this.bgAudioEl.volume = this._effectiveMusicGain();
        if (this.bgAudioEl.paused && this.musicEnabled && !this.muted && !this.musicPaused) {
          this.bgAudioEl.play().catch(() => this._startSynthLoop());
        }
        return;
      }
      if (this.bgAudioEl) {
        this.bgAudioEl.pause();
        this.bgAudioEl = null;
      }
      try {
        this.activeTrackUrl = url;
        const el = new Audio(url);
        el.loop = true;
        el.volume = this._effectiveMusicGain();
        this.bgAudioEl = el;
        el.play().catch(() => {
          this._startSynthLoop();
        });
      } catch {
        this._startSynthLoop();
      }
    }

    _startSynthLoop() {
      if (this.musicTimer || !this.musicPlaying) return;
      if (this.bgAudioEl) {
        this.bgAudioEl.pause();
      }
      this.stepIndex = 0;

      const melodies = {
        home: [659, 0, 659, 659, 0, 659, 784, 523, 587, 659, 0, 0, 698, 698, 659, 587],
        1: [659, 659, 659, 0, 659, 659, 659, 0, 659, 784, 523, 587, 659, 0, 0, 0],
        2: [587, 659, 784, 880, 784, 659, 587, 0, 659, 784, 880, 1046, 880, 784, 659, 0],
        3: [523, 0, 659, 784, 659, 0, 880, 784, 698, 659, 587, 523, 587, 659, 784, 0],
        4: [784, 784, 880, 1046, 987, 880, 784, 659, 784, 880, 1046, 1175, 1046, 987, 880, 784],
        boss: [220, 0, 261.63, 293.66, 329.63, 293.66, 261.63, 220, 196, 0, 246.94, 293.66, 349.23, 329.63, 293.66, 246.94],
      };
      const bass = [131, 0, 196, 0, 165, 0, 196, 0, 175, 0, 196, 0, 147, 0, 196, 0];
      const bossBass = [110, 110, 0, 110, 130.81, 0, 146.83, 130.81, 98, 98, 0, 98, 123.47, 0, 146.83, 164.81];

      const tick = () => {
        if (!this.musicPlaying) return;
        const isBoss = this.musicContext === 'boss';
        const isHome = this.musicContext === 'home';
        const intervalMs = isBoss ? 120 : isHome ? 210 : Math.max(125, 175 - (this.currentAct - 1) * 14);
        if (this.ctx && !this.muted && this.musicEnabled && !this.musicPaused) {
          const mel = isBoss ? melodies.boss : isHome ? melodies.home : (melodies[this.currentAct] || melodies[1]);
          const bSeq = isBoss ? bossBass : bass;
          const idx = this.stepIndex % 16;
          const note = mel[idx];
          const b = bSeq[idx];
          if (note > 0) {
            this._tone(
              note,
              isBoss ? 0.12 : 0.14,
              isBoss || this.currentAct >= 3 ? 'sawtooth' : 'triangle',
              isBoss ? 0.14 : 0.11,
              this.musicGain
            );
          }
          if (b > 0) {
            this._tone(b, 0.16, isBoss ? 'square' : 'sine', isBoss ? 0.14 : 0.18, this.musicGain);
          }
          if (idx % 2 === 1 && !isHome) {
            this._tone((isBoss ? 1800 : 2400) + (idx % 4) * 200, 0.035, 'sine', 0.035, this.musicGain);
          }
        }
        this.stepIndex++;
        this.musicTimer = setTimeout(tick, intervalMs);
      };
      tick();
    }

    _restartMusicChannel() {
      if (!this.musicEnabled || this.muted || this.musicPaused) return;
      if (this.musicContext === 'boss') {
        if (this.bgAudioEl) this.bgAudioEl.pause();
        this._startSynthLoop();
        return;
      }
      if (this.musicMode === 'cc0') {
        const trackUrl =
          this.musicContext === 'home'
            ? CC0_MUSIC_TRACKS.home
            : (CC0_MUSIC_TRACKS[this.currentAct] || CC0_MUSIC_TRACKS[1]);
        this._startCc0Track(trackUrl);
      } else {
        if (this.bgAudioEl) this.bgAudioEl.pause();
        this._startSynthLoop();
      }
    }

    startMusic() {
      this.init();
      this.musicPlaying = true;
      this.musicPaused = false;
      if (!this.musicEnabled || this.muted) return;
      this._restartMusicChannel();
    }

    stopMusic() {
      this.musicPlaying = false;
      this.musicPaused = false;
      this._haltMusicChannels();
      if (this.bgAudioEl) {
        this.bgAudioEl.currentTime = 0;
      }
    }
  }

  global.AudioEngine = AudioEngine;
})(window);
