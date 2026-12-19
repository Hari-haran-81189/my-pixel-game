// fire.js: Fire attacks and the first part of Stage 7. Load AFTER gaiakron.js
ELEMENTS.fire = { name: 'FIRE', color: '#ff8a3d' };
const FIRE_SPECIAL_WAIT = 10, FIRE_LONG_WAIT = 3;        // seconds
const fire = { splashes: [], storms: [], blasts: [], cd: 0, longCd: 0 };

function updateFire(h, dt) {
  fire.cd -= dt; fire.longCd -= dt;
  const on = unlocked[current] === 'fire';
  const free = !air.axe && air.spin <= 0 && h.dodge <= 0;
  if (on && free) {
    if (Input.wasPressed('attack') && cooldown <= 0) {              // short: axe + fire splash (burns)
      fire.splashes.push({ x: h.x + 12, y: h.y + 16, dir: h.dir, t: 0.25, seen: new Set() });
    } else if (Input.wasPressed('long') && fire.longCd <= 0) {      // long: fire storm
      fire.storms.push({ x: h.x + 12 + h.dir * 110, t: 1.2, tick: 0 });
      fire.longCd = FIRE_LONG_WAIT;
      beep(200, 0.4);
    } else if (Input.wasPressed('special') && fire.cd <= 0) {       // special: intense blast
      fire.blasts.push({ x: h.x + 12, dir: h.dir, t: 0.5, hit: false });
      fire.cd = FIRE_SPECIAL_WAIT;
      beep(90, 0.6);
    }
  }
  for (const s of fire.splashes) {
    s.t -= dt;
    const left = s.dir > 0 ? s.x : s.x - 62;
    for (const e of enemies) {
      if (!s.seen.has(e) && hits(e, left, left + 62, s.y - 22, s.y + 22)) {
        s.seen.add(e); e.damage(s.dir);
        if (!e.maxHp) e.burn = 1.5;                                 // bosses do not burn
      }
    }
  }
  fire.splashes = fire.splashes.filter(s => s.t > 0);
  for (const s of fire.storms) {
    s.t -= dt; s.tick -= dt;
    if (s.tick <= 0) {                                              // flames hurt every 0.4 s, flyers too
      s.tick = 0.4;
      for (const e of enemies) if (hits(e, s.x - 40, s.x + 40, 0, 110)) e.damage(0);
    }
  }
  fire.storms = fire.storms.filter(s => s.t > 0);
  for (const b of fire.blasts) {
    b.t -= dt;
    if (!b.hit) {
      b.hit = true;
      const left = b.dir > 0 ? b.x : b.x - 130;
      for (const e of enemies) if (hits(e, left, left + 130, 0, 120)) for (let i = 0; i < 4; i++) e.damage(b.dir);
    }
  }
  fire.blasts = fire.blasts.filter(b => b.t > 0);
  for (const e of enemies) {                                        // burning enemies keep taking damage
    if (!(e.burn > 0)) continue;
    e.burn -= dt; e.burnTick = (e.burnTick || 0) - dt;
    if (e.burnTick <= 0) { e.burnTick = 0.75; e.damage(0); }
  }
}

function drawFire(h) {
  const colour = ELEMENTS.fire.color;
  for (const s of fire.splashes) {
    const p = 1 - s.t / 0.25;
    for (let i = 0; i < 6; i++) {
      box(s.x - camera + s.dir * (8 + i * 9 * p), GROUND - s.y - 4 - i % 3 * 7 + p * 4, 4, 4, i % 2 ? colour : '#ffe066');
    }
  }
  for (const s of fire.storms) for (let i = 0; i < 7; i++) {
    const hgt = 30 + Math.abs(Math.sin(Game.time * 12 + i * 2)) * 60;
    box(s.x - camera - 36 + i * 12, GROUND - hgt, 10, hgt, i % 2 ? colour : '#ffb347');
    box(s.x - camera - 33 + i * 12, GROUND - hgt * 0.6, 4, hgt * 0.6, '#ffe066');
  }
  for (const b of fire.blasts) {
    const grow = 1 - b.t / 0.5, len = 130 * Math.min(1, grow * 3);
    const left = b.dir > 0 ? b.x : b.x - len;
    box(left - camera, GROUND - 100 * (1 - grow * 0.4), len, 100 * (1 - grow * 0.4), colour);
    box(left - camera + (b.dir > 0 ? 0 : len * 0.2), GROUND - 60, len * 0.8, 60, '#ffe066');
    if (b.t > 0.4) box(0, 0, W, H, 'rgba(255,200,120,0.25)');
  }
  for (const e of enemies) if (e.burn > 0) {                        // little flame over burning enemies
    box(e.x - camera + e.w / 2 - 3, GROUND - e.y - e.h - 8 - Math.floor(Game.time * 10) % 3 * 2, 6, 8, colour);
  }
  if (unlocked[current] === 'fire') {                               // special cooldown indicator
    box(8, 52, 52, 12, '#06120f');
    box(10, 54, 48 * (1 - Math.max(0, fire.cd) / FIRE_SPECIAL_WAIT), 8, fire.cd > 0 ? '#7a4a2c' : colour);
    text(fire.cd > 0 ? Math.ceil(fire.cd) + 's' : 'L ready', 34, 58, 9, fire.cd > 0 ? '#ffffff' : '#06120f');
  }
}

// Plug Fire into the shared fighting code and drawing code
const earthFight = fightFrame;
fightFrame = (h, dt) => { updateFire(h, dt); earthFight(h, dt); };
const frontBeforeFire = STAGES[3].front;
STAGES[3].front = h => { frontBeforeFire(h); drawFire(h); };

// Lava geysers: a flashing mark on the ground, then lava shoots up there
let geysers = [], geyserTimer = 0;
function addGeyser(x, delay) { geysers.push({ x: Math.max(20, Math.min(LEVEL_W - 20, x)), t: delay, up: 0.6, sound: false }); }
function updateGeysers(dt, h) {
  for (const g of geysers) {
    g.t -= dt;
    if (g.t > 0) continue;
    if (!g.sound) { g.sound = true; beep(100, 0.3); }
    g.up -= dt;
    if (hits({ x: g.x - 14, y: 0, w: 28, h: 90 }, h.x + 4, h.x + 20, h.y, h.y + 32)) hurtHero(h, 15);
  }
  geysers = geysers.filter(g => g.up > 0);
}
function drawGeysers() {
  for (const g of geysers) {
    const x = Math.round(g.x - camera);
    if (g.t > 0) box(x - 15, GROUND - 3, 30, 4, Math.floor(Game.time * 8) % 2 ? '#ffe066' : '#ff4d3d');
    else {
      const hgt = 90 * Math.min(1, (0.6 - g.up) / 0.12);
      box(x - 14, GROUND - hgt, 28, hgt, '#ff8a3d');
      box(x - 7, GROUND - hgt, 14, hgt, '#ffe066');
    }
  }
}

const EMBER_END = 2480, EMBER_CHECKS = [800, 1700];     // Stage 7
const ERUPT = [{ x: 600, w: 300 }, { x: 1350, w: 350 }, { x: 2000, w: 300 }];

STAGES[7] = {
  setup() {
    LEVEL_W = 2600;
    PLATFORMS = [
      { x: 350, top: 40, w: 90 },  { x: 470, top: 80, w: 80 },  { x: 950, top: 42, w: 100 },
      { x: 1180, top: 40, w: 90 }, { x: 1500, top: 42, w: 100 }, { x: 1620, top: 84, w: 90 },
      { x: 2100, top: 40, w: 100 }, { x: 2250, top: 80, w: 80 }
    ];
    enemies = [
      ...[450, 850, 1150, 1600, 2000].map(x => new Slime(x)),
      ...[650, 1000, 1300, 1900, 2200].map(x => new ShadowWolf(x)),
      ...[900, 1250, 2350].map(x => new RockImp(x)),
      ...[750, 1100, 1800, 2300].map(x => new Bat(x))
    ];
    unlocked = ['bare', 'air', 'water', 'earth', 'fire']; current = 4;   // Fire is unlocked here
    rocks = []; fall = []; geysers = []; geyserTimer = 0; swing = cooldown = 0;
    Object.assign(air, { axe: null, winds: [], spin: 0, cd: 0 });
    Object.assign(water, { splashes: [], bolts: [], tornado: null, cd: 0 });
    Object.assign(earth, { pillars: [], spikes: [], dust: [], cd: 0, longCd: 0 });
    Object.assign(fire, { splashes: [], storms: [], blasts: [], cd: 0, longCd: 0 });
    light.x = 40; light.y = 190;
    Dialogue.start([
      ['Light', 'The Ember Plains. Fire answers you now, Max!'],
      ['Light', 'Fire: J burning axe, K fire storm, L fire blast.'],
      ['Light', 'Burning enemies keep taking damage. Great against swarms!']
    ]);
  },
  update(h, oldX, dt) {
    fightFrame(h, dt);
    geyserTimer -= dt;
    if (geyserTimer <= 0 && ERUPT.some(z => h.x > z.x && h.x < z.x + z.w)) {   // geysers in these zones
      geyserTimer = 1.8;
      addGeyser(h.x + 12 + (Math.random() - 0.3) * 120, 1.0);
    }
    updateGeysers(dt, h);
    if (h.hp <= 0) {
      startStage(7, h.checkpoint || 40, h.checkpoint);
      Dialogue.start([]);
      showMessage('Try again!');
      return;
    }
    for (const x of EMBER_CHECKS) {
      if (h.x >= x && x > (h.checkpoint || 0)) {
        h.checkpoint = x; storeHero(); showMessage('Checkpoint!'); beep(880, 0.2);
      }
    }
    if (h.x > EMBER_END) { startStage('pyrokles'); storeHero(); }
  },
  draw(h) {
    ['#2a0f0f', '#3d1612', '#54201a', '#6e2c1f'].forEach((c, i) => box(0, i * 68, W, 68, c));
    parallax(0.3, 120, (x, i) => { box(x, 110 + i % 3 * 18, 90, 140, '#1f0c0b'); box(x + 20, 96 + i % 3 * 18, 50, 18, '#1f0c0b'); });
    for (let i = 0; i < 14; i++) {                                  // rising embers
      box((i * 47) % W, H - (Game.time * (20 + i * 4) + i * 31) % H, 2, 2, 'rgba(255,170,80,0.8)');
    }
    box(0, GROUND, W, H - GROUND, '#3a1d17');
    box(0, GROUND, W, 5, '#c8552b');
    for (const p of PLATFORMS) { const x = Math.round(p.x - camera); box(x, GROUND - p.top, p.w, 12, '#5a3a30'); box(x, GROUND - p.top, p.w, 4, '#e0763a'); }
    for (const x of EMBER_CHECKS) {
      const sx = Math.round(x - camera);
      box(sx, GROUND - 36, 3, 36, '#e8d8c8');
      box(sx + 3, GROUND - 36, 16, 11, h.checkpoint >= x ? '#f4d35e' : '#8b3a3a');
    }
    drawGeysers();
  },
  front: h => STAGES[3].front(h)
};