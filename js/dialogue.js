// dialogue.js: story text box. Tap, Enter, Space or J shows the next line.
const Dialogue = {
  lines: [], index: 0, armed: false,
  get active() { return this.index < this.lines.length; },
  start(lines) { this.lines = lines; this.index = 0; this.armed = false; },
  // "armed" means the press began while the box was open
  press() { this.armed = Game.screen === 'play' && this.active; },
  release() {
    if (this.armed && Game.screen === 'play') { this.index++; this.armed = false; beep(500, 0.04); }
  },
  draw() {
    if (!this.active) return;
    const [who, words] = this.lines[this.index];
    box(20, 52, 440, 58, 'rgba(6,18,15,0.92)');
    text(who, 32, 65, 12, '#f4d35e', 'left');
    text(words, 32, 85, 11, '#e8f5d8', 'left');
    text('tap / Enter', 450, 101, 9, '#8fb5ac', 'right');
  }
};
const NEXT_KEYS = ['Enter', 'Space', 'KeyJ'];
addEventListener('keydown', e => { if (!e.repeat && NEXT_KEYS.includes(e.code)) Dialogue.press(); }, true);
addEventListener('keyup', e => { if (NEXT_KEYS.includes(e.code)) Dialogue.release(); });
canvas.addEventListener('pointerdown', () => Dialogue.press());
canvas.addEventListener('pointerup', () => Dialogue.release());