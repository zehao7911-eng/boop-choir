import * as THREE from '../vendor/three.module.min.js';

// ---------------------------------------------------------------------------
// 3 Hyper-Expressive Pixar-Vinyl Choir Characters (Spaced Cleanly with Proud 3D Mouths!)
// ---------------------------------------------------------------------------
export const CHAR_SPECS = [
  {
    id: 'bass',
    name: 'BASS',
    x: -1.48,
    z: 0.24,
    scale: 0.94,
    bodyHex: 0x3b59c8,
    bellyHex: 0xdce6ff,
    cheekHex: 0xff7b9c,
    accentHex: 0x7aa4ff,
    ringHex: 0x76b4ff,
  },
  {
    id: 'diva',
    name: 'DIVA',
    x: 0.0,
    z: -0.16,
    scale: 1.05,
    bodyHex: 0xf25b4e,
    bellyHex: 0xffe8d2,
    cheekHex: 0xff8ea6,
    accentHex: 0xffcf60,
    ringHex: 0xffd564,
  },
  {
    id: 'snap',
    name: 'SNAP',
    x: 1.48,
    z: 0.24,
    scale: 0.93,
    bodyHex: 0x22b882,
    bellyHex: 0xfff5c8,
    cheekHex: 0xff8898,
    accentHex: 0x6ef2b8,
    ringHex: 0x5ef0b0,
  },
];

function createStarShape(outerR, innerR, points = 5) {
  const shape = new THREE.Shape();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = (i / (points * 2)) * Math.PI * 2 - Math.PI / 2;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  return shape;
}

function buildChoirCharacter(spec, index, textures) {
  const root = new THREE.Group();
  root.position.set(spec.x, 0, spec.z);

  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const s = spec.scale;

  const skinMat = new THREE.MeshPhysicalMaterial({
    color: spec.bodyHex,
    roughness: 0.25,
    metalness: 0.04,
    clearcoat: 0.75,
    clearcoatRoughness: 0.16,
    bumpMap: textures.vinylBump,
    bumpScale: 0.005,
  });
  const bellyMat = new THREE.MeshPhysicalMaterial({
    color: spec.bellyHex,
    roughness: 0.34,
    metalness: 0.02,
    clearcoat: 0.45,
  });
  const darkInkMat = new THREE.MeshStandardMaterial({
    color: 0x160d18,
    roughness: 0.24,
    metalness: 0.08,
  });
  const eyeWhiteMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.10,
    clearcoat: 1.0,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xf7c954,
    metalness: 0.88,
    roughness: 0.20,
  });
  const cheekMat = new THREE.MeshPhysicalMaterial({
    color: spec.cheekHex,
    emissive: spec.cheekHex,
    emissiveIntensity: 0.16,
    roughness: 0.32,
    clearcoat: 0.6,
  });

  // 1. Plump Designer-Vinyl Pear Body
  const lathePts = [
    new THREE.Vector2(0.0, 0.06 * s),
    new THREE.Vector2(0.36 * s, 0.08 * s),
    new THREE.Vector2(0.54 * s, 0.28 * s),
    new THREE.Vector2(0.56 * s, 0.56 * s),
    new THREE.Vector2(0.50 * s, 0.88 * s),
    new THREE.Vector2(0.40 * s, 1.12 * s),
    new THREE.Vector2(0.24 * s, 1.26 * s),
    new THREE.Vector2(0.0, 1.30 * s),
  ];
  const bodyMesh = new THREE.Mesh(new THREE.LatheGeometry(lathePts, 36), skinMat);
  bodyMesh.castShadow = true;
  bodyMesh.receiveShadow = true;
  bodyPivot.add(bodyMesh);

  // Soft cream lower belly patch (sits lower so mouth stands proud & clear!)
  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.35 * s, 24, 18), bellyMat);
  belly.scale.set(0.88, 0.72, 0.45);
  belly.position.set(0, 0.34 * s, 0.38 * s);
  bodyPivot.add(belly);

  // Cute stubby vinyl feet
  for (const side of [-1, 1]) {
    const foot = new THREE.Mesh(new THREE.SphereGeometry(0.155 * s, 16, 12), skinMat);
    foot.scale.set(1.0, 0.62, 1.32);
    foot.position.set(side * 0.24 * s, 0.08 * s, 0.14 * s);
    foot.castShadow = true;
    bodyPivot.add(foot);
  }

  // Expressive little flipper arms (tucked neatly so neighbors never touch!)
  const leftArmPivot = new THREE.Group();
  leftArmPivot.position.set(-0.46 * s, 0.54 * s, 0.10 * s);
  const leftArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.095 * s, 0.18 * s, 8, 12), skinMat);
  leftArm.position.set(-0.08 * s, -0.05 * s, 0.05 * s);
  leftArm.rotation.z = 0.48;
  leftArm.castShadow = true;
  leftArmPivot.add(leftArm);
  bodyPivot.add(leftArmPivot);

  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(0.46 * s, 0.54 * s, 0.10 * s);
  const rightArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.095 * s, 0.18 * s, 8, 12), skinMat);
  rightArm.position.set(0.08 * s, -0.05 * s, 0.05 * s);
  rightArm.rotation.z = -0.48;
  rightArm.castShadow = true;
  rightArmPivot.add(rightArm);
  bodyPivot.add(rightArmPivot);

  // 2. Signature Hats & Props
  const hatGroup = new THREE.Group();
  bodyPivot.add(hatGroup);

  if (index === 0) {
    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.135 * s, 16, 12), skinMat);
      ear.position.set(side * 0.35 * s, 1.12 * s, -0.02 * s);
      ear.castShadow = true;
      hatGroup.add(ear);
    }
    const beretMat = new THREE.MeshPhysicalMaterial({ color: 0xa41a38, roughness: 0.42, clearcoat: 0.35 });
    const beret = new THREE.Mesh(new THREE.SphereGeometry(0.35 * s, 24, 16), beretMat);
    beret.scale.set(1.15, 0.38, 1.05);
    beret.position.set(-0.08 * s, 1.32 * s, 0.02 * s);
    beret.rotation.z = 0.22;
    beret.castShadow = true;
    hatGroup.add(beret);

    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.024 * s, 0.024 * s, 0.14 * s, 8), brassMat);
    stem.position.set(-0.14 * s, 1.44 * s, 0.02 * s);
    stem.rotation.z = 0.35;
    hatGroup.add(stem);
  } else if (index === 1) {
    for (const side of [-1, 1]) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.165 * s, 18, 14), skinMat);
      puff.position.set(side * 0.39 * s, 1.12 * s, -0.04 * s);
      puff.castShadow = true;
      hatGroup.add(puff);
    }
    const crownBase = new THREE.Mesh(new THREE.CylinderGeometry(0.23 * s, 0.19 * s, 0.16 * s, 6), brassMat);
    crownBase.position.set(0, 1.34 * s, 0.02 * s);
    crownBase.castShadow = true;
    hatGroup.add(crownBase);

    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2;
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.062 * s, 0.17 * s, 8), brassMat);
      tip.position.set(Math.cos(a) * 0.175 * s, 1.46 * s, 0.02 * s + Math.sin(a) * 0.175 * s);
      tip.castShadow = true;
      hatGroup.add(tip);
    }
  } else {
    const bowMat = new THREE.MeshPhysicalMaterial({ color: 0xde2a46, roughness: 0.35, clearcoat: 0.45 });
    const knot = new THREE.Mesh(new THREE.SphereGeometry(0.072 * s, 12, 10), bowMat);
    knot.position.set(0, 0.36 * s, 0.56 * s);
    hatGroup.add(knot);
    for (const side of [-1, 1]) {
      const wing = new THREE.Mesh(new THREE.ConeGeometry(0.105 * s, 0.21 * s, 10), bowMat);
      wing.rotation.z = side * (Math.PI / 2);
      wing.position.set(side * 0.135 * s, 0.36 * s, 0.56 * s);
      hatGroup.add(wing);
    }
  }

  // 3. HYPER-EXPRESSIVE 3D PIXAR FACE RIG (PROUD FRONT PLACEMENT!)
  const faceGroup = new THREE.Group();
  const eyeY = index === 2 ? 1.10 * s : 0.92 * s;
  const eyeSpacing = index === 2 ? 0.23 * s : 0.21 * s;
  const eyeZ = index === 2 ? 0.36 * s : 0.44 * s;
  bodyPivot.add(faceGroup);

  const eyes = [];
  const happyEyes = [];
  const dizzyEyes = [];
  const brows = [];
  const eyelids = [];

  for (const side of [-1, 1]) {
    if (index === 2) {
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.205 * s, 18, 14), skinMat);
      dome.position.set(side * eyeSpacing, eyeY + 0.02 * s, eyeZ - 0.08 * s);
      dome.castShadow = true;
      faceGroup.add(dome);
    }

    const eyeGroup = new THREE.Group();
    eyeGroup.position.set(side * eyeSpacing, eyeY, eyeZ);

    const eyeRadius = (index === 1 ? 0.17 : 0.16) * s;
    const sclera = new THREE.Mesh(new THREE.SphereGeometry(eyeRadius, 22, 16), eyeWhiteMat);
    eyeGroup.add(sclera);

    const pupilPivot = new THREE.Group();
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(eyeRadius * 0.62, 18, 14), darkInkMat);
    pupil.scale.set(1, 1, 0.55);
    pupil.position.set(0, 0, eyeRadius * 0.72);
    pupilPivot.add(pupil);

    const catchMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const glint1 = new THREE.Mesh(new THREE.SphereGeometry(eyeRadius * 0.23, 10, 8), catchMat);
    glint1.position.set(-eyeRadius * 0.22, eyeRadius * 0.24, eyeRadius * 1.02);
    pupilPivot.add(glint1);
    const glint2 = new THREE.Mesh(new THREE.SphereGeometry(eyeRadius * 0.11, 8, 6), catchMat);
    glint2.position.set(eyeRadius * 0.20, -eyeRadius * 0.16, eyeRadius * 1.01);
    pupilPivot.add(glint2);

    eyeGroup.add(pupilPivot);

    const lidGeo = new THREE.SphereGeometry(eyeRadius * 1.08, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.52);
    const lid = new THREE.Mesh(lidGeo, skinMat);
    lid.rotation.x = -1.28;
    eyeGroup.add(lid);
    eyelids.push(lid);

    if (index === 1) {
      const lash = new THREE.Mesh(new THREE.BoxGeometry(0.11 * s, 0.025 * s, 0.03 * s), darkInkMat);
      lash.position.set(side * eyeRadius * 0.78, eyeRadius * 0.55, eyeRadius * 0.55);
      lash.rotation.z = side * 0.45;
      eyeGroup.add(lash);
    }

    faceGroup.add(eyeGroup);
    eyes.push({ eyeGroup, pupilPivot });

    const happyArc = new THREE.Mesh(
      new THREE.TorusGeometry(eyeRadius * 0.72, 0.036 * s, 10, 18, Math.PI),
      darkInkMat
    );
    happyArc.position.set(side * eyeSpacing, eyeY - 0.02 * s, eyeZ + eyeRadius * 0.68);
    happyArc.visible = false;
    faceGroup.add(happyArc);
    happyEyes.push(happyArc);

    const dizzyGroup = new THREE.Group();
    dizzyGroup.position.set(side * eyeSpacing, eyeY, eyeZ + eyeRadius * 0.74);
    const bar1 = new THREE.Mesh(new THREE.BoxGeometry(0.18 * s, 0.038 * s, 0.035 * s), darkInkMat);
    bar1.rotation.z = side * 0.52;
    bar1.position.y = 0.035 * s;
    const bar2 = new THREE.Mesh(new THREE.BoxGeometry(0.18 * s, 0.038 * s, 0.035 * s), darkInkMat);
    bar2.rotation.z = -side * 0.52;
    bar2.position.y = -0.035 * s;
    dizzyGroup.add(bar1, bar2);
    dizzyGroup.visible = false;
    faceGroup.add(dizzyGroup);
    dizzyEyes.push(dizzyGroup);

    const brow = new THREE.Mesh(new THREE.CapsuleGeometry(0.034 * s, 0.16 * s, 6, 10), darkInkMat);
    brow.rotation.z = Math.PI / 2;
    brow.position.set(side * eyeSpacing, eyeY + eyeRadius * 1.18, eyeZ + 0.06 * s);
    faceGroup.add(brow);
    brows.push(brow);
  }

  // Inflatable 3D Rosy Cheeks (Proud on Front Surface!)
  const cheeks = [];
  for (const side of [-1, 1]) {
    const ch = new THREE.Mesh(new THREE.SphereGeometry(0.11 * s, 16, 12), cheekMat);
    ch.scale.set(1.15, 0.78, 0.55);
    ch.position.set(side * 0.34 * s, (index === 2 ? 0.80 : 0.70) * s, 0.45 * s);
    faceGroup.add(ch);
    cheeks.push(ch);
  }

  // PROUD ARTICULATED 3D MOUTH SYSTEM (Seated Clearly OUTSIDE the Body Surface!)
  const mouthAnchorY = (index === 2 ? 0.72 : 0.64) * s;
  const mouthAnchorZ = (index === 2 ? 0.555 : 0.572) * s;

  // A) Cute Sculpted Idle Smile Arc (Visible at rest so characters ALWAYS have adorable grins!)
  const smileArc = new THREE.Mesh(
    new THREE.TorusGeometry(0.115 * s, 0.024 * s, 10, 20, Math.PI * 0.88),
    darkInkMat
  );
  smileArc.rotation.z = Math.PI * 1.06; // Curves cleanly upward into a happy smile!
  smileArc.position.set(0, mouthAnchorY + 0.05 * s, mouthAnchorZ + 0.01 * s);
  faceGroup.add(smileArc);

  // B) Sour Frown Arc (Shown on Miss / Side-Eye!)
  const frownArc = new THREE.Mesh(
    new THREE.TorusGeometry(0.11 * s, 0.026 * s, 10, 20, Math.PI * 0.85),
    darkInkMat
  );
  frownArc.rotation.z = 0.24; // Curves downward into hilarious pouty frown!
  frownArc.position.set(0, mouthAnchorY - 0.05 * s, mouthAnchorZ + 0.015 * s);
  frownArc.visible = false;
  faceGroup.add(frownArc);

  // C) Huge Articulated Open 3D Singing / Inhale / Belting Mouth (Cavity + Pink Tongue + White Teeth!)
  const mouthGroup = new THREE.Group();
  mouthGroup.position.set(0, mouthAnchorY, mouthAnchorZ);
  mouthGroup.visible = false;
  faceGroup.add(mouthGroup);

  const mouthRim = new THREE.Mesh(
    new THREE.TorusGeometry(0.135 * s, 0.026 * s, 12, 24),
    new THREE.MeshPhysicalMaterial({ color: 0x4b0d20, roughness: 0.30 })
  );
  mouthGroup.add(mouthRim);

  const mouthCavity = new THREE.Mesh(
    new THREE.CircleGeometry(0.135 * s, 24),
    new THREE.MeshBasicMaterial({ color: 0x240512 })
  );
  mouthCavity.position.z = 0.002;
  mouthGroup.add(mouthCavity);

  const tongue = new THREE.Mesh(
    new THREE.SphereGeometry(0.088 * s, 16, 12),
    new THREE.MeshPhysicalMaterial({ color: 0xff6284, roughness: 0.20, clearcoat: 0.85 })
  );
  tongue.scale.set(1.12, 0.72, 0.42);
  tongue.position.set(0, -0.058 * s, 0.018 * s);
  mouthGroup.add(tongue);

  const teeth = new THREE.Mesh(
    new THREE.BoxGeometry(0.155 * s, 0.042 * s, 0.026 * s),
    eyeWhiteMat
  );
  teeth.position.set(0, 0.082 * s, 0.020 * s);
  mouthGroup.add(teeth);

  // Pop-in 3D Fever Gold Star-Shades!
  const shadesGroup = new THREE.Group();
  shadesGroup.position.set(0, eyeY, eyeZ + 0.16 * s);
  shadesGroup.visible = false;
  const starGeo = new THREE.ExtrudeGeometry(createStarShape(0.18 * s, 0.085 * s, 5), {
    depth: 0.03 * s,
    bevelEnabled: true,
    bevelThickness: 0.01 * s,
    bevelSize: 0.01 * s,
    bevelSegments: 1,
  });
  const lensMat = new THREE.MeshPhysicalMaterial({
    color: 0xffd24a,
    emissive: 0x523200,
    metalness: 0.82,
    roughness: 0.15,
    clearcoat: 1.0,
  });
  for (const side of [-1, 1]) {
    const lens = new THREE.Mesh(starGeo, lensMat);
    lens.position.set(side * eyeSpacing, 0, 0);
    shadesGroup.add(lens);
  }
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(eyeSpacing * 1.4, 0.032 * s, 0.03 * s), brassMat);
  shadesGroup.add(bridge);
  faceGroup.add(shadesGroup);

  // Pop-in 3D Translucent Cyan Comic Sweat-Drop!
  const dropPts = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.068 * s, 0.04 * s),
    new THREE.Vector2(0.075 * s, 0.10 * s),
    new THREE.Vector2(0.036 * s, 0.18 * s),
    new THREE.Vector2(0, 0.25 * s),
  ];
  const sweatDrop = new THREE.Mesh(
    new THREE.LatheGeometry(dropPts, 14),
    new THREE.MeshPhysicalMaterial({
      color: 0x72e2ff,
      emissive: 0x164a66,
      roughness: 0.08,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.92,
    })
  );
  sweatDrop.position.set(0.46 * s, eyeY + 0.12 * s, 0.28 * s);
  sweatDrop.rotation.z = -0.25;
  sweatDrop.visible = false;
  faceGroup.add(sweatDrop);

  // 4. Sleek Theatrical 3D Rhythm Cues (Spotlight Cone + Tight Floor Timing Ring + Bouncing 3D Beat Star!)
  const targetRingMat = new THREE.MeshBasicMaterial({
    color: spec.ringHex,
    transparent: true,
    opacity: 0.48,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const targetRing = new THREE.Mesh(new THREE.RingGeometry(0.52 * s, 0.61 * s, 40), targetRingMat);
  targetRing.rotation.x = -Math.PI / 2;
  targetRing.position.y = 0.025;
  root.add(targetRing);

  const approachRingMat = new THREE.MeshBasicMaterial({
    color: 0xfff09a,
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const approachRing = new THREE.Mesh(new THREE.RingGeometry(0.54 * s, 0.64 * s, 40), approachRingMat);
  approachRing.rotation.x = -Math.PI / 2;
  approachRing.position.y = 0.035;
  approachRing.visible = false;
  root.add(approachRing);

  // Hit Shockwave Ring on Oak Stage Floor (Bursts Out on Every Successful Boop!)
  const hitWaveMat = new THREE.MeshBasicMaterial({
    color: 0xffe47a,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const hitWaveRing = new THREE.Mesh(new THREE.RingGeometry(0.42 * s, 0.56 * s, 36), hitWaveMat);
  hitWaveRing.rotation.x = -Math.PI / 2;
  hitWaveRing.position.y = 0.04;
  hitWaveRing.visible = false;
  root.add(hitWaveRing);

  // Soft Volumetric-Look Downward Stage Spotlight Cone (Illuminates Active Singer Cleanly!)
  const spotBeamMat = new THREE.MeshBasicMaterial({
    color: spec.ringHex,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const spotBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.32 * s, 0.72 * s, 3.6, 24, 1, true), spotBeamMat);
  spotBeam.position.set(0, 1.82, 0);
  spotBeam.visible = false;
  root.add(spotBeam);

  // Sculpted 3D Golden Beat Star Floating Cleanly Above Hat/Crown (Replaces Plain Flat Halo!)
  const beatStarMat = new THREE.MeshStandardMaterial({
    color: 0xffe46b,
    emissive: 0xffb830,
    emissiveIntensity: 0.9,
    metalness: 0.75,
    roughness: 0.18,
  });
  const beatStar = new THREE.Mesh(
    new THREE.ExtrudeGeometry(createStarShape(0.22 * s, 0.10 * s, 5), {
      depth: 0.06 * s,
      bevelEnabled: true,
      bevelThickness: 0.015 * s,
      bevelSize: 0.015 * s,
      bevelSegments: 1,
    }),
    beatStarMat
  );
  beatStar.position.set(0, 1.88 * s, 0.05);
  beatStar.visible = false;
  root.add(beatStar);

  // Golden Stretch Vocal Beam Pillar
  const stretchBeamMat = new THREE.MeshBasicMaterial({
    color: 0xffdc66,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const stretchBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.28 * s, 0.44 * s, 2.3, 20, 1, true), stretchBeamMat);
  stretchBeam.position.set(0, 1.25, 0);
  stretchBeam.visible = false;
  root.add(stretchBeam);

  // Grounding Soft Contact Shadow Disc right beneath feet (adds weight during jumps!)
  const shadowDisc = new THREE.Mesh(
    new THREE.CircleGeometry(0.50 * s, 24),
    new THREE.MeshBasicMaterial({
      color: 0x160702,
      transparent: true,
      opacity: 0.36,
      depthWrite: false,
    })
  );
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.y = 0.014;
  root.add(shadowDisc);

  const hitProxy = new THREE.Mesh(
    new THREE.CylinderGeometry(0.68 * s, 0.68 * s, 1.85 * s, 12),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitProxy.position.y = 0.9 * s;
  hitProxy.userData.charIdx = index;
  root.add(hitProxy);

  return {
    index,
    spec,
    root,
    bodyPivot,
    leftArmPivot,
    rightArmPivot,
    hatGroup,
    eyes,
    eyelids,
    happyEyes,
    dizzyEyes,
    brows,
    cheeks,
    smileArc,
    frownArc,
    mouthGroup,
    teeth,
    tongue,
    shadesGroup,
    sweatDrop,
    targetRing,
    targetRingMat,
    approachRing,
    approachRingMat,
    hitWaveRing,
    hitWaveMat,
    spotBeam,
    spotBeamMat,
    beatStar,
    stretchBeam,
    stretchBeamMat,
    shadowDisc,
    hitProxy,

    expr: 'idle',
    exprTimer: 0,
    sideEyeDir: 0,
    squashY: 1,
    squashVel: 0,
    jumpY: 0,
    jumpVel: 0,
    spinY: 0,
    inhaleAmt: 0,
    beltStretch: 0,
    hitWaveT: 1,
    blinkTimer: 1.5 + Math.random() * 2.5,
    blinking: 0,
  };
}

// ---------------------------------------------------------------------------
// Complete Warm Oak Jazz-Club Stage + Curtain + String of Edison Bulbs + Trio!
// ---------------------------------------------------------------------------
export function createChoirStage(scene, textures) {
  scene.background = new THREE.Color('#140819');
  scene.fog = new THREE.FogExp2('#140819', 0.032);
  scene.environment = textures.envMap;

  const hemi = new THREE.HemisphereLight(0xffe9c8, 0x26102b, 0.88);
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight(0xfff1d6, 2.28);
  keyLight.position.set(-3.2, 8.2, 5.4);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.width = 1024;
  keyLight.shadow.mapSize.height = 1024;
  keyLight.shadow.camera.near = 2.0;
  keyLight.shadow.camera.far = 20.0;
  keyLight.shadow.camera.left = -4.4;
  keyLight.shadow.camera.right = 4.4;
  keyLight.shadow.camera.top = 4.4;
  keyLight.shadow.camera.bottom = -2.5;
  keyLight.shadow.bias = -0.0005;
  keyLight.shadow.normalBias = 0.022;
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0xff8ec4, 1.25);
  rimLight.position.set(4.5, 4.2, -3.5);
  scene.add(rimLight);

  const feverLight = new THREE.PointLight(0xffcf5c, 1.0, 9.5, 1.5);
  feverLight.position.set(0, 3.6, 1.8);
  scene.add(feverLight);

  // --- 1. Plush Velvet Curtain Backdrop ---
  const curtain = new THREE.Mesh(
    new THREE.CylinderGeometry(6.8, 6.8, 9.6, 32, 1, true, Math.PI * 0.65, Math.PI * 0.70),
    new THREE.MeshStandardMaterial({
      map: textures.curtain,
      roughness: 0.88,
      metalness: 0.04,
      side: THREE.BackSide,
    })
  );
  curtain.position.set(0, 2.8, 1.5);
  scene.add(curtain);

  // --- 2. Vintage Theatre Overhead Edison Fairy-Light Festoon Arch (Enriches Upper Portrait Space!) ---
  const festoonPts = [];
  for (let i = 0; i <= 16; i++) {
    const t = i / 16;
    const x = (t - 0.5) * 6.4;
    const sag = Math.sin(t * Math.PI) * 0.58;
    festoonPts.push(new THREE.Vector3(x, 3.55 - sag, -1.85));
  }
  const festoonCurve = new THREE.CatmullRomCurve3(festoonPts);
  const cord = new THREE.Mesh(
    new THREE.TubeGeometry(festoonCurve, 28, 0.022, 6, false),
    new THREE.MeshStandardMaterial({ color: 0x241418, roughness: 0.7 })
  );
  scene.add(cord);

  const festoonBulbs = [];
  const fairyGeo = new THREE.SphereGeometry(0.082, 12, 10);
  for (let i = 1; i <= 9; i++) {
    const pt = festoonCurve.getPoint(i / 10);
    const mat = new THREE.MeshStandardMaterial({
      color: 0xfff6d2,
      emissive: i % 2 === 0 ? 0xffc64a : 0xff9268,
      emissiveIntensity: 1.4,
      roughness: 0.15,
    });
    const b = new THREE.Mesh(fairyGeo, mat);
    b.position.set(pt.x, pt.y - 0.07, pt.z);
    scene.add(b);

    const halo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: textures.glow,
        color: i % 2 === 0 ? 0xffd578 : 0xff9e7c,
        transparent: true,
        opacity: 0.45,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    halo.position.copy(b.position);
    halo.scale.set(0.62, 0.62, 1);
    scene.add(halo);
    festoonBulbs.push({ mat, halo, idx: i });
  }

  // --- 3. Warm Oak Jazz Stage Pedestal + Brass Footlights ---
  const stageDeck = new THREE.Mesh(
    new THREE.CylinderGeometry(3.35, 3.52, 0.44, 56),
    [
      new THREE.MeshStandardMaterial({ color: 0x3b1b0e, roughness: 0.55 }),
      new THREE.MeshStandardMaterial({
        map: textures.stageWood,
        bumpMap: textures.stageBump,
        bumpScale: 0.018,
        roughness: 0.42,
        metalness: 0.06,
      }),
      new THREE.MeshStandardMaterial({ color: 0x241008 }),
    ]
  );
  stageDeck.position.y = -0.22;
  stageDeck.receiveShadow = true;
  scene.add(stageDeck);

  const brassMat = new THREE.MeshStandardMaterial({ color: 0xf0be4c, metalness: 0.88, roughness: 0.24 });
  const stageRim = new THREE.Mesh(new THREE.TorusGeometry(3.34, 0.055, 12, 64), brassMat);
  stageRim.rotation.x = Math.PI / 2;
  scene.add(stageRim);

  const footlights = [];
  const bulbGeo = new THREE.SphereGeometry(0.085, 14, 10);
  for (let i = 0; i < 7; i++) {
    const a = Math.PI * 0.22 + (i / 6) * (Math.PI * 0.56);
    const fx = Math.cos(a) * 3.04;
    const fz = Math.sin(a) * 3.04;
    const hood = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.10, 14), brassMat);
    hood.position.set(fx, 0.04, fz);
    scene.add(hood);

    const bulbMat = new THREE.MeshStandardMaterial({
      color: 0xfff3c8,
      emissive: 0xffc64a,
      emissiveIntensity: 0.9,
      roughness: 0.15,
    });
    const bulb = new THREE.Mesh(bulbGeo, bulbMat);
    bulb.position.set(fx, 0.11, fz);
    scene.add(bulb);
    footlights.push({ bulb, bulbMat, idx: i });
  }

  // --- 4. Floating Background Bokeh Stage Lights ---
  const bokehOrbs = [];
  for (let i = 0; i < 10; i++) {
    const mat = new THREE.SpriteMaterial({
      map: textures.glow,
      color: i % 2 === 0 ? 0xffcf78 : 0xff8ec4,
      transparent: true,
      opacity: 0.28,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const sp = new THREE.Sprite(mat);
    const bx = (i - 4.5) * 0.92;
    const by = 2.0 + Math.sin(i * 1.7) * 1.15;
    sp.position.set(bx, by, -3.2 - (i % 3) * 0.45);
    const bs = 0.85 + (i % 3) * 0.45;
    sp.scale.set(bs, bs, 1);
    scene.add(sp);
    bokehOrbs.push({ sp, mat, baseY: by, phase: i * 0.8 });
  }

  // --- 5. Sweeping 3D Golden Chorus Wave Arc ---
  const waveGroup = new THREE.Group();
  waveGroup.visible = false;
  const waveCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.85, 0.78, 0.95),
    new THREE.Vector3(-0.80, 1.08, 0.78),
    new THREE.Vector3(0.0, 1.18, 0.70),
    new THREE.Vector3(0.80, 1.08, 0.78),
    new THREE.Vector3(1.85, 0.78, 0.95),
  ]);
  const waveMat = new THREE.MeshBasicMaterial({
    color: 0xffe478,
    transparent: true,
    opacity: 0.92,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const waveRibbon = new THREE.Mesh(new THREE.TubeGeometry(waveCurve, 32, 0.068, 10, false), waveMat);
  waveGroup.add(waveRibbon);

  const waveOrb = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.19, 0),
    new THREE.MeshBasicMaterial({ color: 0xfff8d0 })
  );
  waveGroup.add(waveOrb);
  scene.add(waveGroup);

  // --- 6. Build All 3 Choir Singers ---
  const characters = CHAR_SPECS.map((spec, idx) => {
    const ch = buildChoirCharacter(spec, idx, textures);
    scene.add(ch.root);
    return ch;
  });

  // --- 7. Bright Unculled 3D Golden Star & Musical Burst Pool (frustumCulled = false!) ---
  const MAX_NOTES = 180;
  const noteGeo = new THREE.ExtrudeGeometry(createStarShape(0.125, 0.056, 5), {
    depth: 0.04,
    bevelEnabled: false,
  });
  noteGeo.center();
  const noteMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0x996208,
    emissiveIntensity: 1.15,
    roughness: 0.18,
    metalness: 0.55,
  });
  const noteMesh = new THREE.InstancedMesh(noteGeo, noteMat, MAX_NOTES);
  noteMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  noteMesh.frustumCulled = false; // Crucial: never cull live bursting 3D stars!
  scene.add(noteMesh);

  const notes = [];
  const dummy = new THREE.Object3D();
  const tmpColor = new THREE.Color();
  for (let i = 0; i < MAX_NOTES; i++) {
    notes.push({
      active: false,
      x: 0, y: -10, z: 0,
      vx: 0, vy: 0, vz: 0,
      rx: 0, ry: 0, rz: 0,
      s: 1, life: 0, maxLife: 0.8,
    });
    dummy.position.set(0, -10, 0);
    dummy.scale.set(0.001, 0.001, 0.001);
    dummy.updateMatrix();
    noteMesh.setMatrixAt(i, dummy.matrix);
    noteMesh.setColorAt(i, tmpColor.setHex(0xffdf72));
  }
  noteMesh.instanceMatrix.needsUpdate = true;
  if (noteMesh.instanceColor) noteMesh.instanceColor.needsUpdate = true;
  let noteCursor = 0;

  function spawnNoteBurst(x, y, z, count, colorHex = 0xffe06e) {
    for (let i = 0; i < count; i++) {
      const idx = noteCursor;
      const p = notes[idx];
      noteCursor = (noteCursor + 1) % MAX_NOTES;
      const ang = Math.random() * Math.PI * 2;
      const spd = 1.1 + Math.random() * 2.6;
      p.active = true;
      p.x = x + (Math.random() - 0.5) * 0.25;
      p.y = y + Math.random() * 0.25;
      p.z = z + 0.25 + (Math.random() - 0.5) * 0.2;
      p.vx = Math.cos(ang) * spd;
      p.vy = 2.4 + Math.random() * 3.1;
      p.vz = Math.sin(ang) * spd * 0.5;
      p.rx = Math.random() * 6;
      p.ry = Math.random() * 6;
      p.rz = Math.random() * 6;
      p.s = 0.85 + Math.random() * 1.15;
      p.life = 0;
      p.maxLife = 0.72 + Math.random() * 0.52;
      tmpColor.setHex(i % 2 === 0 ? 0xffe678 : colorHex);
      noteMesh.setColorAt(idx, tmpColor);
    }
    if (noteMesh.instanceColor) noteMesh.instanceColor.needsUpdate = true;
  }

  function updateNotes(dt) {
    let dirty = false;
    for (let i = 0; i < MAX_NOTES; i++) {
      const p = notes[i];
      if (!p.active) continue;
      dirty = true;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        dummy.position.set(0, -10, 0);
        dummy.scale.set(0.001, 0.001, 0.001);
        dummy.updateMatrix();
        noteMesh.setMatrixAt(i, dummy.matrix);
        continue;
      }
      p.vy -= 6.5 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      p.rx += dt * 6;
      p.ry += dt * 8;

      const fade = Math.max(0.001, 1 - Math.pow(p.life / p.maxLife, 1.7));
      dummy.position.set(p.x, p.y, p.z);
      dummy.rotation.set(p.rx, p.ry, p.rz);
      dummy.scale.setScalar(p.s * fade);
      dummy.updateMatrix();
      noteMesh.setMatrixAt(i, dummy.matrix);
    }
    if (dirty) noteMesh.instanceMatrix.needsUpdate = true;
  }

  return {
    characters,
    footlights,
    festoonBulbs,
    bokehOrbs,
    feverLight,
    waveGroup,
    waveCurve,
    waveOrb,
    waveMat,
    spawnNoteBurst,
    updateNotes,
  };
}
