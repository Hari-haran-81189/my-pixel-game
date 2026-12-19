// thalassos.js: boss Thalassos, the Drowned Serpent. Load AFTER water.js
// Boss settings: change these numbers to make the fight easier or harder
const SERPENT = { hp: 30, lowTime: 1.4, spits: 3 };   // lowTime = seconds the head stays low
let blobs = [];
const lair = { boss: null, won: false };

class Thalassos extends Bat {                  // reuses the Bat's moveTo
  constructor() {
    super(410);
    Object.assign(this, { w: 48, h: 36, hp: SERPENT.hp, maxHp: SERPENT.hp, y: 70, phase: 1, dir: -1, mark: 0 });
    this.setState('idle', 1.8);
  }
  damage() { this.hp--; this.flash = 0.12; beep(150, 0.1); }
  update(dt, h) {
    this.timer -= dt; this.flash -= dt;
    if (this.phase === 1 && this.hp <= this.maxHp / 2) {
      this.phase = 2;
      Dialogue.start([['Thalassos', 'You will drown in my tides!']]);
    }
    const f = this.phase === 2 ? 0.75 : 1;
    if (this.state === 'idle') {
      this.moveTo(this.x, 70, 120, dt);
      if (this.timer <= 0) {
        if (this.phase === 2 && Math.random() < 0.4) this.setState('warnSpit', 0.8 * f);
        else { this.mark = h.x + 12; this.setState('warnSlam', 1.0 * f); }   // marks where Max stands now
      }
    } else if (this.state === 'warnSlam' && this.timer <= 0) {
      this.setState('slam', 0.4); beep(110, 0.4);
    } else if (this.state === 'slam') {
      if (hits({ x: this.mark - 22, y: 0, w: 44, h: 90 }, h.x + 4, h.x + 20, h.y, h.y + 32)) hurtHero(h, 18);
      if (this.timer <= 0) this.setState('low', SERPENT.lowTime);
    } else if (this.state === 'warnSpit' && this.timer <= 0) {
      const t = 0.9, by = this.y + 18;
      for (let i = 0; i < SERPENT.spits; i++) {
        const tx = h.x + 12 + (i - (SERPENT.spits - 1) / 2) * 60;
        blobs.push({ x: this.x + 10, y: by, vx: (tx - this.x - 10) / t, vy: (8 - by) / t + 200 * t });
      }
      beep(500, 0.2);
      this.setState('low', 0.8);
    } else if (this.state === 'low') {
      this.moveTo(this.x, 8, 160, dt);         // head lowered: easy to hit
      if (this.timer <= 0) this.setState('rise');
    } else if (this.state === 'rise') {
      if (this.moveTo(this.x, 70, 120, dt)) this.setState('idle', 1.0 * f);
    }
  }
  draw() {
    const x = Math.round(this.x - camera), y = Math.round(GROUND - this.y - this.h);
    const c = this.color('#2f8f83');
    box(x + 14, y + this.h, 20, GROUND - y - this.h, '#1f6f66');        // neck
    for (let n = y + this.h + 6; n < GROUND; n += 12) box(x + 14, n, 20, 3, '#2f8f83');
    box(x, y + 8, 40, 26, c);                                           // head
    box(x - 8, y + 18, 12, 10, c);                                      // snout
    box(x + 24, y, 6, 12, c);                                           // fin
    box(x + 6, y + 14, 5, 5, '#ffe066');                                // eye
    box(x - 8, y + 26, 14, 3, '#e8f6f4');                               // teeth
    if (this.state === 'warnSpit') text('!', x + 20, y - 8, 18, '#ff4d3d');
  }
}

STAGES.thalassos = {
  setup() {
    LEVEL_W = 480;
    PLATFORMS = [{ x: 60, top: 42, w: 80 }, { x: 200, top: 84, w: 80 }];
    lair.boss = new Thalassos();
    Object.assign(lair, { won: false });
    enemies = [lair.boss];
    blobs = []; rocks = []; ult = 0;
    unlocked = ['bare', 'air', 'water']; current = 2;
    swing = cooldown = 0;
    Object.assign(air, { axe: null, winds: [], spin: 0, cd: 0 });
    Object.assign(water, { splashes: [], bolts: [], tornado: null, cd: 0 });
    light.x = 40; light.y = 190;
    Dialogue.start([
      ['Light', 'Thalassos, the Drowned Serpent. His slam is marked!'],
      ['Light', 'Run from the blue mark, then strike his lowered head.']
    ]);
  },
  update(h, oldX, dt) {
    fightFrame(h, dt);
    h.x = Math.min(h.x, 365);                  // the serpent's wall
    for (const b of blobs) {
      b.x += b.vx * dt; b.y += b.vy * dt; b.vy -= 400 * dt;
      if (hits({ x: b.x - 4, y: b.y - 4, w: 8, h: 8 }, h.x + 4, h.x + 20, h.y, h.y + 32)) { hurtHero(h, 10); b.y = -10; }
    }
    blobs = blobs.filter(b => b.y > 0);
    if (h.hp <= 0) {
      startStage('thalassos');
      Dialogue.start([]);
      showMessage('Try again!');
    } else if (!lair.won && lair.boss.hp <= 0) {
      lair.won = true; enemies = []; blobs = [];
      Dialogue.start([
        ['Thalassos', 'The tide... bows to you. Go on, wielder.'],
        ['Light', 'Water is yours, Max! Earth awaits.']
      ]);
    } else if (lair.won) {
      storeHero();
      startStage(6);
      storeHero();
    }
  },
  draw() {
    ['#0a1f33', '#0f3047', '#14435a', '#1b5870'].forEach((c, i) => box(0, i * 68, W, 68, c));
    parallax(0.3, 120, (x, i) => { box(x + 30, 50, 10, 200, '#0b2a3c'); box(x, 60 + i % 3 * 25, 80, 18, '#0d3248'); });
    for (let i = 0; i < 14; i++) box((i * 41) % W, H - (Game.time * (16 + i * 3) + i * 37) % H, 3, 3, 'rgba(200,240,255,0.5)');
    box(0, GROUND, W, H - GROUND, '#17394a');
    box(0, GROUND, W, 5, '#4fb3b0');
    for (const p of PLATFORMS) { box(p.x, GROUND - p.top, p.w, 12, '#4a7a86'); box(p.x, GROUND - p.top, p.w, 4, '#7fd6c6'); }
    const b = lair.boss;
    if (b.state === 'warnSlam') {                                   // blue mark: leave this spot
      box(b.mark - 22, GROUND - 3, 44, 5, Math.floor(Game.time * 8) % 2 ? '#6ec6ff' : '#ff4d3d');
    } else if (b.state === 'slam') {
      box(b.mark - 22, GROUND - 90, 44, 90, '#bfeaff'); box(b.mark - 12, GROUND - 90, 24, 90, '#ffffff');
    }
  },
  front(h) {
    STAGES[3].front(h);
    for (const b of blobs) { box(Math.round(b.x) - 4, Math.round(GROUND - b.y) - 4, 8, 8, '#5fd6c8'); }
    const b = lair.boss;
    if (b.hp > 0) {
      box(150, 8, 180, 12, '#06120f');
      box(152, 10, 176 * b.hp / b.maxHp, 8, b.phase === 2 ? '#ff7b3d' : '#2fb3a3');
      text('THALASSOS', 240, 28, 10, '#ffffff');
    }
  }
};