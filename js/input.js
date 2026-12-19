// input.js: keyboard and touch buttons both become "actions"
const KEYS = {
  KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right',
  KeyW: 'jump', Space: 'jump', ShiftLeft: 'dodge', ShiftRight: 'dodge',
  KeyJ: 'attack', KeyK: 'long', KeyL: 'special', KeyE: 'switch',
  KeyI: 'ultimate', Escape: 'pause'
};

// On-screen buttons (x, y, width, height in game pixels)
const TOUCH = [
  { a: 'left',    label: '<',    x: 8,   y: 214, w: 48, h: 48 },
  { a: 'right',   label: '>',    x: 64,  y: 214, w: 48, h: 48 },
  { a: 'jump',    label: 'JUMP', x: 424, y: 214, w: 48, h: 48 },
  { a: 'attack',  label: 'ATK',  x: 370, y: 214, w: 48, h: 48 },
  { a: 'long',    label: 'LONG', x: 316, y: 214, w: 48, h: 48 },
  { a: 'dodge',   label: 'DODGE', x: 424, y: 160, w: 48, h: 48 },
  { a: 'special', label: 'SPC',  x: 370, y: 160, w: 48, h: 48 },
  { a: 'switch',  label: 'SWAP', x: 316, y: 160, w: 48, h: 48 },
  { a: 'pause',   label: 'II',   x: 444, y: 6,   w: 30, h: 26 }
];

const Input = {
  keys: new Set(),          // keys held now
  touches: new Map(),       // finger id -> action held by that finger
  pressed: new Set(),       // actions pressed since the last frame
  showTouch: matchMedia('(pointer: coarse)').matches,
  down(a) {                 // is the action being held?
    return [...this.keys].some(k => KEYS[k] === a) || [...this.touches.values()].includes(a);
  },
  wasPressed(a) { return this.pressed.has(a); },
  endFrame() { this.pressed.clear(); },
  draw() {
    for (const b of TOUCH) {
      if (!this.showTouch && b.a !== 'pause') continue;
      if (b.show && !b.show()) continue;         // some buttons only show when needed
      box(b.x, b.y, b.w, b.h, this.down(b.a) ? 'rgba(244,211,94,0.7)' : 'rgba(232,245,216,0.22)');
      text(b.label, b.x + b.w / 2, b.y + b.h / 2, 11, '#ffffff');
    }
  }
};

// "true" makes this run before the menu's key handler
addEventListener('keydown', e => {
  Input.keys.add(e.code);
  if (!e.repeat && KEYS[e.code]) Input.pressed.add(KEYS[e.code]);
}, true);
addEventListener('keyup', e => Input.keys.delete(e.code));

function touchAt(e) {
  const p = toGame(e);
  return TOUCH.find(b => (!b.show || b.show()) && p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h)?.a;
}
canvas.addEventListener('pointerdown', e => {
  if (e.pointerType === 'touch') Input.showTouch = true;
  if (Game.screen !== 'play') return;
  const a = touchAt(e);
  Input.touches.set(e.pointerId, a);
  if (a) Input.pressed.add(a);
});
canvas.addEventListener('pointermove', e => {   // slide between buttons
  if (Input.touches.has(e.pointerId)) Input.touches.set(e.pointerId, touchAt(e));
});
const lift = e => Input.touches.delete(e.pointerId);
addEventListener('pointerup', lift);
addEventListener('pointercancel', lift);
addEventListener('blur', () => { Input.keys.clear(); Input.touches.clear(); });
canvas.addEventListener('contextmenu', e => e.preventDefault());