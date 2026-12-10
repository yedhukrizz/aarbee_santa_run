// UI Controller for Santa's Christmas Run • AARBEE Structures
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
      this.modals = {
        howto: document.getElementById('modal-howto'),
        settings: document.getElementById('modal-settings')
      };
      this._activeModal = null;
      this._pausedByModal = false;
      this._snowRaf = null;
      this._snowFlakes = [];

      this._initLightsStrip();
      this._applyReducedMotionClass();

      const statusBanner = document.getElementById('game-status-banner');
      const loginView = document.getElementById('emp-login-view');
      const confirmView = document.getElementById('emp-confirm-view');
      const registerView = document.getElementById('emp-register-view');
      const activeView = document.getElementById('emp-active-view');
      const empIdInput = document.getElementById('emp-id-input');
      const btnEmpNext = document.getElementById('btn-emp-next');
      const empConfirmText = document.getElementById('emp-confirm-text');
      const btnEmpYes = document.getElementById('btn-emp-yes');
      const btnEmpNo = document.getElementById('btn-emp-no');
      const empRegisterLabel = document.getElementById('emp-register-label');
      const empNameInput = document.getElementById('emp-name-input');
      const btnEmpRegister = document.getElementById('btn-emp-register');
      const btnEmpRegBack = document.getElementById('btn-emp-reg-back');
      const empActiveBadge = document.getElementById('emp-active-badge');
      const empQuotaPill = document.getElementById('emp-quota-pill');
      const btnEmpSwitch = document.getElementById('btn-emp-switch');
      const btnStart = document.getElementById('btn-start');

      let pendingLookup = null;

      this.showStartError = (msg, isInfo = false) => {
        if (!statusBanner) return;
        if (!msg) {
          statusBanner.style.display = 'none';
          statusBanner.textContent = '';
          statusBanner.classList.remove('info');
          return;
        }
        statusBanner.style.display = 'block';
        statusBanner.classList.toggle('info', Boolean(isInfo));
        statusBanner.textContent = msg;
      };

      this.setStartBusy = (busy) => {
        if (btnStart) btnStart.classList.toggle('busy', Boolean(busy));
      };

      const setAuthView = (mode) => {
        if (loginView) loginView.style.display = mode === 'login' ? 'inline-flex' : 'none';
        if (confirmView) confirmView.style.display = mode === 'confirm' ? 'block' : 'none';
        if (registerView) registerView.style.display = mode === 'register' ? 'block' : 'none';
        if (activeView) activeView.style.display = mode === 'active' ? 'inline-flex' : 'none';
      };

      const updateStartQuotaUI = (remembered) => {
        if (!remembered) {
          if (empQuotaPill) {
            empQuotaPill.textContent = '';
            empQuotaPill.classList.remove('low', 'blocked');
          }
          if (btnStart) {
            btnStart.disabled = false;
            btnStart.classList.remove('locked');
          }
          return;
        }
        const limit = Math.max(1, Number(remembered.dailyLimit || 6));
        const used = Math.max(0, Number(remembered.dailyAttemptsUsed || 0));
        const rem = remembered.remainingAttempts !== undefined && remembered.remainingAttempts !== null
          ? Math.max(0, Number(remembered.remainingAttempts))
          : Math.max(0, limit - used);
        if (empQuotaPill) {
          empQuotaPill.textContent = rem > 0
            ? `${rem}/${limit} left today`
            : `0/${limit} left (Blocked today)`;
          empQuotaPill.classList.toggle('low', rem > 0 && rem <= 2);
          empQuotaPill.classList.toggle('blocked', rem <= 0);
        }
        if (btnStart) {
          btnStart.disabled = rem <= 0;
          btnStart.classList.toggle('locked', rem <= 0);
        }
        if (rem <= 0) {
          this.showStartError(`Daily limit reached (${used}/${limit} attempts used today). Blocked until 6:30 AM IST tomorrow or admin reset.`);
        }
      };

      const syncRememberedUI = () => {
        const remembered = global.CampaignAPI ? global.CampaignAPI.getRememberedPlayer() : null;
        if (remembered) {
          game.playerId = remembered.playerId;
          game.playerName = remembered.nickname;
          if (empActiveBadge) {
            empActiveBadge.textContent = `ID ${remembered.playerId} • ${remembered.nickname}`;
          }
          updateStartQuotaUI(remembered);
          setAuthView('active');
          return remembered;
        }
        game.playerId = '';
        game.playerName = '';
        updateStartQuotaUI(null);
        setAuthView('login');
        return null;
      };

      this.onSessionRequired = (msg) => {
        syncRememberedUI();
        this.showStartError(msg || 'Please sign in with your 4-digit Employee ID.');
        setTimeout(() => empIdInput?.focus(), 40);
      };

      const refreshGameStatus = async () => {
        if (!global.CampaignAPI) return;
        const st = await global.CampaignAPI.getGameStatus();
        if (st && st.ok && !st.is_open) {
          if (!st.game_enabled) {
            this.showStartError('The game is currently paused by the event administrator.');
          } else {
            this.showStartError(`Game hours are ${st.open_window || '6:30 AM – 1:30 AM IST'}. Come back during open hours.`);
          }
          return;
        }
        const remembered = global.CampaignAPI.getRememberedPlayer();
        if (remembered) {
          const lp = await global.CampaignAPI.lookupPlayer(remembered.playerId);
          if (lp && lp.ok && lp.exists) {
            if (lp.disabled) {
              global.CampaignAPI.clearRememberedPlayer();
              syncRememberedUI();
              this.showStartError('This Employee ID has been disabled by the administrator.');
              return;
            }
            global.CampaignAPI.saveRememberedPlayer({
              playerId: remembered.playerId,
              nickname: lp.nickname || remembered.nickname,
              attempts: lp.attempts || 0,
              dailyAttemptsUsed: lp.daily_attempts_used || 0,
              dailyLimit: lp.daily_limit || 6,
              remainingAttempts: lp.remaining_attempts,
            });
            this.showStartError('');
            syncRememberedUI();
          }
        }
      };

      const handleEmployeeLookup = async () => {
        if (!global.CampaignAPI) return false;
        const raw = (empIdInput?.value || '').trim();
        if (!global.CampaignAPI.isValidEmployeeId(raw)) {
          this.showStartError('Employee ID must be exactly 4 digits (e.g. 1042).');
          empIdInput?.focus();
          return false;
        }
        this.showStartError('');
        if (btnEmpNext) btnEmpNext.disabled = true;
        const res = await global.CampaignAPI.lookupPlayer(raw);
        if (btnEmpNext) btnEmpNext.disabled = false;

        if (!res || !res.ok) {
          this.showStartError((res && res.error) || 'Could not verify Employee ID. Check connection.');
          return false;
        }
        if (res.disabled) {
          this.showStartError('This Employee ID has been disabled by the administrator.');
          return false;
        }
        const limit = Number(res.daily_limit || 6);
        const dailyUsed = Number(res.daily_attempts_used || 0);
        const rem = res.remaining_attempts !== undefined && res.remaining_attempts !== null
          ? Number(res.remaining_attempts)
          : Math.max(0, limit - dailyUsed);
        if (res.exists) {
          const att = Number(res.attempts || 0);
          pendingLookup = {
            playerId: raw,
            nickname: res.nickname,
            attempts: att,
            dailyAttemptsUsed: dailyUsed,
            dailyLimit: limit,
            remainingAttempts: rem,
          };
          if (empConfirmText) {
            const quotaMsg = rem > 0
              ? `${rem} of ${limit} attempts left today`
              : `0/${limit} left today — daily limit reached`;
            empConfirmText.textContent = `ID ${raw} used by ${res.nickname} (${quotaMsg}). Is this you?`;
          }
          setAuthView('confirm');
          return false;
        }
        pendingLookup = {
          playerId: raw,
          nickname: '',
          attempts: 0,
          dailyAttemptsUsed: 0,
          dailyLimit: limit,
          remainingAttempts: limit,
        };
        if (empRegisterLabel) {
          empRegisterLabel.textContent = `New ID ${raw} — enter your Name once to register:`;
        }
        if (empNameInput) empNameInput.value = '';
        setAuthView('register');
        setTimeout(() => empNameInput?.focus(), 40);
        return false;
      };

      empIdInput?.addEventListener('input', () => {
        empIdInput.value = empIdInput.value.replace(/\D/g, '').slice(0, 4);
      });
      empIdInput?.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          handleEmployeeLookup();
        }
      });
      btnEmpNext?.addEventListener('click', () => {
        game.audio.init();
        game.audio.playInteract();
        handleEmployeeLookup();
      });

      btnEmpYes?.addEventListener('click', () => {
        game.audio.init();
        game.audio.playInteract();
        if (!pendingLookup || !global.CampaignAPI) return;
        global.CampaignAPI.saveRememberedPlayer(pendingLookup);
        pendingLookup = null;
        this.showStartError('');
        syncRememberedUI();
      });

      btnEmpNo?.addEventListener('click', () => {
        game.audio.init();
        game.audio.playInteract();
        pendingLookup = null;
        if (empIdInput) empIdInput.value = '';
        setAuthView('login');
        setTimeout(() => empIdInput?.focus(), 40);
      });

      const submitNewRegistration = async () => {
        if (!pendingLookup || !global.CampaignAPI) return;
        const nameVal = (empNameInput?.value || '').trim();
        if (!nameVal) {
          this.showStartError('Please enter your Name to register this Employee ID.');
          empNameInput?.focus();
          return;
        }
        if (btnEmpRegister) {
          btnEmpRegister.disabled = true;
          btnEmpRegister.textContent = 'Saving...';
        }
        this.showStartError('');
        const res = await global.CampaignAPI.registerPlayer({
          playerId: pendingLookup.playerId,
          nickname: nameVal,
        });
        if (btnEmpRegister) {
          btnEmpRegister.disabled = false;
          btnEmpRegister.textContent = 'Save';
        }
        if (!res || !res.ok) {
          this.showStartError((res && res.error) || 'Could not register Employee ID right now. Check connection.');
          return;
        }
        global.CampaignAPI.saveRememberedPlayer({
          playerId: res.player_id || pendingLookup.playerId,
          nickname: res.nickname || nameVal,
          attempts: res.attempts || 0,
          dailyAttemptsUsed: res.daily_attempts_used || 0,
          dailyLimit: res.daily_limit || 6,
          remainingAttempts: res.remaining_attempts,
        });
        pendingLookup = null;
        this.showStartError('');
        syncRememberedUI();
      };

      btnEmpRegister?.addEventListener('click', () => {
        game.audio.init();
        game.audio.playInteract();
        submitNewRegistration();
      });
      empNameInput?.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          submitNewRegistration();
        }
      });
      btnEmpRegBack?.addEventListener('click', () => {
        game.audio.init();
        game.audio.playInteract();
        pendingLookup = null;
        setAuthView('login');
        setTimeout(() => empIdInput?.focus(), 40);
      });

      btnEmpSwitch?.addEventListener('click', () => {
        game.audio.init();
        game.audio.playInteract();
        global.CampaignAPI?.clearRememberedPlayer();
        pendingLookup = null;
        if (empIdInput) empIdInput.value = '';
        this.showStartError('');
        syncRememberedUI();
        setTimeout(() => empIdInput?.focus(), 40);
      });

      const sendPresenceHeartbeat = () => {
        if (!global.CampaignAPI || !game.playerId) return;
        const ses = game.campaignSession;
        const activeSid = ses && !ses.completed && !ses.failedReported && game.state !== 'title' && game.state !== 'gameover' && game.state !== 'victory'
          ? ses.sessionId
          : null;
        global.CampaignAPI.heartbeat({
          playerId: game.playerId,
          sessionId: activeSid,
          act: activeSid ? (game.act || 1) : null,
        });
      };

      this.syncRememberedUI = syncRememberedUI;
      this.refreshGameStatus = refreshGameStatus;
      this.sendPresenceHeartbeat = sendPresenceHeartbeat;
      syncRememberedUI();
      refreshGameStatus();
      sendPresenceHeartbeat();
      global.CampaignAPI?.flushPendingSubmissions();

      // Re-check shared-PC expiry (3:30 PM & 1:30 AM) + send live online/playing heartbeat every 20s
      setInterval(() => {
        if (game.state === 'title' && game.playerId) {
          const stillValid = global.CampaignAPI ? global.CampaignAPI.getRememberedPlayer() : null;
          if (!stillValid) {
            syncRememberedUI();
            this.showStartError('Shift boundary reached — please re-enter your Employee ID.', true);
            return;
          }
        }
        if (game.playerId) {
          sendPresenceHeartbeat();
        }
      }, 20000);

      // Autoplay-compliant unlock: start Home Screen Christmas music on first valid user interaction
      const onFirstGesture = () => {
        if (game.state === 'title') {
          game.audio.unlockAndStartHomeMusic();
        } else {
          game.audio.init();
        }
        window.removeEventListener('pointerdown', onFirstGesture);
        window.removeEventListener('keydown', onFirstGesture);
      };
      window.addEventListener('pointerdown', onFirstGesture, { passive: true });
      window.addEventListener('keydown', onFirstGesture);

      // Home & Gameplay Start
      btnStart?.addEventListener('click', async () => {
        game.audio.init();
        game.audio.playInteract();
        const remembered = global.CampaignAPI ? global.CampaignAPI.getRememberedPlayer() : null;
        if (!remembered) {
          if (loginView && loginView.style.display !== 'none' && empIdInput?.value.trim()) {
            await handleEmployeeLookup();
          } else {
            this.showStartError('Please enter and confirm your 4-digit Employee ID first.');
            empIdInput?.focus();
          }
          return;
        }
        this.showStartError('');
        game.start();
      });

      const diffHints = {
        easy: '4 Hearts • Relaxed Speed • 14s Quiz Timer',
        normal: '3 Hearts • Classic Speed • 10s Quiz Timer',
        hardcore: '3 Hearts • Fast Pace • 1.5× Score',
        legend: '3 Hearts + Star Shield • Hyper Speed • 2.5× Score'
      };
      const perkHintEl = document.getElementById('diff-perk-hint');
      document.querySelectorAll('.diff-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          game.audio.init();
          game.audio.playInteract();
          document.querySelectorAll('.diff-btn').forEach((b) => b.classList.remove('active'));
          btn.classList.add('active');
          const d = btn.dataset.diff;
          game.setDifficulty(d);
          if (perkHintEl && diffHints[d]) perkHintEl.textContent = diffHints[d];
        });
      });

      // Pause & End Screen actions
      document.getElementById('btn-resume')?.addEventListener('click', () => {
        game.audio.playInteract();
        game.resume();
      });
      document.getElementById('btn-restart-pause')?.addEventListener('click', () => {
        game.audio.playInteract();
        game.start();
      });
      document.getElementById('btn-pause-home')?.addEventListener('click', () => {
        game.audio.playInteract();
        game.returnToHome();
      });
      document.getElementById('btn-retry')?.addEventListener('click', () => {
        game.audio.playInteract();
        game.start();
      });
      document.getElementById('btn-end-home')?.addEventListener('click', () => {
        game.audio.playInteract();
        game.returnToHome();
      });

      // HUD buttons
      document.getElementById('btn-pause')?.addEventListener('click', () => {
        game.audio.playInteract();
        game.pause();
      });
      const toggleMuteAll = () => {
        game.audio.init();
        const muted = game.audio.toggleMute();
        this.updateMute(muted);
        if (!muted) game.audio.playInteract();
      };
      document.getElementById('btn-mute')?.addEventListener('click', toggleMuteAll);
      document.getElementById('btn-home-mute')?.addEventListener('click', toggleMuteAll);

      document.getElementById('btn-cam')?.addEventListener('click', () => {
        game.audio.playInteract();
        game.cameraMode = (game.cameraMode + 1) % 2;
      });
      document.getElementById('btn-gfx')?.addEventListener('click', () => {
        game.audio.playInteract();
        if (game.composer) {
          game.composer.enabled = !game.composer.enabled;
          this.showFloatingText(game.composer.enabled ? 'POST-FX: ULTRA' : 'POST-FX: OFF', '#38bdf8');
        }
      });
      document.getElementById('btn-nitro')?.addEventListener('click', () => game.triggerDash());
      document.getElementById('btn-slowmo')?.addEventListener('click', () => game.triggerSlowMo());
      document.getElementById('btn-shoot')?.addEventListener('click', () => game.fireSnowball());
      document.getElementById('btn-touch-left')?.addEventListener('click', () => game.moveLane(-1));
      document.getElementById('btn-touch-right')?.addEventListener('click', () => game.moveLane(1));
      document.getElementById('btn-touch-jump')?.addEventListener('click', () => game.jump());
      document.getElementById('btn-touch-slide')?.addEventListener('click', () => game.slide());

      // Instructions & Settings Modals
      ['btn-home-howto', 'btn-pause-howto'].forEach((id) => {
        document.getElementById(id)?.addEventListener('click', () => {
          game.audio.init();
          game.audio.playInteract();
          this.openModal('howto');
        });
      });
      ['btn-home-settings', 'btn-hud-settings', 'btn-pause-settings'].forEach((id) => {
        document.getElementById(id)?.addEventListener('click', () => {
          game.audio.init();
          game.audio.playInteract();
          this.openModal('settings');
        });
      });

      document.getElementById('btn-howto-close')?.addEventListener('click', () => {
        game.audio.playInteract();
        this.closeTopModal();
      });
      document.getElementById('btn-settings-close')?.addEventListener('click', () => {
        game.audio.playInteract();
        this.closeTopModal();
      });

      Object.keys(this.modals).forEach((key) => {
        this.modals[key]?.addEventListener('click', (e) => {
          if (e.target === this.modals[key]) {
            this.closeTopModal();
          }
        });
      });

      this._bindSettingsControls();

      document.getElementById('btn-retry-save')?.addEventListener('click', () => {
        game.audio.playInteract();
        game.retryVictorySave && game.retryVictorySave();
      });

      const hsEl = document.getElementById('title-highscore');
      if (hsEl) hsEl.textContent = game.highScore.toLocaleString();
      this.updateMute(game.audio.muted);
      this.startTitleSnow();

      // Secret Easter-egg trigger for hidden leaderboard: tap title logo 5 times within 3s or press Ctrl+Shift+L
      let eggCount = 0;
      let eggTimer = null;
      const onEggTap = () => {
        eggCount += 1;
        clearTimeout(eggTimer);
        eggTimer = setTimeout(() => { eggCount = 0; }, 3000);
        if (eggCount >= 5) {
          eggCount = 0;
          clearTimeout(eggTimer);
          window.location.href = './lb-80b9e335f2.html';
        }
      };
      document.getElementById('brand-easter-egg')?.addEventListener('click', onEggTap);
      window.addEventListener('keydown', (e) => {
        const activeTag = document.activeElement && document.activeElement.tagName;
        const isTyping = activeTag === 'INPUT' || activeTag === 'TEXTAREA';
        if (!isTyping && game.state !== 'playing' && game.state !== 'boss' && e.ctrlKey && e.shiftKey && e.key && e.key.toLowerCase() === 'l') {
          e.preventDefault();
          window.location.href = './lb-80b9e335f2.html';
        }
      });
    },

    _initLightsStrip() {
      const strip = document.getElementById('xmas-lights-strip');
      if (!strip || strip.childElementCount > 0) return;
      const colors = ['red', 'green', 'gold', 'cyan'];
      for (let i = 0; i < 24; i++) {
        const bulb = document.createElement('span');
        bulb.className = `xmas-bulb ${colors[i % colors.length]}`;
        strip.appendChild(bulb);
      }
    },

    _applyReducedMotionClass() {
      document.body.classList.toggle('reduced-motion', Boolean(this.game?.audio?.reducedMotion));
    },

    _bindSettingsControls() {
      const elMuted = document.getElementById('set-muted');
      const elMusicEn = document.getElementById('set-music-enabled');
      const elSfxEn = document.getElementById('set-sfx-enabled');
      const elMaster = document.getElementById('set-master-vol');
      const elMusicVol = document.getElementById('set-music-vol');
      const elSfxVol = document.getElementById('set-sfx-vol');
      const elMasterVal = document.getElementById('set-master-val');
      const elMusicVal = document.getElementById('set-music-val');
      const elSfxVal = document.getElementById('set-sfx-val');
      const elPostFx = document.getElementById('set-postfx');
      const elReduced = document.getElementById('set-reduced-motion');

      const applyFromForm = () => {
        const master = Number(elMaster?.value || 75) / 100;
        const music = Number(elMusicVol?.value || 70) / 100;
        const sfx = Number(elSfxVol?.value || 85) / 100;
        if (elMasterVal) elMasterVal.textContent = `${Math.round(master * 100)}%`;
        if (elMusicVal) elMusicVal.textContent = `${Math.round(music * 100)}%`;
        if (elSfxVal) elSfxVal.textContent = `${Math.round(sfx * 100)}%`;

        this.game.audio.applySettings({
          muted: Boolean(elMuted?.checked),
          musicEnabled: Boolean(elMusicEn?.checked),
          sfxEnabled: Boolean(elSfxEn?.checked),
          masterVolume: master,
          musicVolume: music,
          sfxVolume: sfx,
          reducedMotion: Boolean(elReduced?.checked)
        });
        if (this.game.composer && elPostFx) {
          this.game.composer.enabled = Boolean(elPostFx.checked);
        }
        this.updateMute(this.game.audio.muted);
        this._applyReducedMotionClass();
        if (this.game.state === 'title') {
          if (this.game.audio.reducedMotion) this.stopTitleSnow();
          else this.startTitleSnow();
        }
      };

      [elMuted, elMusicEn, elSfxEn, elMaster, elMusicVol, elSfxVol, elPostFx, elReduced].forEach((el) => {
        el?.addEventListener('input', applyFromForm);
        el?.addEventListener('change', applyFromForm);
      });
    },

    _syncSettingsForm() {
      const s = this.game.audio.getSettings();
      const elMuted = document.getElementById('set-muted');
      const elMusicEn = document.getElementById('set-music-enabled');
      const elSfxEn = document.getElementById('set-sfx-enabled');
      const elMaster = document.getElementById('set-master-vol');
      const elMusicVol = document.getElementById('set-music-vol');
      const elSfxVol = document.getElementById('set-sfx-vol');
      const elMasterVal = document.getElementById('set-master-val');
      const elMusicVal = document.getElementById('set-music-val');
      const elSfxVal = document.getElementById('set-sfx-val');
      const elPostFx = document.getElementById('set-postfx');
      const elReduced = document.getElementById('set-reduced-motion');

      if (elMuted) elMuted.checked = s.muted;
      if (elMusicEn) elMusicEn.checked = s.musicEnabled;
      if (elSfxEn) elSfxEn.checked = s.sfxEnabled;
      if (elMaster) elMaster.value = Math.round(s.masterVolume * 100);
      if (elMusicVol) elMusicVol.value = Math.round(s.musicVolume * 100);
      if (elSfxVol) elSfxVol.value = Math.round(s.sfxVolume * 100);
      if (elMasterVal) elMasterVal.textContent = `${Math.round(s.masterVolume * 100)}%`;
      if (elMusicVal) elMusicVal.textContent = `${Math.round(s.musicVolume * 100)}%`;
      if (elSfxVal) elSfxVal.textContent = `${Math.round(s.sfxVolume * 100)}%`;
      if (elPostFx) elPostFx.checked = this.game.composer ? this.game.composer.enabled : true;
      if (elReduced) elReduced.checked = Boolean(s.reducedMotion);
    },

    hasOpenModal() {
      return Boolean(this._activeModal);
    },

    openModal(name) {
      const modal = this.modals[name];
      if (!modal) return;
      if (name === 'settings') this._syncSettingsForm();
      if (this.game.state === 'playing' || this.game.state === 'boss') {
        this._pausedByModal = true;
        this.game.pausedFromState = this.game.state;
        this.game.state = 'paused';
        this.game.audio.setPaused(true);
      }
      this._activeModal = name;
      Object.keys(this.modals).forEach((k) => {
        this.modals[k]?.classList.toggle('active', k === name);
      });
    },

    closeTopModal() {
      if (!this._activeModal) return;
      const modal = this.modals[this._activeModal];
      modal?.classList.remove('active');
      this._activeModal = null;
      if (this._pausedByModal && this.game.state === 'paused') {
        this._pausedByModal = false;
        this.game.resume();
      }
    },

    startTitleSnow(canvasId = 'title-snow-canvas') {
      if (this.game?.audio?.reducedMotion) return;
      this.stopTitleSnow();
      const canvas = document.getElementById(canvasId);
      if (!canvas) return;
      this._activeSnowCanvasId = canvasId;
      const resize = () => {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
      };
      resize();
      if (!this._snowBound) {
        this._snowBound = true;
        window.addEventListener('resize', () => {
          const active = document.getElementById(this._activeSnowCanvasId || 'title-snow-canvas');
          if (active) {
            active.width = window.innerWidth;
            active.height = window.innerHeight;
          }
        });
      }
      if (!this._snowFlakes.length) {
        this._snowFlakes = Array.from({ length: 75 }, () => ({
          x: Math.random() * canvas.width,
          y: Math.random() * canvas.height,
          r: 1.6 + Math.random() * 2.8,
          vx: (Math.random() - 0.5) * 0.45,
          vy: 0.65 + Math.random() * 1.15,
          a: 0.45 + Math.random() * 0.5
        }));
      }
      const ctx = canvas.getContext('2d');
      const step = () => {
        const isTitle = canvasId === 'title-snow-canvas' && this.screens.title?.classList.contains('active');
        const isEnd = canvasId === 'end-snow-canvas' && this.screens.end?.classList.contains('active');
        if ((!isTitle && !isEnd) || this.game?.audio?.reducedMotion) {
          this._snowRaf = null;
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          return;
        }
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        for (const f of this._snowFlakes) {
          f.x += f.vx;
          f.y += f.vy;
          if (f.y > canvas.height + 6) {
            f.y = -6;
            f.x = Math.random() * canvas.width;
          }
          if (f.x < -6) f.x = canvas.width + 6;
          if (f.x > canvas.width + 6) f.x = -6;
          ctx.fillStyle = `rgba(255, 255, 255, ${Math.min(1, f.a + 0.15)})`;
          ctx.beginPath();
          ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
          ctx.fill();
        }
        this._snowRaf = requestAnimationFrame(step);
      };
      this._snowRaf = requestAnimationFrame(step);
    },

    stopTitleSnow() {
      if (this._snowRaf) {
        cancelAnimationFrame(this._snowRaf);
        this._snowRaf = null;
      }
      ['title-snow-canvas', 'end-snow-canvas'].forEach((id) => {
        const canvas = document.getElementById(id);
        if (canvas) {
          const ctx = canvas.getContext('2d');
          ctx?.clearRect(0, 0, canvas.width, canvas.height);
        }
      });
    },

    showScreen(name) {
      Object.keys(this.screens).forEach((k) => {
        this.screens[k]?.classList.toggle('active', k === name);
      });
      if (name === 'title') {
        const hsEl = document.getElementById('title-highscore');
        if (hsEl && this.game) hsEl.textContent = this.game.highScore.toLocaleString();
        this.syncRememberedUI && this.syncRememberedUI();
        this.refreshGameStatus && this.refreshGameStatus();
        this.startTitleSnow('title-snow-canvas');
      } else if (name === 'end') {
        this.startTitleSnow('end-snow-canvas');
      } else {
        this.stopTitleSnow();
      }
    },

    setCutscene(active, caption = '') {
      const bars = document.getElementById('cinema-bars');
      const cap = document.getElementById('cinema-caption');
      if (bars) bars.classList.toggle('active', active);
      if (cap) cap.textContent = caption;
      document.body.classList.toggle('in-cutscene', Boolean(active));
    },

    updateMute(muted) {
      const btn = document.getElementById('btn-mute');
      if (btn) btn.style.opacity = muted ? '0.45' : '1';
      const homeMuteBtn = document.getElementById('btn-home-mute');
      if (homeMuteBtn) {
        homeMuteBtn.classList.toggle('is-muted', Boolean(muted));
        homeMuteBtn.title = muted ? 'Muted (M)' : 'Sound On (M)';
      }
      const homeLabel = document.getElementById('home-mute-label');
      if (homeLabel) homeLabel.textContent = muted ? 'Muted' : 'Sound On';
    },

    showActBanner(title, sub = '') {
      const el = document.getElementById('act-banner');
      const subEl = document.getElementById('act-banner-sub');
      const titleEl = document.getElementById('act-banner-title');
      if (!el) return;
      if (subEl) {
        subEl.textContent = sub;
        subEl.style.display = sub ? 'block' : 'none';
      }
      if (titleEl) titleEl.textContent = title;
      el.classList.remove('show');
      void el.offsetWidth;
      el.classList.add('show');
    },

    updateBossHUD(boss) {
      const bar = document.getElementById('boss-hud-bar');
      if (!bar) return;
      if (!boss || boss.defeated) {
        bar.classList.remove('active');
        return;
      }
      bar.classList.add('active');
      const nameEl = document.getElementById('boss-hud-name');
      const fillEl = document.getElementById('boss-hp-fill');
      const warnEl = document.getElementById('boss-warning-tag');
      if (nameEl) nameEl.textContent = `🤖 THE STEEL GUARDIAN • PHASE ${boss.phase}/3`;
      if (fillEl) {
        const pct = Math.max(0, Math.min(100, (boss.hp / boss.maxHp) * 100));
        fillEl.style.width = `${pct}%`;
      }
      if (warnEl) {
        warnEl.textContent = boss.warningText || '';
        warnEl.classList.toggle('show', Boolean(boss.warningText));
      }
    },

    showFloatingText(text, color = '#facc15') {
      const container = document.getElementById('floating-popups');
      if (!container) return;
      while (container.childElementCount >= 3) {
        container.firstElementChild?.remove();
      }
      const div = document.createElement('div');
      div.className = 'float-msg';
      div.textContent = text;
      div.style.color = color;
      container.appendChild(div);
      setTimeout(() => div.remove(), 1100);
    },

    flyGiftToCounter(worldPos, camera, icon = '🎁') {
      const hudGifts = document.getElementById('hud-gifts');
      const hudScore = document.getElementById('hud-score');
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
      el.style.transform = 'translate(0px, 0px) scale(1.35) rotate(-18deg)';
      document.body.appendChild(el);

      requestAnimationFrame(() => {
        el.style.transform = `translate(${endX - startX}px, ${endY - startY}px) scale(0.55) rotate(360deg)`;
        el.style.opacity = '0.25';
      });

      setTimeout(() => {
        el.remove();
        [hudGifts, hudScore].forEach((node) => {
          if (!node) return;
          node.classList.remove('pop');
          void node.offsetWidth;
          node.classList.add('pop');
        });
      }, 420);
    },

    updateHUD(game) {
      const mins = Math.floor(game.elapsed / 60);
      const secs = Math.floor(game.elapsed % 60);
      document.getElementById('hud-timer').textContent = `${mins}:${secs.toString().padStart(2, '0')}`;
      document.getElementById('hud-act-label').textContent = game.state === 'boss' ? 'FINAL BOSS' : `ACT ${game.act} / 4`;

      const goal = game.goalDistance || 5400;
      const pct = game.state === 'boss' ? 100 : Math.min(100, (game.worldDist / goal) * 100);
      document.getElementById('progress-fill').style.width = `${pct}%`;
      document.getElementById('progress-santa').style.left = `${pct}%`;

      document.getElementById('hud-score').textContent = game.score.toLocaleString();
      document.getElementById('hud-gifts').textContent = `${game.gifts} / ${game.giftGoal || 1062}`;
      const booksEl = document.getElementById('hud-books');
      if (booksEl) booksEl.textContent = `${game.purpleCollected} / ${game.purpleGoal || 8}`;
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

      const pBox = document.getElementById('powerups-active');
      const pills = [];
      if (game.powers.jetpack > 0) pills.push(`<span class="p-pill p-jet"><i class="p-dot"></i>JETPACK ${game.powers.jetpack.toFixed(1)}s</span>`);
      if (game.powers.magnet > 0) pills.push(`<span class="p-pill p-mag"><i class="p-dot"></i>MAGNET ${game.powers.magnet.toFixed(1)}s</span>`);
      if (game.powers.blaster > 0) pills.push(`<span class="p-pill p-bls"><i class="p-dot"></i>CANNON ${game.powers.blaster.toFixed(1)}s</span>`);
      if (game.powers.multiplier > 0) pills.push(`<span class="p-pill p-mul"><i class="p-dot"></i>2X SCORE ${game.powers.multiplier.toFixed(1)}s</span>`);
      if (game.powers.shield) pills.push(`<span class="p-pill p-shd"><i class="p-dot"></i>SHIELD ACTIVE</span>`);
      if (game.combo >= 5) pills.push(`<span class="p-pill p-mul"><i class="p-dot"></i>FEVER 1.5X</span>`);
      pBox.innerHTML = pills.join('');

      const sBtn = document.getElementById('btn-slowmo');
      const sLbl = document.getElementById('slowmo-label');
      if (sBtn && sLbl) {
        const sCharges = game.slowMoCharges !== undefined ? game.slowMoCharges : 2;
        sLbl.textContent = game.slowMoTimer > 0
          ? `SLOW-MO ${game.slowMoTimer.toFixed(1)}s`
          : `SLOW-MO (Q) • ${sCharges}/2`;
        sBtn.classList.toggle('ready', sCharges > 0);
        sBtn.classList.toggle('active', game.slowMoTimer > 0);
        const sFill = game.slowMoFill !== undefined ? game.slowMoFill : sCharges;
        for (let s = 1; s <= 2; s++) {
          const seg = document.getElementById(`slowmo-s${s}`);
          if (seg) seg.classList.toggle('filled', sFill >= s);
        }
      }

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
            const pctFill = Math.max(0, Math.min(1, fillVal - (s - 1))) * 100;
            seg.classList.toggle('filled', pctFill >= 99.9);
            seg.style.background = pctFill >= 99.9
              ? 'linear-gradient(90deg, #0ea5e9, #facc15)'
              : `linear-gradient(90deg, #38bdf8 ${pctFill}%, rgba(255,255,255,0.14) ${pctFill}%)`;
          }
        }
      }
    },

    showEndScreen(victory, game) {
      this.showScreen('end');
      if (victory) this.startConfetti();
      else this.stopConfetti();
      const screenEnd = document.getElementById('screen-end');
      if (screenEnd) screenEnd.classList.toggle('is-fail', !victory);
      const bgImg = document.querySelector('#screen-end .end-bg-img');
      if (bgImg) {
        bgImg.src = victory ? 'assets/ui-assets/end/end_bg.jpg' : 'assets/ui-assets/end/crash_bg.jpg';
      }
      const endSantaImg = document.querySelector('#screen-end .end-santa-img');
      if (endSantaImg) {
        endSantaImg.src = victory ? 'assets/ui-assets/end/santa_chair.png' : 'assets/ui-assets/end/santa_crash.png';
        endSantaImg.alt = victory ? 'Santa delivering gifts at Aarbee' : 'Santa sleigh crash';
      }
      const pName = game.playerName || 'Hero';
      const statusPill = document.getElementById('end-status-pill');
      if (statusPill) {
        statusPill.textContent = victory ? '🏆 VICTORY • AARBEE HQ' : '❄️ GAME OVER';
        statusPill.classList.toggle('gameover', !victory);
      }
      const rankPill = document.getElementById('end-rank-pill');
      const retrySaveBtn = document.getElementById('btn-retry-save');
      if (retrySaveBtn) retrySaveBtn.style.display = 'none';
      if (rankPill) {
        rankPill.classList.remove('saved', 'error');
        if (victory) {
          rankPill.style.display = 'inline-block';
          rankPill.textContent = '⏳ Saving…';
        } else {
          rankPill.style.display = 'none';
          rankPill.textContent = '';
        }
      }
      document.getElementById('end-title').textContent = victory
        ? `Thank You, ${pName}!`
        : `Oops! Nice try, ${pName}. Try again!`;
      if (statusPill) {
        statusPill.textContent = victory
          ? `🎄 MERRY CHRISTMAS • AARBEE HQ`
          : `❄️ SLEIGH CRASHED • ACT ${game.act}`;
        statusPill.classList.toggle('gameover', !victory);
      }
      const bookGoal = game.purpleGoal || 8;
      const booksGot = game.purpleCollected || 0;
      document.getElementById('end-subtitle').textContent = victory
        ? `Thank you for helping Santa reach AARBEE Structures safely! Wishing you a joyful Merry Christmas & Happy New Year!`
        : `Santa's sleigh took a tumble — give it another run to reach AARBEE HQ!`;
      document.getElementById('santa-thanks').textContent = victory
        ? `🎅 "Merry Christmas, ${pName}! Thank you for helping Santa reach AARBEE Structures safely!"`
        : `🎅 "Ho Ho Ho, ${pName}! Score: ${game.score.toLocaleString()} • Let's hop back on the sleigh and try again!"`;
      document.getElementById('end-score').textContent = game.score.toLocaleString();
      const mins = Math.floor(game.elapsed / 60);
      const secs = Math.floor(game.elapsed % 60);
      document.getElementById('end-time').textContent = `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
      document.getElementById('end-high').textContent = game.highScore.toLocaleString();
      const companyTopEl = document.getElementById('end-company-top');
      if (companyTopEl) {
        let localTop = Math.max(game.highScore || 0, game.score || 0);
        if (global.CampaignAPI && typeof global.CampaignAPI.updateCachedCompanyTopScore === 'function') {
          localTop = global.CampaignAPI.updateCachedCompanyTopScore(localTop);
          companyTopEl.textContent = localTop.toLocaleString();
          global.CampaignAPI.getCompanyTopScore().then((serverTop) => {
            if (serverTop > localTop) {
              companyTopEl.textContent = serverTop.toLocaleString();
            }
          }).catch(() => {});
        } else {
          companyTopEl.textContent = localTop.toLocaleString();
        }
      }
      document.getElementById('end-gifts').textContent = `${game.gifts} / ${game.giftGoal || 1062}`;
      document.getElementById('end-enemies').textContent = game.enemiesDefeated;
      document.getElementById('end-combo').textContent = `x${game.maxCombo}`;
      document.getElementById('end-purple-books').textContent = `${booksGot} / ${bookGoal}`;
      document.getElementById('end-purple-answers').textContent = `${game.purpleCorrect} / ${booksGot}`;
      const endLivesEl = document.getElementById('end-lives');
      if (endLivesEl) endLivesEl.textContent = game.lives;

      // Purple Books out of 8 directly affect the final star rating (up to 5 stars)!
      let starCount = 1;
      if (victory) {
        const bookStars = booksGot >= 8 ? 3 : booksGot >= 5 ? 2 : booksGot >= 2 ? 1 : 0;
        const lifeStars = game.lives >= 3 ? 2 : game.lives >= 1 ? 1 : 0;
        starCount = Math.max(1, Math.min(5, bookStars + lifeStars));
      } else {
        starCount = booksGot >= 6 ? 2 : booksGot >= 3 ? 1 : 0;
      }
      const rankTitle = starCount === 5 ? 'GRAND MASTER' : starCount === 4 ? 'MASTER DETAILER' : starCount === 3 ? 'SENIOR ENGINEER' : starCount === 2 ? 'ENGINEER' : 'ROOKIE';
      const stars = starCount > 0 ? `${'⭐'.repeat(starCount)} (${rankTitle})` : '❄️ (TRY AGAIN)';
      document.getElementById('end-stars').textContent = stars;

      const retryBtn = document.getElementById('btn-retry');
      if (retryBtn) {
        retryBtn.disabled = false;
        const labelEl = retryBtn.querySelector('.btn-label');
        if (labelEl) labelEl.textContent = victory ? 'PLAY AGAIN' : 'RESTART RUN';
        else retryBtn.textContent = victory ? 'PLAY AGAIN' : 'RESTART RUN';
      }
      const ses = game.campaignSession;
      const remObj = global.CampaignAPI ? global.CampaignAPI.getRememberedPlayer() : null;
      this.updateEndAttemptsUI({
        dailyAttemptsUsed: ses ? ses.dailyAttemptsUsed : (remObj ? remObj.dailyAttemptsUsed : 0),
        dailyLimit: ses ? ses.dailyLimit : (remObj ? remObj.dailyLimit : 6),
        remainingAttempts: ses ? ses.remainingAttempts : (remObj ? remObj.remainingAttempts : 6),
        victory,
      });
    },

    updateEndAttemptsUI({ dailyAttemptsUsed, dailyLimit, remainingAttempts, victory = false } = {}) {
      const pill = document.getElementById('end-attempts-pill');
      const retryBtn = document.getElementById('btn-retry');
      const limit = Math.max(1, Number(dailyLimit || 6));
      const used = Math.max(0, Number(dailyAttemptsUsed || 0));
      const rem = remainingAttempts !== undefined && remainingAttempts !== null
        ? Math.max(0, Number(remainingAttempts))
        : Math.max(0, limit - used);

      if (pill) {
        pill.style.display = 'inline-block';
        pill.classList.toggle('low', rem > 0 && rem <= 2);
        pill.classList.toggle('blocked', rem <= 0);
        if (rem <= 0) {
          pill.textContent = `Daily Limit Reached (${used}/${limit}) • Blocked until 6:30 AM IST`;
        } else {
          pill.textContent = `Attempt ${used}/${limit} today • ${rem} left`;
        }
      }

      if (retryBtn) {
        if (rem <= 0) {
          retryBtn.disabled = true;
          retryBtn.textContent = `LIMIT REACHED (${used}/${limit})`;
        } else {
          retryBtn.disabled = false;
          retryBtn.textContent = victory ? 'PLAY AGAIN' : 'RESTART RUN';
        }
      }
    },

    setSubmissionSaving() {
      const rankPill = document.getElementById('end-rank-pill');
      const retrySaveBtn = document.getElementById('btn-retry-save');
      if (retrySaveBtn) retrySaveBtn.style.display = 'none';
      if (!rankPill) return;
      rankPill.style.display = 'inline-block';
      rankPill.classList.remove('saved', 'error');
      rankPill.textContent = '⏳ Saving…';
    },

    showSubmissionRank(res) {
      const rankPill = document.getElementById('end-rank-pill');
      const retrySaveBtn = document.getElementById('btn-retry-save');
      if (!rankPill) return;

      if (res && res.ok) {
        if (res.dailyAttemptsUsed !== undefined) {
          this.updateEndAttemptsUI({
            dailyAttemptsUsed: res.dailyAttemptsUsed,
            dailyLimit: res.dailyLimit,
            remainingAttempts: res.remainingAttempts,
            victory: true,
          });
        }
        rankPill.style.display = 'inline-block';
        rankPill.classList.remove('error');
        rankPill.classList.add('saved');
        if (retrySaveBtn) retrySaveBtn.style.display = 'none';
        if (res.rank) {
          const runs = res.attemptsToComplete || 1;
          const runsLabel = runs === 1 ? '1 Run!' : `${runs} Runs`;
          rankPill.textContent = `✓ Saved • Verified Rank #${res.rank} of ${res.totalPlayers || res.rank} • Cleared in ${runsLabel}`;
        } else {
          rankPill.textContent = '✓ Saved • Run verified on server!';
        }
        return;
      }

      rankPill.style.display = 'inline-block';
      rankPill.classList.remove('saved');
      rankPill.classList.add('error');
      rankPill.textContent = (res && res.error) || 'Could not save score to server.';
      if (retrySaveBtn) {
        retrySaveBtn.style.display = res && res.pending ? 'inline-flex' : 'none';
      }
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
      this._confetti = Array.from({ length: 140 }, () => ({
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
      this._victorySnow = Array.from({ length: 110 }, () => ({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        r: 2 + Math.random() * 4,
        vx: (Math.random() - 0.5) * 1.2,
        vy: 1.4 + Math.random() * 2.4,
        alpha: 0.45 + Math.random() * 0.5
      }));
      this._confettiActive = true;
      const tick = () => {
        if (!this._confettiActive) return;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        for (const s of this._victorySnow) {
          s.x += s.vx;
          s.y += s.vy;
          if (s.y > canvas.height + 10) {
            s.y = -10;
            s.x = Math.random() * canvas.width;
          }
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(255, 255, 255, ${s.alpha})`;
          ctx.fill();
        }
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
