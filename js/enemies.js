// enemies.js: enemy base class, jaguar, and damage
let enemies = [];

function hurtHero(h, damage) {
  if (h.invincible || h.hurt > 0) return;       // dodging or just hit: safe
  h.hp = Math.max(0, h.hp - damage);
  h.hurt = 1;                                   // 1 second of safety
  beep(120, 0.25);
}

// Every enemy warns before it attacks: idle -> warn -> attack -> rest
class Enemy {
  constructor(x, w, h) {
    Object.assign(this, { x, w, h, dir: -1, state: 'idle', timer: 0 });
  }
  setState(state, seconds = 0) { this.state = state; this.timer = seconds; }
  touches(hero) {                               // do the two boxes overlap?
    return hero.x + 20 > this.x && hero.x + 4 < this.x + this.w && hero.y < this.h;
  }
}

const JAGUAR = [                                // faces right
  '............K.K.', '...........YYYY.', 'K..........YYEY.', 'Y..........YYYWW',
  '.Y.YKYYKYYKYYY..', '..YYYYKYYKYYY...', '..YKYYYYYYYKY...'
];
const JAGUAR_LEGS = [
  ['..YY.YY..YY.YY..', '..K..K...K...K..'],
  ['.YY...YY.YY...YY', '.K.....K.K.....K']
];
const JAGUAR_COLORS = { Y: '#e8a33a', K: '#3a2410', E: '#8fff6a', W: '#fff4dc' };

class Jaguar extends Enemy {
  constructor(x) { super(x, 32, 18); }
  update(dt, hero) {
    this.timer -= dt;
    const gap = hero.x - this.x;
    if (this.state === 'idle') {
      if (Math.abs(gap) < 180) {
        this.dir = Math.sign(gap) || -1;
        this.setState('warn', 0.7);
        beep(180, 0.3);                         // growl
      }
    } else if (this.state === 'warn') {
      if (this.timer <= 0) this.setState('charge', 0.9);
    } else if (this.state === 'charge') {
      this.x = Math.max(0, Math.min(LEVEL_W - this.w, this.x + this.dir * 260 * dt));
      if (this.touches(hero)) hurtHero(hero, 25);
      if (this.timer <= 0) this.setState('rest', 1.2);
    } else if (this.timer <= 0) this.setState('idle');
  }
  draw() {
    const flash = this.state === 'warn' && Math.floor(Game.time * 10) % 2 === 0;
    const legs = JAGUAR_LEGS[this.state === 'charge' ? Math.floor(Game.time * 12) % 2 : 0];
    ctx.save();
    ctx.translate(Math.round(this.x - camera) + 16, GROUND - 18);
    ctx.scale(this.dir, 1);
    [...JAGUAR, ...legs].forEach((row, j) => [...row].forEach((c, i) => {
      if (JAGUAR_COLORS[c]) box((i - 8) * 2, j * 2, 2, 2, flash ? '#ff4d3d' : JAGUAR_COLORS[c]);
    }));
    ctx.restore();
    if (this.state === 'warn') text('!', this.x - camera + 16, GROUND - 34, 18, '#ff4d3d');
  }
}

// Snake: stays put, then lunges forward
class Snake extends Enemy {
  constructor(x) { super(x, 20, 10); this.reach = 0; }
  update(dt, hero) {
    this.timer -= dt;
    const gap = (hero.x + 12) - (this.x + 10);
    if (this.state === 'idle' && Math.abs(gap) < 70 && hero.y < 30) {
      this.dir = Math.sign(gap) || -1;
      this.setState('warn', 0.6);
      beep(900, 0.3);                            // hiss
    } else if (this.state === 'warn' && this.timer <= 0) {
      this.setState('strike', 0.3);
    } else if (this.state === 'strike') {
      this.reach = 40;
      const left = this.dir > 0 ? this.x : this.x - this.reach;
      if (hero.x + 20 > left && hero.x + 4 < left + this.w + this.reach && hero.y < this.h) hurtHero(hero, 20);
      if (this.timer <= 0) { this.reach = 0; this.setState('rest', 1.2); }
    } else if (this.state === 'rest' && this.timer <= 0) this.setState('idle');
  }
  draw() {
    const flash = this.state === 'warn' && Math.floor(Game.time * 10) % 2 === 0;
    const color = flash ? '#ff4d3d' : '#9bd13f';
    const mid = Math.round(this.x - camera) + 10;
    box(mid - 10, GROUND - 5, 20, 5, color);                     // coil
    box(mid - 6, GROUND - 8, 12, 3, '#5f8a24');
    const head = mid + this.dir * (6 + this.reach);
    box(Math.min(mid, head), GROUND - 10, Math.abs(head - mid), 3, color);   // neck
    box(head - 4, GROUND - 13, 8, 7, color);
    box(head + this.dir * 2 - 1, GROUND - 12, 2, 2, '#1b1b1b');
    if (this.state === 'warn') text('!', mid, GROUND - 26, 16, '#ff4d3d');
  }
}

// Spider: hangs high, drops when Max comes under it, climbs back
class Spider extends Enemy {
  constructor(x) { super(x, 16, 14); this.y = 150; }   // y = height above ground
  update(dt, hero) {
    this.timer -= dt;
    if (this.state === 'idle' && Math.abs(hero.x + 12 - this.x - 8) < 40) {
      this.setState('warn', 0.6);
      beep(700, 0.15);
    } else if (this.state === 'warn' && this.timer <= 0) {
      this.setState('drop');
    } else if (this.state === 'drop') {
      this.y = Math.max(0, this.y - 400 * dt);
      if (this.y === 0) this.setState('rest', 0.8);
    } else if (this.state === 'rest' && this.timer <= 0) {
      this.setState('climb');
    } else if (this.state === 'climb') {
      this.y = Math.min(150, this.y + 60 * dt);
      if (this.y === 150) this.setState('idle');
    }
    const overlapX = hero.x + 20 > this.x && hero.x + 4 < this.x + this.w;
    const overlapY = hero.y < this.y + this.h && hero.y + 32 > this.y;
    if (this.state !== 'idle' && this.state !== 'warn' && overlapX && overlapY) hurtHero(hero, 20);
  }
  draw() {
    const flash = this.state === 'warn' && Math.floor(Game.time * 10) % 2 === 0;
    const color = flash ? '#ff4d3d' : '#1c1420';
    const x = Math.round(this.x - camera), y = Math.round(GROUND - this.y - this.h);
    box(x + 7, 0, 1, y, '#dfeee8');                       // thread
    box(x + 3, y + 2, 10, 10, color);
    for (let i = 0; i < 3; i++) {                          // legs
      box(x - 2, y + 2 + i * 4, 5, 2, color);
      box(x + 13, y + 2 + i * 4, 5, 2, color);
    }
    box(x + 5, y + 8, 2, 2, '#ff6b5a');
    box(x + 9, y + 8, 2, 2, '#ff6b5a');
  }
}