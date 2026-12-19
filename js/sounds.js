// sounds.js: extra sound effects made in code (no files needed). Load AFTER polish.js

// One simple sound: slides from pitch f1 to f2. "delay" starts it a little later.
function tone(f1, f2, dur, type = 'sine', vol = 1, delay = 0) {
  const { sound, volume } = Game.settings;
  if (!sound || volume === 0 || !audioCtx) return;
  const t0 = audioCtx.currentTime + delay;
  const osc = audioCtx.createOscillator(), gain = audioCtx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(f1, t0);
  osc.frequency.exponentialRampToValueAtTime(Math.max(1, f2), t0 + dur);
  gain.gain.setValueAtTime(volume * 0.015 * vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(gain).connect(audioCtx.destination);
  osc.start(t0); osc.stop(t0 + dur);
}

// Hissing air or wind: random noise whose pitch slides from f1 to f2
function noise(dur, f1, f2, vol = 1, delay = 0) {
  const { sound, volume } = Game.settings;
  if (!sound || volume === 0 || !audioCtx) return;
  const t0 = audioCtx.currentTime + delay, rate = audioCtx.sampleRate;
  const buffer = audioCtx.createBuffer(1, Math.floor(rate * dur), rate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const src = audioCtx.createBufferSource(), filter = audioCtx.createBiquadFilter(), gain = audioCtx.createGain();
  src.buffer = buffer;
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(f1, t0);
  filter.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t0 + dur);
  gain.gain.setValueAtTime(volume * 0.02 * vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  src.connect(filter).connect(gain).connect(audioCtx.destination);
  src.start(t0);
}

const shimmer = () => {                                  // Light flies into the axe
  [660, 880, 1100, 1320, 1760, 2200].forEach((f, i) => tone(f, f * 1.02, 0.6, 'sine', 1.2 - i * 0.1, i * 0.09));
};
const whoosh = () => { noise(2.2, 200, 2500, 1.6); tone(110, 440, 2.2, 'sine', 0.8); };   // the portal
const chime = () => { tone(1320, 1320, 0.7, 'sine', 0.5); tone(1760, 1760, 0.7, 'sine', 0.35, 0.12); };   // glow in the bag
const roar = () => { tone(220, 55, 1.0, 'sawtooth', 1.4); tone(230, 60, 1.0, 'sawtooth', 1.0); noise(0.8, 800, 150, 1.0); };
const rumble = () => { tone(60, 30, 1.6, 'sine', 2); noise(1.5, 300, 60, 1.2); };          // a boss falls

// Ending scene sounds (the scene itself is in ending.js)
const endScene = Game.screens.ending, endEnter = endScene.enter, endUpdate = endScene.update;
let lastEndStep = -1, chimeTimer = 0;
endScene.enter = () => { endEnter(); lastEndStep = -1; chimeTimer = 0; };
endScene.update = dt => {
  endUpdate(dt);
  if (fin.step !== lastEndStep) {
    lastEndStep = fin.step;
    const item = ENDING_SCRIPT[fin.step];
    if (fin.step === 6) shimmer();                       // "Now I rest with it..."
    if (item && item.s === 'portal') whoosh();
  }
  if (!fin.credits && fin.step >= 11) {                  // soft chimes while the bag glows
    chimeTimer -= dt;
    if (chimeTimer <= 0) { chime(); chimeTimer = 1.2; }
  }
};

// Boss roars: at the start, at each new phase, and when a boss falls
const playScreen = Game.screens.play, updateBeforeSounds = playScreen.update;
const bossesSeen = new Set();
playScreen.update = dt => {
  updateBeforeSounds(dt);
  for (const e of enemies) {
    if (!e.maxHp) continue;
    if (!bossesSeen.has(e)) { bossesSeen.add(e); roar(); }
    if (e._roarPhase !== undefined && e.phase !== e._roarPhase) roar();
    e._roarPhase = e.phase;
  }
  for (const b of bossesSeen) {
    if (!enemies.includes(b)) { bossesSeen.delete(b); if (b.hp <= 0) { roar(); rumble(); } }
  }
};