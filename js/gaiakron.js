// gaiakron.js: boss Gaiakron, the Stone Warden. Load AFTER earth.js
// Boss settings: change these numbers to make the fight easier or harder
const WARDEN = { hp: 30, stuckTime: 1.6, boulders: 3 };   // stuckTime = seconds his fist stays stuck
let waves = [];
const keep = { boss: null, won: false };

class Gaiakron extends Foe {
  constructor() {
    super(400, 56, 90, WARDEN.hp);
    Object.assign(this, { maxHp: WARDEN.hp, phase: 1, dir: -1 });
    this.setState('idle', 1.8);
  }
  damage() { this.hp--; this.flash = 0.12; beep(100, 0.1); }
  update(dt, h) {
    this.timer -= dt; this.flash -= dt;
    if (this.phase === 1 && this.hp <= this.maxHp / 2) {
      this.phase = 2;
      Dialogue.start([['Gaiakron', 'The mountain will bury you!']]);
    }
    const f = this.phase === 2 ? 0.75 : 1;
    if (this.state === 'idle' && this.timer <= 0) {
      if (this.phase === 2 && Math.random() < 0.4) this.setState('warnBoulder', 0.9 * f);
      else this.setState('warnSlam', 1.0 * f);
    } else if (this.state === 'warnSlam' && this.timer <= 0) {
      this.setState('slam', 0.3);
      waves.push({ x: this.x - 70, vx: -170 });                     // a wave rolls left: jump it!
      if (hits({ x: this.x - 70, y: 0, w: 74, h: 40 }, h.x + 4, h.x + 20, h.y, h.y + 32)) hurtHero(h, 18);
      beep(80, 0.4);
    } else if (this.state === 'slam' && this.timer <= 0) {
      this.setState('stuck', WARDEN.stuckTime);                     // fist stuck: strike him now
    } else if (this.state === 'warnBoulder' && this.timer <= 0) {
      for (let i = 0; i < WARDEN.boulders; i++) addFall(h.x + 12 + (i - (WARDEN.boulders - 1) / 2) * 70, 1.0);
      this.setState('stuck', 1.0);
    } else if (this.state === 'stuck' && this.timer <= 0) this.setState('idle', 1.0 * f);
  }
  draw() {
    const x = Math.round(this.x - camera), y = GROUND - 90, c = this.color('#6f6a5e');
    const up = this.state === 'warnSlam' || this.state === 'warnBoulder';
    box(x + 8, y + 30, 40, 60, c);                                   // body
    box(x + 14, y + 6, 28, 26, c);                                   // head
    box(x + 18, y + 16, 8, 4, '#ffb347');                            // eyes
    box(x + 30, y + 16, 8, 4, '#ffb347');
    box(x - 16, up ? y - 6 : GROUND - 30, 20, up ? 56 : 30, '#5d584d');   // arm and fist
    if (this.state === 'stuck') box(x + 22, y + 50, 12, 12, '#ffb347');   // glowing core
    box(x + 44, y + 36, 16, 40, '#5d584d');                          // back arm
    if (up) text('!', x + 28, y - 18, 18, '#ff4d3d');
  }
}

STAGES.gaiakron = {
  setup() {
    LEVEL_W = 480;
    PLATFORMS = [{ x: 60, top: 42, w: 80 }, { x: 200, top: 42, w: 80 }];
    keep.boss = new Gaiakron();
    keep.won = false;
    enemies = [keep.boss];
    waves = []; fall = []; rocks = [];
    unlocked = ['bare', 'air', 'water', 'earth']; current = 3;
    swing = cooldown = 0;
    Object.assign(air, { axe: null, winds: [], spin: 0, cd: 0 });
    Object.assign(water, { splashes: [], bolts: [], tornado: null, cd: 0 });
    Object.assign(earth, { pillars: [], spikes: [], dust: [], cd: 0, longCd: 0 });
    light.x = 40; light.y = 190;
    Dialogue.start([
      ['Light', 'Gaiakron, the Stone Warden. His slam sends a wave!'],
      ['Light', 'Jump the wave, then strike while his fist is stuck!']
    ]);
  },
  update(h, oldX, dt) {
    fightFrame(h, dt);
    h.x = Math.min(h.x, 360);                  // the Warden's wall
    for (const w of waves) {
      w.x += w.vx * dt;
      if (hits({ x: w.x, y: 0, w: 20, h: 16 }, h.x + 4, h.x + 20, h.y, h.y + 32)) { hurtHero(h, 14); w.x = -50; }
    }
    waves = waves.filter(w => w.x > -30);
    updateFall(dt, h);
    if (h.hp <= 0) {
      startStage('gaiakron');
      Dialogue.start([]);
      showMessage('Try again!');
    } else if (!keep.won && keep.boss.hp <= 0) {
      keep.won = true; enemies = []; waves = []; fall = [];
      Dialogue.start([
        ['Gaiakron', 'The stone... remembers you. Carry it well.'],
        ['Light', 'Earth is yours, Max! Only Fire remains.']
      ]);
    } else if (keep.won) {
      storeHero();
      startStage(7);
      storeHero();
    }
  },
  draw() {
    ['#1b1613', '#251d18', '#30261f', '#3b2f26'].forEach((c, i) => box(0, i * 68, W, 68, c));
    parallax(0.3, 110, (x, i) => { box(x + 20, 0, 26, 50 + i % 3 * 24, '#14100d'); box(x, 150 - i % 2 * 20, 50, 100, '#241c16'); });
    box(0, GROUND, W, H - GROUND, '#3b3226');
    box(0, GROUND, W, 5, '#7f8a4a');
    for (const p of PLATFORMS) { box(p.x, GROUND - p.top, p.w, 12, '#6b5d48'); box(p.x, GROUND - p.top, p.w, 4, '#a3c26b'); }
    for (const w of waves) {                                          // ground waves
      box(Math.round(w.x), GROUND - 16, 20, 16, '#8c7a55');
      box(Math.round(w.x) + 4, GROUND - 24, 12, 8, '#a3c26b');
    }
    drawFall();
  },
  front(h) {
    STAGES[3].front(h);
    const b = keep.boss;
    if (b.hp > 0) {
      box(150, 8, 180, 12, '#06120f');
      box(152, 10, 176 * b.hp / b.maxHp, 8, b.phase === 2 ? '#ff7b3d' : '#9a8f6a');
      text('GAIAKRON', 240, 28, 10, '#ffffff');
    }
  }
};