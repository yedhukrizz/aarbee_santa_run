// High-Resolution 3D Stylized Entity Builders
(function (global) {
  function box(w, h, d, color, opts = {}) {
    const geo = new THREE.BoxGeometry(w, h, d);
    const mat = new THREE.MeshStandardMaterial({
      color,
      map: opts.map || null,
      roughness: opts.roughness !== undefined ? opts.roughness : 0.6,
      metalness: opts.metalness !== undefined ? opts.metalness : 0.1,
      emissive: opts.emissive || 0x000000,
      emissiveIntensity: opts.emissiveIntensity || 0
    });
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = opts.castShadow !== false;
    m.receiveShadow = opts.receiveShadow !== false;
    return m;
  }

  function buildSanta() {
    const root = new THREE.Group();
    const bodyGroup = new THREE.Group();
    root.add(bodyGroup);

    // Detailed Legs & Boots with fur cuffs
    const legL = new THREE.Group();
    legL.position.set(-0.24, 0.72, 0);
    const legLMesh = box(0.32, 0.48, 0.34, 0xb91c1c);
    legLMesh.position.y = -0.22;
    const cuffL = box(0.36, 0.12, 0.38, 0xf8fafc);
    cuffL.position.y = -0.44;
    const bootL = box(0.36, 0.24, 0.46, 0x111827);
    bootL.position.set(0, -0.58, -0.04);
    legL.add(legLMesh, cuffL, bootL);

    const legR = new THREE.Group();
    legR.position.set(0.24, 0.72, 0);
    const legRMesh = box(0.32, 0.48, 0.34, 0xb91c1c);
    legRMesh.position.y = -0.22;
    const cuffR = box(0.36, 0.12, 0.38, 0xf8fafc);
    cuffR.position.y = -0.44;
    const bootR = box(0.36, 0.24, 0.46, 0x111827);
    bootR.position.set(0, -0.58, -0.04);
    legR.add(legRMesh, cuffR, bootR);

    bodyGroup.add(legL, legR);

    // High-detail Torso (Coat, white vertical trim, gold buttons, belt, buckle)
    const torso = box(0.98, 0.96, 0.66, 0xdc2626);
    torso.position.y = 1.2;
    const furTrim = box(1.04, 0.18, 0.72, 0xf8fafc);
    furTrim.position.y = 0.78;
    const centerFur = box(0.18, 0.85, 0.7, 0xf8fafc);
    centerFur.position.y = 1.2;
    const belt = box(1.02, 0.16, 0.7, 0x1e293b);
    belt.position.y = 1.02;
    const buckle = box(0.26, 0.22, 0.08, 0xfbbf24, { metalness: 0.75, roughness: 0.2, emissive: 0x78350f, emissiveIntensity: 0.35 });
    buckle.position.set(0, 1.02, -0.36);
    const btn1 = box(0.1, 0.1, 0.06, 0xfbbf24);
    btn1.position.set(0, 1.38, -0.34);
    const btn2 = box(0.1, 0.1, 0.06, 0xfbbf24);
    btn2.position.set(0, 1.56, -0.34);
    bodyGroup.add(torso, furTrim, centerFur, belt, buckle, btn1, btn2);

    // Arms with fur cuffs & mittens
    const armL = new THREE.Group();
    armL.position.set(-0.64, 1.52, 0);
    const armLMesh = box(0.28, 0.56, 0.3, 0xdc2626);
    armLMesh.position.y = -0.24;
    const aCuffL = box(0.32, 0.12, 0.34, 0xf8fafc);
    aCuffL.position.y = -0.52;
    const mittenL = box(0.3, 0.22, 0.32, 0x16a34a);
    mittenL.position.y = -0.66;
    // Golden Wrist Watch on Santa's left wrist!
    const watchBand = box(0.34, 0.08, 0.36, 0x1e293b);
    watchBand.position.y = -0.46;
    const watchFace = box(0.16, 0.14, 0.08, 0xfacc15, { emissive: 0xfef08a, emissiveIntensity: 0.9 });
    watchFace.position.set(0, -0.46, -0.19);
    armL.add(armLMesh, aCuffL, mittenL, watchBand, watchFace);

    const armR = new THREE.Group();
    armR.position.set(0.64, 1.52, 0);
    const armRMesh = box(0.28, 0.56, 0.3, 0xdc2626);
    armRMesh.position.y = -0.24;
    const aCuffR = box(0.32, 0.12, 0.34, 0xf8fafc);
    aCuffR.position.y = -0.52;
    const mittenR = box(0.3, 0.22, 0.32, 0x16a34a);
    mittenR.position.y = -0.66;
    armR.add(armRMesh, aCuffR, mittenR);
    bodyGroup.add(armL, armR);

    // Detailed Gift Sack with poking gift box
    const sack = box(0.78, 0.86, 0.54, 0x92400e, { roughness: 0.85 });
    sack.position.set(0, 1.26, 0.48);
    const sackTie = box(0.46, 0.16, 0.36, 0xfbbf24);
    sackTie.position.set(0, 1.68, 0.48);
    const peekGift = box(0.34, 0.34, 0.34, 0x38bdf8);
    peekGift.position.set(0.14, 1.82, 0.48);
    peekGift.rotation.z = 0.25;
    bodyGroup.add(sack, sackTie, peekGift);

    // Head + Layered Beard + Hat
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 1.98, 0);
    const head = box(0.64, 0.62, 0.6, 0xfed7aa);
    const cheekL = box(0.14, 0.1, 0.08, 0xfca5a5);
    cheekL.position.set(-0.2, -0.02, -0.3);
    const cheekR = box(0.14, 0.1, 0.08, 0xfca5a5);
    cheekR.position.set(0.2, -0.02, -0.3);
    const beard = box(0.7, 0.4, 0.32, 0xffffff);
    beard.position.set(0, -0.22, -0.24);
    const beardTip = box(0.46, 0.22, 0.24, 0xf8fafc);
    beardTip.position.set(0, -0.42, -0.26);
    const mustache = box(0.48, 0.12, 0.14, 0xffffff);
    mustache.position.set(0, -0.06, -0.34);
    const nose = box(0.16, 0.13, 0.16, 0xf87171);
    nose.position.set(0, 0.03, -0.35);
    const eyeL = box(0.09, 0.1, 0.06, 0x0f172a);
    eyeL.position.set(-0.15, 0.14, -0.3);
    const eyeR = box(0.09, 0.1, 0.06, 0x0f172a);
    eyeR.position.set(0.15, 0.14, -0.3);

    const hatBrim = box(0.74, 0.16, 0.7, 0xffffff);
    hatBrim.position.y = 0.32;
    const hatBase = box(0.58, 0.26, 0.58, 0xdc2626);
    hatBase.position.set(0, 0.5, 0.03);
    const hatTipGroup = new THREE.Group();
    hatTipGroup.position.set(0, 0.62, 0.08);
    const hatTip = box(0.36, 0.32, 0.36, 0xdc2626);
    hatTip.position.set(0, 0.12, 0.08);
    hatTip.rotation.x = 0.32;
    const pom = box(0.24, 0.24, 0.24, 0xffffff);
    pom.position.set(0, 0.3, 0.22);
    hatTipGroup.add(hatTip, pom);

    // Spectacles & Bushy Eyebrows
    const browL = box(0.16, 0.07, 0.08, 0xffffff);
    browL.position.set(-0.15, 0.22, -0.32);
    const browR = box(0.16, 0.07, 0.08, 0xffffff);
    browR.position.set(0.15, 0.22, -0.32);
    const specFrame = box(0.48, 0.12, 0.06, 0xfbbf24, { metalness: 0.8 });
    specFrame.position.set(0, 0.13, -0.33);

    headGroup.add(head, cheekL, cheekR, beard, beardTip, mustache, nose, eyeL, eyeR, browL, browR, specFrame, hatBrim, hatBase, hatTipGroup);
    bodyGroup.add(headGroup);

    // Flowing Cloth Details: Red & White Scarf + Coat-Tail Panels
    const scarfCollar = box(0.78, 0.16, 0.68, 0x16a34a);
    scarfCollar.position.set(0, 1.66, 0);
    const scarfSeg1 = new THREE.Group();
    scarfSeg1.position.set(-0.22, 1.64, 0.36);
    const s1Mesh = box(0.22, 0.12, 0.55, 0x16a34a);
    s1Mesh.position.set(0, 0, 0.25);
    const scarfSeg2 = new THREE.Group();
    scarfSeg2.position.set(0, 0, 0.52);
    const s2Mesh = box(0.2, 0.1, 0.48, 0xf8fafc);
    s2Mesh.position.set(0, 0, 0.22);
    scarfSeg2.add(s2Mesh);
    scarfSeg1.add(s1Mesh, scarfSeg2);

    const coatTail = new THREE.Group();
    coatTail.position.set(0, 0.78, 0.32);
    const coatTailMesh = box(0.92, 0.44, 0.12, 0xdc2626);
    coatTailMesh.position.set(0, -0.18, 0.04);
    const coatTailFur = box(0.96, 0.14, 0.14, 0xf8fafc);
    coatTailFur.position.set(0, -0.4, 0.04);
    coatTail.add(coatTailMesh, coatTailFur);
    bodyGroup.add(scarfCollar, scarfSeg1, coatTail);

    // Jetpack
    const jetpack = new THREE.Group();
    jetpack.position.set(0, 1.25, 0.64);
    const thrusterL = box(0.24, 0.65, 0.24, 0x38bdf8, { metalness: 0.6, emissive: 0x0284c7, emissiveIntensity: 0.4 });
    thrusterL.position.x = -0.24;
    const thrusterR = box(0.24, 0.65, 0.24, 0x38bdf8, { metalness: 0.6, emissive: 0x0284c7, emissiveIntensity: 0.4 });
    thrusterR.position.x = 0.24;
    const flameL = box(0.18, 0.45, 0.18, 0xfbbf24, { emissive: 0xf97316, emissiveIntensity: 1 });
    flameL.position.set(-0.24, -0.5, 0);
    const flameR = box(0.18, 0.45, 0.18, 0xfbbf24, { emissive: 0xf97316, emissiveIntensity: 1 });
    flameR.position.set(0.24, -0.5, 0);
    jetpack.add(thrusterL, thrusterR, flameL, flameR);
    jetpack.visible = false;
    bodyGroup.add(jetpack);

    // Shield dome
    const shieldDome = new THREE.Mesh(
      new THREE.SphereGeometry(1.48, 20, 16),
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.28,
        emissive: 0x0ea5e9,
        emissiveIntensity: 0.65
      })
    );
    shieldDome.position.y = 1.25;
    shieldDome.visible = false;
    root.add(shieldDome);

    root.userData = {
      bodyGroup, legL, legR, armL, armR, headGroup, hatTipGroup,
      scarfSeg1, scarfSeg2, coatTail,
      jetpack, flameL, flameR, shieldDome
    };
    return root;
  }

  // --- STONE-LIKE OBSTACLES WITH SLIGHT RED GLOW & SPEED-UP RAMPS ---
  function buildObstacle(type, act, textures) {
    const g = new THREE.Group();
    const stoneMap = textures ? textures.stoneBrick : null;
    if (type === 'low') {
      // Low Craggy Rock Barrier (replaces brick)
      const r1 = box(2.5, 0.78, 1.05, 0x475569, { roughness: 0.92 });
      r1.position.y = 0.39;
      const r2 = box(1.55, 0.55, 0.85, 0x64748b, { roughness: 0.9 });
      r2.position.set(-0.45, 0.82, 0);
      r2.rotation.z = -0.15;
      const r3 = box(1.15, 0.45, 0.75, 0x334155, { roughness: 0.94 });
      r3.position.set(0.65, 0.76, 0.05);
      r3.rotation.z = 0.18;
      const top = box(2.3, 0.18, 0.85, act === 1 ? 0xf1f5f9 : 0x4d7c0f);
      top.position.y = 1.05;
      g.add(r1, r2, r3, top);
      g.userData = { kind: 'low', width: 2.4, height: 1.1, minY: 0, maxY: 1.1, breakable: true };
    } else if (type === 'high') {
      // Natural Stone Rock Arch (slide under!)
      const legL = box(0.62, 3.2, 0.9, 0x475569, { roughness: 0.92 });
      legL.position.set(-1.35, 1.6, 0);
      const legR = box(0.62, 3.2, 0.9, 0x475569, { roughness: 0.92 });
      legR.position.set(1.35, 1.6, 0);
      const beam = box(3.3, 1.45, 1.15, 0x64748b, { roughness: 0.9 });
      beam.position.y = 2.5;
      const cap = box(3.1, 0.32, 1.05, act === 1 ? 0xf8fafc : 0x4d7c0f);
      cap.position.y = 3.28;
      g.add(legL, legR, beam, cap);
      g.userData = { kind: 'high', width: 2.5, minY: 1.55, maxY: 3.3 };
    } else if (type === 'tall') {
      // Tall Craggy Rock Monolith (replaces brick)
      const base = box(2.35, 2.2, 2.1, 0x475569, { roughness: 0.92 });
      base.position.y = 1.1;
      const mid = box(1.85, 1.1, 1.75, 0x64748b, { roughness: 0.9 });
      mid.position.set(0.1, 2.45, 0);
      mid.rotation.z = 0.08;
      const cap = box(1.5, 0.45, 1.45, act === 1 ? 0xf8fafc : 0x65a30d);
      cap.position.y = 3.15;
      g.add(base, mid, cap);
      g.userData = { kind: 'tall', width: 2.3, minY: 0, maxY: 3.4, breakable: true };
    } else if (type === 'speed_ramp') {
      // Glowing Cyan/Gold Speed-Up Ramp!
      const base = box(2.75, 0.22, 3.4, 0x0f172a, { metalness: 0.7 });
      base.position.y = 0.11;
      const pad = box(2.35, 0.26, 3.0, 0x0ea5e9, { emissive: 0x38bdf8, emissiveIntensity: 1.0 });
      pad.position.y = 0.14;
      const chev1 = box(1.8, 0.3, 0.45, 0xfacc15, { emissive: 0xfef08a, emissiveIntensity: 1.0 });
      chev1.position.set(0, 0.18, 0.6);
      const chev2 = box(1.8, 0.3, 0.45, 0xfacc15, { emissive: 0xfef08a, emissiveIntensity: 1.0 });
      chev2.position.set(0, 0.18, -0.6);
      g.add(base, pad, chev1, chev2);
      g.userData = { kind: 'speed_ramp', isSpeedRamp: true, width: 2.6, minY: 0, maxY: 0.65 };
    } else if (type === 'cart') {
      const body = box(2.1, 1.15, 2.4, 0x475569, { metalness: 0.45 });
      body.position.y = 0.75;
      const cargo = box(1.7, 0.68, 1.9, 0xef4444, { emissive: 0x7f1d1d, emissiveIntensity: 0.25 });
      cargo.position.y = 1.55;
      const wheel1 = box(2.34, 0.42, 0.42, 0x0f172a);
      wheel1.position.set(0, 0.21, -0.8);
      const wheel2 = box(2.34, 0.42, 0.42, 0x0f172a);
      wheel2.position.set(0, 0.21, 0.8);
      g.add(body, cargo, wheel1, wheel2);
      g.userData = { kind: 'cart', width: 2.1, minY: 0, maxY: 1.88, speedZ: 11 };
    } else if (type === 'trench') {
      // Road Trench / Chasm (jump over or switch lanes!)
      const pit = box(2.8, 0.14, 3.6, 0x020617);
      pit.position.y = 0.04;
      const glow = box(2.5, 0.16, 3.2, act === 3 ? 0x0ea5e9 : 0x3b0764, {
        emissive: act === 3 ? 0x0284c7 : 0x581c87,
        emissiveIntensity: 0.75
      });
      glow.position.y = 0.06;
      const rimF = box(2.9, 0.28, 0.35, 0xfbbf24, { emissive: 0xd97706, emissiveIntensity: 0.4 });
      rimF.position.set(0, 0.14, 1.8);
      const rimB = box(2.9, 0.28, 0.35, 0xfbbf24, { emissive: 0xd97706, emissiveIntensity: 0.4 });
      rimB.position.set(0, 0.14, -1.8);
      g.add(pit, glow, rimF, rimB);
      g.userData = { kind: 'trench', width: 2.5, minY: 0, maxY: 0.95 };
    } else if (type === 'ridge') {
      // Raised Speed Ridge / Ramp (launches Chariot with suspension bounce!)
      const col = act === 1 ? 0xe2e8f0 : act === 4 ? 0x0ea5e9 : 0xd97706;
      const ramp = box(2.7, 0.55, 2.2, col, { emissive: col, emissiveIntensity: 0.2 });
      ramp.position.y = 0.25;
      ramp.rotation.x = 0.22;
      const crest = box(2.75, 0.18, 0.4, 0xfacc15, { emissive: 0xfbbf24, emissiveIntensity: 0.5 });
      crest.position.set(0, 0.48, -0.8);
      g.add(ramp, crest);
      g.userData = { kind: 'ridge', isLaunchRamp: true, width: 2.6, minY: 0, maxY: 0.8 };
    } else if (type === 'steel_truck') {
      // Heavy Flatbed Truck transporting Structural Steel I-Beams!
      const cab = box(2.1, 1.45, 1.5, 0x0284c7, { metalness: 0.55 });
      cab.position.set(0, 1.05, 1.4);
      const windshield = box(1.85, 0.65, 0.15, 0x7dd3fc, { emissive: 0x38bdf8, emissiveIntensity: 0.45 });
      windshield.position.set(0, 1.32, 2.16);
      const bed = box(2.25, 0.35, 3.6, 0x334155, { metalness: 0.6 });
      bed.position.set(0, 0.65, -0.8);
      // Stacked Steel I-Beams on flatbed
      [-0.55, 0, 0.55].forEach((bx) => {
        const beam = box(0.36, 0.45, 3.8, 0x94a3b8, { metalness: 0.85, roughness: 0.25 });
        beam.position.set(bx, 1.05, -0.9);
        g.add(beam);
      });
      const flag = box(0.35, 0.35, 0.1, 0xef4444, { emissive: 0xef4444, emissiveIntensity: 0.6 });
      flag.position.set(0, 1.25, -2.85);
      const headL = box(0.32, 0.2, 0.1, 0xfef08a, { emissive: 0xfef08a, emissiveIntensity: 1.0 });
      headL.position.set(-0.68, 0.65, 2.18);
      const headR = box(0.32, 0.2, 0.1, 0xfef08a, { emissive: 0xfef08a, emissiveIntensity: 1.0 });
      headR.position.set(0.68, 0.65, 2.18);
      const w1 = box(2.4, 0.55, 0.55, 0x0f172a);
      w1.position.set(0, 0.28, 1.3);
      const w2 = box(2.4, 0.55, 0.55, 0x0f172a);
      w2.position.set(0, 0.28, -1.5);
      g.add(cab, windshield, bed, flag, headL, headR, w1, w2);
      g.userData = { kind: 'steel_truck', width: 2.2, minY: 0, maxY: 1.85, speedZ: 9 };
    } else if (type === 'rock') {
      // Craggy Rock Cluster
      const r1 = box(2.1, 1.05, 1.6, 0x64748b, { map: stoneMap, roughness: 0.9 });
      r1.position.y = 0.52;
      const r2 = box(1.35, 0.85, 1.2, 0x475569, { roughness: 0.92 });
      r2.position.set(0.35, 1.05, -0.1);
      r2.rotation.z = 0.18;
      const cap = box(1.5, 0.24, 1.25, act === 1 ? 0xf8fafc : 0x4d7c0f);
      cap.position.set(0.25, 1.5, -0.1);
      g.add(r1, r2, cap);
      g.userData = { kind: 'rock', width: 2.1, minY: 0, maxY: 1.45, breakable: true };
    } else if (type === 'boulder') {
      // Heavy Boulder
      const bMain = box(2.3, 1.75, 2.0, 0x475569, { map: stoneMap, roughness: 0.88 });
      bMain.position.y = 0.88;
      const bMid = box(2.55, 1.15, 2.25, 0x64748b, { roughness: 0.9 });
      bMid.position.y = 0.88;
      const bTop = box(1.65, 0.45, 1.5, act === 1 ? 0xf1f5f9 : 0x65a30d);
      bTop.position.y = 1.85;
      g.add(bMain, bMid, bTop);
      g.userData = { kind: 'boulder', width: 2.35, minY: 0, maxY: 1.85, breakable: true };
    } else if (type === 'fallen_tree') {
      // Fallen Tree Trunk across a lane
      const log = box(2.8, 0.92, 0.95, 0x78350f, { roughness: 0.92 });
      log.position.y = 0.48;
      const bark = box(2.86, 0.35, 1.0, 0x451a03, { roughness: 0.95 });
      bark.position.y = 0.48;
      const branch = box(0.65, 0.65, 0.35, act === 2 ? 0xf472b6 : 0x15803d);
      branch.position.set(-0.85, 1.05, 0.2);
      const snowCap = box(2.4, 0.18, 0.72, act === 1 ? 0xf8fafc : 0x22c55e);
      snowCap.position.y = 0.98;
      g.add(log, bark, branch, snowCap);
      g.userData = { kind: 'fallen_tree', width: 2.6, minY: 0, maxY: 1.1, breakable: true };
    } else if (type === 'falling_tree') {
      // 3-Road Animated Falling Tree! Starts upright on the side and crashes across all 3 lanes!
      const pivot = new THREE.Group();
      pivot.position.set(4.8, 0, 0);
      const trunk = box(1.05, 9.6, 1.05, 0x78350f, { roughness: 0.92 });
      trunk.position.y = 4.8;
      const foliage1 = box(3.4, 2.8, 3.0, act === 2 ? 0xf472b6 : 0x15803d);
      foliage1.position.y = 6.8;
      const foliage2 = box(2.5, 2.4, 2.3, act === 1 ? 0xf8fafc : 0x22c55e);
      foliage2.position.y = 8.8;
      pivot.add(trunk, foliage1, foliage2);
      g.add(pivot);
      g.userData = {
        kind: 'falling_tree',
        isFallingTree: true,
        pivot,
        fallProgress: 0,
        crashed: false,
        width: 8.8,
        minY: 0,
        maxY: 1.15,
        breakable: true
      };
    } else if (type === 'erupting_rock') {
      // Animated Rock Erupting from the Ground with Screen Shake!
      const crack = box(2.6, 0.1, 2.6, 0xf97316, { emissive: 0xea580c, emissiveIntensity: 1.1, castShadow: false });
      crack.position.y = 0.05;
      const pivot = new THREE.Group();
      pivot.position.y = -2.6; // Starts buried underground
      const rMain = box(2.1, 1.95, 1.95, 0x475569, { roughness: 0.9 });
      rMain.position.y = 0.98;
      const rPeak = box(1.35, 0.9, 1.3, 0x64748b, { roughness: 0.88 });
      rPeak.position.set(0, 2.05, 0);
      rPeak.rotation.y = Math.PI / 4;
      pivot.add(rMain, rPeak);
      g.add(crack, pivot);
      g.userData = {
        kind: 'erupting_rock',
        isEruptingRock: true,
        pivot,
        eruptProgress: 0,
        erupted: false,
        width: 2.2,
        minY: 0,
        maxY: 2.2,
        breakable: true
      };
    } else if (type === 'rolling_boulder') {
      // Animated Rolling Boulder that rumbles across lanes!
      const rollMesh = new THREE.Group();
      rollMesh.position.y = 1.05;
      const b1 = box(1.9, 1.9, 1.9, 0x475569, { roughness: 0.9 });
      const b2 = box(1.6, 1.6, 1.6, 0x64748b, { roughness: 0.88 });
      b2.rotation.set(0.7, 0.7, 0);
      const b3 = box(1.3, 2.1, 1.3, act === 1 ? 0xe2e8f0 : 0x4d7c0f);
      b3.rotation.z = Math.PI / 4;
      rollMesh.add(b1, b2, b3);
      g.add(rollMesh);
      g.userData = {
        kind: 'rolling_boulder',
        isRollingBoulder: true,
        rollMesh,
        rollDir: Math.random() < 0.5 ? -1 : 1,
        width: 2.1,
        minY: 0,
        maxY: 2.0,
        speedZ: 6,
        breakable: true
      };
    } else if (type === 'ice_spike_trap') {
      // Animated Crystal/Rock Spikes shooting up from the ground!
      const crack = box(2.5, 0.1, 2.4, 0x38bdf8, { emissive: 0x0ea5e9, emissiveIntensity: 1.15, castShadow: false });
      crack.position.y = 0.05;
      const pivot = new THREE.Group();
      pivot.position.y = -2.2;
      [-0.7, 0, 0.7].forEach((sx, idx) => {
        const h = idx === 1 ? 2.1 : 1.55;
        const spike = new THREE.Mesh(
          new THREE.ConeGeometry(0.42, h, 5),
          new THREE.MeshStandardMaterial({
            color: act === 1 ? 0x7dd3fc : 0x64748b,
            emissive: act === 1 ? 0x0284c7 : 0x334155,
            emissiveIntensity: 0.65,
            roughness: 0.25
          })
        );
        spike.position.set(sx, h * 0.5, 0);
        spike.castShadow = true;
        pivot.add(spike);
      });
      g.add(crack, pivot);
      g.userData = {
        kind: 'ice_spike_trap',
        isEruptingRock: true,
        pivot,
        eruptProgress: 0,
        erupted: false,
        width: 2.3,
        minY: 0,
        maxY: 2.0,
        breakable: true
      };
    }
    return g;
  }

  // --- 6 DISTINCT MONSTERS WITH RUNNING LEGS & SLENDERMAN ---
  function buildEnemy(enemyType) {
    const g = new THREE.Group();
    if (enemyType === 'yeti') {
      const body = box(1.45, 1.35, 1.15, 0xe2e8f0);
      body.position.y = 1.25;
      const chest = box(1.1, 0.85, 1.2, 0xf8fafc);
      chest.position.y = 1.3;
      const head = box(0.95, 0.82, 0.88, 0xf8fafc);
      head.position.y = 2.25;
      const brow = box(0.85, 0.16, 0.14, 0x94a3b8);
      brow.position.set(0, 2.42, 0.44);
      const eyeL = box(0.18, 0.15, 0.12, 0xff0022, { emissive: 0xff0022, emissiveIntensity: 2.2 });
      eyeL.position.set(-0.22, 2.28, 0.45);
      const eyeR = box(0.18, 0.15, 0.12, 0xff0022, { emissive: 0xff0022, emissiveIntensity: 2.2 });
      eyeR.position.set(0.22, 2.28, 0.45);
      const armL = box(0.42, 1.15, 0.44, 0xcbd5e1);
      armL.position.set(-0.94, 1.25, 0);
      const armR = box(0.42, 1.15, 0.44, 0xcbd5e1);
      armR.position.set(0.94, 1.25, 0);
      const legL = box(0.46, 0.72, 0.48, 0xcbd5e1);
      legL.position.set(-0.38, 0.36, 0);
      const legR = box(0.46, 0.72, 0.48, 0xcbd5e1);
      legR.position.set(0.38, 0.36, 0);
      g.add(body, chest, head, brow, eyeL, eyeR, armL, armR, legL, legR);
      g.userData = { enemyType: 'yeti', legL, legR, armL, armR, width: 1.8, minY: 0, maxY: 2.65, points: 250 };
    } else if (enemyType === 'drone') {
      const core = box(1.25, 0.85, 1.25, 0x7c3aed, { metalness: 0.5, emissive: 0x4c1d95, emissiveIntensity: 0.45 });
      core.position.y = 2.15;
      const ring = box(1.45, 0.2, 1.45, 0x1e293b);
      ring.position.y = 2.15;
      const eye = box(0.56, 0.28, 0.18, 0xff0022, { emissive: 0xff0022, emissiveIntensity: 2.2 });
      eye.position.set(0, 2.15, 0.64);
      const rotor = box(2.3, 0.12, 0.3, 0x38bdf8, { emissive: 0x0284c7, emissiveIntensity: 0.6 });
      rotor.position.y = 2.74;
      g.add(core, ring, eye, rotor);
      g.userData = { enemyType: 'drone', rotor, width: 1.6, minY: 1.6, maxY: 2.8, points: 300 };
    } else if (enemyType === 'knight') {
      const armor = box(1.24, 1.25, 0.92, 0x1e293b, { metalness: 0.75 });
      armor.position.y = 1.28;
      const pauldrons = box(1.65, 0.4, 0.96, 0x475569, { metalness: 0.7 });
      pauldrons.position.y = 1.75;
      const helm = box(0.82, 0.76, 0.82, 0x334155, { metalness: 0.75 });
      helm.position.y = 2.25;
      const hornL = box(0.18, 0.58, 0.18, 0xfbbf24);
      hornL.position.set(-0.38, 2.76, 0);
      hornL.rotation.z = 0.32;
      const hornR = box(0.18, 0.58, 0.18, 0xfbbf24);
      hornR.position.set(0.38, 2.76, 0);
      hornR.rotation.z = -0.32;
      const visor = box(0.62, 0.16, 0.14, 0xff0022, { emissive: 0xff0022, emissiveIntensity: 2.2 });
      visor.position.set(0, 2.28, 0.42);
      const legL = box(0.38, 0.75, 0.42, 0x0f172a, { metalness: 0.7 });
      legL.position.set(-0.32, 0.38, 0);
      const legR = box(0.38, 0.75, 0.42, 0x0f172a, { metalness: 0.7 });
      legR.position.set(0.32, 0.38, 0);
      g.add(armor, pauldrons, helm, hornL, hornR, visor, legL, legR);
      g.userData = { enemyType: 'knight', legL, legR, width: 1.5, minY: 0, maxY: 2.9, points: 400, speedZ: 9 };
    } else if (enemyType === 'swamp_golem') {
      const base = box(1.75, 1.05, 1.45, 0x3f6212, { roughness: 0.85 });
      base.position.y = 0.95;
      const mossCap = box(1.85, 0.38, 1.55, 0x65a30d);
      mossCap.position.y = 1.55;
      const eyeL = box(0.24, 0.2, 0.14, 0xff0022, { emissive: 0xff0022, emissiveIntensity: 2.2 });
      eyeL.position.set(-0.38, 1.15, 0.74);
      const eyeR = box(0.24, 0.2, 0.14, 0xff0022, { emissive: 0xff0022, emissiveIntensity: 2.2 });
      eyeR.position.set(0.38, 1.15, 0.74);
      const legL = box(0.45, 0.55, 0.45, 0x365314);
      legL.position.set(-0.45, 0.28, 0);
      const legR = box(0.45, 0.55, 0.45, 0x365314);
      legR.position.set(0.45, 0.28, 0);
      g.add(base, mossCap, eyeL, eyeR, legL, legR);
      g.userData = { enemyType: 'swamp_golem', legL, legR, width: 1.8, minY: 0, maxY: 1.75, points: 280 };
    } else if (enemyType === 'mecha_wolf') {
      const body = box(1.1, 0.75, 1.9, 0x334155, { metalness: 0.8 });
      body.position.y = 0.95;
      const head = box(0.85, 0.7, 0.9, 0x475569, { metalness: 0.8 });
      head.position.set(0, 1.32, 1.05);
      const earL = box(0.18, 0.35, 0.18, 0x0ea5e9, { emissive: 0x0284c7, emissiveIntensity: 0.8 });
      earL.position.set(-0.28, 1.78, 0.95);
      const earR = box(0.18, 0.35, 0.18, 0x0ea5e9, { emissive: 0x0284c7, emissiveIntensity: 0.8 });
      earR.position.set(0.28, 1.78, 0.95);
      const eyes = box(0.64, 0.16, 0.12, 0xff0022, { emissive: 0xff0022, emissiveIntensity: 2.2 });
      eyes.position.set(0, 1.38, 1.52);
      const legL = box(0.24, 0.65, 0.24, 0x1e293b, { metalness: 0.8 });
      legL.position.set(-0.35, 0.32, 0.6);
      const legR = box(0.24, 0.65, 0.24, 0x1e293b, { metalness: 0.8 });
      legR.position.set(0.35, 0.32, -0.6);
      g.add(body, head, earL, earR, eyes, legL, legR);
      g.userData = { enemyType: 'mecha_wolf', legL, legR, width: 1.4, minY: 0, maxY: 1.8, points: 350, speedZ: 12 };
    } else if (enemyType === 'slenderman') {
      // SLENDER-MAN-LIKE SHADOW MONSTER (Tall dark suit, faceless pale head, 6 writhing tendrils)
      const suit = box(0.75, 1.55, 0.45, 0x09090b);
      suit.position.y = 2.05;
      const shirt = box(0.26, 0.65, 0.48, 0xf8fafc);
      shirt.position.y = 2.45;
      const tie = box(0.12, 0.55, 0.5, 0x991b1b);
      tie.position.y = 2.4;
      const head = box(0.56, 0.68, 0.56, 0xf1f5f9, { emissive: 0xe2e8f0, emissiveIntensity: 0.18 });
      head.position.y = 3.18;
      const sEyeL = box(0.14, 0.1, 0.08, 0xff0022, { emissive: 0xff0022, emissiveIntensity: 2.2 });
      sEyeL.position.set(-0.14, 3.22, 0.29);
      const sEyeR = box(0.14, 0.1, 0.08, 0xff0022, { emissive: 0xff0022, emissiveIntensity: 2.2 });
      sEyeR.position.set(0.14, 3.22, 0.29);
      const legL = box(0.24, 1.35, 0.26, 0x09090b);
      legL.position.set(-0.2, 0.68, 0);
      const legR = box(0.24, 1.35, 0.26, 0x09090b);
      legR.position.set(0.2, 0.68, 0);
      const armL = box(0.18, 1.45, 0.2, 0x09090b);
      armL.position.set(-0.5, 1.95, 0);
      const armR = box(0.18, 1.45, 0.2, 0x09090b);
      armR.position.set(0.5, 1.95, 0);

      const tendrils = [];
      for (let t = 0; t < 6; t++) {
        const tendril = box(0.1, 1.6, 0.1, 0x020617, { emissive: 0x3b0764, emissiveIntensity: 0.45 });
        const side = t % 2 === 0 ? -1 : 1;
        tendril.position.set(side * (0.4 + (t % 3) * 0.28), 2.3 + (t % 3) * 0.25, -0.25);
        tendril.rotation.z = side * (0.45 + (t % 3) * 0.25);
        g.add(tendril);
        tendrils.push(tendril);
      }
      g.add(suit, shirt, tie, head, sEyeL, sEyeR, legL, legR, armL, armR);
      g.userData = { enemyType: 'slenderman', legL, legR, armL, armR, tendrils, width: 1.4, minY: 0, maxY: 3.55, points: 500, speedZ: 7 };
    }
    // 3D Player Detection Alert Icon ('!')
    const alertIcon = new THREE.Group();
    const aBar = box(0.18, 0.55, 0.18, 0xef4444, { emissive: 0xef4444, emissiveIntensity: 1.0, castShadow: false });
    aBar.position.y = 0.35;
    const aDot = box(0.18, 0.18, 0.18, 0xfacc15, { emissive: 0xfacc15, emissiveIntensity: 1.0, castShadow: false });
    alertIcon.add(aBar, aDot);
    alertIcon.position.y = (g.userData.maxY || 2.5) + 0.65;
    alertIcon.visible = false;
    g.add(alertIcon);
    g.userData.alertIcon = alertIcon;

    // Subtle Red Glow on all enemies + flickering fire ember
    g.traverse((child) => {
      if (child.isMesh && child.material && (!child.material.emissive || child.material.emissive.getHex() === 0x000000)) {
        child.material.emissive = new THREE.Color(0x7f1d1d);
        child.material.emissiveIntensity = 0.28;
      }
    });
    const fireEmber = box(0.6, 0.35, 0.6, 0xf97316, { emissive: 0xef4444, emissiveIntensity: 0.9, castShadow: false });
    fireEmber.position.y = 0.22;
    g.add(fireEmber);
    g.userData.fireEmber = fireEmber;

    return g;
  }

  // --- COLLECTIBLES, GOLD COINS & SPECIAL PURPLE BLUEPRINT ---
  function buildCollectible(kind) {
    const g = new THREE.Group();
    if (kind === 'coin') {
      // Fully Glowing Fluorescent Yellow 3D Gold Coin!
      const coinMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(0.54, 0.54, 0.16, 20),
        new THREE.MeshPhysicalMaterial({
          color: 0xfaff00,
          metalness: 0.72,
          roughness: 0.08,
          clearcoat: 1.0,
          clearcoatRoughness: 0.04,
          emissive: 0xeaff00,
          emissiveIntensity: 1.85
        })
      );
      coinMesh.rotation.x = Math.PI / 2;
      const rim = new THREE.Mesh(
        new THREE.TorusGeometry(0.54, 0.065, 8, 24),
        new THREE.MeshBasicMaterial({ color: 0xfaff00 })
      );
      const inner = box(0.36, 0.36, 0.21, 0xffff80, {
        metalness: 0.4,
        roughness: 0.08,
        emissive: 0xfaff00,
        emissiveIntensity: 2.1
      });
      const glowHalo = new THREE.Mesh(
        new THREE.RingGeometry(0.56, 0.76, 24),
        new THREE.MeshBasicMaterial({ color: 0xfaff00, transparent: true, opacity: 0.55, side: THREE.DoubleSide })
      );
      g.add(coinMesh, rim, inner, glowHalo);
      g.userData = { kind: 'coin', points: 50 };
    } else if (kind === 'gift') {
      const colors = [0xff1e42, 0x00ff66, 0x00b4ff, 0xc026d3];
      const col = colors[Math.floor(Math.random() * colors.length)];
      const base = box(0.92, 0.92, 0.92, col, { emissive: col, emissiveIntensity: 1.15, roughness: 0.28 });
      const rib1 = box(0.98, 0.18, 0.98, 0xffea00, { emissive: 0xffd500, emissiveIntensity: 1.0 });
      const rib2 = box(0.18, 0.98, 0.98, 0xffea00, { emissive: 0xffd500, emissiveIntensity: 1.0 });
      g.add(base, rib1, rib2);
      g.userData = { kind: 'gift', points: 100 };
    } else if (kind === 'blueprint') {
      const card = box(0.95, 0.72, 0.16, 0x0ea5e9, { emissive: 0x0284c7, emissiveIntensity: 0.5 });
      const border = box(1.04, 0.8, 0.1, 0xfbbf24, { emissive: 0xf59e0b, emissiveIntensity: 0.4 });
      g.add(border, card);
      g.userData = { kind: 'blueprint', points: 250 };
    } else if (kind === 'purple_blueprint') {
      // SPECIAL PURPLE BLUEPRINT — Triggers Slow-Mo Steel Detailing Quiz!
      const card = box(1.18, 0.92, 0.2, 0x9333ea, { emissive: 0xa855f7, emissiveIntensity: 0.85 });
      const border = box(1.3, 1.04, 0.14, 0xfacc15, { emissive: 0xfbbf24, emissiveIntensity: 0.7 });
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(1.05, 0.07, 8, 24),
        new THREE.MeshBasicMaterial({ color: 0xd8b4fe })
      );
      g.add(border, card, ring);
      g.userData = { kind: 'purple_blueprint', points: 500 };
    }
    g.position.y = 1.1;
    return g;
  }

  function buildPowerup(powerType) {
    const g = new THREE.Group();
    const palette = {
      jetpack: 0xf97316,
      magnet: 0xec4899,
      shield: 0x38bdf8,
      blaster: 0xa855f7,
      multiplier: 0xfacc15
    };
    const col = palette[powerType] || 0xfacc15;
    const icon = new THREE.Group();

    if (powerType === 'jetpack') {
      // Glowing Rocket / Twin Thruster Icon
      const tL = box(0.28, 0.85, 0.28, 0xf97316, { emissive: 0xea580c, emissiveIntensity: 0.9 });
      tL.position.x = -0.2;
      const tR = box(0.28, 0.85, 0.28, 0xf97316, { emissive: 0xea580c, emissiveIntensity: 0.9 });
      tR.position.x = 0.2;
      const nose = box(0.72, 0.28, 0.32, 0xfef08a, { emissive: 0xfacc15, emissiveIntensity: 1.0 });
      nose.position.y = 0.45;
      const flame = box(0.5, 0.36, 0.24, 0xfacc15, { emissive: 0xf97316, emissiveIntensity: 1.0 });
      flame.position.y = -0.52;
      icon.add(tL, tR, nose, flame);
    } else if (powerType === 'magnet') {
      // Glowing U-Shaped Horseshoe Magnet
      const legL = box(0.24, 0.72, 0.24, 0xec4899, { emissive: 0xdb2777, emissiveIntensity: 0.9 });
      legL.position.set(-0.32, 0.1, 0);
      const legR = box(0.24, 0.72, 0.24, 0xec4899, { emissive: 0xdb2777, emissiveIntensity: 0.9 });
      legR.position.set(0.32, 0.1, 0);
      const arch = box(0.88, 0.24, 0.24, 0xec4899, { emissive: 0xdb2777, emissiveIntensity: 0.9 });
      arch.position.set(0, -0.28, 0);
      const tipL = box(0.26, 0.22, 0.26, 0xf8fafc, { emissive: 0xffffff, emissiveIntensity: 0.8 });
      tipL.position.set(-0.32, 0.48, 0);
      const tipR = box(0.26, 0.22, 0.26, 0xf8fafc, { emissive: 0xffffff, emissiveIntensity: 0.8 });
      tipR.position.set(0.32, 0.48, 0);
      icon.add(legL, legR, arch, tipL, tipR);
    } else if (powerType === 'shield') {
      // Glowing Cyan Shield Crest
      const plate = box(0.82, 0.95, 0.22, 0x38bdf8, { emissive: 0x0ea5e9, emissiveIntensity: 0.95 });
      const border = box(0.94, 1.06, 0.14, 0xfef08a, { emissive: 0xfacc15, emissiveIntensity: 0.7 });
      const cross = box(0.2, 0.65, 0.26, 0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.9 });
      icon.add(border, plate, cross);
    } else if (powerType === 'blaster') {
      // Glowing Purple Snowball Cannon
      const barrel = box(0.36, 0.36, 0.95, 0xa855f7, { emissive: 0x9333ea, emissiveIntensity: 0.95 });
      barrel.rotation.x = -0.35;
      const core = box(0.52, 0.52, 0.48, 0x38bdf8, { emissive: 0x38bdf8, emissiveIntensity: 1.0 });
      icon.add(core, barrel);
    } else {
      // 2X Miracle Golden Star
      const s1 = box(0.88, 0.88, 0.24, 0xfacc15, { emissive: 0xf59e0b, emissiveIntensity: 1.0 });
      const s2 = box(0.88, 0.88, 0.24, 0xfef08a, { emissive: 0xfacc15, emissiveIntensity: 1.0 });
      s2.rotation.z = Math.PI / 4;
      icon.add(s1, s2);
    }

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(1.05, 0.09, 8, 24),
      new THREE.MeshBasicMaterial({ color: col })
    );
    g.add(icon, ring);
    g.position.y = 1.35;
    g.userData = { kind: 'powerup', powerType };
    return g;
  }

  // --- HIGH-RESOLUTION 3D SCENERY (Mountains, Grasslands, Swamps, Cities) ---
  function buildSceneryProp(act, side, textures) {
    const g = new THREE.Group();
    const r = Math.random();

    if (act === 1) {
      // ACT 1: Snow Mountains + Alpine Cottages + Pine Trees
      if (r < 0.25) {
        // Towering Snow Mountain
        const m1 = box(10, 8, 10, 0x475569);
        m1.position.y = 4;
        const m2 = box(7.2, 6.5, 7.2, 0x64748b);
        m2.position.y = 11.2;
        const snow1 = box(7.5, 1.2, 7.5, 0xf8fafc);
        snow1.position.y = 8.4;
        const snowPeak = box(4.4, 3.8, 4.4, 0xffffff);
        snowPeak.position.y = 16.0;
        g.add(m1, m2, snow1, snowPeak);
      } else if (r < 0.68) {
        // 100X Detailed Alpine Cottage (stone base, timber columns, porch, shutters, dormer, lantern)
        const foundation = box(5.4, 0.9, 5.4, 0x64748b, { map: textures.stoneBrick });
        foundation.position.y = 0.45;
        const wall = box(4.6, 3.3, 4.6, 0xf1f5f9);
        wall.position.y = 2.55;
        const beamH = box(4.85, 0.28, 4.85, 0x78350f);
        beamH.position.y = 2.6;
        // Corner timber posts
        [[-2.25, -2.25], [2.25, -2.25], [-2.25, 2.25], [2.25, 2.25]].forEach(([cx, cz]) => {
          const post = box(0.32, 3.3, 0.32, 0x78350f);
          post.position.set(cx, 2.55, cz);
          g.add(post);
        });
        const roof1 = box(5.6, 0.9, 5.6, 0xea580c, { map: textures.roof });
        roof1.position.y = 4.55;
        const roofSnow = box(5.7, 0.25, 5.7, 0xf8fafc);
        roofSnow.position.y = 5.05;
        const roof2 = box(4.1, 0.95, 4.1, 0xf97316, { map: textures.roof });
        roof2.position.y = 5.5;
        const roof3 = box(2.4, 0.85, 2.4, 0xfb923c);
        roof3.position.y = 6.35;
        const zFace = side < 0 ? 2.34 : -2.34;
        const win = box(1.15, 1.15, 0.25, 0xfef08a, { emissive: 0xfacc15, emissiveIntensity: 0.95 });
        win.position.set(-0.6, 2.9, zFace);
        const shutL = box(0.26, 1.2, 0.2, 0x15803d);
        shutL.position.set(-1.3, 2.9, zFace);
        const shutR = box(0.26, 1.2, 0.2, 0x15803d);
        shutR.position.set(0.1, 2.9, zFace);
        const door = box(1.0, 1.75, 0.25, 0x78350f);
        door.position.set(1.25, 1.78, zFace);
        const porch = box(2.2, 0.25, 1.4, 0x92400e);
        porch.position.set(1.25, 0.9, side < 0 ? 2.9 : -2.9);
        const lantern = box(0.28, 0.38, 0.28, 0xfef08a, { emissive: 0xfbbf24, emissiveIntensity: 1.0 });
        lantern.position.set(0.55, 2.4, side < 0 ? 2.55 : -2.55);
        const chimney = box(0.85, 2.4, 0.85, 0x475569, { map: textures.stoneBrick });
        chimney.position.set(-1.3, 6.4, 1.0);
        g.add(foundation, wall, beamH, roof1, roofSnow, roof2, roof3, win, shutL, shutR, door, porch, lantern, chimney);
      } else {
        // Multi-tiered Snow Pine
        const trunk = box(1.0, 2.4, 1.0, 0x78350f);
        trunk.position.y = 1.2;
        const l1 = box(3.8, 1.6, 3.8, 0x14532d);
        l1.position.y = 3.0;
        const l2 = box(2.9, 1.5, 2.9, 0x15803d);
        l2.position.y = 4.4;
        const l3 = box(2.0, 1.3, 2.0, 0x16a34a);
        l3.position.y = 5.7;
        const snowCap = box(1.4, 0.8, 1.4, 0xf8fafc);
        snowCap.position.y = 6.6;
        g.add(trunk, l1, l2, l3, snowCap);
      }
    } else if (act === 2) {
      // ACT 2: Swamps, Grasslands, Sakura Trees & Festive City
      if (r < 0.22) {
        // Misty Swamp Pool + Cypress Tree + Lily Pads
        const pool = box(7.0, 0.22, 7.0, 0x065f46, { emissive: 0x047857, emissiveIntensity: 0.25 });
        pool.position.y = 0.08;
        const lily1 = box(1.1, 0.14, 1.1, 0x4ade80);
        lily1.position.set(-1.5, 0.22, 1.2);
        const lily2 = box(0.9, 0.14, 0.9, 0x22c55e);
        lily2.position.set(1.4, 0.22, -1.0);
        const cypressTrunk = box(1.1, 4.6, 1.1, 0x451a03);
        cypressTrunk.position.set(0.4, 2.3, 0);
        const mossCanopy = box(4.2, 1.8, 4.2, 0x3f6212);
        mossCanopy.position.set(0.4, 5.1, 0);
        const vine1 = box(0.4, 2.2, 0.4, 0x65a30d);
        vine1.position.set(-1.3, 3.6, 1.4);
        const vine2 = box(0.4, 2.5, 0.4, 0x65a30d);
        vine2.position.set(2.0, 3.4, -1.2);
        g.add(pool, lily1, lily2, cypressTrunk, mossCanopy, vine1, vine2);
      } else if (r < 0.42) {
        // Cozy Brick Bakery / Shop with Striped Awning & Display Window (No text boards)
        const base = box(4.8, 3.4, 4.4, 0xd97706, { map: textures.stoneBrick });
        base.position.y = 1.7;
        const upper = box(4.6, 2.4, 4.2, 0xfef3c7);
        upper.position.y = 4.6;
        const roof = box(5.2, 1.1, 4.8, 0xb91c1c, { map: textures.roof });
        roof.position.y = 6.3;
        const shopWin = box(2.6, 1.5, 0.25, 0xfef08a, { emissive: 0xfacc15, emissiveIntensity: 0.85 });
        shopWin.position.set(0, 1.5, side < 0 ? 2.22 : -2.22);
        const awning = box(3.6, 0.45, 1.2, 0x0ea5e9);
        awning.position.set(0, 2.6, side < 0 ? 2.6 : -2.6);
        const spire = box(0.8, 1.8, 0.8, 0x78350f);
        spire.position.set(1.2, 7.6, 0);
        g.add(base, upper, roof, shopWin, awning, spire);
      } else if (r < 0.74) {
        // Lush Grassland + Cherry Blossom Tree + Flowers + Bunny
        const meadow = box(6.0, 0.5, 6.0, 0x22c55e);
        meadow.position.y = 0.25;
        const trunk = box(1.0, 3.6, 1.0, 0x78350f);
        trunk.position.y = 2.0;
        const b1 = box(4.6, 2.0, 4.6, 0xf9a8d4);
        b1.position.y = 4.4;
        const b2 = box(3.4, 1.6, 3.4, 0xfbcfe8);
        b2.position.y = 6.0;
        const b3 = box(2.0, 1.1, 2.0, 0xfdf2f8);
        b3.position.y = 7.1;
        const flower1 = box(0.6, 0.6, 0.6, 0xfacc15);
        flower1.position.set(side < 0 ? 2.0 : -2.0, 0.8, 1.2);
        const bunny = box(0.7, 0.6, 0.85, 0xffffff);
        bunny.position.set(side < 0 ? 1.8 : -1.8, 0.8, -0.8);
        g.add(meadow, trunk, b1, b2, b3, flower1, bunny);
      } else {
        // City Market Townhouse
        const wall = box(4.4, 4.2, 4.0, 0x334155, { map: textures.building });
        wall.position.y = 2.1;
        const awning = box(4.8, 0.6, 4.4, 0x0ea5e9, { emissive: 0x0284c7, emissiveIntensity: 0.25 });
        awning.position.y = 4.4;
        g.add(wall, awning);
      }
    } else if (act === 3) {
      // ACT 3: Ancient Acropolis, Hanging Gardens & Jagged Mountains
      if (r < 0.45) {
        const plinth = box(2.8, 0.9, 2.8, 0xcbd5e1);
        plinth.position.y = 0.45;
        const shaft = box(1.7, 7.8, 1.7, 0xf8fafc);
        shaft.position.y = 4.8;
        const flute1 = box(1.9, 7.4, 0.4, 0xe2e8f0);
        flute1.position.y = 4.8;
        const flute2 = box(0.4, 7.4, 1.9, 0xe2e8f0);
        flute2.position.y = 4.8;
        const capital = box(2.7, 1.0, 2.7, 0xfbbf24, { metalness: 0.45 });
        capital.position.y = 9.1;
        const foliage = box(3.4, 1.8, 3.4, 0xfda4af);
        foliage.position.set(0, 1.5, 1.5);
        g.add(plinth, shaft, flute1, flute2, capital, foliage);
      } else {
        const stone = box(5.0, 6.0, 4.4, 0xa8a29e, { map: textures.stoneBrick });
        stone.position.y = 3.0;
        const moss = box(5.2, 0.9, 4.6, 0x4d7c0f);
        moss.position.y = 6.3;
        const water = box(1.4, 5.8, 0.35, 0x38bdf8, { emissive: 0x0284c7, emissiveIntensity: 0.5 });
        water.position.set(0, 3.0, side < 0 ? 2.25 : -2.25);
        g.add(stone, moss, water);
      }
    } else {
      // ACT 4: Varied City Houses, Shops, Cafes & Skyscrapers (No side text boards)
      if (r < 0.55) {
        const h = 11 + Math.random() * 14;
        const bldg = new THREE.Mesh(
          new THREE.BoxGeometry(5.6, h, 5.6),
          new THREE.MeshStandardMaterial({ map: textures.building, roughness: 0.35, metalness: 0.55 })
        );
        bldg.position.y = h / 2;
        bldg.castShadow = true;
        const crown = box(5.9, 0.75, 5.9, 0x0ea5e9, { emissive: 0x0284c7, emissiveIntensity: 0.95 });
        crown.position.y = h + 0.38;
        const spire = box(0.5, 3.5, 0.5, 0x38bdf8, { emissive: 0x38bdf8, emissiveIntensity: 0.8 });
        spire.position.y = h + 2.4;
        g.add(bldg, crown, spire);
      } else if (r < 0.80) {
        // Modern 2-Story City House / Cafe Shop
        const body = box(5.0, 4.5, 4.6, 0xe2e8f0);
        body.position.y = 2.25;
        const shopFront = box(3.4, 2.0, 0.3, 0xfef08a, { emissive: 0xfacc15, emissiveIntensity: 0.75 });
        shopFront.position.set(0, 1.2, side < 0 ? 2.35 : -2.35);
        const awning = box(4.2, 0.45, 1.1, 0xef4444);
        awning.position.set(0, 2.45, side < 0 ? 2.7 : -2.7);
        const roof = box(5.4, 0.8, 5.0, 0x334155);
        roof.position.y = 4.9;
        g.add(body, shopFront, awning, roof);
      } else {
        // Cozy Suburban Brick Townhouse
        const base = box(4.8, 5.6, 4.6, 0xb45309, { map: textures.stoneBrick });
        base.position.y = 2.8;
        const roof = box(5.4, 1.4, 5.2, 0x1e293b);
        roof.position.y = 6.2;
        const win1 = box(1.2, 1.4, 0.25, 0xfef08a, { emissive: 0xfacc15, emissiveIntensity: 0.85 });
        win1.position.set(-1.1, 3.6, side < 0 ? 2.35 : -2.35);
        const win2 = box(1.2, 1.4, 0.25, 0xfef08a, { emissive: 0xfacc15, emissiveIntensity: 0.85 });
        win2.position.set(1.1, 3.6, side < 0 ? 2.35 : -2.35);
        g.add(base, roof, win1, win2);
      }
    }
    return g;
  }

  function buildDistantMountain(act) {
    const g = new THREE.Group();
    const h = 28 + Math.random() * 24;
    const w = 22 + Math.random() * 14;
    const rockCol = act === 1 ? 0x475569 : act === 2 ? 0x3f6212 : act === 3 ? 0x64748b : 0x1e293b;
    const base = box(w, h * 0.55, w, rockCol);
    base.position.y = h * 0.275;
    const ridgeL = box(w * 0.52, h * 0.68, w * 0.55, 0x334155);
    ridgeL.position.set(-w * 0.25, h * 0.34, 2);
    const ridgeR = box(w * 0.48, h * 0.58, w * 0.5, 0x475569);
    ridgeR.position.set(w * 0.26, h * 0.29, -2);
    const mid = box(w * 0.66, h * 0.38, w * 0.66, 0x64748b);
    mid.position.y = h * 0.68;
    const snow = box(w * 0.44, h * 0.28, w * 0.44, 0xf8fafc);
    snow.position.y = h * 0.92;
    const peakTip = box(w * 0.22, h * 0.16, w * 0.22, 0xffffff);
    peakTip.position.y = h * 1.08;
    // Glacier ice streak
    const glacier = box(w * 0.16, h * 0.5, w * 0.18, 0xbae6fd, { emissive: 0x0284c7, emissiveIntensity: 0.25 });
    glacier.position.set(0, h * 0.55, w * 0.34);
    // Lower slope pine trees
    const pine1 = box(2.4, 4.2, 2.4, 0x14532d);
    pine1.position.set(-w * 0.3, 2.1, w * 0.45);
    const pine2 = box(2.0, 3.6, 2.0, 0x15803d);
    pine2.position.set(w * 0.2, 1.8, w * 0.48);
    g.add(base, ridgeL, ridgeR, mid, snow, peakTip, glacier, pine1, pine2);
    return g;
  }

  function _makeReindeer(isRudolph) {
    const r = new THREE.Group();
    const body = box(0.56, 0.52, 1.15, 0x92400e);
    body.position.y = 0.78;
    const chest = box(0.6, 0.42, 0.45, 0xfef3c7);
    chest.position.set(0, 0.78, -0.45);
    const neck = box(0.28, 0.52, 0.3, 0x92400e);
    neck.position.set(0, 1.15, -0.48);
    neck.rotation.x = 0.25;
    const head = box(0.34, 0.34, 0.48, 0xb45309);
    head.position.set(0, 1.42, -0.62);
    const nose = box(0.14, 0.14, 0.14, isRudolph ? 0xef4444 : 0x1e293b,
      isRudolph ? { emissive: 0xef4444, emissiveIntensity: 1.2 } : {});
    nose.position.set(0, 1.4, -0.88);
    const antL = box(0.08, 0.46, 0.08, 0xfde68a);
    antL.position.set(-0.18, 1.72, -0.52);
    antL.rotation.z = 0.25;
    const antR = box(0.08, 0.46, 0.08, 0xfde68a);
    antR.position.set(0.18, 1.72, -0.52);
    antR.rotation.z = -0.25;
    const collar = box(0.36, 0.14, 0.36, 0xdc2626);
    collar.position.set(0, 1.05, -0.45);

    const legFL = box(0.15, 0.52, 0.15, 0x78350f);
    legFL.position.set(-0.18, 0.28, -0.38);
    const legFR = box(0.15, 0.52, 0.15, 0x78350f);
    legFR.position.set(0.18, 0.28, -0.38);
    const legBL = box(0.15, 0.52, 0.15, 0x78350f);
    legBL.position.set(-0.18, 0.28, 0.38);
    const legBR = box(0.15, 0.52, 0.15, 0x78350f);
    legBR.position.set(0.18, 0.28, 0.38);

    r.add(body, chest, neck, head, nose, antL, antR, collar, legFL, legFR, legBL, legBR);
    r.userData = { legFL, legFR, legBL, legBR };
    return r;
  }

  function buildReindeerConvoy() {
    const g = new THREE.Group();
    // GRAND ROYAL RED & GOLD CHARIOT
    const sleigh = new THREE.Group();
    const hull = box(1.75, 0.72, 2.55, 0x991b1b);
    hull.position.set(0, 0.56, 0.25);
    const frontProw = box(1.68, 0.92, 0.55, 0xb91c1c);
    frontProw.position.set(0, 0.72, -0.95);
    frontProw.rotation.x = -0.25;
    const throneBack = box(1.78, 1.35, 0.34, 0x7f1d1d);
    throneBack.position.set(0, 1.25, 1.38);
    const throneCrest = box(1.3, 0.45, 0.38, 0xfbbf24, { metalness: 0.8, emissive: 0x78350f, emissiveIntensity: 0.35 });
    throneCrest.position.set(0, 2.02, 1.38);

    const railL = box(0.16, 0.36, 2.6, 0xfbbf24, { metalness: 0.8, emissive: 0x78350f, emissiveIntensity: 0.3 });
    railL.position.set(-0.88, 0.96, 0.25);
    const railR = box(0.16, 0.36, 2.6, 0xfbbf24, { metalness: 0.8, emissive: 0x78350f, emissiveIntensity: 0.3 });
    railR.position.set(0.88, 0.96, 0.25);

    const runnerL = box(0.15, 0.18, 3.05, 0xfbbf24, { metalness: 0.85 });
    runnerL.position.set(-0.78, 0.1, 0.2);
    const runnerR = box(0.15, 0.18, 3.05, 0xfbbf24, { metalness: 0.85 });
    runnerR.position.set(0.78, 0.1, 0.2);
    const curlL = box(0.15, 0.55, 0.22, 0xfbbf24, { metalness: 0.85 });
    curlL.position.set(-0.78, 0.36, -1.25);
    curlL.rotation.x = -0.4;
    const curlR = box(0.15, 0.55, 0.22, 0xfbbf24, { metalness: 0.85 });
    curlR.position.set(0.78, 0.36, -1.25);
    curlR.rotation.x = -0.4;

    // Twin Glowing Chariot Lanterns + Golden Star Prow Ornament + Sleigh Bells + Velvet Seat
    const lanternL = box(0.24, 0.32, 0.24, 0xfef08a, { emissive: 0xfacc15, emissiveIntensity: 1.0 });
    lanternL.position.set(-0.88, 1.25, -0.95);
    const lanternR = box(0.24, 0.32, 0.24, 0xfef08a, { emissive: 0xfacc15, emissiveIntensity: 1.0 });
    lanternR.position.set(0.88, 1.25, -0.95);
    const prowStar = box(0.36, 0.36, 0.14, 0xfacc15, { metalness: 0.9, emissive: 0xfbbf24, emissiveIntensity: 0.8 });
    prowStar.position.set(0, 1.28, -1.18);
    prowStar.rotation.z = Math.PI / 4;
    const seatCushion = box(1.36, 0.24, 0.9, 0x7f1d1d);
    seatCushion.position.set(0, 0.96, 0.35);
    const bellL = box(0.18, 0.18, 0.18, 0xfde047, { metalness: 0.9 });
    bellL.position.set(-0.96, 0.85, -0.2);
    const bellR = box(0.18, 0.18, 0.18, 0xfde047, { metalness: 0.9 });
    bellR.position.set(0.96, 0.85, -0.2);

    // Gift Cargo Stack in rear of Chariot
    const cargo1 = box(0.55, 0.48, 0.55, 0x22c55e);
    cargo1.position.set(-0.35, 1.05, 0.95);
    const cargo2 = box(0.5, 0.45, 0.5, 0x38bdf8);
    cargo2.position.set(0.35, 1.02, 0.92);
    const cargo3 = box(0.45, 0.42, 0.45, 0xa855f7);
    cargo3.position.set(0, 1.4, 1.0);

    // Twin Snow Skid-Rails trailing behind Chariot runners!
    const snowRailL = box(0.24, 0.08, 4.5, 0xf8fafc, { emissive: 0xbae6fd, emissiveIntensity: 0.45, castShadow: false });
    snowRailL.position.set(-0.78, 0.04, 3.6);
    const snowRailR = box(0.24, 0.08, 4.5, 0xf8fafc, { emissive: 0xbae6fd, emissiveIntensity: 0.45, castShadow: false });
    snowRailR.position.set(0.78, 0.04, 3.6);

    sleigh.add(
      hull, frontProw, throneBack, throneCrest, railL, railR,
      runnerL, runnerR, curlL, curlR, lanternL, lanternR,
      prowStar, seatCushion, bellL, bellR,
      cargo1, cargo2, cargo3, snowRailL, snowRailR
    );

    // 5-Reindeer Grand Convoy (2 rear wing + 2 front wing + Rudolph lead!)
    const deerRL = _makeReindeer(false);
    deerRL.position.set(-0.85, 0, -2.3);
    const deerRR = _makeReindeer(false);
    deerRR.position.set(0.85, 0, -2.3);
    const deerFL = _makeReindeer(false);
    deerFL.position.set(-0.78, 0, -4.1);
    const deerFR = _makeReindeer(false);
    deerFR.position.set(0.78, 0, -4.1);
    const rudolph = _makeReindeer(true);
    rudolph.position.set(0, 0, -5.7);

    // Twin Golden Reins connecting Chariot to Convoy
    const reinL = box(0.06, 0.06, 4.4, 0xfbbf24, { emissive: 0xf59e0b, emissiveIntensity: 0.45 });
    reinL.position.set(-0.55, 1.05, -2.8);
    const reinR = box(0.06, 0.06, 4.4, 0xfbbf24, { emissive: 0xf59e0b, emissiveIntensity: 0.45 });
    reinR.position.set(0.55, 1.05, -2.8);

    g.add(sleigh, deerRL, deerRR, deerFL, deerFR, rudolph, reinL, reinR);
    g.userData = { sleigh, snowRailL, snowRailR, deerList: [deerRL, deerRR, deerFL, deerFR, rudolph] };
    return g;
  }

  function buildWildAnimal(animalType) {
    const g = new THREE.Group();
    const legCol = animalType === 'fox' ? 0x1e293b : animalType === 'frog' ? 0x16a34a : animalType === 'rabbit' ? 0xe2e8f0 : 0x78350f;
    const legH = animalType === 'deer' ? 0.52 : animalType === 'frog' ? 0.22 : 0.34;
    const legFL = box(0.14, legH, 0.14, legCol);
    const legFR = box(0.14, legH, 0.14, legCol);
    const legBL = box(0.16, legH, 0.16, legCol);
    const legBR = box(0.16, legH, 0.16, legCol);

    if (animalType === 'deer') {
      const body = box(0.66, 0.56, 1.25, 0x92400e);
      body.position.y = 0.72;
      const spot1 = box(0.7, 0.16, 0.22, 0xfef3c7);
      spot1.position.set(0, 0.82, 0.1);
      const tail = box(0.18, 0.2, 0.18, 0xffffff);
      tail.position.set(0, 0.85, 0.68);
      const neck = box(0.28, 0.48, 0.3, 0x92400e);
      neck.position.set(0, 1.12, -0.48);
      neck.rotation.x = 0.25;
      const head = box(0.34, 0.34, 0.48, 0xb45309);
      head.position.set(0, 1.38, -0.64);
      const snout = box(0.22, 0.18, 0.2, 0xfde68a);
      snout.position.set(0, 1.3, -0.9);
      const eyeL = box(0.06, 0.06, 0.06, 0x0f172a);
      eyeL.position.set(-0.16, 1.44, -0.78);
      const eyeR = box(0.06, 0.06, 0.06, 0x0f172a);
      eyeR.position.set(0.16, 1.44, -0.78);
      const antL = box(0.08, 0.46, 0.08, 0xfde68a);
      antL.position.set(-0.18, 1.68, -0.56);
      antL.rotation.z = 0.25;
      const antR = box(0.08, 0.46, 0.08, 0xfde68a);
      antR.position.set(0.18, 1.68, -0.56);
      antR.rotation.z = -0.25;
      legFL.position.set(-0.22, 0.26, -0.42);
      legFR.position.set(0.22, 0.26, -0.42);
      legBL.position.set(-0.22, 0.26, 0.42);
      legBR.position.set(0.22, 0.26, 0.42);
      g.add(body, spot1, tail, neck, head, snout, eyeL, eyeR, antL, antR, legFL, legFR, legBL, legBR);
    } else if (animalType === 'fox') {
      const body = box(0.5, 0.4, 0.96, 0xf97316);
      body.position.y = 0.48;
      const chest = box(0.52, 0.3, 0.34, 0xf8fafc);
      chest.position.set(0, 0.46, -0.35);
      const head = box(0.38, 0.34, 0.42, 0xf97316);
      head.position.set(0, 0.72, -0.52);
      const snout = box(0.2, 0.16, 0.22, 0xfef3c7);
      snout.position.set(0, 0.65, -0.78);
      const earL = box(0.12, 0.2, 0.1, 0x1e293b);
      earL.position.set(-0.14, 0.95, -0.46);
      const earR = box(0.12, 0.2, 0.1, 0x1e293b);
      earR.position.set(0.14, 0.95, -0.46);
      const tail = box(0.24, 0.24, 0.6, 0xf97316);
      tail.position.set(0, 0.54, 0.62);
      tail.rotation.x = 0.3;
      const tailTip = box(0.25, 0.25, 0.24, 0xffffff);
      tailTip.position.set(0, 0.62, 0.88);
      legFL.position.set(-0.16, 0.17, -0.32);
      legFR.position.set(0.16, 0.17, -0.32);
      legBL.position.set(-0.16, 0.17, 0.32);
      legBR.position.set(0.16, 0.17, 0.32);
      g.add(body, chest, head, snout, earL, earR, tail, tailTip, legFL, legFR, legBL, legBR);
    } else if (animalType === 'frog') {
      // Hopping Frog (4 legs + bulging eyes)
      const body = box(0.48, 0.28, 0.52, 0x22c55e);
      body.position.y = 0.26;
      const belly = box(0.42, 0.14, 0.46, 0xbef264);
      belly.position.y = 0.16;
      const eyeL = box(0.14, 0.14, 0.14, 0xfacc15);
      eyeL.position.set(-0.16, 0.44, -0.18);
      const eyeR = box(0.14, 0.14, 0.14, 0xfacc15);
      eyeR.position.set(0.16, 0.44, -0.18);
      legFL.position.set(-0.24, 0.11, -0.18);
      legFR.position.set(0.24, 0.11, -0.18);
      legBL.position.set(-0.26, 0.11, 0.18);
      legBR.position.set(0.26, 0.11, 0.18);
      g.add(body, belly, eyeL, eyeR, legFL, legFR, legBL, legBR);
    } else {
      // Detailed 4-Legged Snow Rabbit
      const body = box(0.44, 0.38, 0.62, 0xf8fafc);
      body.position.y = 0.32;
      const head = box(0.32, 0.3, 0.32, 0xffffff);
      head.position.set(0, 0.5, -0.32);
      const nose = box(0.1, 0.08, 0.08, 0xf472b6);
      nose.position.set(0, 0.48, -0.49);
      const tail = box(0.18, 0.18, 0.18, 0xffffff);
      tail.position.set(0, 0.34, 0.36);
      const earL = box(0.1, 0.34, 0.1, 0xf8fafc);
      earL.position.set(-0.1, 0.76, -0.26);
      const earR = box(0.1, 0.34, 0.1, 0xf8fafc);
      earR.position.set(0.1, 0.76, -0.26);
      legFL.position.set(-0.16, 0.14, -0.2);
      legFR.position.set(0.16, 0.14, -0.2);
      legBL.position.set(-0.18, 0.14, 0.22);
      legBR.position.set(0.18, 0.14, 0.22);
      g.add(body, head, nose, tail, earL, earR, legFL, legFR, legBL, legBR);
    }
    g.userData = {
      animalType,
      legFL, legFR, legBL, legBR,
      vx: (Math.random() < 0.5 ? -1 : 1) * (3.2 + Math.random() * 4.2),
      vz: -(6 + Math.random() * 6),
      phase: Math.random() * 6
    };
    return g;
  }

  function buildNatureDetail(act) {
    const g = new THREE.Group();
    const r = Math.random();

    if (r < 0.24) {
      // Pond with Animated Swimming Fishes & Lily Pads!
      const rim = box(6.4, 0.26, 5.4, act === 1 ? 0xe2e8f0 : 0x64748b);
      rim.position.y = 0.1;
      const water = box(5.6, 0.3, 4.6, 0x0ea5e9, { emissive: 0x0284c7, emissiveIntensity: 0.35, roughness: 0.15 });
      water.position.y = 0.14;
      const lily = box(0.95, 0.12, 0.95, 0x22c55e);
      lily.position.set(-1.3, 0.32, 0.8);
      const reed = box(0.16, 1.3, 0.16, 0x4d7c0f);
      reed.position.set(2.2, 0.65, -1.4);

      // Swimming Fish Pivot
      const fishPivot = new THREE.Group();
      fishPivot.position.set(0, 0.34, 0);
      const fish1 = new THREE.Group();
      const fBody1 = box(0.24, 0.2, 0.52, 0xf97316, { emissive: 0xea580c, emissiveIntensity: 0.3 });
      const fTail1 = box(0.1, 0.24, 0.22, 0xfbbf24);
      fTail1.position.z = 0.32;
      fish1.add(fBody1, fTail1);
      fish1.position.set(1.4, 0, 0);

      const fish2 = new THREE.Group();
      const fBody2 = box(0.22, 0.18, 0.45, 0xfacc15);
      const fTail2 = box(0.1, 0.2, 0.2, 0xf97316);
      fTail2.position.z = 0.28;
      fish2.add(fBody2, fTail2);
      fish2.position.set(-1.3, 0, 0.4);
      fish2.rotation.y = Math.PI;

      fishPivot.add(fish1, fish2);
      g.add(rim, water, lily, reed, fishPivot);
      g.userData = { fishPivot };
    } else if (r < 0.46) {
      // Grass Tufts & Berry/Snow Bushes
      for (let i = 0; i < 4; i++) {
        const blade = box(0.22, 0.6 + Math.random() * 0.45, 0.22, act === 1 ? 0x15803d : 0x22c55e);
        blade.position.set((Math.random() - 0.5) * 2.4, 0.35, (Math.random() - 0.5) * 2.4);
        g.add(blade);
      }
      const bush = box(1.8, 1.2, 1.8, act === 1 ? 0x166534 : 0x16a34a);
      bush.position.y = 0.6;
      const berry = box(0.25, 0.25, 0.25, act === 1 ? 0xf8fafc : 0xef4444);
      berry.position.set(0.6, 0.9, 0.85);
      g.add(bush, berry);
    } else if (r < 0.68) {
      // Craggy Rocks & Boulders
      const r1 = box(2.2, 1.4, 2.0, 0x64748b);
      r1.position.y = 0.7;
      const r2 = box(1.4, 1.1, 1.3, 0x94a3b8);
      r2.position.set(0.8, 0.55, 0.6);
      const top = box(1.6, 0.35, 1.5, act === 1 ? 0xf8fafc : 0x4d7c0f);
      top.position.y = 1.5;
      g.add(r1, r2, top);
    } else if (r < 0.85) {
      // Snow Patches / Meadow Patches
      const patch = box(4.2, 0.16, 3.6, act === 1 || act === 4 ? 0xf8fafc : 0x4ade80);
      patch.position.y = 0.08;
      const patch2 = box(2.4, 0.2, 2.0, act === 1 || act === 4 ? 0xffffff : 0x22c55e);
      patch2.position.set(0.6, 0.12, -0.5);
      g.add(patch, patch2);
    } else {
      // Detailed Oak / Pine Tree
      const trunk = box(0.85, 2.6, 0.85, 0x78350f);
      trunk.position.y = 1.3;
      const crown1 = box(3.2, 1.8, 3.2, act === 2 ? 0xf9a8d4 : 0x15803d);
      crown1.position.y = 3.2;
      const crown2 = box(2.2, 1.4, 2.2, act === 2 ? 0xfbcfe8 : 0x22c55e);
      crown2.position.y = 4.6;
      g.add(trunk, crown1, crown2);
    }
    return g;
  }

  const magicCloudMat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 } },
    vertexShader: `
      varying vec3 vPos;
      void main() {
        vPos = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      varying vec3 vPos;
      void main() {
        float wave = sin(vPos.x * 0.4 + uTime * 1.4) * 0.5 + 0.5;
        vec3 base = vec3(0.95, 0.97, 1.0);
        vec3 magic = mix(vec3(0.75, 0.88, 1.0), vec3(0.98, 0.80, 0.96), wave);
        vec3 col = mix(base, magic, 0.42);
        gl_FragColor = vec4(col, 0.92);
      }
    `,
    transparent: true
  });

  function buildCloud() {
    const g = new THREE.Group();
    const c1 = new THREE.Mesh(new THREE.BoxGeometry(7.5, 2.2, 4.5), magicCloudMat);
    const c2 = new THREE.Mesh(new THREE.BoxGeometry(4.8, 1.8, 3.8), magicCloudMat);
    c2.position.set(-2.2, 1.2, 0.2);
    const c3 = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.6, 3.4), magicCloudMat);
    c3.position.set(2.4, 0.9, -0.3);
    g.add(c1, c2, c3);
    g.userData = { magicMat: magicCloudMat };
    return g;
  }

  function buildAarbbeeFinishGate(textures) {
    const g = new THREE.Group();
    // Grand Finish Arch
    const colL = box(2.0, 12, 2.0, 0x0f172a, { metalness: 0.75 });
    colL.position.set(-7.5, 6, 0);
    const colR = box(2.0, 12, 2.0, 0x0f172a, { metalness: 0.75 });
    colR.position.set(7.5, 6, 0);

    const header = box(18.0, 3.8, 2.4, 0x0284c7, { emissive: 0x0369a1, emissiveIntensity: 0.55 });
    header.position.set(0, 12.0, 0);

    const banner = new THREE.Mesh(
      new THREE.PlaneGeometry(14.5, 3.2),
      new THREE.MeshBasicMaterial({ map: textures.aarbee })
    );
    banner.position.set(0, 12.0, 1.25);

    // Red Carpet into AARBEE Structures Office
    const carpet = box(6.5, 0.12, 24, 0xdc2626);
    carpet.position.set(0, 0.06, -12);

    // AARBEE STRUCTURES CORPORATE OFFICE BUILDING
    const officeMain = new THREE.Mesh(
      new THREE.BoxGeometry(22, 22, 14),
      new THREE.MeshStandardMaterial({ map: textures.building, roughness: 0.25, metalness: 0.65 })
    );
    officeMain.position.set(0, 11, -24);
    const officeCrown = box(23, 1.4, 15, 0x0ea5e9, { emissive: 0x0284c7, emissiveIntensity: 0.9 });
    officeCrown.position.set(0, 22.5, -24);
    const officeSign = new THREE.Mesh(
      new THREE.PlaneGeometry(16, 4.0),
      new THREE.MeshBasicMaterial({ map: textures.aarbee })
    );
    officeSign.position.set(0, 17.5, -16.9);

    const lobbyGlass = box(8.5, 4.5, 1.2, 0x7dd3fc, { emissive: 0x38bdf8, emissiveIntensity: 0.75 });
    lobbyGlass.position.set(0, 2.25, -16.8);

    // Giant Festive Tree in front of Office
    const treeTrunk = box(1.6, 3.0, 1.6, 0x78350f);
    treeTrunk.position.set(-7.5, 1.5, -12);
    const t1 = box(5.5, 3.2, 5.5, 0x15803d);
    t1.position.set(-7.5, 4.2, -12);
    const t2 = box(3.8, 3.0, 3.8, 0x16a34a);
    t2.position.set(-7.5, 7.2, -12);
    const star = box(1.3, 1.3, 1.3, 0xfacc15, { emissive: 0xfbbf24, emissiveIntensity: 1.0 });
    star.position.set(-7.5, 9.6, -12);
    star.rotation.z = Math.PI / 4;

    // Cheering AARBEE Structures Crowd lining both sides of the red carpet!
    const crowd = [];
    const shirtColors = [0x0284c7, 0xef4444, 0x22c55e, 0xf59e0b, 0xa855f7];
    for (let i = 0; i < 12; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const row = Math.floor(i / 2);
      const person = new THREE.Group();
      const shirtCol = shirtColors[i % shirtColors.length];
      const torso = box(0.62, 0.82, 0.38, shirtCol);
      torso.position.y = 1.05;
      const pHead = box(0.44, 0.44, 0.44, 0xfde68a);
      pHead.position.y = 1.72;
      const hat = box(0.48, 0.18, 0.48, 0xfacc15);
      hat.position.y = 1.98;
      const pLegL = box(0.24, 0.65, 0.26, 0x1e293b);
      pLegL.position.set(-0.16, 0.32, 0);
      const pLegR = box(0.24, 0.65, 0.26, 0x1e293b);
      pLegR.position.set(0.16, 0.32, 0);
      const pArmL = box(0.18, 0.62, 0.18, shirtCol);
      pArmL.position.set(-0.42, 1.35, 0);
      pArmL.rotation.z = -0.35;
      const pArmR = box(0.18, 0.62, 0.18, shirtCol);
      pArmR.position.set(0.42, 1.35, 0);
      pArmR.rotation.z = 0.35;
      person.add(torso, pHead, hat, pLegL, pLegR, pArmL, pArmR);
      person.position.set(side * (4.3 + (row % 2) * 1.1), 0, -2.5 - row * 2.4);
      person.rotation.y = side < 0 ? Math.PI * 0.42 : -Math.PI * 0.42;
      person.userData = { armL: pArmL, armR: pArmR, phase: i * 0.7 };
      g.add(person);
      crowd.push(person);
    }

    g.add(colL, colR, header, banner, carpet, officeMain, officeCrown, officeSign, lobbyGlass, treeTrunk, t1, t2, star);
    g.userData = { crowd };
    return g;
  }

  function buildBird() {
    const g = new THREE.Group();
    const body = box(0.28, 0.22, 0.55, 0xf8fafc);
    const head = box(0.2, 0.2, 0.22, 0xe2e8f0);
    head.position.set(0, 0.08, -0.32);
    const beak = box(0.08, 0.08, 0.14, 0xf97316);
    beak.position.set(0, 0.06, -0.46);
    const wingL = new THREE.Group();
    wingL.position.set(-0.14, 0.08, 0);
    const wLMesh = box(0.65, 0.06, 0.32, 0xcbd5e1);
    wLMesh.position.x = -0.32;
    wingL.add(wLMesh);
    const wingR = new THREE.Group();
    wingR.position.set(0.14, 0.08, 0);
    const wRMesh = box(0.65, 0.06, 0.32, 0xcbd5e1);
    wRMesh.position.x = 0.32;
    wingR.add(wRMesh);
    g.add(body, head, beak, wingL, wingR);
    g.userData = { wingL, wingR, phase: Math.random() * 6, vx: (Math.random() - 0.5) * 4 };
    return g;
  }

  function buildCityVehicle() {
    const g = new THREE.Group();
    const colors = [0x0ea5e9, 0x22c55e, 0xfacc15, 0xef4444];
    const col = colors[Math.floor(Math.random() * colors.length)];
    const chassis = box(1.85, 0.65, 3.6, col, { metalness: 0.6, roughness: 0.3 });
    chassis.position.y = 0.55;
    const cabin = box(1.55, 0.55, 1.8, 0x0f172a, { metalness: 0.8 });
    cabin.position.set(0, 1.12, -0.1);
    const headL = box(0.32, 0.16, 0.1, 0xfef08a, { emissive: 0xfef08a, emissiveIntensity: 1.0 });
    headL.position.set(-0.58, 0.6, 1.82);
    const headR = box(0.32, 0.16, 0.1, 0xfef08a, { emissive: 0xfef08a, emissiveIntensity: 1.0 });
    headR.position.set(0.58, 0.6, 1.82);
    const tailL = box(0.36, 0.16, 0.1, 0xf43f5e, { emissive: 0xf43f5e, emissiveIntensity: 1.0 });
    tailL.position.set(-0.58, 0.6, -1.82);
    const tailR = box(0.36, 0.16, 0.1, 0xf43f5e, { emissive: 0xf43f5e, emissiveIntensity: 1.0 });
    tailR.position.set(0.58, 0.6, -1.82);
    const w1 = box(2.0, 0.44, 0.44, 0x111827);
    w1.position.set(0, 0.22, 1.05);
    const w2 = box(2.0, 0.44, 0.44, 0x111827);
    w2.position.set(0, 0.22, -1.05);
    g.add(chassis, cabin, headL, headR, tailL, tailR, w1, w2);
    g.userData = { kind: 'cart', width: 1.9, minY: 0, maxY: 1.45, speedZ: 14 };
    return g;
  }

  function buildValleyRidge(act) {
    const g = new THREE.Group();
    const col = act === 1 ? 0x64748b : act === 2 ? 0x3f6212 : act === 3 ? 0x94a3b8 : 0x1e293b;
    const capCol = act === 1 || act === 4 ? 0xf8fafc : act === 2 ? 0x4ade80 : 0xfde68a;
    const r1 = box(5.5, 3.2 + Math.random() * 2.5, 14, col);
    r1.position.y = 1.6;
    const r2 = box(3.6, 2.2 + Math.random() * 2.0, 11, col);
    r2.position.set(0.6, 3.8, 0);
    const cap = box(3.8, 0.65, 11.2, capCol);
    cap.position.set(0.6, 5.1, 0);
    g.add(r1, r2, cap);
    return g;
  }

  global.Builders = {
    buildSanta,
    buildReindeerConvoy,
    buildObstacle,
    buildEnemy,
    buildCollectible,
    buildPowerup,
    buildSceneryProp,
    buildDistantMountain,
    buildValleyRidge,
    buildWildAnimal,
    buildNatureDetail,
    buildCloud,
    buildBird,
    buildCityVehicle,
    buildAarbbeeFinishGate
  };
})(window);
