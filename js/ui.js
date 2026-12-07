// UI Controller for Santa's 3-Minute Run to AARBEE Structures
(function (global) {
  const UI = {
    init(game) {
      this.game = game;
      this.screens = {
        title: document.getElementById('screen-title'),
        hud: document.getElementById('screen-hud'),
        pause: document.getElementById('screen-pause'),
        quiz: document.getElementById('screen-quiz'),
        end: document.getElementById('screen-end')
      };

      const nameInput = document.getElementById('player-name-input');
      const savedName = localStorage.getItem('aarbbee_player_name') || '';
      nameInput.value = savedName;
      game.playerName = savedName || 'Hero';

      document.getElementById('btn-start').addEventListener('click', () => {
        const val = (nameInput.value || '').trim() || 'Hero';
        game.playerName = val;
        localStorage.setItem('aarbbee_player_name', val);
        game.start();
      });
      document.querySelectorAll('.diff-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          document.querySelectorAll('.diff-btn').forEach((b) => b.classList.remove('active'));
          btn.classList.add('active');
          game.setDifficulty(btn.dataset.diff);
        });
      });
      document.getElementById('btn-resume').addEventListener('click', () => game.resume());
      document.getElementById('btn-restart-pause').addEventListener('click', () => game.start());
      document.getElementById('btn-retry').addEventListener('click', () => game.start());
      document.getElementById('btn-pause').addEventListener('click', () => game.pause());
      document.getElementById('btn-mute').addEventListener('click', () => {
        const muted = game.audio.toggleMute();
        this.updateMute(muted);
      });
      document.getElementById('btn-cam').addEventListener('click', () => {
        game.cameraMode = (game.cameraMode + 1) % 2;
      });
      document.getElementById('btn-gfx').addEventListener('click', () => {
        if (game.composer) {
          game.composer.enabled = !game.composer.enabled;
          this.showFloatingText(game.composer.enabled ? 'POST-FX: ULTRA' : 'POST-FX: OFF', '#38bdf8');
        }
      });
      document.getElementById('btn-nitro').addEventListener('click', () => game.triggerDash());

      document.getElementById('title-highscore').textContent = game.highScore.toLocaleString();
    },

    showScreen(name) {
      Object.keys(this.screens).forEach((k) => {
        this.screens[k].classList.toggle('active', k === name);
      });
    },

    setCutscene(active, caption = '') {
      const bars = document.getElementById('cinema-bars');
      const cap = document.getElementById('cinema-caption');
      if (bars) bars.classList.toggle('active', active);
      if (cap) cap.textContent = caption;
    },

    updateMute(muted) {
      const btn = document.getElementById('btn-mute');
      btn.style.opacity = muted ? '0.45' : '1';
    },

    showActBanner(text) {
      const el = document.getElementById('act-banner');
      el.textContent = text;
      el.classList.remove('show');
      void el.offsetWidth;
      el.classList.add('show');
    },

    showFloatingText(text, color = '#facc15') {
      const container = document.getElementById('floating-popups');
      const div = document.createElement('div');
      div.className = 'float-msg';
      div.textContent = text;
      div.style.color = color;
      container.appendChild(div);
      setTimeout(() => div.remove(), 1100);
    },

    flyGiftToCounter(worldPos, camera, icon = '🎁') {
      const hudGifts = document.getElementById('hud-gifts');
      if (!hudGifts) return;
      const v = worldPos.clone().project(camera);
      const startX = (v.x * 0.5 + 0.5) * window.innerWidth;
      const startY = (-v.y * 0.5 + 0.5) * window.innerHeight;
      const rect = hudGifts.getBoundingClientRect();
      const endX = rect.left + rect.width * 0.5;
      const endY = rect.top + rect.height * 0.5;

      const el = document.createElement('div');
      el.className = 'flying-gift';
      el.textContent = icon;
      el.style.left = `${startX}px`;
      el.style.top = `${startY}px`;
      document.body.appendChild(el);

      requestAnimationFrame(() => {
        el.style.transform = `translate(${endX - startX}px, ${endY - startY}px) scale(0.55) rotate(360deg)`;
        el.style.opacity = '0.2';
      });

      setTimeout(() => {
        el.remove();
        hudGifts.classList.remove('pop');
        void hudGifts.offsetWidth;
        hudGifts.classList.add('pop');
      }, 460);
    },

    updateHUD(game) {
      const mins = Math.floor(game.elapsed / 60);
      const secs = Math.floor(game.elapsed % 60);
      document.getElementById('hud-timer').textContent = `${mins}:${secs.toString().padStart(2, '0')}`;
      document.getElementById('hud-act-label').textContent = `ACT ${game.act} / 4`;

      const goal = game.goalDistance || 5400;
      const pct = Math.min(100, (game.worldDist / goal) * 100);
      document.getElementById('progress-fill').style.width = `${pct}%`;
      document.getElementById('progress-santa').style.left = `${pct}%`;

      document.getElementById('hud-score').textContent = game.score.toLocaleString();
      document.getElementById('hud-gifts').textContent = `${game.gifts} / ${game.giftGoal || 1062}`;
      document.getElementById('hud-combo').textContent = `x${game.combo}`;
      document.getElementById('hud-combo').classList.toggle('hot', game.combo >= 5);

      const maxL = game.maxLives !== undefined ? game.maxLives : 3;
      const heartSvg = (alive) => alive
        ? `<svg class="hud-heart-svg" viewBox="0 0 24 24"><defs><linearGradient id="gH" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#fb7185"/><stop offset="100%" stop-color="#be123c"/></linearGradient></defs><path d="M12 21s-7.5-4.8-9.5-9.2C.9 8.4 3 4.5 6.8 4.5c2.1 0 3.9 1.2 5.2 3 1.3-1.8 3.1-3 5.2-3 3.8 0 5.9 3.9 4.3 7.3C19.5 16.2 12 21 12 21z" fill="url(#gH)" stroke="#fecdd3" stroke-width="1"/></svg>`
        : `<svg class="hud-heart-svg dead" viewBox="0 0 24 24"><path d="M12 21s-7.5-4.8-9.5-9.2C.9 8.4 3 4.5 6.8 4.5c2.1 0 3.9 1.2 5.2 3 1.3-1.8 3.1-3 5.2-3 3.8 0 5.9 3.9 4.3 7.3C19.5 16.2 12 21 12 21z" fill="#1e293b" stroke="#475569" stroke-width="1"/></svg>`;
      let heartsHtml = '';
      for (let i = 0; i < maxL; i++) heartsHtml += heartSvg(i < game.lives);
      if (game.powers.shield) {
        heartsHtml += `<svg class="hud-heart-svg" viewBox="0 0 24 24"><path d="M12 2l8 4v6c0 5.2-3.4 9.7-8 11-4.6-1.3-8-5.8-8-11V6l8-4z" fill="#38bdf8" stroke="#bae6fd" stroke-width="1.5"/></svg>`;
      } else if (maxL === 0) {
        heartsHtml = `<span style="font-size:11px;color:#f43f5e;font-weight:900">1-HIT!</span>`;
      }
      document.getElementById('hud-lives').innerHTML = heartsHtml;

      // Active Powerups with 3D-styled badges
      const pBox = document.getElementById('powerups-active');
      const pills = [];
      if (game.powers.jetpack > 0) pills.push(`<span class="p-pill p-jet"><i class="p-dot"></i>JETPACK ${game.powers.jetpack.toFixed(1)}s</span>`);
      if (game.powers.magnet > 0) pills.push(`<span class="p-pill p-mag"><i class="p-dot"></i>MAGNET ${game.powers.magnet.toFixed(1)}s</span>`);
      if (game.powers.blaster > 0) pills.push(`<span class="p-pill p-bls"><i class="p-dot"></i>CANNON ${game.powers.blaster.toFixed(1)}s</span>`);
      if (game.powers.multiplier > 0) pills.push(`<span class="p-pill p-mul"><i class="p-dot"></i>2X SCORE ${game.powers.multiplier.toFixed(1)}s</span>`);
      if (game.powers.shield) pills.push(`<span class="p-pill p-shd"><i class="p-dot"></i>SHIELD ACTIVE</span>`);
      if (game.combo >= 5) pills.push(`<span class="p-pill p-mul"><i class="p-dot"></i>FEVER 1.5X</span>`);
      pBox.innerHTML = pills.join('');

      // 3-Stage Incremental Nitro Boost Bars (fills as you collect gifts!)
      const nBtn = document.getElementById('btn-nitro');
      const nLbl = document.getElementById('nitro-label');
      if (nBtn && nLbl) {
        nLbl.textContent = game.nitroStage > 0
          ? `STAGE ${game.nitroStage} BOOST!`
          : `NITRO (E) • ${game.nitroCharges}/3`;
        nBtn.classList.toggle('ready', game.nitroCharges > 0);
        const fillVal = game.nitroFill !== undefined ? game.nitroFill : game.nitroCharges;
        for (let s = 1; s <= 3; s++) {
          const seg = document.getElementById(`nitro-s${s}`);
          if (seg) {
            const pct = Math.max(0, Math.min(1, fillVal - (s - 1))) * 100;
            seg.classList.toggle('filled', pct >= 99.9);
            seg.style.background = pct >= 99.9
              ? 'linear-gradient(90deg, #0ea5e9, #facc15)'
              : `linear-gradient(90deg, #38bdf8 ${pct}%, rgba(255,255,255,0.14) ${pct}%)`;
          }
        }
      }
    },

    showEndScreen(victory, game) {
      this.showScreen('end');
      const pName = game.playerName || 'Hero';
      document.getElementById('end-title').textContent = victory
        ? `WELCOME TO AARBEE STRUCTURES HQ, ${pName.toUpperCase()}!`
        : `GREAT EFFORT, ${pName.toUpperCase()}!`;
      document.getElementById('end-subtitle').textContent = victory
        ? `Santa & ${pName} arrived safely at the AARBEE Structures Corporate Office!`
        : `Reached Act ${game.act} — Try again to reach AARBEE Structures Office!`;
      document.getElementById('santa-thanks').textContent = victory
        ? `🎅 "Ho Ho Ho, ${pName}! Thank you so much for guiding my Royal Chariot through snow mountains, swamps, cities, and monsters all the way to the AARBEE Structures HQ! Merry Christmas!"`
        : `🎅 "Ho Ho Ho, ${pName}! Thanks for helping me brave the wilds! Let's team up again and make it all the way to AARBEE Structures HQ!"`;
      document.getElementById('end-score').textContent = game.score.toLocaleString();
      const mins = Math.floor(game.elapsed / 60);
      const secs = Math.floor(game.elapsed % 60);
      document.getElementById('end-time').textContent = `${mins}:${secs.toString().padStart(2, '0')}`;
      document.getElementById('end-high').textContent = game.highScore.toLocaleString();
      document.getElementById('end-gifts').textContent = `${game.gifts} / ${game.giftGoal || 1062}`;
      document.getElementById('end-enemies').textContent = game.enemiesDefeated;
      document.getElementById('end-combo').textContent = `x${game.maxCombo}`;
      document.getElementById('end-purple-books').textContent = game.purpleCollected;
      document.getElementById('end-purple-answers').textContent = `${game.purpleCorrect} / ${game.purpleCollected}`;
      const stars = victory ? (game.lives === 3 ? '⭐⭐⭐' : game.lives === 2 ? '⭐⭐' : '⭐') : '❄️';
      document.getElementById('end-stars').textContent = stars;
    },

    showQuiz(question, duration, maxDuration = 10.0) {
      this.quizMaxDuration = maxDuration;
      document.getElementById('screen-quiz').classList.add('active');
      document.getElementById('quiz-question').textContent = question.q;
      const optBox = document.getElementById('quiz-options');
      optBox.innerHTML = '';
      question.options.forEach((optText, idx) => {
        const btn = document.createElement('button');
        btn.className = 'quiz-opt-btn';
        btn.innerHTML = `<span class="opt-key">${idx + 1}</span> ${optText}`;
        btn.addEventListener('click', () => this.game.answerQuiz(idx));
        optBox.appendChild(btn);
      });
      this.updateQuizTimer(duration, maxDuration);
    },

    updateQuizTimer(remaining, maxDuration) {
      const maxD = maxDuration || this.quizMaxDuration || 10.0;
      document.getElementById('quiz-timer-text').textContent = `${remaining.toFixed(1)}s`;
      const pct = Math.max(0, Math.min(100, (remaining / maxD) * 100));
      document.getElementById('quiz-timer-fill').style.width = `${pct}%`;
    },

    hideQuiz() {
      document.getElementById('screen-quiz').classList.remove('active');
    },

    startConfetti() {
      const canvas = document.getElementById('confetti-canvas');
      if (!canvas) return;
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
      canvas.classList.add('active');
      const ctx = canvas.getContext('2d');
      const colors = ['#facc15', '#38bdf8', '#ef4444', '#22c55e', '#a855f7', '#f472b6'];
      this._confetti = Array.from({ length: 160 }, () => ({
        x: Math.random() * canvas.width,
        y: -Math.random() * canvas.height,
        w: 7 + Math.random() * 7,
        h: 10 + Math.random() * 8,
        vx: (Math.random() - 0.5) * 3.5,
        vy: 3 + Math.random() * 4.5,
        rot: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 0.16,
        col: colors[Math.floor(Math.random() * colors.length)]
      }));
      this._confettiActive = true;
      const tick = () => {
        if (!this._confettiActive) return;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        for (const p of this._confetti) {
          p.x += p.vx;
          p.y += p.vy;
          p.rot += p.vr;
          if (p.y > canvas.height + 20) {
            p.y = -20;
            p.x = Math.random() * canvas.width;
          }
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.fillStyle = p.col;
          ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
          ctx.restore();
        }
        this._confettiRaf = requestAnimationFrame(tick);
      };
      tick();
    },

    stopConfetti() {
      this._confettiActive = false;
      if (this._confettiRaf) cancelAnimationFrame(this._confettiRaf);
      const canvas = document.getElementById('confetti-canvas');
      if (canvas) canvas.classList.remove('active');
    }
  };

  window.addEventListener('DOMContentLoaded', () => {
    const game = new global.AarbbeeGame(UI);
    UI.init(game);
    global._aarbbeeGame = game;
  });
})(window);
