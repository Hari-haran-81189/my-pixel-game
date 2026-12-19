// basileon.js: the final boss, Basileon the Lion King. Load AFTER pyrokles.js
// Boss settings: change these numbers to make the fight easier or harder
const LION = { hp: 40, tiredTime: 1.4, fans: 3 };     // tiredTime = seconds he rests after a charge
let shots = [], ultFlash = 0;
const throne = { boss: null, won: false };

// On phones the ULT button appears only when the meter is full
TOUCH.push({ a: 'ultimate', label: 'ULT', x: 262, y: 160, w: 48, h: 48,
             show: () => Game.screen === 'play' && hero.stage === 'basileon' && ult >= 100 });

class Basileon extends Foe {
  constructor() {
    super(380, 56, 64, LION.hp);
    Object.assign(this, { maxHp: LION.hp, phase: 1, dir: -1, speedNow: 0 });
    this.setState('idle', 1.6);
  }
  damage() { this.hp--; this.flash = 0.12; beep(130, 0.1); }
  update(dt, h) {
    this.timer -= dt; this.flash -= dt;
    const third = this.maxHp / 3;
    if (this.phase === 1 && this.hp <= 2 * third) {
      this.phase = 2;
      Dialogue.start([['Basileon', 'Not bad, little human. Now feel my fire!'],
                      ['Light', 'Your power grows! Press I (ULT) when the bar is full!']]);
    } else if (this.phase === 2 && this.hp <= third) {
      this.phase = 3;
      Dialogue.start([['Basileon', 'Enough! Face the fury of the whole world!']]);
    }
    if (this.phase >= 2 && ult < 100) {
      ult = Math.min(100, ult + 3 * dt);
      if (ult >= 100) showMessage('ULTIMATE READY! (I)');
    }
    const f = [1, 1, 0.85, 0.7][this.phase];
    const cx = this.x + 28;
    if (this.state === 'idle') {
      this.dir = Math.sign(h.x + 12 - cx) || 1;
      if (this.timer <= 0) {
        const roll = Math.random();
        if (this.phase === 1 || roll < 0.4) this.setState('warnCharge', 0.9 * f);
        else if (this.phase === 2 || roll < 0.7) this.setState('warnFan', 0.7 * f);
        else this.setState('warnRocks', 0.9 * f);
      }
    } else if (this.state === 'warnCharge' && this.timer <= 0) {
      this.setState('charge', 0.8);
    } else if (this.state === 'charge') {                       // a straight rush: roll through it (Shift)
      this.x = Math.max(10, Math.min(414, this.x + this.dir * 280 * dt));
      this.contact(h, 18);
      if (this.timer <= 0) this.setState('tired', LION.tiredTime);
    } else if (this.state === 'warnFan' && this.timer <= 0) {
      const by = 44, aim = Math.atan2(h.y + 16 - by, h.x + 12 - cx);
      for (let i = 0; i < LION.fans; i++) {
        const a = aim + (i - (LION.fans - 1) / 2) * 0.28;
        shots.push({ x: cx, y: by, vx: Math.cos(a) * 150, vy: Math.sin(a) * 150 });
      }
      beep(200, 0.3);
      this.setState('tired', 0.9);
    } else if (this.state === 'warnRocks' && this.timer <= 0) {
      for (let i = 0; i < 3; i++) addFall(h.x + 12 + (i - 1) * 70, 1.0);
      this.setState('tired', 1.0);
    } else if (this.state === 'tired' && this.timer <= 0) this.setState('idle', 1.0 * f);
  }
  draw() {
    const x = Math.round(this.x), y = GROUND - 64, c = this.color('#c9892e'), d = this.dir;
    const hx = d < 0 ? x : x + 34, tired = this.state === 'tired';
    box(x + 10, y + 26, 40, 28, c);                              // body
    box(x + 4, y + 2, 48, 34, this.flash > 0 ? '#ffffff' : '#7a3b1c');   // mane
    box(hx, y + 10, 22, 22, tired ? '#e8b866' : '#e0a54a');      // face
    box(hx + (d < 0 ? 3 : 13), y + 16, 5, 5, '#ff4d3d');         // eye
    box(hx + (d < 0 ? -4 : 20), y + 22, 6, 8, '#e0a54a');        // muzzle
    box(x + 8, y - 8, 6, 14, '#e8e0c8'); box(x + 42, y - 8, 6, 14, '#e8e0c8');   // goat horns
    box(x + 4, y - 14, 6, 6, '#e8e0c8'); box(x + 46, y - 14, 6, 6, '#e8e0c8');
    box(x + 14, y + 54, 7, 6, '#4a3020'); box(x + 38, y + 54, 7, 6, '#4a3020');   // goat legs
    box(x + 12, y + 60, 11, 4, '#1a1210'); box(x + 36, y + 60, 11, 4, '#1a1210'); // hooves
    box(x + 24, y + 6, 8, 5, '#f4d35e');                          // crown
    if (this.state.startsWith('warn')) text('!', x + 28, y - 26, 20, '#ff4d3d');
  }
}

function megaBlow(h) {                                   // ULTIMATE: all four elements at once
  const boss = throne.boss, cx = h.x + 12;
  air.winds.push({ x: cx + h.dir * 24, y: h.y + 16, dir: h.dir, left: 0.25, seen: new Set() });
  water.bolts.push({ x: cx + h.dir * 10, y: h.y + 16, dir: h.dir, t: 0.6, seen: new Set() });
  water.tornado = { x: boss.x + 28, dir: h.dir, t: 3, tick: 0 };
  earth.spikes.push({ x: cx + h.dir * 30, dir: h.dir, t: 0, seen: new Set() });
  fire.storms.push({ x: boss.x + 28, t: 1.2, tick: 0 });
  fire.blasts.push({ x: cx, dir: h.dir, t: 0.5, hit: false });
  ult = 0; ultFlash = 0.5;
  beep(60, 0.8);
}

STAGES.basileon = {
  setup() {
    LEVEL_W = 480;
    PLATFORMS = [{ x: 60, top: 42, w: 80 }, { x: 340, top: 42, w: 80 }];
    throne.boss = new Basileon();
    throne.won = false;
    enemies = [throne.boss];
    shots = []; fall = []; rocks = []; geysers = []; ult = 0; ultFlash = 0;
    unlocked = ['bare', 'air', 'water', 'earth', 'fire']; current = 4;
    swing = cooldown = 0;
    Object.assign(air, { axe: null, winds: [], spin: 0, cd: 0 });
    Object.assign(water, { splashes: [], bolts: [], tornado: null, cd: 0 });
    Object.assign(earth, { pillars: [], spikes: [], dust: [], cd: 0, longCd: 0 });
    Object.assign(fire, { splashes: [], storms: [], blasts: [], cd: 0, longCd: 0 });
    light.x = 40; light.y = 190;
    Dialogue.start([
      ['Light', 'Basileon, the Lion King. The evil ruler of this world.'],
      ['Basileon', 'A human with the axe? How amusing.'],
      ['Basileon', 'The world needs one ruler, so I became it.'],
      ['Light', 'Use every element, Max! Roll (Shift) through his charge!']
    ]);
  },
  update(h, oldX, dt) {
    ultFlash -= dt;
    if (Input.wasPressed('ultimate') && ult >= 100 && throne.boss.hp > 0) megaBlow(h);
    fightFrame(h, dt);
    for (const s of shots) {
      s.x += s.vx * dt; s.y += s.vy * dt;
      if (hits({ x: s.x - 5, y: s.y - 5, w: 10, h: 10 }, h.x + 4, h.x + 20, h.y, h.y + 32)) { hurtHero(h, 12); s.y = -50; }
    }
    shots = shots.filter(s => s.y > 0 && s.x > -10 && s.x < 490);
    updateFall(dt, h);
    if (h.hp <= 0) {
      startStage('basileon');
      Dialogue.start([]);
      showMessage('Try again!');
    } else if (!throne.won && throne.boss.hp <= 0) {
      throne.won = true; enemies = []; shots = []; fall = [];
      Dialogue.start([
        ['Basileon', 'The world... is free of me. Take care of it.'],
        ['Light', 'You did it, Max! The way home is open!']
      ]);
    } else if (throne.won) {
      storeHero();
      Game.go('ending');
    }
  },
  draw() {
    ['#120a1c', '#1c1030', '#2a1744', '#3a2160'].forEach((c, i) => box(0, i * 68, W, 68, c));
    parallax(0.3, 110, (x, i) => { box(x + 20, 0, 22, 70 + i % 3 * 30, '#0b0614'); box(x, 120 - i % 2 * 25, 60, 130, '#160d26'); });
    for (let i = 0; i < 10; i++) box((i * 61) % W, 20 + (i * 37) % 120, 2, 2, 'rgba(255,230,160,0.8)');   // stars
    box(0, GROUND, W, H - GROUND, '#2a1f3a');
    box(0, GROUND, W, 5, '#f4d35e');                                                                  // golden floor
    for (const p of PLATFORMS) { box(p.x, GROUND - p.top, p.w, 12, '#5b4a7a'); box(p.x, GROUND - p.top, p.w, 4, '#f4d35e'); }
    drawFall();
    if (ultFlash > 0) box(0, 0, W, H, `rgba(255,255,255,${ultFlash * 0.6})`);
  },
  front(h) {
    STAGES[3].front(h);
    for (const s of shots) box(Math.round(s.x) - 5, Math.round(GROUND - s.y) - 5, 10, 10, '#ff8a3d');
    const b = throne.boss;
    if (b.hp > 0) {
      box(130, 8, 220, 12, '#06120f');
      box(132, 10, 216 * b.hp / b.maxHp, 8, ['', '#e5484d', '#ff8a3d', '#f4d35e'][b.phase]);
      text('BASILEON', 240, 28, 10, '#ffffff');
      if (b.phase >= 2) {                                   // ultimate meter
        box(8, 68, 52, 12, '#06120f');
        box(10, 70, 48 * ult / 100, 8, ult >= 100 ? '#f4d35e' : '#9d6bff');
        text(ult >= 100 ? 'I READY' : 'ULT', 34, 74, 9, ult >= 100 ? '#06120f' : '#ffffff');
      }
    }
  }
};

Game.screens.ending = menuScreen({
  title: 'Basileon is defeated', top: 225, back: 'home',
  lines: () => ['', '', 'The evil king has fallen.', '', 'The ending scene arrives in Step 10B.'],
  items: () => [{ label: 'Back', action: () => Game.go('home') }]
});
Game.screens.ending.click = () => Game.go('home');
Game.screens.ending.key = () => Game.go('home');