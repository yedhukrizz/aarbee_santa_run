// Three.js Final Boss: THE STEEL GUARDIAN
// Engages Santa in Act IV right outside AARBEE Structures HQ across 3 escalating phases.
(function (global) {
  function box(w, h, d, color, opts = {}) {
    const geo = new THREE.BoxGeometry(w, h, d);
    const mat = new THREE.MeshStandardMaterial({
      color,
      roughness: opts.roughness !== undefined ? opts.roughness : 0.45,
      metalness: opts.metalness !== undefined ? opts.metalness : 0.55,
      emissive: opts.emissive || 0x000000,
      emissiveIntensity: opts.emissiveIntensity || 0
    });
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = opts.castShadow !== false;
    m.receiveShadow = opts.receiveShadow !== false;
    return m;
  }

  class SteelGuardianBoss {
    constructor(scene, audio, difficulty = 'normal', laneX = [-3.2, 0, 3.2]) {
      this.scene = scene;
      this.audio = audio;
      this.laneX = laneX;

      const hpByDiff = { easy: 22, normal: 28, hardcore: 34, legend: 38 };
      this.maxHp = hpByDiff[difficulty] || 28;
      this.hp = this.maxHp;
      this.phase = 1;
      this.lane = 1;
      this.targetX = laneX[1];

      this.state = 'entering'; // 'entering' | 'idle' | 'telegraph' | 'defeated'
      this.stateTimer = 1.4;
      this.patternIndex = 0;
      this.targetLanes = [1];
      this.attackKind = 'slam'; // 'slam' | 'sweep' | 'orb'
      this.warningText = 'APPROACHING AARBEE HQ!';
      this.hitFlash = 0;
      this.defeated = false;
      this.defeatTimer = 0;
      this.defeatDone = false;
      this.supportTimer = 5.5;
      this.attacks = [];
      this.laneBeams = [];

      this._buildRig();
    }

    _buildRig() {
      const root = new THREE.Group();
      root.position.set(0, 12, -26);

      // Torso & Steel I-Beam Armor
      const torso = box(3.2, 2.5, 2.0, 0x334155, { metalness: 0.78, roughness: 0.3 });
      torso.position.y = 2.4;
      const shoulderBar = box(4.0, 0.55, 2.2, 0xfacc15, { emissive: 0x854d0e, emissiveIntensity: 0.35 });
      shoulderBar.position.y = 3.65;
      const core = box(1.25, 0.95, 0.25, 0xef4444, { emissive: 0xef4444, emissiveIntensity: 1.0 });
      core.position.set(0, 2.45, 1.04);
      const waist = box(2.4, 0.6, 1.5, 0x1e293b);
      waist.position.y = 1.05;
      const hoverRing = box(2.8, 0.28, 1.8, 0x38bdf8, { emissive: 0x0284c7, emissiveIntensity: 0.85 });
      hoverRing.position.y = 0.55;

      // Head & Visor
      const headGroup = new THREE.Group();
      headGroup.position.set(0, 4.3, 0);
      const head = box(1.6, 1.1, 1.4, 0x475569, { metalness: 0.75 });
      const visor = box(1.2, 0.28, 0.16, 0xf43f5e, { emissive: 0xf43f5e, emissiveIntensity: 1.1 });
      visor.position.set(0, 0.05, 0.72);
      const hornL = box(0.28, 0.65, 0.28, 0xf59e0b, { emissive: 0xb45309, emissiveIntensity: 0.45 });
      hornL.position.set(-0.68, 0.72, 0);
      const hornR = box(0.28, 0.65, 0.28, 0xf59e0b, { emissive: 0xb45309, emissiveIntensity: 0.45 });
      hornR.position.set(0.68, 0.72, 0);
      headGroup.add(head, visor, hornL, hornR);

      // Articulated Crusher Arms
      const armL = new THREE.Group();
      armL.position.set(-2.25, 3.25, 0);
      const aLUpper = box(0.72, 1.75, 0.72, 0x64748b);
      aLUpper.position.y = -0.85;
      const aLFist = box(0.98, 0.85, 1.05, 0xf59e0b, { emissive: 0x78350f, emissiveIntensity: 0.4 });
      aLFist.position.set(0, -1.9, 0.15);
      armL.add(aLUpper, aLFist);

      const armR = new THREE.Group();
      armR.position.set(2.25, 3.25, 0);
      const aRUpper = box(0.72, 1.75, 0.72, 0x64748b);
      aRUpper.position.y = -0.85;
      const aRFist = box(0.98, 0.85, 1.05, 0xf59e0b, { emissive: 0x78350f, emissiveIntensity: 0.4 });
      aRFist.position.set(0, -1.9, 0.15);
      armR.add(aRUpper, aRFist);

      root.add(torso, shoulderBar, core, waist, hoverRing, headGroup, armL, armR);
      this.scene.add(root);

      // Lane Telegraph Warning Floor Beams (one per lane)
      for (let i = 0; i < 3; i++) {
        const beam = new THREE.Mesh(
          new THREE.BoxGeometry(2.5, 0.08, 28),
          new THREE.MeshBasicMaterial({
            color: 0xef4444,
            transparent: true,
            opacity: 0.0
          })
        );
        beam.position.set(this.laneX[i], 0.08, -11);
        beam.visible = false;
        this.scene.add(beam);
        this.laneBeams.push(beam);
      }

      this.group = root;
      this.core = core;
      this.visor = visor;
      this.headGroup = headGroup;
      this.armL = armL;
      this.armR = armR;
    }

    _chooseNextAttack(playerLane) {
      this.patternIndex += 1;
      const ratio = this.hp / this.maxHp;
      this.phase = ratio > 0.66 ? 1 : ratio > 0.33 ? 2 : 3;

      const safeLane = (playerLane + (this.patternIndex % 2 === 0 ? 1 : 2)) % 3;
      const otherLanes = [0, 1, 2].filter((l) => l !== safeLane);

      if (this.phase === 1) {
        this.lane = playerLane;
        this.targetX = this.laneX[this.lane];
        if (this.patternIndex % 2 === 0) {
          this.attackKind = 'slam';
          this.targetLanes = [playerLane];
          this.warningText = '⚠️ STEEL SLAM — DODGE OR JUMP!';
        } else {
          this.attackKind = 'orb';
          this.targetLanes = [otherLanes[0]];
          this.warningText = '⚠️ PLASMA BOLT INCOMING!';
        }
        this.stateTimer = 0.95;
      } else if (this.phase === 2) {
        this.lane = 1;
        this.targetX = this.laneX[1];
        if (this.patternIndex % 3 === 0) {
          this.attackKind = 'sweep';
          this.targetLanes = otherLanes;
          this.warningText = '⚠️ CRANE SWEEP — SLIDE OR DODGE!';
        } else {
          this.attackKind = 'slam';
          this.targetLanes = otherLanes;
          this.warningText = '⚠️ DUAL LANE BARRAGE!';
        }
        this.stateTimer = 0.85;
      } else {
        this.lane = playerLane;
        this.targetX = this.laneX[this.lane];
        if (this.patternIndex % 2 === 0) {
          this.attackKind = 'sweep';
          this.targetLanes = [0, 1, 2]; // Full-width overhead sweep — SLIDE underneath!
          this.warningText = '⚠️ HYPER CRANE BEAM — SLIDE [S / ↓]!';
        } else {
          this.attackKind = 'slam';
          this.targetLanes = otherLanes;
          this.warningText = '⚠️ OVERDRIVE STRIKE!';
        }
        this.stateTimer = 0.72;
      }

      this.state = 'telegraph';
      this.audio?.playBossAttack?.();
    }

    _spawnAttackWaves() {
      const zStart = this.group.position.z + 1.8;
      this.targetLanes.forEach((laneIdx) => {
        const x = this.laneX[laneIdx];
        let mesh;
        if (this.attackKind === 'sweep') {
          // High overhead steel beam (player can SLIDE under!)
          mesh = new THREE.Group();
          const bar = box(2.7, 1.3, 0.95, 0xf97316, { emissive: 0xef4444, emissiveIntensity: 0.9 });
          bar.position.y = 2.35;
          mesh.add(bar);
          mesh.userData = { minY: 1.55, maxY: 3.15, speedZ: 34 + this.phase * 4 };
        } else {
          // Ground energy shockwave / steel boulder (player can JUMP over or switch lane!)
          mesh = new THREE.Group();
          const orb = box(2.15, 0.95, 1.1, 0xef4444, { emissive: 0xf97316, emissiveIntensity: 1.0 });
          orb.position.y = 0.55;
          mesh.add(orb);
          mesh.userData = { minY: 0, maxY: 1.15, speedZ: 32 + this.phase * 4 };
        }
        mesh.position.set(x, 0, zStart);
        this.scene.add(mesh);
        this.attacks.push(mesh);
      });
    }

    takeDamage(amount = 1) {
      if (this.defeated || this.state === 'entering') return false;
      this.hp = Math.max(0, this.hp - amount);
      this.hitFlash = 0.16;
      this.audio?.playBossHit?.();
      if (this.hp <= 0) {
        this.defeated = true;
        this.state = 'defeated';
        this.defeatTimer = 1.9;
        this.warningText = '💥 STEEL GUARDIAN DESTROYED!';
        this.laneBeams.forEach((b) => { b.visible = false; });
        this.audio?.playBossDefeat?.();
        return true;
      }
      return false;
    }

    update(dt, timeSec, playerLane, hooks = {}) {
      if (this.hitFlash > 0) {
        this.hitFlash = Math.max(0, this.hitFlash - dt);
      }

      if (this.defeated) {
        this.defeatTimer -= dt;
        this.group.rotation.y += dt * 9;
        this.group.position.y = Math.max(-2, this.group.position.y - dt * 1.6);
        const s = Math.max(0.05, this.defeatTimer / 1.9);
        this.group.scale.setScalar(s);
        if (Math.random() < 0.45) {
          hooks.onBurst?.(
            new THREE.Vector3(
              this.group.position.x + (Math.random() - 0.5) * 3,
              1.5 + Math.random() * 2.5,
              this.group.position.z
            ),
            Math.random() < 0.5 ? 0xfacc15 : 0xf97316,
            6
          );
        }
        if (this.defeatTimer <= 0 && !this.defeatDone) {
          this.defeatDone = true;
          hooks.onDefeated?.();
        }
        return;
      }

      if (this.state === 'entering') {
        this.group.position.y += (0.2 - this.group.position.y) * Math.min(1, dt * 4.5);
        this.stateTimer -= dt;
        if (this.stateTimer <= 0) {
          this.group.position.y = 0.2;
          this.state = 'idle';
          this.stateTimer = 0.7;
          this.warningText = '';
        }
      } else {
        // Hover & idle animation
        this.group.position.x += (this.targetX - this.group.position.x) * Math.min(1, dt * (4 + this.phase));
        this.group.position.y = 0.25 + Math.sin(timeSec * 3.5) * 0.18;

        if (this.state === 'idle') {
          this.warningText = '';
          this.laneBeams.forEach((b) => { b.visible = false; });
          this.armL.rotation.x = Math.sin(timeSec * 4) * 0.2;
          this.armR.rotation.x = -Math.sin(timeSec * 4) * 0.2;
          this.stateTimer -= dt;
          if (this.stateTimer <= 0) {
            this._chooseNextAttack(playerLane);
          }
        } else if (this.state === 'telegraph') {
          const pulse = 0.22 + Math.abs(Math.sin(timeSec * 18)) * 0.42;
          this.laneBeams.forEach((b, idx) => {
            const active = this.targetLanes.includes(idx);
            b.visible = active;
            b.material.color.setHex(this.attackKind === 'sweep' ? 0xf97316 : 0xef4444);
            b.material.opacity = active ? pulse : 0;
          });
          this.armL.rotation.x = -1.6;
          this.armR.rotation.x = -1.6;
          this.stateTimer -= dt;
          if (this.stateTimer <= 0) {
            this.laneBeams.forEach((b) => { b.visible = false; });
            this._spawnAttackWaves();
            this.state = 'idle';
            this.stateTimer = Math.max(0.45, 1.05 - this.phase * 0.18);
          }
        }
      }

      // Flash boss core on hit
      const flashColor = this.hitFlash > 0 ? 0xffffff : 0xef4444;
      this.core.material.emissive.setHex(flashColor);
      this.visor.material.emissive.setHex(this.hitFlash > 0 ? 0xfef08a : 0xf43f5e);

      // Periodic support pickup drop
      this.supportTimer -= dt;
      if (this.supportTimer <= 0) {
        this.supportTimer = 6.0;
        hooks.onSpawnSupport?.();
      }

      // Advance boss attack projectiles toward Santa
      for (let i = this.attacks.length - 1; i >= 0; i--) {
        const atk = this.attacks[i];
        atk.position.z += (atk.userData.speedZ || 34) * dt;
        if (hooks.checkPlayerHit?.(atk)) {
          this.scene.remove(atk);
          this.attacks.splice(i, 1);
          continue;
        }
        if (atk.position.z > 10) {
          this.scene.remove(atk);
          this.attacks.splice(i, 1);
        }
      }
    }

    dispose() {
      if (this.group) this.scene.remove(this.group);
      this.laneBeams.forEach((b) => this.scene.remove(b));
      this.laneBeams.length = 0;
      this.attacks.forEach((a) => this.scene.remove(a));
      this.attacks.length = 0;
    }
  }

  global.SteelGuardianBoss = SteelGuardianBoss;
})(window);
