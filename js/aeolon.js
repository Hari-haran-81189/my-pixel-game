// aeolon.js: boss arena and the Storm Hawk. Load this AFTER stage4.js
// Boss settings: change these numbers to make the fight easier or harder
const BOSS = { hp: 30, lowTime: 0.5, feathers: 3 };   // lowTime = seconds he stays low after a dive

let ult = 0;                                   // ultimate meter, 0 to 100 (used in Step 10)
let feathers = [];
const arena = { boss: null, won: false, gale: 0 };

class Aeolon extends Bat {                     // reuses the Bat's flying movement
  constructor() {
    super(210);
    Object.assign(this, { w: 48, h: 30, hp: BOSS.hp, y: 72, phase: 1, dir: -1 });
    this.maxHp = BOSS.hp; this.setState('hover', 1.5);
  }
  damage() { this.hp--; this.flash = 0.12; beep(160, 0.1); }   // never knocked back
  speed() { return this.phase === 2 ? 0.65 : 1; }              // phase 2 is faster
  update(dt, h) {
    this.timer -= dt; this.flash -= dt;
    if (this.phase === 1 && this.hp <= this.maxHp / 2) {
      this.phase = 2;
      Dialogue.start([['Aeolon', 'Enough! Feel the full storm!']]);
    }
    const f = this.speed(), centre = this.x + 24;
    if (this.state === 'hover') {
      this.dir = Math.sign(h.x - this.x) || 1;
      this.moveTo(Math.max(10, Math.min(422, h.x - 12)), 72, 60, dt);
      if (this.timer <= 0) {
        const roll = Math.random();
        // Phase 1: dive only. Phase 2: dive, feathers or gale
        if (this.phase === 1 || (roll > 0.25 && roll < 0.6)) this.setState('warnDive', 0.8 * f);
        else if (roll <= 0.25) this.setState('warnGale', 0.9);
        else this.setState('warnFeather', 0.6 * f);
      }
    } else if (this.state === 'warnDive' && this.timer <= 0) {
      this.target = Math.max(10, Math.min(422, h.x - 12));
      this.setState('dive');
    } else if (this.state === 'dive') {
      this.contact(h, 18);
      if (this.moveTo(this.target, 6, 320, dt)) this.setState('low', BOSS.lowTime * f);
    } else if (this.state === 'low') {
      this.contact(h, 18);
      if (this.timer <= 0) this.setState('climb');
    } else if (this.state === 'climb') {
      if (this.moveTo(this.x, 72, 130, dt)) this.setState('hover', 0.8 * f);
    } else if (this.state === 'warnFeather' && this.timer <= 0) {
      const n = BOSS.feathers, by = this.y + 12;
      const aim = Math.atan2(h.y + 16 - by, h.x + 12 - centre);
      for (let i = 0; i < n; i++) {
        const a = aim + (i - (n - 1) / 2) * 0.28;
        feathers.push({ x: centre, y: by, vx: Math.cos(a) * 160, vy: Math.sin(a) * 160 });
      }
      beep(800, 0.2);
      this.setState('hover', 1.2 * f);
    } else if (this.state === 'warnGale' && this.timer <= 0) {
      arena.gale = 1.2; this.setState('hover', 1.4);
    }
    if (arena.gale > 0) {                      // gale drags Max toward the hawk
      arena.gale -= dt;
      h.x = Math.max(0, Math.min(LEVEL_W - 24, h.x + Math.sign(centre - h.x - 12) * 110 * dt));
    }
  }
  draw() {
    const x = Math.round(this.x), y = Math.round(GROUND - this.y - 30);
    const c = this.color('#7d6b58'), flap = Math.floor(Game.time * 8) % 2;
    const beakX = this.dir > 0 ? x + 42 : x, headX = this.dir > 0 ? x + 30 : x + 6;
    box(x + 14, y + 8, 20, 16, c);
    box(x + 16, y + 24, 16, 6, '#5d4e3f');
    box(headX, y + 4, 12, 10, c);
    box(beakX, y + 8, 6, 4, '#f4d35e');
    box(headX + (this.dir > 0 ? 6 : 2), y + 6, 3, 3, '#ff4d3d');
    box(x, y + (flap ? 2 : 12), 18, 6, '#a89a86');
    box(x + 30, y + (flap ? 2 : 12), 18, 6, '#a89a86');
    if (this.state === 'warnDive' || this.state === 'warnFeather' || this.state === 'warnGale') {
      text('!', x + 24, y - 10, 18, '#ff4d3d');
    }
  }
}

function updateFeathers(dt, h) {
  for (const f of feathers) {
    f.x += f.vx * dt; f.y += f.vy * dt;
    if (hits({ x: f.x - 3, y: f.y - 2, w: 6, h: 4 }, h.x + 4, h.x + 20, h.y, h.y + 32)) {
      hurtHero(h, 10); f.y = -10;
    }
  }
  feathers = feathers.filter(f => f.y > 0 && f.x > -10 && f.x < 490);
}

STAGES.aeolon = {
  setup() {
    LEVEL_W = 480;                             // one screen: the camera stays still
    PLATFORMS = [{ x: 60, top: 42, w: 80 }, { x: 340, top: 42, w: 80 }];
    arena.boss = new Aeolon();
    Object.assign(arena, { won: false, gale: 0 });
    enemies = [arena.boss];
    feathers = []; rocks = []; ult = 0;
    unlocked = ['bare', 'air']; current = 1;
    swing = cooldown = 0;
    Object.assign(air, { axe: null, winds: [], spin: 0, cd: 0 });
    light.x = 40; light.y = 190;
    Dialogue.start([
      ['Light', 'That is Aeolon, the Storm Hawk!'],
      ['Aeolon', 'A human in MY sky? Fall!'],
      ['Light', 'Jump and strike him when he hovers, or when he dives!']
    ]);
  },
  update(h, oldX, dt) {
    fightFrame(h, dt);
    updateFeathers(dt, h);
    if (h.hp <= 0) {
      startStage('aeolon');
      Dialogue.start([]);
      showMessage('Try again!');
    } else if (!arena.won && arena.boss.hp <= 0) {
      arena.won = true; enemies = []; feathers = [];
      Dialogue.start([
        ['Aeolon', 'The wind... answers you now. Take it.'],
        ['Light', 'You mastered Air, Max! Water is next.']
      ]);
    } else if (arena.won) {
      startStage(5);
      storeHero();
    }
  },
  draw() {
    ['#3b4a63', '#4b5b78', '#5d6e8c', '#6f819f'].forEach((c, i) => box(0, i * 68, W, 68, c));
    parallax(0.3, 120, (x, i) => {
      box(x, 60 + i % 3 * 30, 90, 16, '#2c3850');
      box(x + 20, 50 + i % 3 * 30, 50, 12, '#2c3850');
    });
    if (Math.floor(Game.time * 2) % 7 === 0) box(0, 0, W, H, 'rgba(255,255,255,0.06)');
    box(0, GROUND, W, H - GROUND, '#4d586c');
    box(0, GROUND, W, 5, '#aebbd0');
    for (const p of PLATFORMS) { box(p.x, GROUND - p.top, p.w, 12, '#7f8ba0'); box(p.x, GROUND - p.top, p.w, 4, '#c8d3e3'); }
    if (arena.gale > 0) for (let i = 0; i < 8; i++) {
      box((Game.time * 300 + i * 70) % W, 60 + i * 22, 20, 2, 'rgba(255,255,255,0.8)');
    }
  },
  front(h) {
    STAGES[3].front(h);
    for (const f of feathers) box(Math.round(f.x) - 3, Math.round(GROUND - f.y) - 2, 6, 4, '#e9f2ff');
    const b = arena.boss;
    if (b && b.hp > 0) {                       // boss health bar
      box(150, 8, 180, 12, '#06120f');
      box(152, 10, 176 * b.hp / b.maxHp, 8, b.phase === 2 ? '#ff7b3d' : '#e5484d');
      text('AEOLON', 240, 28, 10, '#ffffff');
    }
  }
};

Game.screens.stage5soon = menuScreen({
  title: 'Aeolon is defeated', top: 225, back: 'home',
  lines: () => ['', '', 'Air is fully yours, Max.', '', 'Stage 5 (Water) arrives in Step 7.'],
  items: () => [{ label: 'Back', action: () => Game.go('home') }]
});
Game.screens.stage5soon.click = () => Game.go('home');
Game.screens.stage5soon.key = () => Game.go('home');