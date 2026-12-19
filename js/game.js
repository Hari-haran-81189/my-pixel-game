// game.js: the engine (screen size, game loop, sound, events)
const W = 480, H = 270;                    // internal game size
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const Game = {
  screen: 'home',                          // name of the screen being shown
  screens: {},                             // every screen is added here
  time: 0,                                 // seconds since start
  settings: { sound: true, volume: 7 },    // volume is 0 to 10 (saved in 1B)
  go(name) {                               // switch to another screen
    this.screen = name;
    const s = this.screens[name];
    if (s.enter) s.enter();
  }
};

// Stretch the canvas to fill the window but keep its shape
function resize() {
  const scale = Math.min(innerWidth / W, innerHeight / H);
  canvas.style.width = W * scale + 'px';
  canvas.style.height = H * scale + 'px';
}
addEventListener('resize', resize);
resize();

// Helper to write pixel-style text
function text(str, x, y, size, color, align = 'center') {
  ctx.font = `bold ${size}px "Courier New", monospace`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

// Sound made in code (browsers allow it only after a tap or key press)
let audioCtx = null;
function unlockAudio() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!audioCtx && AC) audioCtx = new AC();
  if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
}
function beep(freq = 440, seconds = 0.08) {
  const { sound, volume } = Game.settings;
  if (!sound || volume === 0 || !audioCtx) return;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = 'square';
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(volume * 0.015, audioCtx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + seconds);
  osc.connect(gain).connect(audioCtx.destination);
  osc.start();
  osc.stop(audioCtx.currentTime + seconds);
}

// Mouse and touch: convert screen position into game position
function toGame(e) {
  const r = canvas.getBoundingClientRect();
  return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height };
}
canvas.addEventListener('pointermove', e => {
  const p = toGame(e);
  Game.screens[Game.screen].pointerMove?.(p.x, p.y);
});
canvas.addEventListener('pointerup', e => {
  unlockAudio();
  const p = toGame(e);
  Game.screens[Game.screen].click?.(p.x, p.y);
});
addEventListener('keydown', e => {
  unlockAudio();
  if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault();
  if (!e.repeat) Game.screens[Game.screen].key?.(e.code);
});

// Game loop: runs about 60 times a second
let last = 0;
function loop(now) {
  const dt = Math.min((now - last) / 1000, 0.05);   // time since last frame
  last = now;
  Game.time += dt;
  const s = Game.screens[Game.screen];
  s.update?.(dt);
  s.draw();
  requestAnimationFrame(loop);
}
addEventListener('load', () => requestAnimationFrame(loop));