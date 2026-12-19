// pyrokles.js: boss Pyrokles, the Ember Drake. Load AFTER fire.js
// Boss settings: change these numbers to make the fight easier or harder
const DRAKE = { hp: 30, lowTime: 1.4, fans: 3 };      // lowTime = seconds he stays low after a bombing run
let bombs = [], flames = [];
const roost = { boss: null, won: false };

class Pyrokles extends Bat {                  // reuses the Bat's moveTo
  constructor() {
    super(400);
    Object.assign(this, { w: 52, h: 30, hp: DRAKE.hp, maxHp: DRAKE.hp, y: 80, phase: 1, dir: -1, bombTimer: 0 });
    this.setState('idle', 1.8);
  }
  damage() { this.hp--; this.flash = 0.12; beep(170, 0.1); }
  update(dt, h) {
    this.timer -= dt; this.flash -= dt;
    if (this.phase === 1 && this.hp <= this.maxHp / 2) {
      this.phase = 2;
      Dialogue.start([['Pyrokles', 'Burn! BURN!']]);
    }
    const f = this.phase === 2 ? 0.75 : 1;
    if (this.state === 'idle') {
      this.moveTo(400, 80, 120, dt);
      if (this.timer <= 0) {
        if (this.phase === 2 && Math.random() < 0.4) this.setState('warnFan', 0.7 * f);
        else this.setState('warnRun', 1.0 * f);
      }
    } else if (this.state === 'warnRun' && this.timer <= 0) {
      this.setState('run'); this.bombTimer = 0;
    } else if (this.state === 'run') {                   // flies left, dropping fire bombs
      this.x -= 190 * dt; this.bombTimer -= dt;
      if (this.bombTimer <= 0) {
        this.bombTimer = 0.5;
        bombs.push({ x: this.x + 26, y: this.y, vx: 0, vy: 0, g: 300, bomb: true });
        beep(300, 0.1);
      }
      if (this.x < -60) { this.x = 540; this.setState('land'); }
    } else if (this.state === 'land') {
      if (this.moveTo(400, 8, 220, dt)) this.setState('low', DRAKE.lowTime);
    } else if (this.state === 'warnFan' && this.timer <= 0) {
      const n = DRAKE.fans, by = this.y + 15, aim = Math.atan2(h.y + 16 - by, h.x + 12 - (this.x + 10));
      for (let i = 0; i < n; i++) {
        const a = aim + (i - (n - 1) / 2) * 0.28;
        bombs.push({ x: this.x + 10, y: by, vx: Math.cos(a) * 150, vy: Math.sin(a) * 150, g: 0 });
      }
      beep(250, 0.3);
      this.setState('low', 0.8);
    } else if (this.state === 'low') {
      this.moveTo(400, 8, 200, dt);                      // landed: easy to hit
      if (this.timer <= 0) this.setState('rise');
    } else if (this.state === 'rise') {
      if (this.moveTo(400, 80, 120, dt)) this.setState('idle', 1.0 * f);
    }
  }
  draw() {
    const x = Math.round(this.x), y = Math.round(GROUND - this.y - 30);
    const c = this.color('#c8402c'), flap = Math.floor(Game.time * 8) % 2;
    box(x + 12, y + 8, 28, 16, c);                                   // body
    box(x - 4, y + 6, 18, 12, c);                                    // head
    box(x - 6, y + 14, 8, 4, '#ffb347');                             // snout flame
    box(x + 2, y, 3, 8, '#e8d8c8'); box(x + 8, y, 3, 8, '#e8d8c8');  // horns
    box(x + 4, y + 9, 3, 3, '#ffe066');                              // eye
    box(x + 38, y + 14, 14, 6, '#8b2a1c');                           // tail
    box(x + 14, y + (flap ? 0 : 12), 22, 6, '#8b2a1c');              // wing
    if (this.state === 'warnRun' || this.state === 'warnFan') text('!', x + 20, y - 12, 18, '#ff4d3d');
  }
}

STAGES.pyrokles = {
  setup() {
    LEVEL_W = 480;
    PLATFORMS = [{ x: 60, top: 42, w: 80 }, { x: 200, top: 42, w: 80 }];
    roost.boss = new Pyrokles();
    roost.won = false;
    enemies = [roost.boss];
    bombs = []; flames = []; rocks = []; fall = []; geysers = [];
    unlocked = ['bare', 'air', 'water', 'earth', 'fire']; current = 4;
    swing = cooldown = 0;
    Object.assign(air, { axe: null, winds: [], spin: 0, cd: 0 });
    Object.assign(water, { splashes: [], bolts: [], tornado: null, cd: 0 });
    Object.assign(earth, { pillars: [], spikes: [], dust: [], cd: 0, longCd: 0 });
    Object.assign(fire, { splashes: [], storms: [], blasts: [], cd: 0, longCd: 0 });
    light.x = 40; light.y = 190;
    Dialogue.start([
      ['Light', 'Pyrokles, the Ember Drake! He drops fire as he flies.'],
      ['Light', 'Dodge the bombs, then strike him when he lands!']
    ]);
  },
  update(h, oldX, dt) {
    fightFrame(h, dt);
    h.x = Math.min(h.x, 365);
    for (const b of bombs) {
      b.x += b.vx * dt; b.y += b.vy * dt; b.vy -= b.g * dt;
      if (hits({ x: b.x - 5, y: b.y - 5, w: 10, h: 10 }, h.x + 4, h.x + 20, h.y, h.y + 32)) { hurtHero(h, 12); b.y = -50; b.bomb = false; }
      else if (b.y <= 0 && b.bomb) flames.push({ x: b.x, t: 1.0 });   // a bomb leaves a flame on the ground
    }
    bombs = bombs.filter(b => b.y > 0 && b.x > -10 && b.x < 490);
    for (const f of flames) {
      f.t -= dt;
      if (hits({ x: f.x - 16, y: 0, w: 32, h: 22 }, h.x + 4, h.x + 20, h.y, h.y + 32)) hurtHero(h, 12);
    }
    flames = flames.filter(f => f.t > 0);
    if (h.hp <= 0) {
      startStage('pyrokles');
      Dialogue.start([]);
      showMessage('Try again!');
    } else if (!roost.won && roost.boss.hp <= 0) {
      roost.won = true; enemies = []; bombs = []; flames = [];
      Dialogue.start([
        ['Pyrokles', 'The flame... follows you now. Use it well.'],
        ['Light', 'All four elements are yours, Max! Only Basileon remains.']
      ]);
    } else if (roost.won) {
      storeHero();
      startStage('basileon');
      storeHero();
    }
  },
  draw() {
    ['#2a0f0f', '#3d1612', '#54201a', '#6e2c1f'].forEach((c, i) => box(0, i * 68, W, 68, c));
    parallax(0.3, 120, (x, i) => { box(x, 110 + i % 3 * 18, 90, 140, '#1f0c0b'); box(x + 20, 96 + i % 3 * 18, 50, 18, '#1f0c0b'); });
    for (let i = 0; i < 14; i++) box((i * 41) % W, H - (Game.time * (22 + i * 4) + i * 29) % H, 2, 2, 'rgba(255,170,80,0.8)');
    box(0, GROUND, W, H - GROUND, '#3a1d17');
    box(0, GROUND, W, 5, '#c8552b');
    for (const p of PLATFORMS) { box(p.x, GROUND - p.top, p.w, 12, '#5a3a30'); box(p.x, GROUND - p.top, p.w, 4, '#e0763a'); }
    for (const f of flames) {                                         // flames left by bombs
      const hgt = 14 + Math.floor(Game.time * 12 + f.x) % 3 * 4;
      box(Math.round(f.x) - 16, GROUND - hgt, 32, hgt, '#ff8a3d');
      box(Math.round(f.x) - 8, GROUND - hgt + 4, 16, hgt - 4, '#ffe066');
    }
  },
  front(h) {
    STAGES[3].front(h);
    for (const b of bombs) box(Math.round(b.x) - 5, Math.round(GROUND - b.y) - 5, 10, 10, b.bomb ? '#ff6b2d' : '#ffb347');
    const b = roost.boss;
    if (b.hp > 0) {
      box(150, 8, 180, 12, '#06120f');
      box(152, 10, 176 * b.hp / b.maxHp, 8, b.phase === 2 ? '#ffb347' : '#e5484d');
      text('PYROKLES', 240, 28, 10, '#ffffff');
    }
  }
};