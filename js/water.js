// water.js: Water attacks and the first part of Stage 5. Load AFTER aeolon.js
ELEMENTS.water = { name: 'WATER', color: '#6ec6ff' };
const WATER_SPECIAL_WAIT = 10;                 // seconds between tornadoes
const water = { splashes: [], bolts: [], tornado: null, cd: 0 };

function updateWater(h, dt) {
  water.cd -= dt;
  const on = unlocked[current] === 'water';
  const free = !air.axe && air.spin <= 0 && h.dodge <= 0;
  if (on && free) {
    if (Input.wasPressed('attack') && cooldown <= 0) {            // short: axe + splash
      water.splashes.push({ x: h.x + 12, y: h.y + 16, dir: h.dir, t: 0.25, seen: new Set() });
    } else if (Input.wasPressed('long')) {                        // long: water bolt, axe stays in hand
      water.bolts.push({ x: h.x + 12 + h.dir * 10, y: h.y + 16, dir: h.dir, t: 0.6, seen: new Set() });
      beep(380, 0.15);
    } else if (Input.wasPressed('special') && water.cd <= 0) {    // special: small tornado
      water.tornado = { x: h.x + 12 + h.dir * 50, dir: h.dir, t: 3, tick: 0 };
      water.cd = WATER_SPECIAL_WAIT;
      beep(260, 0.4);
    }
  }
  for (const s of water.splashes) {
    s.t -= dt;
    const left = s.dir > 0 ? s.x : s.x - 62;
    strike(left, left + 62, s.y - 22, s.y + 22, s.dir, s.seen);
  }
  water.splashes = water.splashes.filter(s => s.t > 0);

  for (const b of water.bolts) {
    b.t -= dt; b.x += b.dir * 220 * dt;
    strike(b.x - 6, b.x + 6, b.y - 8, b.y + 8, b.dir, b.seen);
    if (b.seen.size) { for (const e of b.seen) e.damage(b.dir); b.t = 0; }   // hits for 2
  }
  water.bolts = water.bolts.filter(b => b.t > 0);

  const t = water.tornado;
  if (t) {
    t.t -= dt; t.tick -= dt; t.x += t.dir * 40 * dt;
    for (const e of enemies) {
      if (!hits(e, t.x - 24, t.x + 24, 0, 100) || e.maxHp) continue;   // bosses are not pulled
      e.x += Math.sign(t.x - (e.x + e.w / 2)) * 50 * dt;
    }
    if (t.tick <= 0) { t.tick = 0.5; strike(t.x - 20, t.x + 20, 0, 100, t.dir, new Set()); }
    if (t.t <= 0) water.tornado = null;
  }
}

function drawWater(h) {
  const colour = ELEMENTS.water.color;
  for (const s of water.splashes) {
    const p = 1 - s.t / 0.25;
    for (let i = 0; i < 6; i++) {
      box(s.x - camera + s.dir * (8 + i * 9 * p), GROUND - s.y - 4 - i % 3 * 7 + p * 6, 4, 4, i % 2 ? colour : '#e0f4ff');
    }
  }
  for (const b of water.bolts) {
    box(b.x - camera - 6, GROUND - b.y - 5, 12, 8, colour);
    box(b.x - camera - 3, GROUND - b.y - 3, 6, 4, '#e0f4ff');
  }
  const t = water.tornado;
  if (t) for (let i = 0; i < 8; i++) {
    const w = 10 + i * 5, wob = Math.sin(Game.time * 14 + i) * 4;
    box(t.x - camera - w / 2 + wob, GROUND - 10 - i * 12, w, 6, i % 2 ? colour : '#e0f4ff');
  }
  if (unlocked[current] === 'water') {                            // special cooldown indicator
    box(8, 52, 52, 12, '#06120f');
    box(10, 54, 48 * (1 - Math.max(0, water.cd) / WATER_SPECIAL_WAIT), 8, water.cd > 0 ? '#3f6f8f' : colour);
    text(water.cd > 0 ? Math.ceil(water.cd) + 's' : 'L ready', 34, 58, 9, water.cd > 0 ? '#ffffff' : '#06120f');
  }
}

// Plug Water into the shared fighting code and the shared drawing code
const airFight = fightFrame;
fightFrame = (h, dt) => { updateWater(h, dt); airFight(h, dt); };
const frontBefore = STAGES[3].front;
STAGES[3].front = h => { frontBefore(h); drawWater(h); };

const POND_END = 2480, POND_CHECKS = [800, 1700];       // Stage 5
const CURRENTS = [{ x: 600, w: 200, push: -60 }, { x: 1400, w: 260, push: 70 }, { x: 2000, w: 220, push: -70 }];

STAGES[5] = {
  setup() {
    LEVEL_W = 2600;
    PLATFORMS = [
      { x: 350, top: 40, w: 90 },  { x: 470, top: 80, w: 80 },  { x: 950, top: 42, w: 100 },
      { x: 1180, top: 40, w: 90 }, { x: 1500, top: 42, w: 100 }, { x: 1620, top: 84, w: 90 },
      { x: 2100, top: 40, w: 100 }, { x: 2250, top: 80, w: 80 }
    ];
    enemies = [
      ...[500, 900, 1250, 1650, 2000].map(x => new Slime(x)),
      ...[700, 1150, 1550, 2300].map(x => new Bat(x)),
      ...[1000, 1900].map(x => new RockImp(x)),
      ...[1300, 2150].map(x => new ShadowWolf(x))
    ];
    unlocked = ['bare', 'air', 'water']; current = 2;      // Water is unlocked here
    rocks = []; swing = cooldown = 0;
    Object.assign(air, { axe: null, winds: [], spin: 0, cd: 0 });
    Object.assign(water, { splashes: [], bolts: [], tornado: null, cd: 0 });
    light.x = 40; light.y = 190;
    Dialogue.start([
      ['Light', 'The Drowned Reaches. Water answers you now, Max!'],
      ['Light', 'Water: J splashes, K shoots a bolt, L calls a tornado.'],
      ['Light', 'Press E (SWAP) to change between Axe, Air and Water.']
    ]);
  },
  update(h, oldX, dt) {
    fightFrame(h, dt);
    for (const c of CURRENTS) {                            // water currents push Max
      if (h.x + 12 > c.x && h.x + 12 < c.x + c.w) h.x = Math.max(0, Math.min(LEVEL_W - 24, h.x + c.push * dt));
    }
    if (h.hp <= 0) {
      startStage(5, h.checkpoint || 40, h.checkpoint);
      Dialogue.start([]);
      showMessage('Try again!');
      return;
    }
    for (const x of POND_CHECKS) {
      if (h.x >= x && x > (h.checkpoint || 0)) {
        h.checkpoint = x; storeHero(); showMessage('Checkpoint!'); beep(880, 0.2);
      }
    }
    if (h.x > POND_END) { startStage('thalassos'); storeHero(); }
  },
  draw(h) {
    ['#0f2a3f', '#14405a', '#1b5a73', '#237487'].forEach((c, i) => box(0, i * 68, W, 68, c));
    parallax(0.3, 110, (x, i) => { box(x + 30, 90, 8, 160, '#0e3347'); box(x, 70 + i % 3 * 14, 70, 30, '#12435a'); });
    for (let i = 0; i < 12; i++) {                              // drifting bubbles
      box((i * 53) % W, (H - (Game.time * (14 + i * 3) + i * 40) % H), 3, 3, 'rgba(200,240,255,0.5)');
    }
    box(0, GROUND, W, H - GROUND, '#17394a');
    box(0, GROUND, W, 5, '#4fb3b0');
    for (const p of PLATFORMS) { const x = Math.round(p.x - camera); box(x, GROUND - p.top, p.w, 12, '#4a7a86'); box(x, GROUND - p.top, p.w, 4, '#7fd6c6'); }
    for (const c of CURRENTS) for (let i = 0; i < 6; i++) {     // streaks show the current
      const dir = Math.sign(c.push), cx = c.x + ((Game.time * 80 * dir + i * c.w / 6) % c.w + c.w) % c.w;
      box(Math.round(cx - camera), 150 + i * 14, 14, 2, 'rgba(160,230,255,0.8)');
    }
    for (const x of POND_CHECKS) {
      const sx = Math.round(x - camera);
      box(sx, GROUND - 36, 3, 36, '#d8e8f0');
      box(sx + 3, GROUND - 36, 16, 11, h.checkpoint >= x ? '#f4d35e' : '#8b3a3a');
    }
  },
  front: h => STAGES[3].front(h)
};