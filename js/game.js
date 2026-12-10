// Core Three.js 3D Game Engine for Santa's 3-Minute Run to AARBEE Structures
(function (global) {
  const GOAL_DISTANCE = 5400; // ~1.5 min run if played fast with Speed Ramps & 3-Stage Nitro!
  const GIFT_GOAL = 1062;
  const LANE_X = [-3.2, 0, 3.2];
  const ACT_NAMES = {
    1: 'ACT I • ALPINE VILLAGE',
    2: 'ACT II • SAKURA & FESTIVE PLAZA',
    3: 'ACT III • ANCIENT ACROPOLIS & GARDENS',
    4: 'ACT IV • AARBEE STRUCTURES HQ'
  };
  const ACT_PALETTES = {
    1: { sky: 0x38bdf8, fog: 0xbae6fd, ground: 0x166534, particle: 0xffffff },
    2: { sky: 0x7e22ce, fog: 0xf472b6, ground: 0x15803d, particle: 0xfbcfe8 },
    3: { sky: 0x0f766e, fog: 0x5eead4, ground: 0x3f6212, particle: 0xfde047 },
    4: { sky: 0x020617, fog: 0x0c4a6e, ground: 0x0f172a, particle: 0x38bdf8 }
  };

  class AarbbeeGame {
    constructor(ui) {
      this.ui = ui;
      this.audio = new global.AudioEngine();
      this.difficulty = 'normal'; // easy | normal | hardcore | legend
      this.diffConfig = {
        easy: { lives: 4, startShield: false, speedMult: 0.82, spawnMult: 1.0, quizSec: 14.0, scoreMult: 1.0 },
        normal: { lives: 3, startShield: false, speedMult: 1.0, spawnMult: 1.0, quizSec: 10.0, scoreMult: 1.0 },
        hardcore: { lives: 3, startShield: false, speedMult: 1.22, spawnMult: 0.9, quizSec: 7.5, scoreMult: 1.5 },
        legend: { lives: 3, startShield: true, speedMult: 1.38, spawnMult: 0.78, quizSec: 6.0, scoreMult: 2.5 }
      };
      this.quizDeck = global.QuizDeck ? new global.QuizDeck() : null;
      this.state = 'title'; // title | playing | paused | quiz | gameover | victory
      this.quizTimer = 0;
      this.quizMaxTime = 10.0;
      this.currentQuestion = null;
      this.purpleTimer = 10;
      this.elapsed = 0;
      this.act = 1;
      this.score = 0;
      this.gifts = 0;
      this.enemiesDefeated = 0;
      this.purpleCollected = 0;
      this.purpleCorrect = 0;
      this.purpleGoal = 8;
      this.purpleSpawned = 0;
      this.combo = 1;
      this.comboTimer = 0;
      this.maxCombo = 1;
      this.lives = 3;
      this.invincibleTimer = 0;
      this.highScore = parseInt(localStorage.getItem('aarbbee_santa_highscore') || '0', 10);

      // Player identity (4-digit Employee ID remembered until shift boundary)
      const remembered = global.CampaignAPI ? global.CampaignAPI.getRememberedPlayer() : null;
      this.playerId = remembered ? remembered.playerId : '';
      this.playerName = remembered ? remembered.nickname : '';
      this._startingRun = false;
      this._lastVictoryPayload = null;
      this._pendingRetryTimer = null;
      this.lane = 1; // 0, 1, 2
      this.targetX = 0;
      this.laneVel = 0;
      this.suspRoll = 0;
      this.suspDip = 0;
      this.playerY = 0;
      this.vy = 0;
      this.isGrounded = true;
      this.jumpBuffer = 0;
      this.coinStreak = 0;
      this.coinStreakTimer = 0;
      this.actionCam = null;
      this.actionCamIdx = { kill: 0, jump: 0, duck: 0 };
      this.slideTimer = 0;
      this.emoteTimer = 0;
      this.powerThemeTimer = 0;
      this.powerThemeColor = new THREE.Color(0xf97316);
      this.hqAnimTimer = 0;
      this.dashTimer = 0;
      this.dashCooldown = 0;
      this.nitroCharges = 3;
      this.nitroMaxCharges = 3;
      this.nitroStage = 0;
      this.nitroRecharge = 0;
      this.slowMoCharges = 2;
      this.slowMoMaxCharges = 2;
      this.slowMoFill = 2.0;
      this.slowMoTimer = 0;
      this.rampBoostTimer = 0;
      this.worldDist = 0;
      this.runPhase = 0;
      this.cameraMode = 0; // 0 = chase, 1 = heroic low
      this.shakeTimer = 0;
      this.shakeAmp = 0.3;
      this.devMode = false;
      this.devInvincible = false;
      this.devSpeedMult = 1.0;
      this.baseFov = 84;
      this.gravity = 55;
      this.jumpVel = 19.2;
      this.baseRunSpeed = 41;
      this.laneSnappiness = 240;
      this.goalDistance = GOAL_DISTANCE;
      this.hitDistortTimer = 0;
      this._fpsFrames = 0;
      this._fpsTimer = 0;
      this._devBuffer = '';

      // Powerups
      this.powers = {
        jetpack: 0,
        magnet: 0,
        shield: false,
        blaster: 0,
        multiplier: 0
      };
      this.blasterCooldown = 0;

      // World pools
      this.roadSegments = [];
      this.roadCurbs = [];
      this.scenery = [];
      this.mountains = [];
      this.animals = [];
      this.clouds = [];
      this.birds = [];
      this.obstacles = [];
      this.enemies = [];
      this.dyingEnemies = [];
      this.skidMarks = [];
      this.collectRings = [];
      this.collectibles = [];
      this.powerups = [];
      this.projectiles = [];
      this.particles = [];
      this.finishGate = null;
      this.boss = null;
      this.reachedBoss = false;
      this.pausedFromState = 'playing';
      this.spawnTimer = 0;
      this.sceneryTimer = 0;

      this._initThree();
      this._initSceneObjects();
      this._bindControls();
      this._loop = this._loop.bind(this);
      this.lastTime = performance.now();
      requestAnimationFrame(this._loop);
    }

    _initThree() {
      const container = document.getElementById('game-container');
      this.scene = new THREE.Scene();
      this.scene.background = new THREE.Color(ACT_PALETTES[1].sky);
      this.scene.fog = new THREE.FogExp2(ACT_PALETTES[1].fog, 0.008);

      this.camera = new THREE.PerspectiveCamera(84, window.innerWidth / window.innerHeight, 0.1, 330);
      this.camera.position.set(0, 5.2, 9.5);

      this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
      this.renderer.setSize(window.innerWidth, window.innerHeight);
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 0.96;
      container.appendChild(this.renderer.domElement);

      // Lighting
      this.hemiLight = new THREE.HemisphereLight(0xffffff, 0x334155, 0.95);
      this.scene.add(this.hemiLight);

      this.dirLight = new THREE.DirectionalLight(0xfffbeb, 1.75);
      this.dirLight.position.set(22, 38, 18);
      this.dirLight.castShadow = true;
      this.dirLight.shadow.mapSize.width = 2048;
      this.dirLight.shadow.mapSize.height = 2048;
      this.dirLight.shadow.camera.near = 2;
      this.dirLight.shadow.camera.far = 120;
      const d = 34;
      this.dirLight.shadow.camera.left = -d;
      this.dirLight.shadow.camera.right = d;
      this.dirLight.shadow.camera.top = d;
      this.dirLight.shadow.camera.bottom = -d;
      this.dirLight.shadow.bias = -0.0004;
      this.dirLight.shadow.normalBias = 0.025;
      this.scene.add(this.dirLight);

      // Chariot Headlight & Rudolph Nose PointLights
      this.chariotLight = new THREE.PointLight(0xfef08a, 1.4, 24);
      this.chariotLight.position.set(0, 2.0, -1.5);
      this.rudolphLight = new THREE.PointLight(0xef4444, 1.2, 16);
      this.rudolphLight.position.set(0, 1.8, -6.2);
      this.scene.add(this.chariotLight, this.rudolphLight);

      window.addEventListener('resize', () => {
        this.camera.aspect = window.innerWidth / window.innerHeight;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        if (this.composer) this.composer.setSize(window.innerWidth, window.innerHeight);
      });

      this.composer = global.CinematicComposer
        ? new global.CinematicComposer(this.renderer, this.scene, this.camera)
        : null;
    }

    _initSceneObjects() {
      this.textures = {
        roads: {
          1: global.TextureGen.createRoadTexture(1),
          2: global.TextureGen.createRoadTexture(2),
          3: global.TextureGen.createRoadTexture(3),
          4: global.TextureGen.createRoadTexture(4)
        },
        radioSign: global.TextureGen.createRadioTowerSign(),
        aarbee: global.TextureGen.createAarbbeeBannerTexture(),
        building: global.TextureGen.createBuildingGridTexture('#1e293b', '#38bdf8'),
        stoneBrick: global.TextureGen.createStoneBrickTexture('#64748b', '#475569'),
        roof: global.TextureGen.createRoofTileTexture()
      };

      // Road segments (each 20 units long, 11 units wide)
      this.roadMat = new THREE.MeshStandardMaterial({
        map: this.textures.roads[1],
        roughness: 0.8
      });
      this.groundMat = new THREE.MeshStandardMaterial({
        color: ACT_PALETTES[1].ground,
        roughness: 0.95
      });

      this.curbMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.7 });
      this.railMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0x78350f, emissiveIntensity: 0.35 });

      for (let i = 0; i < 10; i++) {
        const seg = new THREE.Group();
        const road = new THREE.Mesh(new THREE.BoxGeometry(10.8, 0.4, 20), this.roadMat);
        road.position.y = -0.2;
        road.receiveShadow = true;

        // 3D Curbs & Section Guardrails
        const curbL = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.45, 20), this.curbMat);
        curbL.position.set(-5.6, 0.15, 0);
        const curbR = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.45, 20), this.curbMat);
        curbR.position.set(5.6, 0.15, 0);
        const railL = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 20), this.railMat);
        railL.position.set(-5.7, 0.72, 0);
        const railR = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 20), this.railMat);
        railR.position.set(5.7, 0.72, 0);

        const sideL = new THREE.Mesh(new THREE.BoxGeometry(55, 0.35, 20), this.groundMat);
        sideL.position.set(-33, -0.25, 0);
        sideL.receiveShadow = true;

        const sideR = new THREE.Mesh(new THREE.BoxGeometry(55, 0.35, 20), this.groundMat);
        sideR.position.set(33, -0.25, 0);
        sideR.receiveShadow = true;

        seg.add(road, curbL, curbR, railL, railR, sideL, sideR);
        seg.position.z = -i * 20 + 10;
        this.scene.add(seg);
        this.roadSegments.push(seg);
      }

      // Santa + Reindeer Convoy
      this.playerRoot = new THREE.Group();
      this.santa = global.Builders.buildSanta();
      this.santa.position.y = 0.52;
      this.convoy = global.Builders.buildReindeerConvoy();
      this.playerRoot.add(this.santa, this.convoy);
      this.scene.add(this.playerRoot);

      // Rich Multi-Layered Snowfall (1,400 particles)
      const pCount = 1400;
      const pGeo = new THREE.BufferGeometry();
      const positions = new Float32Array(pCount * 3);
      for (let i = 0; i < pCount; i++) {
        positions[i * 3] = (Math.random() - 0.5) * 68;
        positions[i * 3 + 1] = Math.random() * 28;
        positions[i * 3 + 2] = -Math.random() * 110 + 14;
      }
      pGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      // Soft circular sprite texture for tiny snowflakes
      const sCan = document.createElement('canvas');
      sCan.width = 32; sCan.height = 32;
      const sCtx = sCan.getContext('2d');
      const grad = sCtx.createRadialGradient(16, 16, 1, 16, 16, 15);
      grad.addColorStop(0, 'rgba(255,255,255,1)');
      grad.addColorStop(0.5, 'rgba(255,255,255,0.65)');
      grad.addColorStop(1, 'rgba(255,255,255,0)');
      sCtx.fillStyle = grad;
      sCtx.fillRect(0, 0, 32, 32);
      const snowTex = new THREE.CanvasTexture(sCan);

      this.weatherMat = new THREE.PointsMaterial({
        color: 0xffffff,
        map: snowTex,
        size: 0.13,
        transparent: true,
        depthWrite: false,
        opacity: 0.85
      });
      this.weatherPoints = new THREE.Points(pGeo, this.weatherMat);
      this.scene.add(this.weatherPoints);

      // Pre-populate initial scenery & distant snow mountains
      for (let z = -140; z <= 0; z += 14) {
        this._spawnSceneryRow(z, 1);
      }
      for (let z = -160; z <= 0; z += 26) {
        this._spawnMountainRow(z, 1);
      }
      for (let i = 0; i < 12; i++) {
        const cl = global.Builders.buildCloud();
        cl.position.set((Math.random() - 0.5) * 70, 18 + Math.random() * 8, -Math.random() * 140);
        this.scene.add(cl);
        this.clouds.push(cl);
      }
      for (let i = 0; i < 10; i++) {
        const b = global.Builders.buildBird();
        b.position.set((Math.random() - 0.5) * 40, 10 + Math.random() * 7, -Math.random() * 100);
        this.scene.add(b);
        this.birds.push(b);
      }
    }

    _bindControls() {
      window.addEventListener('keydown', (e) => {
        const activeTag = document.activeElement && document.activeElement.tagName;
        const isTyping = activeTag === 'INPUT' || activeTag === 'TEXTAREA';

        if (e.code === 'Escape' && this.ui && this.ui.hasOpenModal && this.ui.hasOpenModal()) {
          this.ui.closeTopModal();
          return;
        }
        if (this.ui && this.ui.hasOpenModal && this.ui.hasOpenModal()) {
          return;
        }

        // Secret Dev Mode Code: type 8553 anywhere
        if (!isTyping && e.key >= '0' && e.key <= '9') {
          this._devBuffer = (this._devBuffer + e.key).slice(-4);
          if (this._devBuffer === '8553') {
            this._devBuffer = '';
            this._toggleDevMode();
          }
        }

        if (this.state === 'title' && e.code === 'Enter' && !isTyping) {
          this.start();
          return;
        }
        if (e.code === 'KeyP' || e.code === 'Escape') {
          if (this.state === 'playing' || this.state === 'boss') this.pause();
          else if (this.state === 'paused') this.resume();
          return;
        }
        if (isTyping) return;

        if (e.code === 'KeyM') {
          const muted = this.audio.toggleMute();
          this.ui.updateMute(muted);
          return;
        }
        if (e.code === 'KeyC') {
          this.cameraMode = (this.cameraMode + 1) % 2;
          return;
        }
        if (e.code === 'KeyG' && this.composer) {
          this.composer.enabled = !this.composer.enabled;
          this.ui.showFloatingText(this.composer.enabled ? 'POST-FX: ULTRA' : 'POST-FX: OFF', '#38bdf8');
          return;
        }
        if (this.state === 'quiz') {
          if (e.code === 'Digit1' || e.code === 'Numpad1') this.answerQuiz(0);
          else if (e.code === 'Digit2' || e.code === 'Numpad2') this.answerQuiz(1);
          else if (e.code === 'Digit3' || e.code === 'Numpad3') this.answerQuiz(2);
          else if (e.code === 'Digit4' || e.code === 'Numpad4') this.answerQuiz(3);
          return;
        }
        if (this.state !== 'playing' && this.state !== 'boss') return;

        if (e.code === 'ArrowLeft' || e.code === 'KeyA') this.moveLane(-1);
        else if (e.code === 'ArrowRight' || e.code === 'KeyD') this.moveLane(1);
        else if (e.code === 'ArrowUp' || e.code === 'KeyW' || e.code === 'Space') {
          e.preventDefault();
          this.jump();
        } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
          e.preventDefault();
          this.slide();
        } else if (e.code === 'KeyF' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
          this.fireSnowball();
        } else if (e.code === 'KeyE') {
          this.triggerDash();
        } else if (e.code === 'KeyQ') {
          this.triggerSlowMo();
        }
      });

      // Touch swipe controls
      let touchX = 0, touchY = 0;
      const canvasEl = this.renderer.domElement;
      canvasEl.addEventListener('touchstart', (e) => {
        if (e.touches.length > 0) {
          touchX = e.touches[0].clientX;
          touchY = e.touches[0].clientY;
        }
      }, { passive: true });

      canvasEl.addEventListener('touchend', (e) => {
        if ((this.state !== 'playing' && this.state !== 'boss') || e.changedTouches.length === 0) return;
        const dx = e.changedTouches[0].clientX - touchX;
        const dy = e.changedTouches[0].clientY - touchY;
        if (Math.abs(dx) < 20 && Math.abs(dy) < 20) {
          this.fireSnowball();
          return;
        }
        if (Math.abs(dx) > Math.abs(dy)) {
          this.moveLane(dx > 0 ? 1 : -1);
        } else {
          if (dy < 0) this.jump();
          else this.slide();
        }
      }, { passive: true });
    }

    setDifficulty(mode) {
      if (this.diffConfig[mode]) this.difficulty = mode;
    }

    _toggleDevMode() {
      this.devMode = !this.devMode;
      const panel = document.getElementById('dev-panel');
      if (panel) {
        panel.classList.toggle('active', this.devMode);
        panel.setAttribute('aria-hidden', this.devMode ? 'false' : 'true');
      }
      if (!this._devBound) {
        this._devBound = true;
        this._bindDevControls();
      }
      this.audio.playPowerup();
      this.ui.showFloatingText(this.devMode ? '🛠️ DEV MODE ACTIVATED (8553)' : 'DEV MODE HIDDEN', '#facc15');
    }

    _bindDevControls() {
      const bind = (id, ev, fn) => {
        const el = document.getElementById(id);
        if (el) el.addEventListener(ev, fn);
      };
      bind('btn-dev-close', 'click', () => this._toggleDevMode());
      bind('dev-invincible', 'change', (e) => {
        this.devInvincible = !!e.target.checked;
        this.ui.showFloatingText(this.devInvincible ? '🛡️ GOD MODE ON' : 'GOD MODE OFF', '#fde047');
      });
      bind('dev-speed', 'input', (e) => {
        this.devSpeedMult = parseFloat(e.target.value) || 1;
        const valEl = document.getElementById('dev-speed-val');
        if (valEl) valEl.textContent = `${this.devSpeedMult.toFixed(1)}x`;
      });
      bind('dev-warp-hq', 'click', () => {
        if (this.state !== 'playing') this.start();
        this.state = 'playing';
        this.ui.setCutscene(false);
        this.worldDist = GOAL_DISTANCE - 140;
        this.act = 4;
        this._applyActVisuals(4);
        this.ui.showFloatingText('🚀 WARPED TO HQ APPROACH!', '#38bdf8');
      });
      bind('dev-cutscene-hq', 'click', () => {
        this._startEnteringHQ();
        this.ui.showScreen('hud');
      });
      bind('dev-preview-win', 'click', () => {
        if (this.score === 0) {
          this.score = 18500;
          this.elapsed = 102.35;
          this.gifts = 1062;
          this.purpleCollected = 8;
          this.purpleCorrect = 7;
          this.enemiesDefeated = 24;
          this.maxCombo = 10;
        }
        this._triggerVictory();
      });
      bind('dev-preview-lose', 'click', () => {
        this.state = 'gameover';
        this.ui.showEndScreen(false, this);
      });
      bind('dev-give-books', 'click', () => {
        this.purpleCollected = this.purpleGoal || 8;
        this.purpleCorrect = this.purpleGoal || 8;
        this.ui.updateHUD(this);
        this.ui.showFloatingText('📘 8/8 PURPLE BOOKS GRANTED!', '#e879f9');
      });
      bind('dev-give-gifts', 'click', () => {
        this.gifts += 1062;
        this.score += 5000;
        this.ui.updateHUD(this);
        this.ui.showFloatingText('🎁 +1062 GIFTS!', '#4ade80');
      });
      document.querySelectorAll('[data-dev-act]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const act = parseInt(btn.getAttribute('data-dev-act'), 10) || 1;
          this.act = act;
          this._applyActVisuals(act);
          this.ui.showFloatingText(`JUMPED TO ACT ${act}`, '#38bdf8');
        });
      });
      bind('dev-postfx', 'change', (e) => {
        if (this.composer) this.composer.enabled = !!e.target.checked;
      });
      bind('dev-shadows', 'change', (e) => {
        this.renderer.shadowMap.enabled = !!e.target.checked;
        this.dirLight.castShadow = !!e.target.checked;
        this.scene.traverse((o) => { if (o.material) o.material.needsUpdate = true; });
      });

      const bindSlider = (id, valId, digits, applyFn) => {
        bind(id, 'input', (e) => {
          const v = parseFloat(e.target.value);
          const lbl = document.getElementById(valId);
          if (lbl) lbl.textContent = digits === 0 ? String(Math.round(v)) : v.toFixed(digits);
          applyFn(v);
        });
      };

      bindSlider('dev-exposure', 'dev-exp-val', 2, (v) => { this.renderer.toneMappingExposure = v; });
      bindSlider('dev-pfx-exp', 'dev-pfx-exp-val', 2, (v) => { if (this.composer) this.composer.uniforms.uExposure.value = v; });
      bindSlider('dev-sat', 'dev-sat-val', 2, (v) => { if (this.composer) this.composer.uniforms.uSaturation.value = v; });
      bindSlider('dev-vib', 'dev-vib-val', 2, (v) => { if (this.composer) this.composer.uniforms.uVibrance.value = v; });
      bindSlider('dev-con', 'dev-con-val', 2, (v) => { if (this.composer) this.composer.uniforms.uContrast.value = v; });
      bindSlider('dev-bloom', 'dev-bloom-val', 2, (v) => { if (this.composer) this.composer.uniforms.uBloomStrength.value = v; });
      bindSlider('dev-bthresh', 'dev-bthresh-val', 2, (v) => { if (this.composer) this.composer.uniforms.uBloomThreshold.value = v; });
      bindSlider('dev-godray', 'dev-godray-val', 2, (v) => { if (this.composer) this.composer.uniforms.uGodRayStrength.value = v; });
      bindSlider('dev-ssao', 'dev-ssao-val', 2, (v) => { if (this.composer) this.composer.uniforms.uSsaoStrength.value = v; });
      bindSlider('dev-ssr', 'dev-ssr-val', 2, (v) => { if (this.composer) this.composer.uniforms.uSsrStrength.value = v; });
      bindSlider('dev-dof', 'dev-dof-val', 2, (v) => { if (this.composer) this.composer.uniforms.uDoFScale.value = v; });
      bindSlider('dev-focus', 'dev-focus-val', 0, (v) => { if (this.composer) this.composer.uniforms.uFocusDist.value = v; });
      bindSlider('dev-vig', 'dev-vig-val', 2, (v) => { if (this.composer) this.composer.uniforms.uVignette.value = v; });
      bindSlider('dev-ca', 'dev-ca-val', 4, (v) => { if (this.composer) this.composer.uniforms.uChromatic.value = v; });
      bindSlider('dev-hitd', 'dev-hitd-val', 2, (v) => { if (this.composer) this.composer.uniforms.uHitDistortScale.value = v; });
      bindSlider('dev-normd', 'dev-normd-val', 4, (v) => { if (this.composer) this.composer.uniforms.uNormalDistortion.value = v; });
      bindSlider('dev-fxvf', 'dev-fxvf-val', 2, (v) => { if (this.composer) this.composer.uniforms.uFxViewField.value = v; });
      bindSlider('dev-sun', 'dev-sun-val', 2, (v) => { if (this.dirLight) this.dirLight.intensity = v; });
      bindSlider('dev-hemi', 'dev-hemi-val', 2, (v) => { if (this.hemiLight) this.hemiLight.intensity = v; });
      bindSlider('dev-fog', 'dev-fog-val', 3, (v) => { if (this.scene.fog) this.scene.fog.density = v; });
      bindSlider('dev-fov', 'dev-fov-val', 0, (v) => {
        this.baseFov = v;
        this.camera.fov = v;
        this.camera.updateProjectionMatrix();
      });
      bindSlider('dev-far', 'dev-far-val', 0, (v) => {
        this.camera.far = v;
        this.camera.updateProjectionMatrix();
        if (this.composer) this.composer.uniforms.uFar.value = v;
      });
      bindSlider('dev-dpr', 'dev-dpr-val', 2, (v) => {
        this.renderer.setPixelRatio(v);
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        if (this.composer) this.composer.setSize(window.innerWidth, window.innerHeight);
      });
      bind('dev-snow', 'change', (e) => {
        if (this.weatherPoints) this.weatherPoints.visible = !!e.target.checked;
      });
      bindSlider('dev-runspd', 'dev-runspd-val', 0, (v) => { this.baseRunSpeed = v; });
      bindSlider('dev-jumpv', 'dev-jumpv-val', 1, (v) => { this.jumpVel = v; });
      bindSlider('dev-grav', 'dev-grav-val', 0, (v) => { this.gravity = v; });
      bindSlider('dev-lanesnap', 'dev-lanesnap-val', 0, (v) => { this.laneSnappiness = v; });
      bindSlider('dev-goal', 'dev-goal-val', 0, (v) => { this.goalDistance = v; });

      bind('dev-copy-preset', 'click', () => {
        const u = this.composer ? this.composer.uniforms : {};
        const preset = {
          graphics: {
            toneMappingExposure: +this.renderer.toneMappingExposure.toFixed(2),
            postFxEnabled: this.composer ? this.composer.enabled : false,
            shadows: this.renderer.shadowMap.enabled,
            postFxExposure: u.uExposure ? +u.uExposure.value.toFixed(2) : 0.92,
            saturation: u.uSaturation ? +u.uSaturation.value.toFixed(2) : 1.16,
            vibrance: u.uVibrance ? +u.uVibrance.value.toFixed(2) : 0.22,
            contrast: u.uContrast ? +u.uContrast.value.toFixed(2) : 1.22,
            bloomStrength: u.uBloomStrength ? +u.uBloomStrength.value.toFixed(2) : 0.04,
            bloomThreshold: u.uBloomThreshold ? +u.uBloomThreshold.value.toFixed(2) : 0.42,
            godRayStrength: u.uGodRayStrength ? +u.uGodRayStrength.value.toFixed(2) : 0.23,
            ssaoStrength: u.uSsaoStrength ? +u.uSsaoStrength.value.toFixed(2) : 0,
            ssrStrength: u.uSsrStrength ? +u.uSsrStrength.value.toFixed(2) : 0,
            dofScale: u.uDoFScale ? +u.uDoFScale.value.toFixed(2) : 1,
            dofFocusDist: u.uFocusDist ? +u.uFocusDist.value.toFixed(0) : 48,
            vignette: u.uVignette ? +u.uVignette.value.toFixed(2) : 0.82,
            chromaticAberration: u.uChromatic ? +u.uChromatic.value.toFixed(4) : 0.0035,
            hitDistortScale: u.uHitDistortScale ? +u.uHitDistortScale.value.toFixed(2) : 1.0,
            normalDistortion: u.uNormalDistortion ? +u.uNormalDistortion.value.toFixed(4) : 0,
            fxViewField: u.uFxViewField ? +u.uFxViewField.value.toFixed(2) : 0.55,
            sunLight: this.dirLight ? +this.dirLight.intensity.toFixed(2) : 1.75,
            hemiLight: this.hemiLight ? +this.hemiLight.intensity.toFixed(2) : 0.85,
            fogDensity: this.scene.fog ? +this.scene.fog.density.toFixed(3) : 0.008,
            baseFov: this.baseFov,
            viewDepthFar: this.camera.far
          },
          performance: {
            pixelRatio: +this.renderer.getPixelRatio().toFixed(2),
            snowParticles: this.weatherPoints ? this.weatherPoints.visible : true
          },
          gameplay: {
            devSpeedMult: this.devSpeedMult,
            baseRunSpeed: this.baseRunSpeed,
            jumpVel: this.jumpVel,
            gravity: this.gravity,
            laneSnappiness: this.laneSnappiness,
            goalDistance: this.goalDistance
          }
        };
        const text = JSON.stringify(preset, null, 2);
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text);
        }
        console.log('AARBEE MASTER PRESET:', text);
        this.ui.showFloatingText('📋 MASTER PRESET COPIED!', '#4ade80');
      });

      bind('dev-reset-gfx', 'click', () => {
        const defaults = {
          'dev-exposure': 0.96,
          'dev-pfx-exp': 0.92,
          'dev-sat': 0.86,
          'dev-vib': 0.4,
          'dev-con': 1.2,
          'dev-bloom': 0.04,
          'dev-bthresh': 0.42,
          'dev-godray': 0.18,
          'dev-ssao': 0,
          'dev-ssr': 0,
          'dev-dof': 1.0,
          'dev-focus': 48,
          'dev-vig': 0.82,
          'dev-ca': 0.0105,
          'dev-hitd': 0.35,
          'dev-normd': 0.004,
          'dev-fxvf': 0.65,
          'dev-sun': 1.75,
          'dev-hemi': 0.95,
          'dev-fog': 0.008,
          'dev-fov': 84,
          'dev-far': 330,
          'dev-dpr': 1.75,
          'dev-runspd': 41,
          'dev-jumpv': 19.2,
          'dev-grav': 55,
          'dev-lanesnap': 240,
          'dev-goal': 5400
        };
        Object.entries(defaults).forEach(([id, val]) => {
          const el = document.getElementById(id);
          if (el) {
            el.value = val;
            el.dispatchEvent(new Event('input'));
          }
        });
        this.ui.showFloatingText('↺ PERMANENT DEFAULTS RESTORED', '#38bdf8');
      });
    }

    async start(mode) {
      if (this._startingRun) return;
      if (mode && this.diffConfig[mode]) this.difficulty = mode;

      if (!global.CampaignAPI) return;
      const remembered = global.CampaignAPI.getRememberedPlayer();
      if (!remembered) {
        if (this.ui && this.ui.onSessionRequired) {
          this.ui.onSessionRequired('Please enter and confirm your 4-digit Employee ID before playing.');
        }
        return;
      }

      this._startingRun = true;
      this._stopPendingRetryLoop();
      this._lastVictoryPayload = null;
      if (this.ui && this.ui.setStartBusy) this.ui.setStartBusy(true);

      this._reportSessionFailed();
      this.campaignSession = null;

      let ses;
      try {
        ses = await global.CampaignAPI.startSession({
          playerId: remembered.playerId,
          nickname: remembered.nickname,
          difficulty: this.difficulty
        });
      } finally {
        this._startingRun = false;
        if (this.ui && this.ui.setStartBusy) this.ui.setStartBusy(false);
      }

      if (!ses || !ses.ok || !ses.sessionId) {
        if (this.ui && this.ui.syncRememberedUI) {
          this.ui.syncRememberedUI();
        }
        if (this.ui && this.ui.showStartError) {
          this.ui.showStartError((ses && ses.error) || 'Cannot start game session right now.');
        }
        return;
      }

      this.playerId = remembered.playerId;
      this.playerName = remembered.nickname;
      this.campaignSession = {
        sessionId: ses.sessionId,
        playerId: remembered.playerId,
        attemptNumber: ses.attemptNumber || 0,
        dailyAttemptNumber: ses.dailyAttemptNumber || 1,
        dailyAttemptsUsed: ses.dailyAttemptsUsed || 1,
        dailyLimit: ses.dailyLimit || 6,
        remainingAttempts: ses.remainingAttempts ?? 5,
        completed: false,
        act1Reported: false,
        act1Sending: false,
        act1Pending: false
      };

      const cfg = this.diffConfig[this.difficulty] || this.diffConfig.normal;
      if (this.quizDeck) this.quizDeck._refill();

      this.audio.init();
      this.audio.setPaused(false);
      this.audio.setAct(1);
      this.audio.setMusicContext('gameplay');
      this.audio.startMusic();
      this._clearDynamicEntities();
      this.ui.stopConfetti();
      this.ui.updateBossHUD(null);
      this.ui.hideQuiz();
      this.reachedBoss = false;
      this.bossApproachWarned = false;
      this.pausedFromState = 'playing';

      this.state = 'intro';
      this.introTimer = 3.6;
      this.elapsed = 0;
      this.worldDist = 0;
      this.goalDistance = GOAL_DISTANCE;
      this.giftGoal = GIFT_GOAL;
      this.giftGoalReached = false;
      this.isSlamming = false;
      this.nitroCharges = 3;
      this.nitroFill = 3.0;
      this.nitroStage = 0;
      this.nitroRecharge = 0;
      this.slowMoCharges = 2;
      this.slowMoMaxCharges = 2;
      this.slowMoFill = 2.0;
      this.slowMoTimer = 0;
      this.emoteType = 'powerup';
      this.rampBoostTimer = 0;
      this.dashTimer = 0;
      this.act = 1;
      this.audio.setAct(1);
      this.score = 0;
      this.gifts = 0;
      this.enemiesDefeated = 0;
      this.purpleCollected = 0;
      this.purpleCorrect = 0;
      this.purpleGoal = 8;
      this.purpleSpawned = 0;
      this.combo = 1;
      this.comboTimer = 0;
      this.maxCombo = 1;
      this.lives = cfg.lives;
      this.maxLives = cfg.lives;
      this.invincibleTimer = 0;
      this.lane = 1;
      this.targetX = LANE_X[1];
      this.playerRoot.position.set(0, 0, 0);
      this.playerY = 0;
      this.vy = 0;
      this.isGrounded = true;
      this.jumpBuffer = 0;
      this.coinStreak = 0;
      this.coinStreakTimer = 0;
      this.actionCam = null;
      this.actionCamIdx = { kill: 0, jump: 0, duck: 0 };
      this.slideTimer = 0;
      this.powers = { jetpack: 0, magnet: 0, shield: !!cfg.startShield, blaster: 0, multiplier: 0 };
      this.spawnTimer = 0.6;
      this.sceneryTimer = 0;
      this.purpleTimer = 11; // Guarantees at least 2 Purple Blueprints per 45s Act!
      this.finishGate = null;
      if (this.homeCottage) this.scene.remove(this.homeCottage);
      this.homeCottage = global.Builders.buildSceneryProp(1, -1, this.textures);
      this.homeCottage.position.set(-7.5, 0, 3.2);
      this.scene.add(this.homeCottage);

      // Position Santa outside his home for the Subway-Surfers-style intro!
      this.santa.position.set(-4.6, 0, 3.5);
      this.santa.rotation.y = -Math.PI * 0.35;

      this._applyActVisuals(1);
      this.ui.showScreen('hud');
      this.ui.setCutscene(true, 'NORTH POLE • 06:57 AM — "Whoa! Running late for AARBEE Structures!"');
      if (this.composer) this.composer.setCutsceneDoF(true);
      this.ui.updateHUD(this);
    }

    pause() {
      if (this.state !== 'playing' && this.state !== 'boss') return;
      this.pausedFromState = this.state;
      this.state = 'paused';
      this.audio.setPaused(true);
      this.ui.showScreen('pause');
    }

    resume() {
      if (this.state !== 'paused') return;
      this.state = this.pausedFromState || 'playing';
      this.audio.setPaused(false);
      this.lastTime = performance.now();
      this.ui.showScreen('hud');
    }

    _reportAct1Complete() {
      if (!global.CampaignAPI || !this.campaignSession) return;
      const ses = this.campaignSession;
      if (ses.act1Reported || ses.act1Sending) return;
      ses.act1Sending = true;
      global.CampaignAPI.reportAct1Complete({
        sessionId: ses.sessionId,
        playerId: ses.playerId
      }).then((res) => {
        ses.act1Sending = false;
        if (res && res.ok) {
          ses.act1Reported = true;
          ses.act1Pending = false;
          if (typeof res.attempt_number === 'number') {
            ses.attemptNumber = res.attempt_number;
          }
        } else {
          ses.act1Pending = true;
        }
      });
    }

    _reportSessionFailed() {
      if (!global.CampaignAPI || !this.campaignSession) return;
      if (this.campaignSession.completed || this.campaignSession.failedReported) return;
      const ses = this.campaignSession;
      ses.failedReported = true;
      global.CampaignAPI.failSession({
        sessionId: ses.sessionId,
        playerId: ses.playerId,
        actReached: this.act || 1,
        xp: this.score || 0
      }).then((res) => {
        if (res && res.ok) {
          ses.dailyAttemptsUsed = res.daily_attempts_used;
          ses.dailyLimit = res.daily_limit;
          ses.remainingAttempts = res.remaining_attempts;
          if (this.state === 'gameover' && this.ui && this.ui.updateEndAttemptsUI) {
            this.ui.updateEndAttemptsUI({
              dailyAttemptsUsed: res.daily_attempts_used,
              dailyLimit: res.daily_limit,
              remainingAttempts: res.remaining_attempts,
              victory: false,
            });
          }
        }
      });
    }

    _stopPendingRetryLoop() {
      if (this._pendingRetryTimer) {
        clearInterval(this._pendingRetryTimer);
        this._pendingRetryTimer = null;
      }
    }

    _startPendingRetryLoop() {
      this._stopPendingRetryLoop();
      this._pendingRetryTimer = setInterval(() => {
        if (this.state !== 'victory') {
          this._stopPendingRetryLoop();
          return;
        }
        if (navigator.onLine !== false) {
          this.retryVictorySave();
        }
      }, 10000);
    }

    retryVictorySave() {
      if (!global.CampaignAPI || !this._lastVictoryPayload || this._savingVictory) return;
      this._savingVictory = true;
      if (this.ui && this.ui.setSubmissionSaving) {
        this.ui.setSubmissionSaving();
      }
      global.CampaignAPI.submitCompletedRun(this._lastVictoryPayload).then((subRes) => {
        this._savingVictory = false;
        if (subRes && subRes.ok) {
          this._stopPendingRetryLoop();
        }
        if (this.state === 'victory' && this.ui && this.ui.showSubmissionRank) {
          this.ui.showSubmissionRank(subRes);
        }
      });
    }

    returnToHome() {
      this._stopPendingRetryLoop();
      this._reportSessionFailed();
      this._clearDynamicEntities();
      if (this.homeCottage) {
        this.scene.remove(this.homeCottage);
        this.homeCottage = null;
      }
      this.ui.stopConfetti();
      this.ui.setCutscene(false);
      this.ui.hideQuiz();
      this.ui.updateBossHUD(null);
      if (this.composer) this.composer.setCutsceneDoF(false);

      this.state = 'title';
      this.reachedBoss = false;
      this.act = 1;
      this._applyActVisuals(1);
      this.scene.background.setHex(ACT_PALETTES[1].sky);
      this.scene.fog.color.setHex(ACT_PALETTES[1].fog);
      this.playerRoot.position.set(0, 0, 0);
      this.playerRoot.rotation.set(0, 0, 0);
      this.santa.position.set(0, 0.52, 0);
      this.santa.rotation.set(0, 0, 0);
      this.santa.visible = true;
      this.convoy.visible = true;
      this.audio.setPaused(false);
      this.audio.setAct(1);
      this.audio.setMusicContext('home');
      if (this.audio.unlocked) this.audio.startMusic();
      this.ui.showScreen('title');
      if (this.ui.syncRememberedUI) this.ui.syncRememberedUI();
      if (this.ui.refreshGameStatus) this.ui.refreshGameStatus();
    }

    moveLane(dir) {
      const next = Math.max(0, Math.min(2, this.lane + dir));
      if (next !== this.lane) {
        this.lane = next;
        this.targetX = LANE_X[this.lane];
        this.audio.playLaneSwitch();
      }
    }

    jump() {
      if (this.powers.jetpack > 0) return;
      if (this.isGrounded) {
        this.vy = this.jumpVel || 16.8;
        this.isGrounded = false;
        this.jumpBuffer = 0;
        this.slideTimer = 0;
        this.shakeTimer = Math.max(this.shakeTimer, 0.14);
        this.shakeAmp = 0.22;
        this.audio.playJump();
        this._triggerActionCam('jump');
      } else {
        // Input Buffer: pressing jump right before landing triggers immediately on touchdown!
        this.jumpBuffer = 0.16;
      }
    }

    slide() {
      if (this.powers.jetpack > 0) return;
      const wasSliding = this.slideTimer > 0.12;
      if (!this.isGrounded) {
        // Ground Slam Shockwave!
        this.vy = -32;
        this.isSlamming = true;
      }
      this.slideTimer = 0.68;
      this.audio.playSlide();
      if (!wasSliding) {
        this._triggerActionCam('duck');
      }
    }

    _triggerActionCam(type, target = null) {
      if (this.actionCam && this.actionCam.type === 'kill' && type !== 'kill') return;

      const presets = {
        kill: {
          duration: 1.15,
          minScale: 0.22,
          fovZoom: 12,
          angles: [
            [-6.2, -3.4, -5.8],
            [6.2, -3.4, -5.8],
            [-4.8, 2.2, -4.8],
            [4.8, -2.8, -6.2]
          ]
        },
        jump: {
          duration: 0.85,
          minScale: 0.30,
          fovZoom: 10,
          angles: [
            [-5.2, -4.6, -5.2],
            [5.2, -4.0, -5.2],
            [-3.6, 2.6, -4.4]
          ]
        },
        duck: {
          duration: 0.80,
          minScale: 0.32,
          fovZoom: 10,
          angles: [
            [-5.2, -5.4, -5.2],
            [5.2, -5.4, -5.2],
            [3.6, -5.0, -6.0]
          ]
        }
      };

      const cfg = presets[type];
      if (!cfg) return;
      const idx = this.actionCamIdx ? (this.actionCamIdx[type] || 0) : 0;
      const angle = cfg.angles[idx % cfg.angles.length];
      if (this.actionCamIdx) this.actionCamIdx[type] = idx + 1;

      this.actionCam = {
        type,
        target,
        timer: 0,
        duration: cfg.duration,
        minScale: cfg.minScale,
        fovZoom: cfg.fovZoom,
        offset: angle,
        blend: 0
      };
    }

    triggerSlowMo() {
      if (this.state !== 'playing' && this.state !== 'boss') return;
      if (this.slowMoTimer > 0.25) return;
      if (this.slowMoCharges <= 0 && !this.devMode) {
        this.ui.showFloatingText('SLOW-MO RECHARGING!', '#c084fc');
        return;
      }
      if (!this.devMode) {
        this.slowMoFill = Math.max(0, this.slowMoFill - 1.0);
        this.slowMoCharges = Math.floor(this.slowMoFill);
      }
      this.slowMoTimer = 2.6;
      this.audio.playPowerup();
      this.ui.showFloatingText('⏱️ SLOW-MO! (Q)', '#c084fc');
    }

    _triggerSlamShockwave() {
      this.shakeTimer = 0.25;
      this.audio.playSlam();
      this._spawnBurst(new THREE.Vector3(this.playerRoot.position.x, 0.4, 0), 0x38bdf8, 20);
      let cleared = 0;
      for (let i = this.enemies.length - 1; i >= 0; i--) {
        const e = this.enemies[i];
        if (Math.abs(e.position.z) < 7.5) {
          this.enemies.splice(i, 1);
          e.userData.deathTimer = 0.85;
          e.userData.deathMode = 'fire';
          if (e.userData.alertIcon) e.userData.alertIcon.visible = false;
          this.dyingEnemies.push(e);
          this.enemiesDefeated++;
          cleared++;
        }
      }
      if (cleared > 0) {
        this.score += cleared * 250;
        this.audio.playEnemyDefeat();
        this.ui.showFloatingText(`SLAM SHOCKWAVE! +${cleared * 250}`, '#38bdf8');
      }
    }

    triggerDash() {
      if (this.nitroCharges <= 0 || (this.state !== 'playing' && this.state !== 'boss')) return;
      this.nitroFill = Math.max(0, this.nitroFill - 1.0);
      this.nitroCharges = Math.floor(this.nitroFill);
      this.nitroStage = Math.min(3, this.nitroStage + 1);
      this.dashTimer = 1.6;
      // Nitro does NOT grant invincibility!
      this.shakeTimer = 0.25;
      this.audio.playNitro();
      const stageNames = ['', 'NITRO STAGE I!', 'NITRO STAGE II!', 'HYPER NITRO III!'];
      const stageColors = ['', '#38bdf8', '#a855f7', '#facc15'];
      this.ui.showFloatingText(stageNames[this.nitroStage], stageColors[this.nitroStage]);
    }

    fireSnowball() {
      if (this.blasterCooldown > 0) return;
      this.blasterCooldown = this.powers.blaster > 0 ? 0.18 : 0.45;
      const ball = new THREE.Mesh(
        new THREE.SphereGeometry(0.32, 10, 10),
        new THREE.MeshStandardMaterial({
          color: 0xe0f2fe,
          emissive: 0x38bdf8,
          emissiveIntensity: 0.8
        })
      );
      ball.position.set(this.playerRoot.position.x, this.playerY + 1.25, -1.0);
      this.scene.add(ball);
      this.projectiles.push(ball);
      this.audio.playShoot();
    }

    _clearDynamicEntities() {
      const lists = [this.obstacles, this.enemies, this.dyingEnemies, this.skidMarks, this.collectRings, this.collectibles, this.powerups, this.projectiles, this.particles, this.animals];
      lists.forEach((arr) => {
        arr.forEach((m) => this.scene.remove(m));
        arr.length = 0;
      });
      if (this.finishGate) {
        this.scene.remove(this.finishGate);
        this.finishGate = null;
      }
      if (this.boss) {
        this.boss.dispose();
        this.boss = null;
      }
    }

    _applyActVisuals(act) {
      const pal = ACT_PALETTES[act];
      this.roadMat.map = this.textures.roads[act];
      this.roadMat.needsUpdate = true;
      this.groundMat.color.setHex(pal.ground);
      this.weatherMat.color.setHex(pal.particle);
      const curbColors = { 1: 0xf8fafc, 2: 0x3b0764, 3: 0xe2e8f0, 4: 0x0f172a };
      const railColors = { 1: 0xfbbf24, 2: 0xf472b6, 3: 0x38bdf8, 4: 0x22c55e };
      this.curbMat.color.setHex(curbColors[act] || 0xf8fafc);
      this.railMat.color.setHex(railColors[act] || 0xfbbf24);
      this.railMat.emissive.setHex(railColors[act] || 0xfbbf24);
      // Tiny, delicate snowfall per area!
      const snowSizes = { 1: 0.14, 2: 0.11, 3: 0.10, 4: 0.13 };
      const snowOpacities = { 1: 0.9, 2: 0.7, 3: 0.55, 4: 0.8 };
      this.weatherMat.size = snowSizes[act] || 0.13;
      this.weatherMat.opacity = snowOpacities[act] || 0.8;
      if (this.composer) this.composer.setAct(act);
    }

    _getCurveX() {
      return 0;
    }

    _spawnMountainRow(z, act) {
      [-1, 1].forEach((side) => {
        const m = global.Builders.buildDistantMountain(act);
        const bx = side * (36 + Math.random() * 14);
        m.position.set(bx, 0, z);
        m.userData.baseX = bx;
        this.scene.add(m);
        this.mountains.push(m);

        // Jagged Valley Ridges flanking the roadside!
        const ridge = global.Builders.buildValleyRidge(act);
        const rbx = side * (16 + Math.random() * 5);
        ridge.position.set(rbx, 0, z);
        ridge.userData.baseX = rbx;
        this.scene.add(ridge);
        this.mountains.push(ridge);
      });
    }

    _spawnSceneryRow(z, act) {
      [-1, 1].forEach((side) => {
        const prop = global.Builders.buildSceneryProp(act, side, this.textures);
        const offsetX = side * (11.0 + Math.random() * 6.5);
        prop.position.set(offsetX, 0, z);
        prop.userData.baseX = offsetX;
        prop.rotation.y = side < 0 ? Math.PI * 0.08 : -Math.PI * 0.08;
        this.scene.add(prop);
        this.scenery.push(prop);

        // Roadside Nature Details (grass, bushes, trees, rocks, snow patches, ponds with fish)
        const nat = global.Builders.buildNatureDetail(act);
        const nbx = side * (7.2 + Math.random() * 3.5);
        nat.position.set(nbx, 0, z + (Math.random() - 0.5) * 6);
        nat.userData.baseX = nbx;
        this.scene.add(nat);
        this.scenery.push(nat);
      });
      // Fleeing Wild Animals (4-legged Deer, Fox, Rabbit, Frog)
      if (Math.random() < 0.42) {
        const aTypes = ['deer', 'fox', 'rabbit', 'frog'];
        const at = aTypes[Math.floor(Math.random() * aTypes.length)];
        const animal = global.Builders.buildWildAnimal(at);
        const side = Math.random() < 0.5 ? -1 : 1;
        animal.position.set(side * (4.2 + Math.random() * 5.5), 0, z);
        // Set initial facing direction matching flee vector
        animal.rotation.y = Math.atan2(animal.userData.vx, animal.userData.vz) + Math.PI;
        this.scene.add(animal);
        this.animals.push(animal);
      }
    }

    _spawnWave() {
      // Stop spawning hazards in the final 4 seconds so player has a clear heroic run to AARBEE HQ
      if (this.worldDist > GOAL_DISTANCE - 320) return;

      const laneIdx = Math.floor(Math.random() * 3);
      const laneX = LANE_X[laneIdx];
      const z = -118;

      const roll = Math.random();
      if (roll < 0.72) {
        // High Monster Density + Slenderman + Fair Dual-Lane Patrols (always leaves 1+ safe lane!)
        const actEnemies = {
          1: ['yeti', 'drone'],
          2: ['swamp_golem', 'slenderman', 'drone', 'yeti'],
          3: ['knight', 'slenderman', 'yeti', 'drone'],
          4: ['mecha_wolf', 'slenderman', 'knight', 'drone']
        };
        const pool = actEnemies[this.act] || ['yeti', 'drone'];
        const et = pool[Math.floor(Math.random() * pool.length)];
        const enemy = global.Builders.buildEnemy(et);
        enemy.position.set(laneX, 0, z);
        enemy.userData.baseX = laneX;
        this.scene.add(enemy);
        this.enemies.push(enemy);

        // 40% chance of a second monster in an adjacent lane (never blocks all 3!)
        if (Math.random() < 0.40) {
          const openL = [0, 1, 2].filter((i) => i !== laneIdx);
          const l2 = openL[Math.floor(Math.random() * openL.length)];
          const et2 = pool[Math.floor(Math.random() * pool.length)];
          const e2 = global.Builders.buildEnemy(et2);
          e2.position.set(LANE_X[l2], 0, z - 5);
          e2.userData.baseX = LANE_X[l2];
          this.scene.add(e2);
          this.enemies.push(e2);
        }
      } else if (this.act === 4 && Math.random() < 0.48) {
        // Other Vehicles in the Last Run (Act 4 Highway)!
        const veh = global.Builders.buildCityVehicle();
        veh.position.set(laneX, 0, z);
        veh.userData.baseX = laneX;
        this.scene.add(veh);
        this.obstacles.push(veh);
      } else {
        // Obstacle spawn (Rocks, Boulders, Fallen Trees + Animated Hazards: Falling Tree, Erupting Rock, Rolling Boulder, Ice Spikes)
        const obsTypes = this.act >= 2
          ? ['low', 'high', 'tall', 'rock', 'boulder', 'fallen_tree', 'cart', 'trench', 'ridge', 'speed_ramp', 'steel_truck']
          : ['low', 'high', 'tall', 'rock', 'boulder', 'fallen_tree', 'trench', 'ridge', 'speed_ramp', 'steel_truck'];
        const animRoll = Math.random();
        const ot = animRoll < 0.12
          ? 'falling_tree'
          : animRoll < 0.22
            ? 'erupting_rock'
            : animRoll < 0.30
              ? 'rolling_boulder'
              : animRoll < 0.37
                ? 'ice_spike_trap'
                : obsTypes[Math.floor(Math.random() * obsTypes.length)];
        const obs = global.Builders.buildObstacle(ot, this.act, this.textures);
        const obsX = ot === 'falling_tree' ? 0 : laneX;
        obs.position.set(obsX, 0, z);
        obs.userData.baseX = obsX;
        this.scene.add(obs);
        this.obstacles.push(obs);

        // Risk-Reward Coin Arcs over jumpable obstacles or under high arches!
        if (ot === 'low' || ot === 'trench' || ot === 'ridge' || ot === 'rock' || ot === 'fallen_tree' || ot === 'falling_tree') {
          for (let a = -1; a <= 1; a++) {
            const cArc = global.Builders.buildCollectible('coin');
            cArc.position.set(laneX, a === 0 ? 3.1 : 2.35, z + a * 2.4);
            cArc.userData.baseX = laneX;
            this.scene.add(cArc);
            this.collectibles.push(cArc);
          }
        } else if (ot === 'high') {
          for (let a = -1; a <= 1; a++) {
            const cSlide = global.Builders.buildCollectible('coin');
            cSlide.position.set(laneX, 0.75, z + a * 2.4);
            cSlide.userData.baseX = laneX;
            this.scene.add(cSlide);
            this.collectibles.push(cSlide);
          }
        }
      }

      // Increased Collectibles: Long Ribbons of Gold Coins, Gifts & Blueprints!
      const openLanes = [0, 1, 2].filter((i) => i !== laneIdx);
      const giftLane = openLanes[Math.floor(Math.random() * openLanes.length)];
      const count = 6 + Math.floor(Math.random() * 4);
      for (let i = 0; i < count; i++) {
        const rollC = Math.random();
        const kind = rollC < 0.55 ? 'coin' : (this.act === 4 || rollC < 0.72) ? 'blueprint' : 'gift';
        const c = global.Builders.buildCollectible(kind);
        c.position.set(LANE_X[giftLane], 1.05, z - i * 2.8);
        c.userData.baseX = LANE_X[giftLane];
        this.scene.add(c);
        this.collectibles.push(c);
      }

      // Guarantee all 8 Purple Books spawn evenly across the run!
      if (this.purpleSpawned < this.purpleGoal && this.worldDist >= 320 + this.purpleSpawned * 620) {
        this.purpleSpawned++;
        this.purpleTimer = 14;
        const pLane = openLanes[Math.floor(Math.random() * openLanes.length)];
        const pb = global.Builders.buildCollectible('purple_blueprint');
        pb.position.set(LANE_X[pLane], 1.15, z - 6);
        pb.userData.baseX = LANE_X[pLane];
        this.scene.add(pb);
        this.collectibles.push(pb);
      }

      // Occasional Powerup spawn (approx every 8-12 seconds)
      if (Math.random() < 0.16) {
        const pTypes = ['jetpack', 'magnet', 'shield', 'blaster', 'multiplier'];
        const pt = pTypes[Math.floor(Math.random() * pTypes.length)];
        const pLane = openLanes[Math.floor(Math.random() * openLanes.length)];
        const p = global.Builders.buildPowerup(pt);
        p.position.set(LANE_X[pLane], 1.25, z - 12);
        p.userData.baseX = LANE_X[pLane];
        this.scene.add(p);
        this.powerups.push(p);
      }
    }

    _spawnCollectRing(pos, color = 0xfacc15) {
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.32, 0.56, 24),
        new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.95, side: THREE.DoubleSide })
      );
      ring.position.copy(pos);
      ring.rotation.x = Math.PI / 2;
      ring.userData = { life: 0.44 };
      this.scene.add(ring);
      this.collectRings.push(ring);
    }

    _spawnCollectJuice(pos, kind = 'coin') {
      const primary = kind === 'coin' ? 0xfacc15 : kind === 'blueprint' ? 0x38bdf8 : 0x4ade80;
      const accent = kind === 'coin' ? 0xfef08a : 0xffffff;
      this._spawnCollectRing(pos, primary);

      const innerRing = new THREE.Mesh(
        new THREE.RingGeometry(0.16, 0.3, 20),
        new THREE.MeshBasicMaterial({ color: accent, transparent: true, opacity: 0.95, side: THREE.DoubleSide })
      );
      innerRing.position.copy(pos).add(new THREE.Vector3(0, 0.25, 0));
      innerRing.rotation.x = Math.PI / 2;
      innerRing.userData = { life: 0.32 };
      this.scene.add(innerRing);
      this.collectRings.push(innerRing);

      const sparkCount = kind === 'coin' ? 7 : 11;
      for (let i = 0; i < sparkCount; i++) {
        const ang = (i / sparkCount) * Math.PI * 2;
        const spd = 4.2 + Math.random() * 4.5;
        const m = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.14, 0),
          new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? primary : accent })
        );
        m.position.copy(pos);
        m.userData = {
          vx: Math.cos(ang) * spd,
          vy: 4.5 + Math.random() * 5.0,
          vz: Math.sin(ang) * spd,
          life: 0.48
        };
        this.scene.add(m);
        this.particles.push(m);
      }
    }

    _spawnSkidMark(x) {
      [-0.78, 0.78].forEach((offsetX) => {
        const mark = new THREE.Mesh(
          new THREE.BoxGeometry(0.18, 0.03, 1.35),
          new THREE.MeshBasicMaterial({ color: 0x0f172a, transparent: true, opacity: 0.52 })
        );
        mark.position.set(x + offsetX, 0.025, 1.8);
        mark.userData = { life: 0.85 };
        this.scene.add(mark);
        this.skidMarks.push(mark);
      });
    }

    _spawnBurst(pos, color, count = 12) {
      for (let i = 0; i < count; i++) {
        const m = new THREE.Mesh(
          new THREE.BoxGeometry(0.24, 0.24, 0.24),
          new THREE.MeshBasicMaterial({ color })
        );
        m.position.copy(pos);
        m.userData = {
          vx: (Math.random() - 0.5) * 12,
          vy: Math.random() * 10 + 2,
          vz: (Math.random() - 0.5) * 12,
          life: 0.65
        };
        this.scene.add(m);
        this.particles.push(m);
      }
    }

    _takeHit() {
      if (this.devInvincible || this.invincibleTimer > 0 || this.powers.jetpack > 0) return;
      this.hitDistortTimer = 0.55;
      if (this.powers.shield) {
        this.powers.shield = false;
        this.invincibleTimer = 1.4;
        this.shakeTimer = 0.28;
        this.audio.playShieldBreak();
        this._spawnBurst(new THREE.Vector3(this.playerRoot.position.x, this.playerY + 1.2, 0), 0x38bdf8, 18);
        this.ui.showFloatingText('SHIELD SAVED!', '#38bdf8');
        return;
      }

      this.lives--;
      this.combo = 1;
      this.invincibleTimer = 1.6;
      this.shakeTimer = 0.4;
      this.audio.playDamage();
      this._spawnBurst(new THREE.Vector3(this.playerRoot.position.x, this.playerY + 1.2, 0), 0xef4444, 18);
      this.ui.showFloatingText('OUCH! -1 HEART', '#f43f5e');

      if (this.lives <= 0) {
        this._triggerGameOver();
      }
    }

    _triggerGameOver() {
      this.state = 'gameover';
      this._reportSessionFailed();
      this.audio.stopMusic();
      this.audio.playGameOver();
      this.ui.updateBossHUD(null);
      this._saveHighScore();
      this.ui.showEndScreen(false, this);
    }

    _startBossFight() {
      // Clear lingering road hazards/monsters so the Boss Arena is clean and readable
      [this.obstacles, this.enemies, this.dyingEnemies].forEach((arr) => {
        arr.forEach((m) => this.scene.remove(m));
        arr.length = 0;
      });
      if (this.boss) {
        this.boss.dispose();
        this.boss = null;
      }
      this.reachedBoss = true;
      this.act = 4;
      this._applyActVisuals(4);
      this.state = 'boss';
      this.boss = new global.SteelGuardianBoss(this.scene, this.audio, this.difficulty, LANE_X);
      this.audio.setMusicContext('boss');
      this.audio.startMusic();
      this.ui.showActBanner('🤖 THE STEEL GUARDIAN', 'FINAL BOSS • PRESS [F] OR TAP TO FIRE SNOWBALLS!');
      this.ui.updateBossHUD(this.boss);
    }

    _spawnBossSupportPickup() {
      const laneIdx = Math.floor(Math.random() * 3);
      const laneX = LANE_X[laneIdx];
      const roll = Math.random();
      if (roll < 0.45) {
        const p = global.Builders.buildPowerup(Math.random() < 0.6 ? 'blaster' : 'shield');
        p.position.set(laneX, 1.25, -44);
        p.userData.baseX = laneX;
        this.scene.add(p);
        this.powerups.push(p);
      } else {
        for (let i = 0; i < 3; i++) {
          const c = global.Builders.buildCollectible('coin');
          c.position.set(laneX, 1.05, -42 - i * 3);
          c.userData.baseX = laneX;
          this.scene.add(c);
          this.collectibles.push(c);
        }
      }
    }

    _startEnteringHQ() {
      this.state = 'entering_hq';
      this.hqAnimTimer = 7.2;
      this.hqStopped = false;
      this.ui.updateBossHUD(null);
      if (this.boss) {
        this.boss.dispose();
        this.boss = null;
      }
      this.audio.setMusicContext('gameplay');
      this.audio.playVictory();
      this.ui.setCutscene(true, 'AARBEE STRUCTURES HQ — Grand Arrival! Everybody is cheering!');
      this.ui.startConfetti();
      if (this.composer) this.composer.setCutsceneDoF(true);
      if (!this.finishGate) {
        this.finishGate = global.Builders.buildAarbbeeFinishGate(this.textures);
        this.finishGate.position.set(0, 0, -18);
        this.scene.add(this.finishGate);
      } else if (this.finishGate.position.z < -24) {
        this.finishGate.position.z = -18;
      }
      for (let i = 0; i < 6; i++) {
        this._spawnBurst(
          new THREE.Vector3((Math.random() - 0.5) * 12, 6 + Math.random() * 5, -14),
          [0xfacc15, 0x38bdf8, 0xf472b6, 0x22c55e][i % 4],
          22
        );
      }
    }

    _triggerVictory() {
      this.state = 'victory';
      this.ui.setCutscene(false);
      this.ui.updateBossHUD(null);
      if (this.composer) this.composer.setCutsceneDoF(false);
      this.audio.stopMusic();
      this.audio.playCelebration();
      this.score += this.lives * 1000; // Heart bonus!
      this._saveHighScore();
      // Fireworks!
      for (let i = 0; i < 5; i++) {
        this._spawnBurst(
          new THREE.Vector3((Math.random() - 0.5) * 12, 6 + Math.random() * 5, -8),
          [0xfacc15, 0x38bdf8, 0xf472b6, 0x22c55e][i % 4],
          24
        );
      }
      this.ui.showEndScreen(true, this);
      if (global.CampaignAPI && this.campaignSession) {
        const ses = this.campaignSession;
        ses.completed = true;
        const totalTimeMs = Math.max(1000, Math.round((this.elapsed || 0) * 1000));
        this._lastVictoryPayload = {
          sessionId: ses.sessionId,
          playerId: ses.playerId,
          nickname: this.playerName || 'Employee',
          totalTimeMs,
          xp: this.score,
          difficulty: this.difficulty,
          giftsCollected: this.gifts,
          blueprintsCollected: this.purpleCorrect,
          bossDefeated: true,
          actsCompleted: 4
        };
        this._savingVictory = true;
        if (this.ui.setSubmissionSaving) this.ui.setSubmissionSaving();
        global.CampaignAPI.submitCompletedRun(this._lastVictoryPayload).then((subRes) => {
          this._savingVictory = false;
          if (subRes && !subRes.ok && subRes.pending) {
            this._startPendingRetryLoop();
          }
          if (this.state === 'victory' && this.ui.showSubmissionRank) {
            this.ui.showSubmissionRank(subRes);
          }
        });
      } else if (this.ui.showSubmissionRank) {
        this.ui.showSubmissionRank({ ok: false, permanent: true, error: 'No active server session found for this run.' });
      }
    }

    _saveHighScore() {
      if (this.score > this.highScore) {
        this.highScore = this.score;
        localStorage.setItem('aarbbee_santa_highscore', String(this.highScore));
      }
    }

    _triggerQuiz() {
      const cfg = this.diffConfig[this.difficulty] || this.diffConfig.normal;
      this.state = 'quiz';
      this.quizMaxTime = cfg.quizSec;
      this.quizTimer = cfg.quizSec;
      this.currentQuestion = this.quizDeck
        ? this.quizDeck.next()
        : global.STEEL_QUESTIONS[Math.floor(Math.random() * global.STEEL_QUESTIONS.length)];
      this.audio.playPowerup();
      this.ui.showQuiz(this.currentQuestion, this.quizTimer, this.quizMaxTime);
    }

    answerQuiz(selectedIdx) {
      if (this.state !== 'quiz' || !this.currentQuestion) return;
      const correct = selectedIdx === this.currentQuestion.ans;
      this.ui.hideQuiz();

      if (correct) {
        this.purpleCorrect++;
        this.score += 1500;
        this.gifts += 50;
        this.combo = Math.min(10, this.combo + 2);
        this.comboTimer = 4.0;
        this.maxCombo = Math.max(this.maxCombo, this.combo);
        this.invincibleTimer = 1.8;
        if (!this.powers.shield) {
          this.powers.shield = true;
          this.ui.showFloatingText('STEEL MASTER! +SHIELD +50 GIFTS', '#38bdf8');
        } else {
          this.ui.showFloatingText('STEEL MASTER! +1500', '#a855f7');
        }
        this.audio.playQuizCorrect();
        this.state = 'playing';
      } else {
        if (this.powers.shield && this.lives <= 0) {
          this.powers.shield = false;
          this.audio.playShieldBreak();
          this.ui.showFloatingText('SHIELD LOST!', '#f43f5e');
          this.state = 'playing';
          this.ui.updateHUD(this);
          return;
        }
        this.lives--;
        this.combo = 1;
        this.invincibleTimer = 2.0;
        this.shakeTimer = 0.4;
        this.audio.playQuizWrong();
        this.ui.showFloatingText('WRONG ANSWER!', '#f43f5e');
        if (this.lives <= 0 && !this.powers.shield) {
          this._triggerGameOver();
          return;
        }
        this.state = 'playing';
      }
      this.ui.updateHUD(this);
    }

    _loop(now) {
      requestAnimationFrame(this._loop);
      let dt = Math.min(0.033, (now - this.lastTime) / 1000);
      this.lastTime = now;

      if (this.state === 'title') {
        // Gentle scenic idle animation on title screen
        this.runPhase += dt * 3;
        this.playerRoot.rotation.y = Math.sin(this.runPhase * 0.35) * 0.25;
        this.camera.position.set(Math.sin(this.runPhase * 0.2) * 2.5, 4.4, 8.2);
        this.camera.lookAt(0, 1.5, -6);
        this._renderScene(now * 0.001);
        return;
      }

      if (this.state === 'paused') {
        this._renderScene(now * 0.001);
        return;
      }

      if (this.state === 'intro') {
        // Smooth 3.6s Subway-Surfers Intro: Close-Up Watch Check -> Sprint -> Leap into Chariot!
        this.introTimer -= dt;
        const t = 3.6 - this.introTimer;
        if (t < 1.4) {
          // Angle 1: Intimate Close-Up on Santa & his Golden Wrist Watch
          this.ui.setCutscene(true, 'NORTH POLE • 06:57 AM — "Whoa! Running late for AARBEE Structures!"');
          this.santa.rotation.y = Math.PI * 0.15;
          this.santa.userData.armL.rotation.x = -1.45;
          this.santa.userData.armL.rotation.z = 0.45;
          this.santa.userData.headGroup.rotation.x = 0.32;
          this.santa.userData.legL.rotation.x = 0;
          this.santa.userData.legR.rotation.x = 0;
          this.camera.position.lerp(new THREE.Vector3(-3.3, 2.25, 1.75), Math.min(1, dt * 8));
          this.camera.lookAt(-4.6, 1.85, 3.5);
        } else if (t < 2.5) {
          // Angle 2: Smooth Tracking Pan as Santa sprints to the Chariot
          this.ui.setCutscene(true, '5 Reindeer hitched — sprinting to the Royal Chariot!');
          const p = (t - 1.4) / 1.1;
          const ease = p * p * (3 - 2 * p);
          this.santa.position.x = -4.6 * (1 - ease);
          this.santa.position.z = 3.5 * (1 - ease);
          this.santa.rotation.y = -Math.PI * 0.35 * (1 - ease);
          this.santa.userData.headGroup.rotation.x = 0;
          this.santa.userData.armL.rotation.z = 0;
          const sw = Math.sin(t * 22) * 0.85;
          this.santa.userData.legL.rotation.x = sw;
          this.santa.userData.legR.rotation.x = -sw;
          this.santa.userData.armL.rotation.x = -sw * 0.8;
          this.santa.userData.armR.rotation.x = sw * 0.8;
          this.camera.position.lerp(new THREE.Vector3(3.2, 3.2, 6.2), Math.min(1, dt * 5));
          this.camera.lookAt(this.santa.position.x * 0.5, 1.5, -1.0);
        } else {
          // Angle 3: Smooth Crane Rise behind the Chariot as Santa leaps aboard!
          this.ui.setCutscene(true, 'Hold tight — 3 minutes to AARBEE Structures HQ!');
          const p = Math.min(1, (t - 2.5) / 1.1);
          const ease = p * p * (3 - 2 * p);
          this.santa.position.set(0, 0.52 + Math.sin(ease * Math.PI) * 2.2, 0);
          this.santa.rotation.y = 0;
          this.santa.userData.legL.rotation.x = 0;
          this.santa.userData.legR.rotation.x = 0;
          this.santa.userData.armL.rotation.x = -0.65;
          this.santa.userData.armR.rotation.x = -0.65;
          this.camera.position.lerp(new THREE.Vector3(0, 7.4, 10.6), Math.min(1, dt * 5));
          this.camera.lookAt(0, 0.4, -15);
        }
        this._renderScene(now * 0.001);
        if (this.introTimer <= 0) {
          this.santa.position.set(0, 0.52, 0);
          this.santa.userData.headGroup.rotation.x = 0;
          this.santa.userData.armL.rotation.z = 0;
          if (this.homeCottage) {
            this.scene.remove(this.homeCottage);
            this.homeCottage = null;
          }
          this.ui.setCutscene(false);
          if (this.composer) this.composer.setCutsceneDoF(false);
          this.state = 'playing';
          this.ui.showActBanner(ACT_NAMES[1], 'STAGE 1 OF 4 • JOURNEY TO AARBEE HQ');
        }
        return;
      }

      if (this.state === 'entering_hq') {
        // Multi-Angle Cutscene: Santa glides into AARBEE Structures HQ while crowd cheers, then stops & congratulates you!
        this.hqAnimTimer -= dt;
        this.playerRoot.position.x += (0 - this.playerRoot.position.x) * Math.min(1, dt * 6);
        this.playerRoot.position.y += (0 - this.playerRoot.position.y) * Math.min(1, dt * 6);
        this.playerRoot.rotation.z *= 0.9;
        this.runPhase += dt * 16;

        // Animate cheering crowd jumping and waving!
        if (this.finishGate && this.finishGate.userData && this.finishGate.userData.crowd) {
          this.finishGate.userData.crowd.forEach((p) => {
            const ph = this.runPhase * 0.8 + p.userData.phase;
            p.position.y = Math.abs(Math.sin(ph)) * 0.42;
            p.userData.armL.rotation.z = -0.35 - Math.sin(ph * 1.4) * 0.65;
            p.userData.armR.rotation.z = 0.35 + Math.sin(ph * 1.4) * 0.65;
          });
        }

        const gateZ = this.finishGate ? this.finishGate.position.z : -18;
        const stopZ = gateZ - 8;

        if (this.hqAnimTimer > 2.6) {
          // Run forward onto the red carpet
          this.playerRoot.position.z = Math.max(stopZ, this.playerRoot.position.z - 6.8 * dt);
          (this.convoy.userData.deerList || []).forEach((d, idx) => {
            const ph = this.runPhase + idx * 0.65;
            d.position.y = Math.abs(Math.sin(ph)) * 0.22;
            d.userData.legFL.rotation.x = Math.sin(ph) * 0.7;
            d.userData.legFR.rotation.x = Math.sin(ph + 0.4) * 0.7;
            d.userData.legBL.rotation.x = -Math.sin(ph) * 0.7;
            d.userData.legBR.rotation.x = -Math.sin(ph + 0.4) * 0.7;
          });
        } else {
          // Santa stops in front of HQ & turns to congratulate the player!
          if (!this.hqStopped) {
            this.hqStopped = true;
            this.ui.setCutscene(
              true,
              `🎅 "HO HO HO! Congrats ${this.playerName}! Score: ${this.score.toLocaleString()} • Books: ${this.purpleCollected}/${this.purpleGoal}!"`
            );
          }
          (this.convoy.userData.deerList || []).forEach((d) => {
            d.position.y *= 0.88;
            d.userData.legFL.rotation.x *= 0.85;
            d.userData.legFR.rotation.x *= 0.85;
            d.userData.legBL.rotation.x *= 0.85;
            d.userData.legBR.rotation.x *= 0.85;
          });
        }

        // Santa waves both arms in triumph!
        const wave = Math.sin(this.runPhase * 0.6) * 0.35;
        this.santa.userData.armL.rotation.x = -2.35 + wave;
        this.santa.userData.armR.rotation.x = -2.35 - wave;

        // 3 Distinct Camera Angles across the 7.2s Cutscene!
        if (this.hqAnimTimer > 4.8) {
          // Angle 1: Low heroic front-quarter tracking shot under the gate
          this.camera.position.x += (-3.5 - this.camera.position.x) * dt * 3.5;
          this.camera.position.y += (3.2 - this.camera.position.y) * dt * 3.5;
          this.camera.position.z += (this.playerRoot.position.z + 9.5 - this.camera.position.z) * dt * 4;
          this.camera.lookAt(0, 3.0, this.playerRoot.position.z - 12);
        } else if (this.hqAnimTimer > 2.6) {
          // Angle 2: Sweeping overhead crane angle showing cheering crowd & HQ
          this.camera.position.x += (9.5 - this.camera.position.x) * dt * 3.0;
          this.camera.position.y += (8.8 - this.camera.position.y) * dt * 3.0;
          this.camera.position.z += (this.playerRoot.position.z + 4.0 - this.camera.position.z) * dt * 3.0;
          this.camera.lookAt(0, 2.5, this.playerRoot.position.z - 6);
        } else {
          // Angle 3: Close-up front-facing congratulation angle!
          this.camera.position.x += (2.2 - this.camera.position.x) * dt * 3.8;
          this.camera.position.y += (2.8 - this.camera.position.y) * dt * 3.8;
          this.camera.position.z += (this.playerRoot.position.z - 6.8 - this.camera.position.z) * dt * 3.8;
          this.camera.lookAt(0, 1.8, this.playerRoot.position.z);
        }

        if (Math.random() < 0.08) {
          this._spawnBurst(
            new THREE.Vector3((Math.random() - 0.5) * 14, 7 + Math.random() * 5, gateZ - 4),
            [0xfacc15, 0x38bdf8, 0xf472b6, 0x22c55e][Math.floor(Math.random() * 4)],
            12
          );
        }
        this._updateParticles(dt);
        this._renderScene(now * 0.001);
        if (this.hqAnimTimer <= 0) {
          this._triggerVictory();
        }
        return;
      }

      if (this.state === 'victory' || this.state === 'gameover') {
        if (this.state === 'victory' && this.finishGate && this.finishGate.userData && this.finishGate.userData.crowd) {
          this.runPhase += dt * 12;
          this.finishGate.userData.crowd.forEach((p) => {
            const ph = this.runPhase * 0.8 + p.userData.phase;
            p.position.y = Math.abs(Math.sin(ph)) * 0.35;
            p.userData.armL.rotation.z = -0.35 - Math.sin(ph * 1.4) * 0.6;
            p.userData.armR.rotation.z = 0.35 + Math.sin(ph * 1.4) * 0.6;
          });
          const wave = Math.sin(this.runPhase * 0.6) * 0.35;
          this.santa.userData.armL.rotation.x = -2.35 + wave;
          this.santa.userData.armR.rotation.x = -2.35 - wave;
          const orb = now * 0.0004;
          this.camera.position.x = Math.sin(orb) * 6.5;
          this.camera.position.y = 3.4;
          this.camera.position.z = this.playerRoot.position.z - 7.5 + Math.cos(orb) * 2.0;
          this.camera.lookAt(0, 2.0, this.playerRoot.position.z);
        }
        this._updateParticles(dt);
        this._renderScene(now * 0.001);
        return;
      }

      if (this.state === 'quiz') {
        // Bullet-time slow motion (8% speed) while 10s quiz timer counts down!
        this.quizTimer -= dt;
        this.ui.updateQuizTimer(Math.max(0, this.quizTimer), this.quizMaxTime);
        const slowDt = dt * 0.08;
        const speed = 22;
        for (const seg of this.roadSegments) {
          seg.position.z += speed * slowDt;
          if (seg.position.z > 24) seg.position.z -= 200;
        }
        for (const s of this.scenery) s.position.z += speed * slowDt;
        this._updateParticles(slowDt);
        this._renderScene(now * 0.001);

        if (this.quizTimer <= 0) {
          this.answerQuiz(-1); // Time expired -> lose 1 life
        }
        return;
      }

      // --- BOSS FIGHT OR PLAYING STATE ---
      let timeScale = 1.0;
      if (this.slowMoTimer > 0) {
        this.slowMoTimer = Math.max(0, this.slowMoTimer - dt);
        timeScale = 0.28;
      } else if (this.slowMoFill < this.slowMoMaxCharges) {
        this.slowMoFill = Math.min(this.slowMoMaxCharges, this.slowMoFill + dt * 0.16);
        this.slowMoCharges = Math.floor(this.slowMoFill);
      }

      if (this.actionCam) {
        this.actionCam.timer += dt;
        const p = Math.min(1, this.actionCam.timer / this.actionCam.duration);
        const smooth = (a, b, x) => {
          const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
          return t * t * (3 - 2 * t);
        };
        const minS = this.actionCam.minScale || 0.32;
        let camScale = minS;
        if (p < 0.2) camScale = 1 - (1 - minS) * smooth(0, 0.2, p);
        else if (p >= 0.58) camScale = minS + (1 - minS) * smooth(0.58, 1.0, p);

        timeScale = Math.min(timeScale, camScale);
        this.actionCam.blend = p < 0.54 ? smooth(0, 0.25, p) : 1 - smooth(0.54, 1.0, p);
        if (p >= 1) this.actionCam = null;
      }
      dt *= timeScale;

      this.elapsed += dt;
      const cfg = this.diffConfig[this.difficulty] || this.diffConfig.normal;
      const feverMult = this.combo >= 5 ? 1.5 : 1.0;
      const mult = (this.powers.multiplier > 0 ? 2 : 1) * cfg.scoreMult * feverMult;

      if (this.state === 'boss') {
        const bossSpeed = (32 + (this.dashTimer > 0 ? 18 : 0)) * cfg.speedMult;
        this._stepPlayerAndEnvironment(dt, bossSpeed, now);
        const steppedOk = this._stepProjectilesAndItems(dt, bossSpeed, mult);
        if (!steppedOk) {
          this._renderScene(now * 0.001);
          return;
        }
        if (this.boss) {
          const playerMinY = this.playerY;
          const playerMaxY = this.playerY + (this.slideTimer > 0 ? 1.05 : 2.35);
          const px = this.playerRoot.position.x;
          this.boss.update(dt, now * 0.001, this.lane, {
            onBurst: (pos, col, count) => this._spawnBurst(pos, col, count),
            onSpawnSupport: () => this._spawnBossSupportPickup(),
            checkPlayerHit: (atk) => {
              if (Math.abs(atk.position.z) < 0.95 && Math.abs(atk.position.x - px) < 1.15) {
                if (playerMaxY > atk.userData.minY && playerMinY < atk.userData.maxY) {
                  this._takeHit();
                  return true;
                }
              }
              return false;
            },
            onDefeated: () => {
              this.score += 3000;
              this.ui.showFloatingText('STEEL GUARDIAN DEFEATED! +3000', '#facc15');
              this._startEnteringHQ();
            }
          });
          this.ui.updateBossHUD(this.boss);
        }
        this.ui.updateHUD(this);
        this._renderScene(now * 0.001);
        return;
      }

      // --- PLAYING STATE ---
      this.purpleTimer -= dt;
      if (this.worldDist >= GOAL_DISTANCE) {
        this._startEnteringHQ();
        this._renderScene(now * 0.001);
        return;
      }

      // Determine Act by Distance Progress (4 Stages)
      const prog = this.worldDist / GOAL_DISTANCE;
      if (!this.bossApproachWarned && prog >= 0.9) {
        this.bossApproachWarned = true;
        this.ui.showFloatingText('🏢 AARBEE STRUCTURES HQ AHEAD!', '#38bdf8');
      }
      const newAct = Math.min(4, Math.floor(prog * 4) + 1);
      if (newAct !== this.act) {
        const prevAct = this.act;
        this.act = newAct;
        if (prevAct === 1 && newAct >= 2) {
          this._reportAct1Complete();
        }
        this.audio.setAct(newAct);
        this.audio.playStageClear();
        this._applyActVisuals(newAct);
        this.ui.showActBanner(ACT_NAMES[newAct], `STAGE ${prevAct} CLEAR! → STAGE ${newAct} OF 4`);
        // Stage Completion Celebration Emote!
        this.emoteTimer = 1.6;
        this.emoteType = 'stage';
        this._spawnCollectRing(new THREE.Vector3(this.playerRoot.position.x, 1.2, 0), 0x38bdf8);
      }

      // Faster Initial Run Speed + 3-Stage Nitro + Speed-Up Ramps + Dev Speed Multiplier!
      let speed = ((this.baseRunSpeed || 38) + prog * 34) * cfg.speedMult * (this.devSpeedMult || 1.0);
      if (this.powers.jetpack > 0) speed += 14;
      if (this.rampBoostTimer > 0) {
        this.rampBoostTimer -= dt;
        speed += 20;
      }
      if (this.dashTimer > 0) {
        speed += [0, 18, 28, 40][this.nitroStage] || 18;
      } else {
        this.nitroStage = 0;
      }
      this.worldDist += speed * dt;
      this.score += Math.floor(speed * dt * 1.5 * mult);

      // Spawn Finish Gate silhouette in the distance when approaching GOAL_DISTANCE
      if (!this.finishGate && this.worldDist >= GOAL_DISTANCE - 220) {
        this.finishGate = global.Builders.buildAarbbeeFinishGate(this.textures);
        this.finishGate.position.set(0, 0, -(GOAL_DISTANCE - this.worldDist) - 28);
        this.scene.add(this.finishGate);
      }
      if (this.finishGate) {
        this.finishGate.position.z += speed * dt;
      }

      this._stepPlayerAndEnvironment(dt, speed, now);

      // Spawn waves
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) {
        this._spawnWave();
        this.spawnTimer = Math.max(0.40, (1.2 - (this.worldDist / GOAL_DISTANCE) * 0.55) * (cfg.spawnMult || 1.0));
      }

      // Update obstacles & check collisions
      const playerMinY = this.playerY;
      const playerMaxY = this.playerY + (this.slideTimer > 0 ? 1.05 : 2.35);
      const px = this.playerRoot.position.x;

      for (let i = this.obstacles.length - 1; i >= 0; i--) {
        const o = this.obstacles[i];
        const extraZ = o.userData.speedZ || 0;
        o.position.z += (speed + extraZ) * dt;
        const bx = o.userData.baseX !== undefined ? o.userData.baseX : o.position.x;
        o.position.x = bx + this._getCurveX(o.position.z);

        // Animate 3-Road Falling Tree crashing across all 3 lanes!
        if (o.userData.isFallingTree && o.userData.pivot && o.position.z > -58) {
          o.userData.fallProgress = Math.min(1, o.userData.fallProgress + dt * 1.45);
          const ease = o.userData.fallProgress * o.userData.fallProgress;
          o.userData.pivot.rotation.z = ease * (Math.PI * 0.485);
          if (o.userData.fallProgress >= 1 && !o.userData.crashed) {
            o.userData.crashed = true;
            this.shakeTimer = Math.max(this.shakeTimer, 0.24);
            this.shakeAmp = 0.28;
            this._spawnBurst(new THREE.Vector3(0, 0.6, o.position.z), 0x78350f, 14);
          }
        }

        // Animate Rock / Ice Spikes erupting from underground with screen shake!
        if (o.userData.isEruptingRock && o.userData.pivot && o.position.z > -56) {
          o.userData.eruptProgress = Math.min(1, o.userData.eruptProgress + dt * 2.2);
          const easeOut = 1 - Math.pow(1 - o.userData.eruptProgress, 3);
          o.userData.pivot.position.y = -2.6 * (1 - easeOut);
          if (!o.userData.erupted && o.userData.eruptProgress > 0.25) {
            o.userData.erupted = true;
            this.shakeTimer = Math.max(this.shakeTimer, 0.28);
            this.shakeAmp = 0.36;
            this._spawnBurst(new THREE.Vector3(bx, 0.6, o.position.z), o.userData.kind === 'ice_spike_trap' ? 0x38bdf8 : 0x64748b, 14);
          }
        }

        // Animate Rolling Boulder tumbling across lanes!
        if (o.userData.isRollingBoulder && o.userData.rollMesh) {
          o.userData.rollMesh.rotation.x += dt * 7.5;
          o.userData.rollMesh.rotation.z -= o.userData.rollDir * dt * 3.5;
          o.userData.baseX += o.userData.rollDir * dt * 2.6;
          if (o.userData.baseX > 3.6 || o.userData.baseX < -3.6) {
            o.userData.rollDir *= -1;
            o.userData.baseX = Math.max(-3.6, Math.min(3.6, o.userData.baseX));
          }
        }

        const hitHalfW = o.userData.isFallingTree ? 4.4 : 1.15;
        if (Math.abs(o.position.z) < 0.95 && Math.abs(bx - px) < hitHalfW) {
          if (o.userData.isSpeedRamp && this.isGrounded) {
            this.rampBoostTimer = 1.6;
            this.score += 200 * mult;
            this.audio.playPowerup();
            this.ui.showFloatingText('SPEED RAMP! +200', '#38bdf8');
          } else if (o.userData.isLaunchRamp && this.isGrounded) {
            this.vy = 11.5;
            this.isGrounded = false;
            this.score += 100 * mult;
            this.audio.playJump();
            this.ui.showFloatingText('RIDGE BOOST! +100', '#38bdf8');
          } else if (!o.userData.isLaunchRamp && !o.userData.isSpeedRamp && playerMaxY > o.userData.minY && playerMinY < o.userData.maxY) {
            // Hoop / Jump & land on top of an obstacle -> Break animation with shatter effect!
            const canBreak = o.userData.breakable || o.userData.kind === 'low' || o.userData.kind === 'tall' || o.userData.kind === 'cart';
            if (canBreak && this.vy < -1.5 && playerMinY >= o.userData.maxY - 0.85) {
              this.vy = 13.0;
              this.isGrounded = false;
              this.shakeTimer = Math.max(this.shakeTimer, 0.28);
              this.shakeAmp = 0.34;
              this._spawnBurst(o.position.clone().add(new THREE.Vector3(0, 0.8, 0)), 0xfbbf24, 20);
              this._spawnBurst(o.position.clone().add(new THREE.Vector3(0, 0.5, 0)), 0x78350f, 14);
              this.score += Math.round(200 * mult);
              this.audio.playSlam();
              this.ui.showFloatingText(`SMASH! +${Math.round(200 * mult)}`, '#facc15');
              this.scene.remove(o);
              this.obstacles.splice(i, 1);
              continue;
            }
            this._takeHit();
          } else if (!o.userData.nearMissed && !o.userData.isLaunchRamp && !o.userData.isSpeedRamp) {
            o.userData.nearMissed = true;
            this.score += 150 * mult;
            this.ui.showFloatingText('CLOSE CALL! +150', '#22c55e');
          }
        }
        if (o.position.z > 16) {
          this.scene.remove(o);
          this.obstacles.splice(i, 1);
        }
      }

      // Update enemies
      for (let i = this.enemies.length - 1; i >= 0; i--) {
        const e = this.enemies[i];
        const extraZ = e.userData.speedZ || 0;
        e.position.z += (speed + extraZ) * dt;
        const ebx = e.userData.baseX !== undefined ? e.userData.baseX : e.position.x;
        e.position.x = ebx + this._getCurveX(e.position.z);
        const mRun = this.runPhase * 1.2 + i;
        if (e.userData.rotor) e.userData.rotor.rotation.y += dt * 18;
        if (e.userData.fireEmber) {
          e.userData.fireEmber.scale.setScalar(0.8 + Math.sin(mRun * 3.5) * 0.35);
          e.userData.fireEmber.rotation.y += dt * 6;
        }
        if (e.userData.legL && e.userData.legR) {
          const sw = Math.sin(mRun) * 0.72;
          e.userData.legL.rotation.x = sw;
          e.userData.legR.rotation.x = -sw;
          e.position.y = Math.abs(Math.sin(mRun)) * 0.18;
        }
        if (e.userData.armL && e.userData.armR) {
          const sw = Math.sin(mRun) * 0.55;
          e.userData.armL.rotation.x = -sw;
          e.userData.armR.rotation.x = sw;
        }
        if (e.userData.tendrils) {
          e.userData.tendrils.forEach((td, idx) => {
            td.rotation.x = Math.sin(mRun * 0.8 + idx) * 0.35;
          });
        }
        const distZ = -e.position.z;
        if (distZ > 18 && distZ < 48) {
          if (e.userData.alertIcon) {
            e.userData.alertIcon.visible = true;
            e.userData.alertIcon.position.y = (e.userData.maxY || 2.5) + 0.65 + Math.sin(mRun * 1.5) * 0.15;
          }
          e.rotation.y = Math.atan2(px - ebx, 25) * 0.45;
          e.rotation.x = 0;
        } else if (distZ >= -1 && distZ <= 18) {
          if (e.userData.alertIcon) e.userData.alertIcon.visible = Math.floor(mRun * 2) % 2 === 0;
          e.rotation.y = Math.atan2(px - ebx, 12) * 0.6;
          e.rotation.x = 0.22;
          if (e.userData.armL && e.userData.armR) {
            e.userData.armL.rotation.x = -1.65 + Math.sin(mRun * 2) * 0.25;
            e.userData.armR.rotation.x = -1.65 - Math.sin(mRun * 2) * 0.25;
          }
        } else {
          if (e.userData.alertIcon) e.userData.alertIcon.visible = false;
          e.rotation.y = 0;
          e.rotation.x = 0;
        }
        if (e.userData.enemyType === 'slenderman' && !e.userData.teleported && e.position.z > -68 && e.position.z < -42) {
          e.userData.teleported = true;
          this._spawnBurst(e.position.clone().add(new THREE.Vector3(0, 1.8, 0)), 0x3b0764, 14);
          e.position.z += 14;
          e.userData.baseX = LANE_X[this.lane];
          e.position.x = e.userData.baseX + this._getCurveX(e.position.z);
          this._spawnBurst(e.position.clone().add(new THREE.Vector3(0, 1.8, 0)), 0xa855f7, 14);
          this.ui.showFloatingText('SLENDERMAN AMBUSH!', '#c084fc');
        }
        if (Math.abs(e.position.z) < 1.0 && Math.abs(ebx - px) < 1.1) {
          if (this.vy < -2 && this.playerY > 1.0 && e.userData.enemyType !== 'drone') {
            this.vy = 13.5;
            this.isGrounded = false;
            this.enemies.splice(i, 1);
            e.userData.deathTimer = 0.85;
            e.userData.deathMode = 'fire';
            if (e.userData.alertIcon) e.userData.alertIcon.visible = false;
            this.dyingEnemies.push(e);
            this.enemiesDefeated++;
            const sPts = Math.round(350 * this.combo * mult);
            this.score += sPts;
            this.audio.playEnemyDefeat();
            this.ui.showFloatingText(`STOMP! +${sPts}`, '#facc15');
            continue;
          } else if (playerMaxY > e.userData.minY && playerMinY < e.userData.maxY) {
            this._takeHit();
          }
        }
        if (e.position.z > 16) {
          this.scene.remove(e);
          this.enemies.splice(i, 1);
        }
      }

      if (!this._stepProjectilesAndItems(dt, speed, mult)) {
        this._renderScene(now * 0.001);
        return;
      }

      this.ui.updateHUD(this);
      this._renderScene(now * 0.001);
    }

    _stepPlayerAndEnvironment(dt, speed, now) {
      // Smoothly lerp sky & fog toward current Act palette (or temporary Powerup Color Theme)
      const targetPal = ACT_PALETTES[this.act];
      if (this.powerThemeTimer > 0) {
        this.powerThemeTimer -= dt;
        this.scene.background.lerp(this.powerThemeColor, dt * 4.5);
        this.scene.fog.color.lerp(this.powerThemeColor, dt * 4.5);
      } else {
        this.scene.background.lerp(new THREE.Color(targetPal.sky), dt * 1.8);
        this.scene.fog.color.lerp(new THREE.Color(targetPal.fog), dt * 1.8);
      }

      if (this.nitroFill < this.nitroMaxCharges) {
        this.nitroFill = Math.min(this.nitroMaxCharges, this.nitroFill + dt * 0.06);
      }
      this.nitroCharges = Math.floor(this.nitroFill);

      if (this.combo > 1) {
        this.comboTimer -= dt;
        if (this.comboTimer <= 0) this.combo = 1;
      }
      if (this.invincibleTimer > 0) this.invincibleTimer -= dt;
      if (this.shakeTimer > 0) this.shakeTimer -= dt;
      if (this.blasterCooldown > 0) this.blasterCooldown -= dt;
      if (this.dashTimer > 0) this.dashTimer -= dt;
      if (this.dashCooldown > 0) this.dashCooldown -= dt;

      ['jetpack', 'magnet', 'blaster', 'multiplier'].forEach((k) => {
        if (this.powers[k] > 0) this.powers[k] = Math.max(0, this.powers[k] - dt);
      });
      if (this.powers.blaster > 0 && this.blasterCooldown <= 0) {
        this.fireSnowball();
      }

      // Lane movement & Chariot Suspension
      this.playerRoot.rotation.y = 0;
      const dx = this.targetX - this.playerRoot.position.x;
      this.laneVel += (dx * (this.laneSnappiness || 165) - this.laneVel * 22) * dt;
      this.playerRoot.position.x += this.laneVel * dt;
      const targetRoll = -this.laneVel * 0.018;
      this.suspRoll += (targetRoll - this.suspRoll) * Math.min(1, dt * 15);
      this.playerRoot.rotation.z = this.suspRoll;
      this.playerRoot.rotation.x = this.isGrounded
        ? Math.sin(this.runPhase * 1.4) * 0.02
        : Math.max(-0.18, Math.min(0.18, this.vy * 0.01));
      this.suspDip = -Math.min(0.08, Math.abs(this.laneVel) * 0.005);
      this.santa.userData.bodyGroup.rotation.z = this.suspRoll * 0.35;

      if (this.convoy.userData.snowRailL) {
        this.convoy.userData.snowRailL.visible = this.isGrounded;
        this.convoy.userData.snowRailR.visible = this.isGrounded;
      }
      if (this.isGrounded && (Math.abs(this.laneVel) > 3.5 || this.dashTimer > 0)) {
        if (Math.random() < 0.65) this._spawnSkidMark(this.playerRoot.position.x);
      }

      if (this.jumpBuffer > 0) this.jumpBuffer -= dt;
      if (this.coinStreakTimer > 0) {
        this.coinStreakTimer -= dt;
        if (this.coinStreakTimer <= 0) this.coinStreak = 0;
      }

      if (this.powers.jetpack > 0) {
        this.playerY += (4.8 - this.playerY) * Math.min(1, dt * 8);
        this.vy = 0;
        this.isGrounded = false;
      } else {
        this.vy -= (this.gravity || 44) * dt;
        this.playerY += this.vy * dt;
        if (this.playerY <= 0) {
          const wasAirborne = !this.isGrounded;
          this.playerY = 0;
          this.vy = 0;
          this.isGrounded = true;
          if (wasAirborne) {
            this.shakeTimer = Math.max(this.shakeTimer, 0.22);
            this.shakeAmp = this.isSlamming ? 0.48 : 0.28;
          }
          if (this.isSlamming) {
            this.isSlamming = false;
            this._triggerSlamShockwave();
          }
          if (this.jumpBuffer > 0) {
            this.jump();
          }
        }
      }
      this.playerRoot.position.y = this.playerY + (this.isGrounded ? this.suspDip : 0);

      const gallop = this.runPhase * 1.1;
      (this.convoy.userData.deerList || []).forEach((d, idx) => {
        const ph = gallop + idx * 0.65;
        d.position.y = Math.abs(Math.sin(ph)) * 0.22;
        d.rotation.x = Math.cos(ph) * 0.08 + (this.vy * 0.015);
        d.userData.legFL.rotation.x = Math.sin(ph) * 0.78;
        d.userData.legFR.rotation.x = Math.sin(ph + 0.4) * 0.78;
        d.userData.legBL.rotation.x = -Math.sin(ph) * 0.78;
        d.userData.legBR.rotation.x = -Math.sin(ph + 0.4) * 0.78;
      });

      if (this.slideTimer > 0) {
        this.slideTimer -= dt;
        this.santa.userData.bodyGroup.scale.y = 0.52;
        this.santa.userData.bodyGroup.rotation.x = 0.45;
      } else {
        this.santa.userData.bodyGroup.scale.y = 1.0;
        this.santa.userData.bodyGroup.rotation.x = 0;
      }

      this.runPhase += dt * speed * 0.65;
      this.santa.userData.legL.rotation.x = 0;
      this.santa.userData.legR.rotation.x = 0;
      if (this.emoteTimer > 0) {
        this.emoteTimer -= dt;
        const cheer = Math.sin(this.emoteTimer * 22) * 0.28;
        if (this.emoteType === 'stage') {
          this.santa.userData.armL.rotation.x = -2.6 + cheer;
          this.santa.userData.armR.rotation.x = -2.6 - cheer;
          this.santa.userData.armL.rotation.z = -0.45;
          this.santa.userData.armR.rotation.z = 0.45;
          this.santa.userData.headGroup.rotation.y = Math.sin(this.emoteTimer * 12) * 0.25;
        } else {
          this.santa.userData.armL.rotation.x = -0.65;
          this.santa.userData.armR.rotation.x = -2.5 + cheer;
          this.santa.userData.armR.rotation.z = 0.4;
          this.santa.userData.headGroup.rotation.y = 0;
        }
      } else {
        const reinPull = Math.sin(this.runPhase * 0.8) * 0.12;
        this.santa.userData.armL.rotation.x = -0.65 + reinPull;
        this.santa.userData.armR.rotation.x = -0.65 - reinPull;
        this.santa.userData.armL.rotation.z = 0;
        this.santa.userData.armR.rotation.z = 0;
        this.santa.userData.headGroup.rotation.y = 0;
      }

      this.santa.userData.bodyGroup.position.y = this.isGrounded ? Math.sin(this.runPhase * 1.5) * 0.04 : 0;
      if (this.slideTimer <= 0) {
        this.santa.userData.bodyGroup.rotation.x = this.vy > 0 ? -0.1 : 0.04;
      }

      const windWave = Math.sin(this.runPhase * 1.4) * 0.22;
      const velTilt = Math.max(-0.35, Math.min(0.45, -this.vy * 0.025));
      this.santa.userData.scarfSeg1.rotation.x = 0.25 + windWave + velTilt;
      this.santa.userData.scarfSeg1.rotation.y = Math.cos(this.runPhase * 0.9) * 0.25;
      this.santa.userData.scarfSeg2.rotation.x = Math.sin(this.runPhase * 1.4 - 0.8) * 0.35;
      this.santa.userData.coatTail.rotation.x = 0.22 + Math.abs(windWave) * 0.6 + velTilt * 0.5;
      this.santa.userData.hatTipGroup.rotation.x = 0.15 + Math.sin(this.runPhase * 2) * 0.12 + velTilt * 0.6;

      this.santa.userData.jetpack.visible = this.powers.jetpack > 0;
      if (this.powers.jetpack > 0) {
        const flicker = 0.8 + Math.random() * 0.6;
        this.santa.userData.flameL.scale.y = flicker;
        this.santa.userData.flameR.scale.y = flicker;
      }
      this.santa.userData.shieldDome.visible = this.powers.shield;
      this.santa.userData.shieldDome.rotation.y += dt * 2;
      this.santa.visible = this.invincibleTimer <= 0 || Math.floor(this.invincibleTimer * 16) % 2 === 0;
      this.convoy.visible = this.santa.visible;

      // Scroll road segments
      for (const seg of this.roadSegments) {
        seg.position.z += speed * dt;
        if (seg.position.z > 24) seg.position.z -= 200;
        seg.position.x = this._getCurveX(seg.position.z);
      }

      // Scenery & distant mountains
      this.sceneryTimer -= dt;
      if (this.sceneryTimer <= 0) {
        this._spawnSceneryRow(-135, this.act);
        if (Math.random() < 0.55) this._spawnMountainRow(-155, this.act);
        this.sceneryTimer = 11 / speed;
      }
      for (let i = this.scenery.length - 1; i >= 0; i--) {
        const s = this.scenery[i];
        s.position.z += speed * dt;
        if (s.userData && s.userData.baseX !== undefined) {
          s.position.x = s.userData.baseX + this._getCurveX(s.position.z);
        }
        if (s.userData && s.userData.fishPivot) {
          s.userData.fishPivot.rotation.y += dt * 1.8;
        }
        if (s.position.z > 20) {
          this.scene.remove(s);
          this.scenery.splice(i, 1);
        }
      }

      this.chariotLight.position.x = this.playerRoot.position.x;
      this.chariotLight.position.y = this.playerY + 2.2;
      this.rudolphLight.position.x = this.playerRoot.position.x;
      this.rudolphLight.position.y = this.playerY + 1.8;

      for (const cl of this.clouds) {
        if (cl.userData && cl.userData.magicMat) {
          cl.userData.magicMat.uniforms.uTime.value = now * 0.001;
        }
        cl.position.z += speed * 0.25 * dt;
        cl.position.x += dt * 0.6;
        if (cl.position.z > 24) {
          cl.position.z = -145;
          cl.position.x = (Math.random() - 0.5) * 70;
        }
      }
      for (const b of this.birds) {
        b.position.z += speed * 0.55 * dt;
        b.position.x += b.userData.vx * dt;
        b.userData.phase += dt * 14;
        const flap = Math.sin(b.userData.phase) * 0.65;
        b.userData.wingL.rotation.z = flap;
        b.userData.wingR.rotation.z = -flap;
        if (b.position.z > 20) {
          b.position.z = -125;
          b.position.x = (Math.random() - 0.5) * 44;
        }
      }
      for (let i = this.mountains.length - 1; i >= 0; i--) {
        const m = this.mountains[i];
        m.position.z += speed * 0.55 * dt;
        if (m.userData && m.userData.baseX !== undefined) {
          m.position.x = m.userData.baseX + this._getCurveX(m.position.z) * 0.65;
        }
        if (m.position.z > 30) {
          this.scene.remove(m);
          this.mountains.splice(i, 1);
        }
      }

      for (let i = this.animals.length - 1; i >= 0; i--) {
        const a = this.animals[i];
        a.position.z += (speed + a.userData.vz) * dt;
        if (a.position.z > -48) {
          a.position.x += a.userData.vx * dt;
          a.rotation.y = Math.atan2(a.userData.vx, a.userData.vz) + Math.PI;
          a.userData.phase += dt * (a.userData.animalType === 'frog' ? 12 : 17);
          const hopH = (a.userData.animalType === 'frog' || a.userData.animalType === 'rabbit') ? 0.55 : 0.24;
          a.position.y = Math.abs(Math.sin(a.userData.phase)) * hopH;
          const sw = Math.sin(a.userData.phase) * 0.65;
          if (a.userData.legFL) {
            a.userData.legFL.rotation.x = sw;
            a.userData.legFR.rotation.x = sw * 0.9;
            a.userData.legBL.rotation.x = -sw;
            a.userData.legBR.rotation.x = -sw * 0.9;
          }
        }
        if (a.position.z > 18 || Math.abs(a.position.x) > 36) {
          this.scene.remove(a);
          this.animals.splice(i, 1);
        }
      }

      // Weather particles
      const wPos = this.weatherPoints.geometry.attributes.position.array;
      for (let i = 0; i < wPos.length; i += 3) {
        wPos[i + 1] -= dt * 4.5;
        wPos[i + 2] += speed * dt * 0.7;
        if (wPos[i + 1] < 0) wPos[i + 1] = 22;
        if (wPos[i + 2] > 12) wPos[i + 2] = -70;
      }
      this.weatherPoints.geometry.attributes.position.needsUpdate = true;
      this._updateParticles(dt);

      // Camera follow & FOV warp
      const baseF = this.baseFov || 62;
      const camBlend = this.actionCam ? (this.actionCam.blend || 0) : 0;
      const fovZoom = (this.actionCam ? (this.actionCam.fovZoom || 8) : 0) * camBlend + (this.slowMoTimer > 0 ? 7 : 0);
      const targetFov = (this.dashTimer > 0 ? baseF + 16 : (this.powers.jetpack > 0 ? baseF + 12 : baseF + (this.act - 1) * 1.5)) - fovZoom;
      this.camera.fov += (targetFov - this.camera.fov) * Math.min(1, dt * 6);
      this.camera.updateProjectionMatrix();

      const camY = this.cameraMode === 0 ? 7.4 + this.playerY * 0.55 : 4.2 + this.playerY * 0.65;
      const camZ = this.cameraMode === 0 ? 10.6 : 8.2;
      const shakeAllow = this.audio && this.audio.reducedMotion ? 0 : 1;
      const amp = this.shakeAmp || 0.35;
      const shakeX = this.shakeTimer > 0 ? (Math.random() - 0.5) * amp * shakeAllow : 0;
      const shakeY = this.shakeTimer > 0 ? (Math.random() - 0.5) * amp * shakeAllow : 0;

      const normalCamX = this.playerRoot.position.x * 0.55;
      const normalLook = new THREE.Vector3(this.playerRoot.position.x * 0.35, this.playerY + 0.4, this.state === 'boss' ? -22 : -15);

      if (this.actionCam && camBlend > 0.001) {
        const off = this.actionCam.offset || [0, -2.5, -2.5];
        const normalPos = new THREE.Vector3(normalCamX, camY, camZ);
        const actionPos = new THREE.Vector3(
          normalCamX + off[0],
          Math.max(1.4, camY + off[1]),
          Math.max(2.5, camZ + off[2])
        );
        let actionLook;
        if (this.actionCam.type === 'kill' && this.actionCam.target) {
          const tp = this.actionCam.target.position;
          actionLook = new THREE.Vector3(
            tp.x * 0.65 + this.playerRoot.position.x * 0.35,
            Math.max(0.8, tp.y * 0.6 + 0.8),
            Math.max(-24, Math.min(-6, tp.z))
          );
        } else {
          actionLook = new THREE.Vector3(
            this.playerRoot.position.x * 0.75,
            this.playerY + (this.actionCam.type === 'duck' ? 0.55 : 1.35),
            -7.5
          );
        }
        const blendedPos = normalPos.lerp(actionPos, camBlend);
        const blendedLook = normalLook.lerp(actionLook, camBlend);
        this.camera.position.set(blendedPos.x + shakeX, blendedPos.y + shakeY, blendedPos.z);
        this.camera.lookAt(blendedLook);
      } else {
        this.camera.position.x += (normalCamX - this.camera.position.x) * Math.min(1, dt * 8) + shakeX;
        this.camera.position.y += (camY - this.camera.position.y) * Math.min(1, dt * 8) + shakeY;
        this.camera.position.z = camZ;
        this.camera.lookAt(normalLook);
      }
    }

    _stepProjectilesAndItems(dt, speed, mult) {
      const px = this.playerRoot.position.x;

      // Update projectiles (Snowballs)
      for (let i = this.projectiles.length - 1; i >= 0; i--) {
        const b = this.projectiles[i];
        b.position.z -= 55 * dt;
        let hit = false;

        if (this.state === 'boss' && this.boss && !this.boss.defeated && this.boss.state !== 'entering') {
          const bp = this.boss.group.position;
          if (Math.abs(b.position.z - bp.z) < 2.2 && Math.abs(b.position.x - bp.x) < 2.3) {
            const dmg = this.powers.blaster > 0 || this.dashTimer > 0 ? 2 : 1;
            this._spawnBurst(b.position.clone(), 0x38bdf8, 12);
            this.boss.takeDamage(dmg);
            this.score += Math.round(120 * mult);
            hit = true;
          }
        }

        if (!hit) {
          for (let j = this.enemies.length - 1; j >= 0; j--) {
            const e = this.enemies[j];
            if (Math.abs(b.position.z - e.position.z) < 1.6 && Math.abs(b.position.x - e.position.x) < 1.35) {
              this._spawnBurst(e.position.clone().add(new THREE.Vector3(0, 1.4, 0)), 0xf97316, 16);
              this.enemies.splice(j, 1);
              if (e.userData.alertIcon) e.userData.alertIcon.visible = false;

              e.userData.deathTimer = 1.15;
              e.userData.deathMode = 'ragdoll';
              e.userData.vx = (e.position.x >= px ? 1 : -1) * (4.2 + Math.random() * 2.4);
              e.userData.vy = 8.2 + Math.random() * 2.2;
              e.userData.vz = -6.5;
              e.userData.rotVx = 8.5;
              e.userData.rotVy = 11.5;
              e.userData.rotVz = 6.5;
              this._triggerActionCam('kill', e);
              this.dyingEnemies.push(e);

              this.enemiesDefeated++;
              this.slowMoFill = Math.min(this.slowMoMaxCharges, (this.slowMoFill || 0) + 0.35);
              this.slowMoCharges = Math.floor(this.slowMoFill);
              const pts = e.userData.points * this.combo * mult;
              this.score += pts;
              this.audio.playEnemyDefeat();
              this.ui.showFloatingText(`+${pts} BLASTED!`, '#f97316');
              hit = true;
              break;
            }
          }
        }

        if (!hit) {
          for (let j = this.obstacles.length - 1; j >= 0; j--) {
            const o = this.obstacles[j];
            if (o.userData.kind === 'low' && Math.abs(b.position.z - o.position.z) < 1.4 && Math.abs(b.position.x - o.position.x) < 1.35) {
              this._spawnBurst(o.position.clone().add(new THREE.Vector3(0, 0.8, 0)), 0xfbbf24, 12);
              this.scene.remove(o);
              this.obstacles.splice(j, 1);
              this.score += 100 * mult;
              this.audio.playEnemyHit();
              hit = true;
              break;
            }
          }
        }

        if (hit || b.position.z < -120) {
          this.scene.remove(b);
          this.projectiles.splice(i, 1);
        }
      }

      // Animate Dying Enemies
      for (let i = this.dyingEnemies.length - 1; i >= 0; i--) {
        const de = this.dyingEnemies[i];
        de.userData.deathTimer -= dt;
        if (de.userData.deathMode === 'ragdoll') {
          de.position.x += (de.userData.vx || 0) * dt;
          de.position.y += (de.userData.vy || 0) * dt;
          de.position.z += (de.userData.vz || 0) * dt;
          de.userData.vy = (de.userData.vy || 0) - 22 * dt;
          if (de.position.y < 0.25) {
            de.position.y = 0.25;
            de.userData.vy = Math.abs(de.userData.vy) * 0.42;
          }
          de.rotation.x += (de.userData.rotVx || 8) * dt;
          de.rotation.y += (de.userData.rotVy || 10) * dt;
          de.rotation.z += (de.userData.rotVz || 6) * dt;
          if (Math.random() < 0.45) {
            this._spawnBurst(de.position.clone().add(new THREE.Vector3(0, 0.7, 0)), 0xf97316, 2);
          }
          if (de.userData.deathTimer < 0.35) {
            de.scale.setScalar(Math.max(0.01, de.userData.deathTimer / 0.35));
          }
        } else if (de.userData.deathMode === 'flee') {
          de.rotation.y = Math.PI;
          de.position.z -= 28 * dt;
          de.position.y = Math.abs(Math.sin(de.userData.deathTimer * 28)) * 0.45;
          if (Math.random() < 0.4) {
            this._spawnBurst(de.position.clone().add(new THREE.Vector3(0, 0.8, 0)), 0xf97316, 2);
          }
          de.scale.setScalar(Math.max(0.01, de.userData.deathTimer));
        } else {
          de.rotation.y += dt * 16;
          de.position.z += speed * 0.4 * dt;
          de.position.y -= dt * 1.2;
          if (Math.random() < 0.5) {
            this._spawnBurst(de.position.clone().add(new THREE.Vector3(0, 1.0, 0)), 0xef4444, 3);
          }
          de.scale.setScalar(Math.max(0.01, de.userData.deathTimer));
        }
        if (de.userData.deathTimer <= 0) {
          this.scene.remove(de);
          this.dyingEnemies.splice(i, 1);
        }
      }

      // Update collectibles
      for (let i = this.collectibles.length - 1; i >= 0; i--) {
        const c = this.collectibles[i];
        c.position.z += speed * dt;
        c.rotation.y += dt * 3.8;

        const cbx = c.userData.baseX !== undefined ? c.userData.baseX : c.position.x;
        if ((this.powers.magnet > 0 && c.position.z > -22 && c.position.z < 3) ||
            (c.userData.kind === 'coin' && c.position.z > -5.5 && c.position.z < 1.8 && Math.abs(cbx - px) < 2.5)) {
          c.userData.baseX = cbx + (px - cbx) * Math.min(1, dt * 15);
          c.position.y += (this.playerY + 1.15 - c.position.y) * Math.min(1, dt * 15);
          c.scale.setScalar(1.12);
        }
        c.position.x = (c.userData.baseX !== undefined ? c.userData.baseX : cbx) + this._getCurveX(c.position.z);

        if (Math.abs(c.position.z) < 1.35 && Math.abs((c.userData.baseX !== undefined ? c.userData.baseX : cbx) - px) < 1.45 && Math.abs(c.position.y - (this.playerY + 1.1)) < 1.7) {
          if (c.userData.kind === 'purple_blueprint') {
            this.purpleCollected++;
            this._spawnBurst(c.position, 0xa855f7, 18);
            this.scene.remove(c);
            this.collectibles.splice(i, 1);
            this._triggerQuiz();
            return false;
          }
          const giftAdd = c.userData.kind === 'blueprint' ? 25 : c.userData.kind === 'gift' ? 15 : 5;
          this.gifts += giftAdd;
          const nitroGain = c.userData.kind === 'blueprint' ? 0.45 : c.userData.kind === 'gift' ? 0.28 : 0.16;
          this.nitroFill = Math.min(this.nitroMaxCharges, this.nitroFill + nitroGain);
          this.nitroCharges = Math.floor(this.nitroFill);
          this._spawnCollectJuice(c.position, c.userData.kind);
          if (!this.giftGoalReached && this.gifts >= GIFT_GOAL) {
            this.giftGoalReached = true;
            this.score += 5000;
            this.audio.playVictory();
            this.ui.showFloatingText('1062 GIFT GOAL! +5000', '#facc15');
          }
          this.combo = Math.min(10, this.combo + 1);
          this.comboTimer = 3.2;
          this.maxCombo = Math.max(this.maxCombo, this.combo);
          const airBonus = !this.isGrounded && this.powers.jetpack <= 0 ? 100 : 0;
          const pts = Math.round(c.userData.points * this.combo * mult) + airBonus;
          this.score += pts;

          if (c.userData.kind === 'coin') {
            this.coinStreak++;
            this.coinStreakTimer = 1.6;
            this.audio.playCoin(this.coinStreak);
            this._spawnBurst(c.position, 0xfacc15, 8);
            if (this.coinStreak % 8 === 0) {
              this.score += 400;
              this.ui.showFloatingText(`${this.coinStreak}X COIN STREAK! +400`, '#facc15');
            }
          } else {
            this.audio.playCollect(this.combo);
            this._spawnBurst(c.position, 0xfacc15, 6);
          }

          if (airBonus > 0) this.ui.showFloatingText('AIR GRAB! +100', '#38bdf8');
          if (this.combo === 5) this.ui.showFloatingText('FEVER MODE 1.5X!', '#facc15');
          this.ui.flyGiftToCounter(
            c.position,
            this.camera,
            c.userData.kind === 'coin' ? '🪙' : c.userData.kind === 'blueprint' ? '📘' : '🎁'
          );
          this.scene.remove(c);
          this.collectibles.splice(i, 1);
          continue;
        }
        if (c.position.z > 14) {
          this.scene.remove(c);
          this.collectibles.splice(i, 1);
        }
      }

      // Update powerups
      for (let i = this.powerups.length - 1; i >= 0; i--) {
        const p = this.powerups[i];
        p.position.z += speed * dt;
        const pbx = p.userData.baseX !== undefined ? p.userData.baseX : p.position.x;
        p.position.x = pbx + this._getCurveX(p.position.z);
        p.rotation.y += dt * 3.5;
        p.rotation.x += dt * 1.5;

        if (Math.abs(p.position.z) < 1.3 && Math.abs(pbx - px) < 1.4 && Math.abs(p.position.y - (this.playerY + 1.2)) < 1.8) {
          const pt = p.userData.powerType;
          this.shakeTimer = 0.25;
          this.emoteTimer = 1.3;
          this.emoteType = 'powerup';
          this.powerThemeTimer = 2.4;
          this._spawnCollectRing(p.position, 0xffffff);
          const themeColors = {
            jetpack: 0xea580c,
            magnet: 0xdb2777,
            shield: 0x0284c7,
            blaster: 0x7e22ce,
            multiplier: 0xca8a04
          };
          this.powerThemeColor.setHex(themeColors[pt] || 0x0284c7);

          if (pt === 'jetpack') {
            this.powers.jetpack = 3.8;
            this.ui.showFloatingText('🚀 SLEIGH JETPACK!', '#f97316');
          } else if (pt === 'magnet') {
            this.powers.magnet = 10;
            this.ui.showFloatingText('🧲 GIFT MAGNET!', '#ec4899');
          } else if (pt === 'shield') {
            this.powers.shield = true;
            this.ui.showFloatingText('🛡️ STAR SHIELD!', '#38bdf8');
          } else if (pt === 'blaster') {
            this.powers.blaster = 8;
            this.ui.showFloatingText('❄️ SNOWBALL CANNON!', '#a855f7');
          } else if (pt === 'multiplier') {
            this.powers.multiplier = 12;
            this.ui.showFloatingText('⭐ 2X MIRACLE SCORE!', '#facc15');
          }
          this.audio.playPowerup();
          this._spawnBurst(p.position, 0xffffff, 14);
          this.scene.remove(p);
          this.powerups.splice(i, 1);
          continue;
        }
        if (p.position.z > 14) {
          this.scene.remove(p);
          this.powerups.splice(i, 1);
        }
      }
      return true;
    }

    _renderScene(time) {
      // Update Hit Distortion decay & Dev FPS readout
      if (this.hitDistortTimer > 0) {
        this.hitDistortTimer = Math.max(0, this.hitDistortTimer - 0.016);
      }
      if (this.composer) {
        this.composer.uniforms.uHitDistortion.value = this.hitDistortTimer / 0.55;
        this.composer.render(time);
      } else {
        this.renderer.render(this.scene, this.camera);
      }
      if (this.devMode) {
        this._fpsFrames++;
        const nowMs = performance.now();
        if (nowMs - this._fpsTimer >= 500) {
          const fps = Math.round((this._fpsFrames * 1000) / (nowMs - this._fpsTimer));
          const fpsEl = document.getElementById('dev-fps');
          if (fpsEl) fpsEl.textContent = `${fps} FPS`;
          this._fpsFrames = 0;
          this._fpsTimer = nowMs;
        }
      }
    }

    _updateParticles(dt) {
      for (let i = this.collectRings.length - 1; i >= 0; i--) {
        const r = this.collectRings[i];
        r.userData.life -= dt;
        r.scale.addScalar(dt * 8.5);
        r.material.opacity = Math.max(0, r.userData.life * 2.2);
        if (r.userData.life <= 0) {
          this.scene.remove(r);
          this.collectRings.splice(i, 1);
        }
      }
      for (let i = this.skidMarks.length - 1; i >= 0; i--) {
        const m = this.skidMarks[i];
        m.position.z += 38 * dt;
        m.userData.life -= dt;
        m.material.opacity = Math.max(0, m.userData.life * 0.6);
        if (m.userData.life <= 0) {
          this.scene.remove(m);
          this.skidMarks.splice(i, 1);
        }
      }
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.position.x += p.userData.vx * dt;
        p.position.y += p.userData.vy * dt;
        p.position.z += p.userData.vz * dt;
        p.userData.vy -= 22 * dt;
        p.userData.life -= dt;
        p.scale.setScalar(Math.max(0.01, p.userData.life * 1.5));
        if (p.userData.life <= 0) {
          this.scene.remove(p);
          this.particles.splice(i, 1);
        }
      }
    }
  }

  global.AarbbeeGame = AarbbeeGame;
})(window);
