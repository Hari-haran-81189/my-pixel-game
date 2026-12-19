// powers.js: rock imp, shadow wolf, element reveal and switching
const ELEMENTS = {
  bare: { name: 'AXE', color: '#cfd6d3' },
  air:  { name: 'AIR', color: '#bfffe6' }     // water, earth, fire come later
};
let unlocked = ['bare'], current = 0, revealed = false, rocks = [];

class RockImp extends Foe {                   // stands still and throws rocks
  constructor(x) { super(x, 16, 24, 2); }
  update(dt, h) {
    this.timer -= dt; this.flash -= dt;
    const gap = h.x - this.x;
    this.dir = Math.sign(gap) || 1;
    if (this.state === 'idle' && Math.abs(gap) < 170) this.setState('warn', 0.7);
    else if (this.state === 'warn' && this.timer <= 0) {
      rocks.push({ x: this.x + 8, y: 20, vx: (h.x + 12 - this.x - 8) / 0.7, vy: 134 });
      beep(260, 0.1);
      this.setState('rest', 1.6);
    } else if (this.state === 'rest' && this.timer <= 0) this.setState('idle');
  }
  draw() {
    const x = Math.round(this.x - camera), c = this.color('#b5654a');
    box(x + 2, GROUND - 18, 12, 14, c);
    box(x + 1, GROUND - 24, 4, 7, c);
    box(x + 11, GROUND - 24, 4, 7, c);
    box(x + 3, GROUND - 4, 3, 4, c);
    box(x + 10, GROUND - 4, 3, 4, c);
    box(x + 5, GROUND - 15, 2, 2, '#ffe066');
    box(x + 9, GROUND - 15, 2, 2, '#ffe066');
  }
}

class ShadowWolf extends Foe {                // short warning, fast charge
  constructor(x) { super(x, 30, 18, 3); }
  update(dt, h) {
    this.timer -= dt; this.flash -= dt;
    const gap = h.x - this.x;
    if (this.state === 'idle' && Math.abs(gap) < 160) {
      this.dir = Math.sign(gap) || -1;
      this.setState('warn', 0.5);
      beep(150, 0.3);
    } else if (this.state === 'warn' && this.timer <= 0) this.setState('charge', 0.7);
    else if (this.state === 'charge') {
      this.x = Math.max(0, Math.min(LEVEL_W - this.w, this.x + this.dir * 300 * dt));
      this.contact(h, 18);
      if (this.timer <= 0) this.setState('rest', 1.3);
    } else if (this.state === 'rest' && this.timer <= 0) this.setState('idle');
  }
  draw() {
    const x = Math.round(this.x - camera), c = this.color('#1a1626');
    const front = this.dir > 0 ? x + 20 : x;
    box(x + 3, GROUND - 14, 24, 9, c);                 // body
    box(front, GROUND - 19, 10, 10, c);                // head
    for (const leg of [5, 10, 19, 24]) box(x + leg, GROUND - 6, 3, 6, c);
    box(front + (this.dir > 0 ? 6 : 2), GROUND - 16, 2, 2, '#c77dff');
  }
}

function updateRocks(dt, h) {
  for (const r of rocks) {
    r.x += r.vx * dt; r.y += r.vy * dt; r.vy -= 400 * dt;
    if (hits({ x: r.x - 3, y: r.y - 3, w: 6, h: 6 }, h.x + 4, h.x + 20, h.y, h.y + 32)) {
      hurtHero(h, 12);
      r.y = -10;                                       // rock breaks
    }
  }
  rocks = rocks.filter(r => r.y > 0);
}

// Add the new things to Stage 3 without rewriting stage3.js
const base = { ...STAGES[3] };
STAGES[3].setup = () => {
  base.setup();
  enemies.push(new RockImp(1050), new RockImp(1760), new ShadowWolf(1000), new ShadowWolf(1800));
  unlocked = ['bare']; current = 0; revealed = false; rocks = [];
};
STAGES[3].update = (h, oldX, dt) => {
  if (Input.wasPressed('switch') && unlocked.length > 1) {
    current = (current + 1) % unlocked.length;
    beep(600 + current * 200, 0.1);
  }
  base.update(h, oldX, dt);
  updateRocks(dt, h);
  if (!revealed && !enemies.length) {                  // all beaten: power reveal
    revealed = true;
    unlocked = ['bare', 'air']; current = 1;
    rocks = [];
    beep(1000, 0.6);
    Dialogue.start([
      ['Max', 'The axe... it is glowing!'],
      ['Light', 'It holds four elements: Air, Water, Earth and Fire.'],
      ['Light', 'Use your will. Air answers you first.'],
      ['Light', 'Press E (SWAP) to switch powers. Then walk on.']
    ]);
  }
};
STAGES[3].front = h => {
  base.front(h);
  const el = ELEMENTS[unlocked[current]];
  for (const r of rocks) box(r.x - camera - 3, GROUND - r.y - 3, 6, 6, '#9a938a');
  if (unlocked[current] === 'air' && swing > 0) {      // air-coloured slash
    ctx.strokeStyle = el.color;
    ctx.lineWidth = 3;
    ctx.beginPath();
    const side = h.dir > 0 ? 0 : Math.PI;
    ctx.arc(h.x - camera + 12, GROUND - h.y - 14, 28, side - 1.1, side + 0.8);
    ctx.stroke();
  }
  box(8, 34, 52, 16, '#06120f');                       // element icon
  box(12, 38, 8, 8, el.color);
  text(el.name, 40, 43, 11, el.color);
};

// Replaces the old "part2" screen
Game.screens.part2 = menuScreen({
  title: 'Demo complete!', top: 225, back: 'home',
  lines: () => ['', 'Max has awakened the power of Air.', '', 'The Storm Hawk is waiting...', '', 'Thank you for playing.'],
  items: () => [{ label: 'Back', action: () => Game.go('home') }]
});
Game.screens.part2.click = () => Game.go('home');
Game.screens.part2.key = () => Game.go('home');