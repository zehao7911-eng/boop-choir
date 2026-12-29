// Infectious 116 BPM Funk-Jazz / Brass-Pop Interactive Web Audio Engine!
// Sample-accurate AudioContext.currentTime scheduler + Expressive Choir Voices (Bass Tuba, Coral Diva, Frog Snap, Vibrato Stretch Belt & 3-Part Wave Glissando!)

export const BPM = 116;
export const BEAT_SEC = 60 / BPM; // ~0.51724s per quarter beat
export const TOTAL_BEATS = 96; // 24 bars (~50s tight, joyous, unforgettable concert!)

function midiToFreq(m) {
  return 440 * Math.pow(2, (m - 69) / 12);
}

// Uplifting Sunny Funk-Pop Progression in F Major (4-bar loop: Fmaj7 -> G9 -> Em7 -> Am7 / C9)
const BAR_CHORDS = [
  { root: 41, bass: [41, 41, 48, 45], pad: [65, 69, 72, 76], diva: 72, snap: 77 }, // Fmaj7
  { root: 43, bass: [43, 43, 50, 47], pad: [67, 71, 74, 77], diva: 74, snap: 79 }, // G9
  { root: 40, bass: [40, 43, 47, 50], pad: [64, 67, 71, 74], diva: 76, snap: 81 }, // Em7
  { root: 45, bass: [45, 48, 52, 48], pad: [69, 72, 76, 79], diva: 79, snap: 84 }, // Am7 -> turnaround!
];

// ---------------------------------------------------------------------------
// Handcrafted Musical Chart Across 96 Beats (4 Escalating Concert Acts!)
// Types:
//   'tap'   : Boop a specific character (0=Bass Left, 1=Diva Center, 2=Snap Right) on `beat`
//   'hold'  : Hold & Stretch character on `beat` for `dur` beats, release on `beat + dur`!
//   'wave'  : Swipe across all 3 characters on `beat` for a 3-part Brass Harmony Rip!
// ---------------------------------------------------------------------------
export function buildConcertChart() {
  const cues = [];
  let id = 1;
  const addTap = (beat, charIdx) => cues.push({ id: id++, type: 'tap', beat, charIdx, dur: 0, state: 'pending' });
  const addHold = (beat, charIdx, dur) => cues.push({ id: id++, type: 'hold', beat, charIdx, dur, state: 'pending' });
  const addWave = (beat) => cues.push({ id: id++, type: 'wave', beat, charIdx: -1, dur: 0, state: 'pending' });

  // Act 1 (Bars 2-6, Beats 4..23): Joyful Groove Intro — Meet Bass, Diva & Snap!
  addTap(5, 0);
  addTap(7, 1);
  addTap(9, 2);
  addTap(11, 1);

  addTap(13, 0);
  addTap(14.5, 2);
  addTap(16, 1);
  addTap(18, 0);
  addTap(19, 1);
  addTap(20, 2);

  // Act 2 (Bars 7-12, Beats 24..47): Syncopated Funk + First Stretch Belts!
  addHold(23, 1, 2.0); // Stretch Diva 23 -> 25!
  addTap(27, 0);
  addTap(28, 2);
  addTap(29.5, 1);
  addTap(31, 0);

  addHold(33, 0, 2.0); // Deep Funky Bass Stretch 33 -> 35!
  addTap(37, 2);
  addTap(38, 1);
  addTap(39, 2);
  addTap(40.5, 0);
  addTap(42, 1);

  // Act 3 (Bars 13-18, Beats 48..71): Chorus Wave & High-Energy Brass Funk!
  addWave(45); // First Rolling 3-Part Harmony Wave!!
  addTap(48, 0);
  addTap(49, 1);
  addTap(50, 2);
  addTap(51.5, 1);

  addHold(53, 2, 2.0); // Mint Frog Funky Stretch!
  addWave(57);
  addTap(60, 0);
  addTap(61, 2);
  addTap(62, 1);
  addTap(63, 0);
  addTap(64, 2);
  addHold(66, 1, 2.0);

  // Act 4 (Bars 19-23, Beats 72..91): GRAND ENCORE CLIMAX!!
  addWave(70);
  addTap(73, 0);
  addTap(74, 1);
  addTap(75, 2);
  addTap(76, 1);
  addTap(77, 0);
  addTap(78, 2);
  addWave(80);
  addTap(83, 0);
  addTap(84, 1);
  addTap(85, 2);
  addHold(87, 1, 3.0); // Grand Finale 3-Beat Diva Sky-Stretch (87 -> 90)!
  addWave(92);         // Final Standing-Ovation Trio Wave!!

  return cues;
}

export class FunkChoirAudio {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.noiseBuf = null;
    this.muted = false;
    this.playing = false;
    this.songStartTime = 0;
    this.nextStepIndex = 0; // 16th-note index (4 steps per beat!)
    this.fever = false;
    this.activeHoldNode = null;
  }

  ensureContext() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.88;

      const comp = this.ctx.createDynamicsCompressor();
      comp.threshold.value = -11;
      comp.knee.value = 14;
      comp.ratio.value = 3.5;

      comp.connect(this.master);
      this.master.connect(this.ctx.destination);

      const len = Math.floor(this.ctx.sampleRate * 1.0);
      this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(this.muted ? 0 : 0.88, this.ctx.currentTime, 0.02);
    }
    return this.muted;
  }

  vibrate(pattern) {
    try {
      if (navigator.vibrate) navigator.vibrate(pattern);
    } catch {}
  }

  startConcert() {
    this.ensureContext();
    this.stopHoldVoice();
    this.songStartTime = this.ctx.currentTime + 0.08;
    this.nextStepIndex = 0;
    this.playing = true;
    this.fever = false;
  }

  stopConcert() {
    this.playing = false;
    this.stopHoldVoice();
  }

  getCurrentBeat() {
    if (!this.playing || !this.ctx) return 0;
    return (this.ctx.currentTime - this.songStartTime) / BEAT_SEC;
  }

  // Lookahead 16th-Note Funk-Jazz Backing Track Scheduler (Called Every Animation Frame!)
  tickScheduler() {
    if (!this.playing || !this.ctx) return;
    const stepDur = BEAT_SEC * 0.25;
    const scheduleAhead = 0.14;
    const maxSteps = TOTAL_BEATS * 4;

    while (this.nextStepIndex < maxSteps) {
      const stepTime = this.songStartTime + this.nextStepIndex * stepDur;
      if (stepTime > this.ctx.currentTime + scheduleAhead) break;
      this.scheduleStep(this.nextStepIndex, stepTime);
      this.nextStepIndex++;
    }
  }

  scheduleStep(step, t) {
    const stepInBar = step % 16;
    const barIdx = Math.floor(step / 16);
    const chord = BAR_CHORDS[barIdx % BAR_CHORDS.length];
    const inIntro = barIdx === 0;

    // 1. Punchy Funk Kick Drum (beats 1, 3, & syncopated ghost on step 10/14!)
    if (stepInBar === 0 || stepInBar === 8 || (!inIntro && stepInBar === 10) || (barIdx >= 4 && stepInBar === 14 && barIdx % 2 === 1)) {
      this.playKick(t, stepInBar === 0 || stepInBar === 8 ? 0.56 : 0.34);
    }

    // 2. Crisp Funk Snare + Handclap on 2 & 4 (steps 4, 12)!
    if (!inIntro && (stepInBar === 4 || stepInBar === 12)) {
      this.playSnare(t, 0.34);
    }

    // 3. Swinging 16th Hi-Hat Groove (every 2 steps + lively fever 16ths!)
    if (stepInBar % 2 === 0 || (this.fever && (stepInBar === 3 || stepInBar === 11))) {
      const open = stepInBar === 14;
      this.playHiHat(t, open ? 0.16 : stepInBar % 4 === 2 ? 0.14 : 0.08, open);
    }

    // 4. Bouncy Funky Slap-Bassline!
    const bassSteps = [0, 3, 6, 8, 11, 14];
    const bIdx = bassSteps.indexOf(stepInBar);
    if (bIdx !== -1 && (!inIntro || stepInBar < 8)) {
      const note = chord.bass[bIdx % chord.bass.length] + (bIdx === 4 ? 12 : 0);
      this.playFunkBass(t, midiToFreq(note), stepInBar === 0 ? 0.24 : 0.18);
    }

    // 5. Warm Rhodes Electric Piano Off-Beat Stabs (Chords!)
    if (!inIntro && (stepInBar === 2 || stepInBar === 6 || stepInBar === 10 || (this.fever && stepInBar === 14))) {
      this.playRhodesStab(t, chord.pad, stepInBar === 2 ? 0.16 : 0.11);
    }

    // 6. Extra Fever Shimmer Brass Bell on Beat 1 of each bar during Fever!
    if (this.fever && stepInBar === 0) {
      this.playBrassHit(t, midiToFreq(chord.snap), 0.12, 0.24);
    }
  }

  // --- Drum & Backing Synth Primitives ---
  playKick(t, vol) {
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(145, t);
    o.frequency.exponentialRampToValueAtTime(44, t + 0.11);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.005);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
    o.connect(g);
    g.connect(this.master);
    o.start(t);
    o.stop(t + 0.20);
  }

  playSnare(t, vol) {
    if (this.noiseBuf) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuf;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 1850;
      bp.Q.value = 1.1;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(vol, t + 0.004);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.13);
      src.connect(bp);
      bp.connect(g);
      g.connect(this.master);
      src.start(t);
      src.stop(t + 0.15);
    }
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = 'triangle';
    o.frequency.setValueAtTime(210, t);
    o.frequency.exponentialRampToValueAtTime(125, t + 0.06);
    g.gain.setValueAtTime(vol * 0.45, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
    o.connect(g);
    g.connect(this.master);
    o.start(t);
    o.stop(t + 0.09);
  }

  playHiHat(t, vol, open = false) {
    if (!this.noiseBuf) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 7200;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.003);
    g.gain.exponentialRampToValueAtTime(0.001, t + (open ? 0.14 : 0.042));
    src.connect(hp);
    hp.connect(g);
    g.connect(this.master);
    src.start(t);
    src.stop(t + (open ? 0.16 : 0.05));
  }

  playFunkBass(t, freq, vol) {
    const o = this.ctx.createOscillator();
    const flt = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(freq, t);
    flt.type = 'lowpass';
    flt.frequency.setValueAtTime(1250, t);
    flt.frequency.exponentialRampToValueAtTime(280, t + 0.16);
    flt.Q.value = 3.2;
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
    o.connect(flt);
    flt.connect(g);
    g.connect(this.master);
    o.start(t);
    o.stop(t + 0.24);
  }

  playRhodesStab(t, midiNotes, vol) {
    for (const m of midiNotes) {
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(midiToFreq(m), t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(vol * 0.28, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0008, t + 0.19);
      o.connect(g);
      g.connect(this.master);
      o.start(t);
      o.stop(t + 0.21);
    }
  }

  playBrassHit(t, freq, vol, dur = 0.22) {
    const o = this.ctx.createOscillator();
    const flt = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(freq, t);
    flt.type = 'lowpass';
    flt.frequency.setValueAtTime(2600, t);
    flt.frequency.exponentialRampToValueAtTime(900, t + dur);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(flt);
    flt.connect(g);
    g.connect(this.master);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  // --- Interactive Player Character Voices (Harmonized to Current Bar's Chord!) ---
  getCurrentChord() {
    const beat = Math.max(0, this.getCurrentBeat());
    const barIdx = Math.floor(beat / 4);
    return BAR_CHORDS[barIdx % BAR_CHORDS.length];
  }

  playCharacterBoop(charIdx, isPerfect = true) {
    this.ensureContext();
    this.vibrate(isPerfect ? 14 : 8);
    const t = this.ctx.currentTime;
    const chord = this.getCurrentChord();

    if (charIdx === 0) {
      // BASS HIPPO-TUBA: Fat bouncy "BWOMP-PA!" brass-tuba pop!
      const f = midiToFreq(chord.root + 12);
      const o = this.ctx.createOscillator();
      const flt = this.ctx.createBiquadFilter();
      const g = this.ctx.createGain();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(f * 0.85, t);
      o.frequency.exponentialRampToValueAtTime(f, t + 0.045);
      flt.type = 'lowpass';
      flt.frequency.setValueAtTime(1600, t);
      flt.frequency.exponentialRampToValueAtTime(420, t + 0.24);
      flt.Q.value = 3.5;
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.36, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
      o.connect(flt);
      flt.connect(g);
      g.connect(this.master);
      o.start(t);
      o.stop(t + 0.30);
    } else if (charIdx === 1) {
      // CORAL DIVA PUFF: Soulful bright "YAH-HA!" formant vocal-brass chord!
      const baseM = chord.diva;
      [baseM, baseM + 4, baseM + 7].forEach((m, idx) => {
        const o = this.ctx.createOscillator();
        const flt = this.ctx.createBiquadFilter();
        const g = this.ctx.createGain();
        o.type = idx === 0 ? 'sawtooth' : 'triangle';
        const f = midiToFreq(m);
        o.frequency.setValueAtTime(f * 0.94, t);
        o.frequency.exponentialRampToValueAtTime(f, t + 0.035);
        flt.type = 'bandpass';
        flt.frequency.setValueAtTime(1150, t);
        flt.frequency.exponentialRampToValueAtTime(2100, t + 0.10);
        flt.Q.value = 1.6;
        g.gain.setValueAtTime(0.001, t);
        g.gain.linearRampToValueAtTime(idx === 0 ? 0.26 : 0.14, t + 0.01);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.26);
        o.connect(flt);
        flt.connect(g);
        g.connect(this.master);
        o.start(t);
        o.stop(t + 0.28);
      });
    } else {
      // MINT FROG SNAP: Crisp playful "POP-HEY!" high vocal-marimba chirp!
      const f = midiToFreq(chord.snap);
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(f * 0.72, t);
      o.frequency.exponentialRampToValueAtTime(f * 1.06, t + 0.035);
      o.frequency.exponentialRampToValueAtTime(f, t + 0.09);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.32, t + 0.006);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.19);
      o.connect(g);
      g.connect(this.master);
      o.start(t);
      o.stop(t + 0.21);
    }
  }

  // Sustained Vibrato Singing Belt while Holding & Stretching a Character!
  startHoldVoice(charIdx) {
    this.ensureContext();
    this.stopHoldVoice();
    const t = this.ctx.currentTime;
    const chord = this.getCurrentChord();
    const baseMidi = charIdx === 0 ? chord.root + 12 : charIdx === 2 ? chord.snap - 5 : chord.diva;
    const freq = midiToFreq(baseMidi);

    const o1 = this.ctx.createOscillator();
    const o2 = this.ctx.createOscillator();
    const vib = this.ctx.createOscillator();
    const vibGain = this.ctx.createGain();
    const flt = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();

    o1.type = 'sawtooth';
    o2.type = 'triangle';
    o1.frequency.setValueAtTime(freq, t);
    o2.frequency.setValueAtTime(freq * 1.5, t); // Rich fifth choir harmony!

    vib.frequency.value = 6.2; // Soulful choir vibrato!
    vibGain.gain.value = freq * 0.016;
    vib.connect(vibGain);
    vibGain.connect(o1.frequency);
    vibGain.connect(o2.frequency);

    flt.type = 'lowpass';
    flt.frequency.setValueAtTime(900, t);
    flt.frequency.linearRampToValueAtTime(2800, t + 1.2);
    flt.Q.value = 2.5;

    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.24, t + 0.06);

    o1.connect(flt);
    o2.connect(flt);
    flt.connect(g);
    g.connect(this.master);

    o1.start(t);
    o2.start(t);
    vib.start(t);
    this.activeHoldNode = { o1, o2, vib, g };
  }

  stopHoldVoice(celebrateRelease = false) {
    if (!this.activeHoldNode || !this.ctx) return;
    const { o1, o2, vib, g } = this.activeHoldNode;
    this.activeHoldNode = null;
    const t = this.ctx.currentTime;
    g.gain.cancelScheduledValues(t);
    g.gain.setTargetAtTime(0.0005, t, 0.035);
    o1.stop(t + 0.14);
    o2.stop(t + 0.14);
    vib.stop(t + 0.14);

    if (celebrateRelease) {
      this.playChorusWave();
    }
  }

  // Rolling 3-Voice Ascending Jazz-Brass Harmony Glissando on Swipe Wave!
  playChorusWave() {
    this.ensureContext();
    this.vibrate([12, 16, 18]);
    const t = this.ctx.currentTime;
    const chord = this.getCurrentChord();
    const notes = [...chord.pad, chord.pad[0] + 12];
    notes.forEach((m, i) => {
      this.playBrassHit(t + i * 0.048, midiToFreq(m), 0.22, 0.34);
    });
  }

  // Hilarious Comical Muted Slide-Trombone "Wah-Womp!" on Miss!
  playSourMiss() {
    this.ensureContext();
    this.vibrate([22, 20]);
    const t = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    const flt = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(248, t);
    o.frequency.linearRampToValueAtTime(215, t + 0.12);
    o.frequency.linearRampToValueAtTime(164, t + 0.32);
    flt.type = 'bandpass';
    flt.frequency.setValueAtTime(750, t);
    flt.frequency.linearRampToValueAtTime(380, t + 0.32);
    flt.Q.value = 3.2;
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.24, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.36);
    o.connect(flt);
    flt.connect(g);
    g.connect(this.master);
    o.start(t);
    o.stop(t + 0.38);
  }

  // Standing Ovation Finale Fanfare!
  playFinaleFanfare() {
    this.ensureContext();
    const t = this.ctx.currentTime;
    [65, 69, 72, 76, 77, 81, 84].forEach((m, i) => {
      this.playBrassHit(t + i * 0.06, midiToFreq(m), 0.18, 0.58);
    });
  }
}
