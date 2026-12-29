import * as THREE from '../vendor/three.module.min.js';
import { createChoirTextures } from './textures.js';
import { createChoirStage } from './stage.js';
import { FunkChoirAudio, buildConcertChart, TOTAL_BEATS } from './music.js';

// ---------------------------------------------------------------------------
// DOM References
// ---------------------------------------------------------------------------
const canvas = document.getElementById('stage');
const scoreVal = document.getElementById('scoreVal');
const progressFill = document.getElementById('progressFill');
const comboBadge = document.getElementById('comboBadge');
const startBanner = document.getElementById('startBanner');
const cueCallout = document.getElementById('cueCallout');
const judgePop = document.getElementById('judgePop');
const btnSound = document.getElementById('btnSound');
const btnRestart = document.getElementById('btnRestart');
const laneHints = [
  document.getElementById('lane0'),
  document.getElementById('lane1'),
  document.getElementById('lane2'),
];
const endOverlay = document.getElementById('endOverlay');
const endRank = document.getElementById('endRank');
const endHeadline = document.getElementById('endHeadline');
const statScore = document.getElementById('statScore');
const statPerfect = document.getElementById('statPerfect');
const statCombo = document.getElementById('statCombo');
const statGroove = document.getElementById('statGroove');
const btnEncore = document.getElementById('btnEncore');

// ---------------------------------------------------------------------------
// Renderer & Dynamic Portrait Macro Camera
// ---------------------------------------------------------------------------
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  powerPreference: 'high-performance',
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.06;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(40, window.innerWidth / window.innerHeight, 0.1, 45);
const baseCamPos = new THREE.Vector3();
const camTarget = new THREE.Vector3(0, 0.92, 0.05);

function updateCameraFraming() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  const aspect = w / Math.max(1, h);
  camera.aspect = aspect;

  // Guarantee all 3 vinyl choir characters (spanning x: -2.25 .. +2.25) frame lushly with clean margin on 9:16 portrait!
  camera.fov = aspect < 0.72 ? 42 : 36;
  const halfTanV = Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5));
  const halfTanH = halfTanV * aspect;

  const distForWidth = 2.42 / Math.max(0.14, halfTanH);
  const distForHeight = 2.75 / halfTanV;
  const dist = Math.max(distForWidth, distForHeight);

  baseCamPos.set(0, 1.95 + dist * 0.24, dist * 0.96);
  camTarget.set(0, aspect < 0.72 ? 1.02 : 1.00, 0.08);
  camera.position.copy(baseCamPos);
  camera.lookAt(camTarget);
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
}
updateCameraFraming();
window.addEventListener('resize', updateCameraFraming);

// ---------------------------------------------------------------------------
// Build World & 116 BPM Funk-Jazz Sequencer
// ---------------------------------------------------------------------------
const textures = createChoirTextures(renderer);
const stage = createChoirStage(scene, textures);
const audio = new FunkChoirAudio();
const hitProxies = stage.characters.map((c) => c.hitProxy);

// ---------------------------------------------------------------------------
// Concert Game State
// ---------------------------------------------------------------------------
let phase = 'ready'; // 'ready' | 'playing' | 'finished'
let cues = [];
let score = 0;
let combo = 0;
let maxCombo = 0;
let perfectCount = 0;
let greatCount = 0;
let missCount = 0;
let feverActive = false;
let activeHoldCue = null;
let holdNoteTimer = 0;
let judgeTimer = 0;
let camBounce = 0;
let camShake = 0;
let lastBeatInt = -1;

// Active pointer tracking for Tap / Hold-Stretch / Swipe Wave
let activePointer = null;

// ---------------------------------------------------------------------------
// Feedback & Expression Helpers
// ---------------------------------------------------------------------------
function showJudge(text, style = 'perfect') {
  judgePop.textContent = text;
  judgePop.className = `judge-pop visible ${style}`;
  judgeTimer = 0.72;
}

function updateHUD() {
  scoreVal.textContent = score.toLocaleString();
  if (combo >= 2) {
    comboBadge.textContent = feverActive ? `★ ${combo} COMBO · FEVER!` : `${combo} COMBO`;
    comboBadge.classList.toggle('fever', feverActive);
    comboBadge.classList.add('visible');
  } else {
    comboBadge.classList.remove('visible', 'fever');
  }
}

function triggerCharacterReaction(charIdx, mode, duration = 0.65) {
  const ch = stage.characters[charIdx];
  if (!ch) return;
  ch.expr = mode;
  ch.exprTimer = duration;

  if (mode === 'sing') {
    ch.squashY = 0.68;
    ch.squashVel = 5.4;
    ch.jumpVel = 3.6;
    ch.hitWaveT = 0;
    ch.hitWaveRing.visible = true;
    ch.hitWaveRing.scale.setScalar(1);
    ch.hitWaveMat.color.setHex(ch.spec.ringHex);
    ch.hitWaveMat.opacity = 0.92;
    stage.spawnNoteBurst(ch.spec.x, 1.72 * ch.spec.scale, ch.spec.z + 0.15, 16, ch.spec.ringHex);
  } else if (mode === 'miss') {
    ch.squashY = 0.78;
    ch.squashVel = -1.2;
    // Hilarious Comedy Touch: BOTH neighbors immediately deadpan side-eye the character who missed!
    for (const other of stage.characters) {
      if (other.index === charIdx) continue;
      if (other.expr === 'idle' || other.expr === 'inhale') {
        other.expr = 'sideeye';
        other.exprTimer = 0.85;
        other.sideEyeDir = charIdx < other.index ? -1 : 1;
      }
    }
  }
}

function registerHit(quality, charIdx, customLabel = null) {
  combo++;
  if (combo > maxCombo) maxCombo = combo;
  if (quality === 'perfect') {
    perfectCount++;
    score += feverActive ? 450 : 300;
  } else {
    greatCount++;
    score += feverActive ? 270 : 180;
  }

  const nextFever = combo >= 6;
  if (nextFever && !feverActive) {
    feverActive = true;
    audio.fever = true;
    showJudge('★ FEVER TIME!', 'fever');
    stage.spawnNoteBurst(0, 1.6, 0.3, 30, 0xffe066);
  } else {
    showJudge(customLabel || (quality === 'perfect' ? 'PERFECT!' : 'GREAT!'), quality);
  }

  camBounce = Math.max(camBounce, quality === 'perfect' ? 0.16 : 0.10);
  if (charIdx >= 0) {
    triggerCharacterReaction(charIdx, 'sing', 0.62);
  }
  updateHUD();
}

function registerMiss(charIdx, label = 'OOPS!') {
  missCount++;
  combo = 0;
  feverActive = false;
  audio.fever = false;
  audio.playSourMiss();
  camShake = 0.26;
  showJudge(label, 'miss');
  if (charIdx >= 0) {
    triggerCharacterReaction(charIdx, 'miss', 0.85);
  } else {
    // Missed wave: all 3 get dizzy!
    stage.characters.forEach((c) => {
      c.expr = 'miss';
      c.exprTimer = 0.80;
      c.squashY = 0.80;
    });
  }
  updateHUD();
}

function resetConcert(autoStart = false) {
  audio.stopConcert();
  cues = buildConcertChart();
  score = 0;
  combo = 0;
  maxCombo = 0;
  perfectCount = 0;
  greatCount = 0;
  missCount = 0;
  feverActive = false;
  activeHoldCue = null;
  activePointer = null;
  lastBeatInt = -1;
  progressFill.style.width = '0%';
  endOverlay.classList.remove('visible');
  cueCallout.classList.remove('visible');
  judgePop.classList.remove('visible');
  stage.waveGroup.visible = false;

  for (const ch of stage.characters) {
    ch.expr = 'idle';
    ch.exprTimer = 0;
    ch.squashY = 1;
    ch.squashVel = 0;
    ch.jumpY = 0;
    ch.jumpVel = 0;
    ch.spinY = 0;
    ch.inhaleAmt = 0;
    ch.beltStretch = 0;
    ch.hitWaveT = 1;
    ch.approachRing.visible = false;
    ch.hitWaveRing.visible = false;
    ch.spotBeam.visible = false;
    ch.beatStar.visible = false;
    ch.stretchBeam.visible = false;
    ch.shadesGroup.visible = false;
    ch.sweatDrop.visible = false;
  }

  if (autoStart) {
    phase = 'playing';
    startBanner.classList.add('hidden');
    audio.startConcert();
  } else {
    phase = 'ready';
    startBanner.classList.remove('hidden');
  }
  updateHUD();
}

function finishConcert() {
  if (phase === 'finished') return;
  phase = 'finished';
  audio.stopConcert();
  audio.playFinaleFanfare();
  stage.waveGroup.visible = false;
  cueCallout.classList.remove('visible');

  // Celebratory confetti burst & happy faces!
  stage.characters.forEach((c) => {
    c.expr = 'sing';
    c.exprTimer = 5.0;
    c.jumpVel = 4.2;
    stage.spawnNoteBurst(c.spec.x, 1.5, 0.3, 24, c.spec.ringHex);
  });

  const total = Math.max(1, perfectCount + greatCount + missCount);
  const groovePct = Math.round(((perfectCount + greatCount * 0.72) / total) * 100);
  let rank = 'B';
  let headline = 'Crowd Pleaser!';
  if (groovePct >= 92 && missCount <= 1) {
    rank = 'S+';
    headline = 'Standing Ovation!';
  } else if (groovePct >= 82) {
    rank = 'S';
    headline = 'Funk Superstars!';
  } else if (groovePct >= 66) {
    rank = 'A';
    headline = 'Groovy Encore!';
  }

  endRank.textContent = rank;
  endHeadline.textContent = headline;
  statScore.textContent = score.toLocaleString();
  statPerfect.textContent = String(perfectCount);
  statCombo.textContent = `${maxCombo}×`;
  statGroove.textContent = `${groovePct}%`;
  endOverlay.classList.add('visible');
}

// ---------------------------------------------------------------------------
// Input Raycast + Generous 3-Zone Mobile Thumb Mapping
// ---------------------------------------------------------------------------
const raycaster = new THREE.Raycaster();
const ndc = new THREE.Vector2();

function pickCharacter(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  ndc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
  ndc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(ndc, camera);
  const hits = raycaster.intersectObjects(hitProxies, false);
  if (hits.length > 0) {
    return hits[0].object.userData.charIdx;
  }
  const relX = (clientX - rect.left) / Math.max(1, rect.width);
  if (relX < 0.34) return 0;
  if (relX > 0.66) return 2;
  return 1;
}

function handleTapOrHoldStart(charIdx) {
  if (phase === 'ready') {
    // First boop unlocks Web Audio & launches the 116 BPM concert instantaneously!
    audio.ensureContext();
    phase = 'playing';
    startBanner.classList.add('hidden');
    audio.startConcert();
    audio.playCharacterBoop(charIdx, true);
    triggerCharacterReaction(charIdx, 'sing', 0.55);
    showJudge("LET'S GROOVE!", 'fever');
    return;
  }
  if (phase !== 'playing') return;

  const beat = audio.getCurrentBeat();

  // 1. Check matching pending HOLD or TAP cue for this character!
  let bestCue = null;
  let bestDelta = Infinity;
  for (const cue of cues) {
    if (cue.state !== 'pending') continue;
    if (cue.type !== 'tap' && cue.type !== 'hold') continue;
    if (cue.charIdx !== charIdx) continue;
    const d = Math.abs(beat - cue.beat);
    if (d <= 0.52 && d < bestDelta) {
      bestDelta = d;
      bestCue = cue;
    }
  }

  if (bestCue) {
    if (bestCue.type === 'tap') {
      bestCue.state = 'hit';
      const quality = bestDelta <= 0.24 ? 'perfect' : 'great';
      audio.playCharacterBoop(charIdx, quality === 'perfect');
      registerHit(quality, charIdx);
    } else if (bestCue.type === 'hold') {
      bestCue.state = 'holding';
      activeHoldCue = bestCue;
      holdNoteTimer = 0;
      const ch = stage.characters[charIdx];
      ch.expr = 'belt';
      ch.exprTimer = 99;
      audio.startHoldVoice(charIdx);
      showJudge('STRETCH!!', 'fever');
    }
    return;
  }

  // 2. Did the player boop the WRONG character right on another character's active beat?
  const urgentOther = cues.find(
    (c) => c.state === 'pending' && (c.type === 'tap' || c.type === 'hold') && c.charIdx !== charIdx && Math.abs(beat - c.beat) <= 0.25
  );
  if (urgentOther) {
    // Give playful squeak & miss on the mistapped character without eating the real cue yet
    registerMiss(charIdx, 'WRONG VOICE!');
    return;
  }

  // 3. Playful Free-Jam Boop between cues! (Characters always respond joyfully when you poke them!)
  audio.playCharacterBoop(charIdx, false);
  const ch = stage.characters[charIdx];
  ch.squashY = 0.78;
  ch.squashVel = 3.8;
  ch.expr = 'sing';
  ch.exprTimer = 0.28;
  stage.spawnNoteBurst(ch.spec.x, 1.25 * ch.spec.scale, ch.spec.z + 0.2, 6, ch.spec.ringHex);
}

function tryTriggerWaveSwipe() {
  if (phase !== 'playing') return false;
  const beat = audio.getCurrentBeat();
  const waveCue = cues.find((c) => c.state === 'pending' && c.type === 'wave' && Math.abs(beat - c.beat) <= 0.85);
  if (!waveCue) return false;

  waveCue.state = 'hit';
  audio.playChorusWave();
  const quality = Math.abs(beat - waveCue.beat) <= 0.36 ? 'perfect' : 'great';
  registerHit(quality, -1, '✦ CHORUS WAVE!');

  // Rolling Left -> Center -> Right joyful jump & mid-air 360 spin!
  stage.characters.forEach((ch, idx) => {
    setTimeout(() => {
      if (phase !== 'playing') return;
      ch.expr = 'sing';
      ch.exprTimer = 0.78;
      ch.jumpVel = 4.6;
      ch.spinY = Math.PI * 2;
      ch.squashY = 0.72;
      ch.squashVel = 5.5;
      stage.spawnNoteBurst(ch.spec.x, 1.5, ch.spec.z + 0.2, 14, ch.spec.ringHex);
    }, idx * 75);
  });
  return true;
}

function releaseActiveHold(forcedComplete = false) {
  if (!activeHoldCue) return;
  const cue = activeHoldCue;
  activeHoldCue = null;

  const beat = audio.getCurrentBeat();
  const endBeat = cue.beat + cue.dur;
  const delta = Math.abs(beat - endBeat);
  const ch = stage.characters[cue.charIdx];
  ch.beltStretch = 0;

  if (forcedComplete || delta <= 0.56 || beat >= endBeat - 0.55) {
    cue.state = 'hit';
    audio.stopHoldVoice(true);
    const quality = forcedComplete || delta <= 0.28 ? 'perfect' : 'great';
    registerHit(quality, cue.charIdx, quality === 'perfect' ? '✦ BELT PERFECT!' : '✦ NICE BELT!');
    ch.spinY = Math.PI * 2;
  } else {
    cue.state = 'missed';
    audio.stopHoldVoice(false);
    registerMiss(cue.charIdx, 'TOO SHORT!');
  }
}

// Unified Pointer Events
canvas.addEventListener('pointerdown', (e) => {
  if (phase === 'finished') return;
  const charIdx = pickCharacter(e.clientX, e.clientY);
  activePointer = {
    id: e.pointerId,
    startX: e.clientX,
    startY: e.clientY,
    charIdx,
    swiped: false,
  };
  handleTapOrHoldStart(charIdx);
});

canvas.addEventListener('pointermove', (e) => {
  if (!activePointer || e.pointerId !== activePointer.id) return;
  if (!activePointer.swiped && Math.abs(e.clientX - activePointer.startX) >= 64) {
    if (tryTriggerWaveSwipe()) {
      activePointer.swiped = true;
    }
  }
});

function handlePointerEnd(e) {
  if (!activePointer || e.pointerId !== activePointer.id) return;
  activePointer = null;
  if (activeHoldCue) {
    releaseActiveHold(false);
  }
}

canvas.addEventListener('pointerup', handlePointerEnd);
canvas.addEventListener('pointercancel', handlePointerEnd);

// Keyboard accessibility (A / S / D or 1 / 2 / 3 + Space for Wave!)
window.addEventListener('keydown', (e) => {
  if (e.repeat || phase === 'finished') return;
  if (e.key === '1' || e.key === 'a' || e.key === 'A') handleTapOrHoldStart(0);
  else if (e.key === '2' || e.key === 's' || e.key === 'S') handleTapOrHoldStart(1);
  else if (e.key === '3' || e.key === 'd' || e.key === 'D') handleTapOrHoldStart(2);
  else if (e.key === ' ') tryTriggerWaveSwipe();
});
window.addEventListener('keyup', (e) => {
  if (activeHoldCue && ['1', '2', '3', 'a', 's', 'd', 'A', 'S', 'D'].includes(e.key)) {
    releaseActiveHold(false);
  }
});

// UI Buttons
btnSound.addEventListener('click', () => {
  const muted = audio.toggleMute();
  btnSound.classList.toggle('muted', muted);
  btnSound.setAttribute('aria-label', muted ? 'Unmute Music' : 'Mute Music');
});

btnRestart.addEventListener('click', () => {
  audio.ensureContext();
  resetConcert(true);
});

btnEncore.addEventListener('click', () => {
  audio.ensureContext();
  resetConcert(true);
});

// ---------------------------------------------------------------------------
// Expressive 3D Character Face & Squash-Stretch Animator!
// ---------------------------------------------------------------------------
function updateCharacterVisuals(ch, dt, nowSec, beatFrac) {
  const s = ch.spec.scale;

  // Tick expression timer
  if (ch.exprTimer > 0 && ch.expr !== 'belt') {
    ch.exprTimer -= dt;
    if (ch.exprTimer <= 0) {
      ch.expr = 'idle';
      ch.sideEyeDir = 0;
    }
  }

  // Natural blinking when idle
  ch.blinkTimer -= dt;
  if (ch.blinkTimer <= 0) {
    ch.blinking = 0.14;
    ch.blinkTimer = 2.0 + Math.random() * 2.8;
  }
  if (ch.blinking > 0) ch.blinking = Math.max(0, ch.blinking - dt);

  // Spring squash-and-stretch physics + vertical jump!
  const targetY = ch.expr === 'belt' ? 1 + ch.beltStretch * 0.78 : ch.inhaleAmt > 0 ? 1 + ch.inhaleAmt * 0.08 : 1.0;
  const springForce = (targetY - ch.squashY) * 68;
  ch.squashVel = (ch.squashVel + springForce * dt) * Math.pow(0.06, dt);
  ch.squashY = Math.max(0.58, Math.min(1.95, ch.squashY + ch.squashVel * dt));

  if (ch.jumpY > 0 || ch.jumpVel !== 0) {
    ch.jumpVel -= 18.0 * dt;
    ch.jumpY += ch.jumpVel * dt;
    if (ch.jumpY <= 0) {
      ch.jumpY = 0;
      ch.jumpVel = 0;
      ch.squashY = 0.84;
    }
  }

  if (ch.spinY > 0) {
    const step = Math.min(ch.spinY, dt * 13.5);
    ch.spinY -= step;
    ch.bodyPivot.rotation.y = ch.spinY;
  } else {
    ch.bodyPivot.rotation.y = Math.sin(nowSec * 3.1 + ch.index * 1.4) * (feverActive ? 0.14 : 0.06);
  }

  // Beat-synced musical head-nod & groove bounce!
  const beatBounce = phase === 'playing' ? Math.pow(1 - beatFrac, 3) * (feverActive ? 0.095 : 0.055) : Math.sin(nowSec * 3.8 + ch.index) * 0.025;
  const finalSY = ch.squashY + beatBounce;
  const inflateXZ = 1 + ch.inhaleAmt * 0.22;
  const finalSXZ = Math.sqrt(1 / Math.max(0.55, finalSY)) * inflateXZ;

  ch.bodyPivot.scale.set(finalSXZ, finalSY, finalSXZ);
  ch.bodyPivot.position.y = ch.jumpY;

  // Grounding contact shadow dynamically softens as singer leaps!
  const jumpFade = Math.max(0.35, 1 - ch.jumpY * 0.45);
  ch.shadowDisc.scale.setScalar(jumpFade * finalSXZ);
  ch.shadowDisc.material.opacity = 0.36 * jumpFade;

  // Expanding floor shockwave ring on hit!
  if (ch.hitWaveT < 1) {
    ch.hitWaveT = Math.min(1, ch.hitWaveT + dt * 3.0);
    ch.hitWaveRing.scale.setScalar(1 + ch.hitWaveT * 1.45);
    ch.hitWaveMat.opacity = (1 - ch.hitWaveT) * 0.85;
    if (ch.hitWaveT >= 1) ch.hitWaveRing.visible = false;
  }

  // Flipper arms dance & shoot straight up on sing / belt!
  const armBase = Math.sin(nowSec * 6.5 + ch.index * 1.6) * 0.22;
  const armRaise = ch.expr === 'sing' || ch.expr === 'belt' ? 1.35 : ch.inhaleAmt * 0.45;
  ch.leftArmPivot.rotation.z = -(armRaise + armBase);
  ch.rightArmPivot.rotation.z = armRaise + armBase;

  // Fever 3D Gold Star-Shades!
  ch.shadesGroup.visible = feverActive && ch.expr !== 'miss';

  // Comic 3D Sweat-Drop on Miss!
  ch.sweatDrop.visible = ch.expr === 'miss';
  if (ch.sweatDrop.visible) {
    ch.sweatDrop.position.y = (ch.index === 2 ? 1.24 : 1.02) * s + Math.sin(nowSec * 22) * 0.04;
  }

  // --- FACIAL EXPRESSION MORPHING (Eyes, Eyelids, Brows, Cheeks, Mouth!) ---
  const showHappy = ch.expr === 'sing';
  const showDizzy = ch.expr === 'miss';
  const showNormal = !showHappy && !showDizzy;

  for (let i = 0; i < 2; i++) {
    const side = i === 0 ? -1 : 1;
    ch.eyes[i].eyeGroup.visible = showNormal;
    ch.happyEyes[i].visible = showHappy;
    ch.dizzyEyes[i].visible = showDizzy;

    // Eye scale bulge on inhale / belt!
    const eyeScale = ch.expr === 'belt' ? 1.18 : 1 + ch.inhaleAmt * 0.22;
    ch.eyes[i].eyeGroup.scale.setScalar(eyeScale);

    // Pupil look direction (Center or hilarious Side-Eye!)
    const targetLookY = ch.expr === 'sideeye' ? ch.sideEyeDir * 0.56 : 0;
    const targetLookX = ch.expr === 'belt' ? -0.22 : 0;
    ch.eyes[i].pupilPivot.rotation.y += (targetLookY - ch.eyes[i].pupilPivot.rotation.y) * Math.min(1, dt * 16);
    ch.eyes[i].pupilPivot.rotation.x += (targetLookX - ch.eyes[i].pupilPivot.rotation.x) * Math.min(1, dt * 14);

    // Upper Eyelid position (Active inhale ALWAYS overrides side-eye with wide excited eyes!)
    let lidRot = -1.28;
    if (ch.inhaleAmt > 0.08) lidRot = -1.48;
    else if (ch.blinking > 0) lidRot = 0.05;
    else if (ch.expr === 'sideeye') lidRot = -0.32;
    ch.eyelids[i].rotation.x += (lidRot - ch.eyelids[i].rotation.x) * Math.min(1, dt * 22);

    // Eyebrow height & expressive tilt!
    const baseBrowY = (ch.index === 2 ? 1.32 : 1.10) * s;
    let browOffY = 0;
    let browTilt = 0;
    if (ch.expr === 'sing') {
      browOffY = 0.06 * s;
      browTilt = side * -0.22;
    } else if (ch.expr === 'belt') {
      browOffY = 0.08 * s + Math.sin(nowSec * 36) * 0.015;
      browTilt = side * 0.26;
    } else if (ch.expr === 'miss') {
      browOffY = -0.05 * s;
      browTilt = side * 0.42;
    } else if (ch.expr === 'sideeye') {
      browOffY = i === 0 ? -0.03 * s : 0.04 * s;
      browTilt = i === 0 ? 0.05 : -0.18;
    } else if (ch.inhaleAmt > 0.05) {
      browOffY = ch.inhaleAmt * 0.065 * s;
      browTilt = side * -0.16 * ch.inhaleAmt;
    }
    ch.brows[i].position.y = baseBrowY + browOffY;
    ch.brows[i].rotation.z = Math.PI / 2 + browTilt;

    // Inflatable Rosy Cheeks (Puff HUGE on inhale & belt!)
    const cheekBoost = 1 + ch.inhaleAmt * 0.85 + (ch.expr === 'belt' ? 0.65 : ch.expr === 'sing' ? 0.32 : 0);
    ch.cheeks[i].scale.set(1.15 * cheekBoost, 0.78 * cheekBoost, 0.55 * cheekBoost);
  }

  // Proud 3D Articulated Mouth Switching (Cute Idle Grin / Sour Frown / Huge Open Singing & Inhale Mouth!)
  const useOpenMouth = ch.expr === 'sing' || ch.expr === 'belt' || ch.inhaleAmt > 0.12;
  const useFrown = !useOpenMouth && (ch.expr === 'miss' || ch.expr === 'sideeye');
  ch.smileArc.visible = !useOpenMouth && !useFrown;
  ch.frownArc.visible = useFrown;
  ch.mouthGroup.visible = useOpenMouth;

  if (useOpenMouth) {
    let mx = 0.62;
    let my = 0.68;
    if (ch.expr === 'sing') {
      mx = 1.42;
      my = 1.48;
    } else if (ch.expr === 'belt') {
      mx = 1.28 + Math.sin(nowSec * 38) * 0.10;
      my = 1.68 + Math.cos(nowSec * 38) * 0.12;
    }
    ch.mouthGroup.scale.x += (mx - ch.mouthGroup.scale.x) * Math.min(1, dt * 22);
    ch.mouthGroup.scale.y += (my - ch.mouthGroup.scale.y) * Math.min(1, dt * 22);
    ch.teeth.visible = ch.expr === 'sing' || ch.expr === 'belt';
    ch.tongue.visible = ch.expr === 'sing' || ch.expr === 'belt';
  }
}

// ---------------------------------------------------------------------------
// Cue Visualizer & Beat Loop
// ---------------------------------------------------------------------------
let lastTime = performance.now();

function animate(nowMs) {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, (nowMs - lastTime) / 1000);
  lastTime = nowMs;
  const nowSec = nowMs * 0.001;

  let beat = 0;
  let beatFrac = 0;

  if (phase === 'playing') {
    audio.tickScheduler();
    beat = audio.getCurrentBeat();
    beatFrac = Math.max(0, beat - Math.floor(beat));
    const beatInt = Math.floor(beat);
    if (beatInt !== lastBeatInt) {
      lastBeatInt = beatInt;
    }

    progressFill.style.width = `${Math.min(100, (beat / TOTAL_BEATS) * 100)}%`;

    // Clear per-frame cue visual states before scanning upcoming cues
    for (const ch of stage.characters) {
      ch.inhaleAmt = 0;
      ch.approachRing.visible = false;
      ch.spotBeam.visible = false;
      ch.beatStar.visible = false;
      ch.stretchBeam.visible = false;
      ch.targetRingMat.opacity = 0.36;
    }
    laneHints.forEach((el) => {
      el.classList.remove('active', 'hold');
      el.querySelector('.cue-tag').textContent = '';
    });
    stage.waveGroup.visible = false;
    let showWaveBanner = false;

    // Update active HOLD cue
    if (activeHoldCue) {
      const ch = stage.characters[activeHoldCue.charIdx];
      const progress = Math.min(1, Math.max(0, (beat - activeHoldCue.beat) / activeHoldCue.dur));
      ch.beltStretch = progress;
      ch.stretchBeam.visible = true;
      ch.stretchBeamMat.opacity = 0.42 + Math.sin(nowSec * 18) * 0.12;
      ch.stretchBeam.scale.set(1, 0.7 + progress * 0.9, 1);

      holdNoteTimer -= dt;
      if (holdNoteTimer <= 0) {
        holdNoteTimer = 0.14;
        stage.spawnNoteBurst(ch.spec.x, 1.85, ch.spec.z + 0.25, 4, 0xffe478);
      }

      if (beat >= activeHoldCue.beat + activeHoldCue.dur + 0.15) {
        releaseActiveHold(true);
      }
    }

    // Scan all pending cues for visual anticipation & missed detection!
    for (const cue of cues) {
      if (cue.state !== 'pending') continue;
      const beatsUntil = cue.beat - beat;

      // Missed cue?
      if (beatsUntil < -0.52) {
        cue.state = 'missed';
        registerMiss(cue.charIdx, cue.type === 'wave' ? 'MISSED WAVE!' : 'OOPS!');
        continue;
      }

      // Upcoming anticipation window (1.8 beats ahead!)
      if (beatsUntil <= 1.85 && beatsUntil >= -0.50) {
        const p = Math.min(1, Math.max(0, 1 - beatsUntil / 1.85)); // 0 -> 1 right on the beat!

        if (cue.type === 'tap' || cue.type === 'hold') {
          const ch = stage.characters[cue.charIdx];
          ch.inhaleAmt = Math.max(ch.inhaleAmt, p);
          ch.targetRingMat.opacity = 0.95;

          // Tight shrinking floor timing ring (max 1.52x so it NEVER overlaps adjacent singers!)
          const ringScale = Math.max(0.92, 1 + Math.max(0, beatsUntil) * 0.34);
          ch.approachRing.visible = true;
          ch.approachRing.scale.setScalar(ringScale);
          ch.approachRingMat.opacity = 0.32 + p * 0.68;
          ch.approachRingMat.color.setHex(cue.type === 'hold' ? 0xffd24a : 0xfff3a8);

          // Soft vertical theatre spotlight cone + gleaming spinning 3D Golden Beat Star above head!
          ch.spotBeam.visible = true;
          ch.spotBeamMat.opacity = 0.08 + p * 0.22;

          ch.beatStar.visible = true;
          const starScale = 0.65 + p * 0.65;
          ch.beatStar.scale.setScalar(starScale);
          ch.beatStar.position.y = (1.82 + (1 - p) * 0.35) * ch.spec.scale;
          ch.beatStar.rotation.y = nowSec * 5.2;

          if (cue.type === 'hold') {
            ch.stretchBeam.visible = true;
            ch.stretchBeamMat.opacity = 0.18 + p * 0.34;
          }

          const laneEl = laneHints[cue.charIdx];
          laneEl.classList.add('active');
          if (cue.type === 'hold') laneEl.classList.add('hold');
          laneEl.querySelector('.cue-tag').textContent = cue.type === 'hold' ? 'HOLD!' : 'BOOP!';
        } else if (cue.type === 'wave') {
          showWaveBanner = true;
          stage.waveGroup.visible = true;
          stage.waveMat.opacity = 0.35 + p * 0.65;
          const orbPt = stage.waveCurve.getPoint(Math.min(1, p));
          stage.waveOrb.position.copy(orbPt);
          stage.waveOrb.rotation.y = nowSec * 8;
          // All 3 inhale excitedly for the upcoming wave!
          stage.characters.forEach((c) => {
            c.inhaleAmt = Math.max(c.inhaleAmt, p * 0.8);
          });
        }
      }
    }

    if (showWaveBanner) {
      cueCallout.textContent = '✦ SWIPE ACROSS ALL 3 →';
      cueCallout.classList.add('visible');
    } else if (activeHoldCue) {
      cueCallout.textContent = '✦ HOLD & STRETCH... RELEASE AT PEAK!';
      cueCallout.classList.add('visible');
    } else {
      cueCallout.classList.remove('visible');
    }

    if (beat >= TOTAL_BEATS + 1.5) {
      finishConcert();
    }
  }

  // Update all 3 hyper-expressive 3D characters!
  for (const ch of stage.characters) {
    updateCharacterVisuals(ch, dt, nowSec, beatFrac);
  }

  // Animate Stage Footlights, Overhead Edison Fairy Bulbs & Background Bokeh in Sync with Beat!
  const beatIdx = Math.floor(Math.max(0, beat));
  for (const fl of stage.footlights) {
    const lit = phase === 'playing' ? (fl.idx + beatIdx) % 2 === 0 : true;
    fl.bulbMat.emissiveIntensity = feverActive ? (lit ? 2.1 : 0.9) : lit ? 1.35 : 0.45;
  }
  for (const fb of stage.festoonBulbs) {
    const lit = phase === 'playing' ? (fb.idx + beatIdx) % 2 === 0 : true;
    fb.mat.emissiveIntensity = feverActive ? 2.2 : lit ? 1.65 : 0.75;
    fb.halo.material.opacity = feverActive ? 0.68 : lit ? 0.46 : 0.22;
  }
  for (const orb of stage.bokehOrbs) {
    orb.sp.position.y = orb.baseY + Math.sin(nowSec * 1.4 + orb.phase) * 0.18;
    orb.mat.opacity = (feverActive ? 0.52 : 0.24) + (1 - beatFrac) * 0.12;
  }
  stage.feverLight.intensity = (feverActive ? 2.4 : 1.0) + (1 - beatFrac) * 0.45;
  stage.feverLight.color.setHex(feverActive ? 0xffd24a : 0xffbd7a);

  // Update 3D Musical Note Particles
  stage.updateNotes(dt);

  // Camera Musical Bounce + Miss Shake
  if (camBounce > 0.004) camBounce *= Math.pow(0.002, dt);
  if (camShake > 0.004) camShake *= Math.pow(0.003, dt);
  camera.position.set(
    baseCamPos.x + (Math.random() - 0.5) * camShake * 0.35,
    baseCamPos.y - camBounce * 0.24 + (Math.random() - 0.5) * camShake * 0.20,
    baseCamPos.z - camBounce * 0.45
  );
  camera.lookAt(camTarget);

  // Fade judgment badge
  if (judgeTimer > 0) {
    judgeTimer -= dt;
    if (judgeTimer <= 0) judgePop.classList.remove('visible');
  }

  renderer.render(scene, camera);
}

resetConcert(false);
requestAnimationFrame(animate);
