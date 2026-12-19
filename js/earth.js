// earth.js: Earth attacks and the first part of Stage 6. Load AFTER thalassos.js
ELEMENTS.earth = { name: 'EARTH', color: '#a3c26b' };
const EARTH_SPECIAL_WAIT = 9, EARTH_LONG_WAIT = 0.8;     // seconds
const earth = { pillars: [], spikes: [], dust: [], cd: 0, longCd: 0 };

// Earth only hurts enemies standing on the ground (not flyers)
function groundHit(left, right, top, dir, times, seen) {
  for (const e of enemies) {
    if (e.y > 20 || seen.has(e) || !hits(e, left, right, 0, top)) continue;
    seen.add(e);
    for (let i = 0; i < times; i++) e.damage(dir);
  }
}

function updateEarth(h, dt) {
  earth.cd -= dt; earth.longCd -= dt;
  const on = unlocked[current] === 'earth';
  const free = !air.axe && air.spin <= 0 && h.dodge <= 0;
  if (on && free) {
    if (Input.wasPressed('attack') && cooldown <= 0) {                // short: plain axe + dust
      earth.dust.push({ x: h.x + 12 + h.dir * 26, t: 0.25 });
    } else if (Input.wasPressed('long') && earth.longCd <= 0) {       // long: ground rises under an enemy
      const centre = h.x + 12;
      const ahead = enemies.filter(e => e.y <= 20 && (e.x + e.w / 2 - centre) * h.dir > 0 && Math.abs(e.x - centre) < 220)
                           .sort((a, b) => Math.abs(a.x - centre) - Math.abs(b.x - centre))[0];
      earth.pillars.push({ x: ahead ? ahead.x + ahead.w / 2 : centre + h.dir * 90, delay: 0.3, t: 0.8, hit: false, dir: h.dir, seen: new Set() });
      earth.longCd = EARTH_LONG_WAIT;
      beep(140, 0.3);
    } else if (Input.wasPressed('special') && earth.cd <= 0) {        // special: row of spikes
      earth.spikes.push({ x: h.x + 12 + h.dir * 30, dir: h.dir, t: 0, seen: new Set() });
      earth.cd = EARTH_SPECIAL_WAIT;
      beep(110, 0.5);
    }
  }
  for (const p of earth.pillars) {
    p.delay -= dt; p.t -= dt;
    if (p.delay <= 0 && !p.hit) { p.hit = true; groundHit(p.x - 20, p.x + 20, 70, p.dir, 2, p.seen); }
  }
  earth.pillars = earth.pillars.filter(p => p.t > 0);
  for (const s of earth.spikes) {
    s.t += dt;
    const n = Math.min(8, Math.floor(s.t / 0.07));                    // spikes pop up one by one
    for (let i = 0; i < n; i++) groundHit(s.x + s.dir * i * 28 - 14, s.x + s.dir * i * 28 + 14, 50, s.dir, 3, s.seen);
  }
  earth.spikes = earth.spikes.filter(s => s.t < 1.1);
  for (const d of earth.dust) d.t -= dt;
  earth.dust = earth.dust.filter(d => d.t > 0);
}

function drawEarth(h) {
  const colour = ELEMENTS.earth.color;
  for (const p of earth.pillars) {
    const x = Math.round(p.x - camera);
    if (p.delay > 0) box(x - 14 + Math.round(Math.sin(Game.time * 40) * 2), GROUND - 4, 28, 4, '#6b5a3c');   // ground shakes
    else {
      const height = p.t > 0.5 ? 70 : Math.max(0, 70 * p.t / 0.5);
      box(x - 16, GROUND - height, 32, height, '#7a6a4a');
      box(x - 16, GROUND - height, 32, 5, colour);
    }
  }
  for (const s of earth.spikes) {
    const n = Math.min(8, Math.floor(s.t / 0.07)), fade = s.t > 0.8;
    for (let i = 0; i < n; i++) {
      const x = Math.round(s.x + s.dir * i * 28 - camera), hgt = fade ? 14 : 34;
      box(x - 9, GROUND - hgt, 18, hgt, '#8c7a55');
      box(x - 4, GROUND - hgt - 12, 8, 12, colour);
    }
  }
  for (const d of earth.dust) {
    for (let i = 0; i < 5; i++) box(d.x - camera + (i - 2) * 6, GROUND - 6 - (0.25 - d.t) * 40 - i % 2 * 4, 4, 4, '#8c7a55');
  }
  if (unlocked[current] === 'earth') {                                 // special cooldown indicator
    box(8, 52, 52, 12, '#06120f');
    box(10, 54, 48 * (1 - Math.max(0, earth.cd) / EARTH_SPECIAL_WAIT), 8, earth.cd > 0 ? '#5f6f3f' : colour);
    text(earth.cd > 0 ? Math.ceil(earth.cd) + 's' : 'L ready', 34, 58, 9, earth.cd > 0 ? '#ffffff' : '#06120f');
  }
}

// Plug Earth into the shared fighting code and drawing code
const waterFight = fightFrame;
fightFrame = (h, dt) => { updateEarth(h, dt); waterFight(h, dt); };
const frontBeforeEarth = STAGES[3].front;
STAGES[3].front = h => { frontBeforeEarth(h); drawEarth(h); };

// Falling rocks: a flashing mark on the ground, then a rock drops there
let fall = [], fallTimer = 0;
function addFall(x, delay) { fall.push({ x: Math.max(20, Math.min(LEVEL_W - 20, x)), t: delay, drop: 0 }); }
function updateFall(dt, h) {
  for (const f of fall) {
    f.t -= dt;
    if (f.t > 0) continue;
    f.drop += dt;
    if (f.drop >= 0.2) {                                   // the rock lands
      f.done = true; beep(90, 0.25);
      if (hits({ x: f.x - 14, y: 0, w: 28, h: 40 }, h.x + 4, h.x + 20, h.y, h.y + 32)) hurtHero(h, 15);
    }
  }
  fall = fall.filter(f => !f.done);
}
function drawFall() {
  for (const f of fall) {
    const x = Math.round(f.x - camera);
    if (f.t > 0) box(x - 15, GROUND - 3, 30, 4, Math.floor(Game.time * 8) % 2 ? '#ffb347' : '#ff4d3d');
    else box(x - 14, Math.round(f.drop / 0.2 * (GROUND - 28)) - 28, 28, 28, '#7a6f5e');
  }
}

const DEPTH_END = 2480, DEPTH_CHECKS = [800, 1700];     // Stage 6
const ROCKFALL = [{ x: 600, w: 300 }, { x: 1350, w: 350 }, { x: 2000, w: 300 }];

STAGES[6] = {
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
      ...[1100, 1800].map(x => new Bat(x))
    ];
    unlocked = ['bare', 'air', 'water', 'earth']; current = 3;       // Earth is unlocked here
    rocks = []; fall = []; fallTimer = 0; swing = cooldown = 0;
    Object.assign(air, { axe: null, winds: [], spin: 0, cd: 0 });
    Object.assign(water, { splashes: [], bolts: [], tornado: null, cd: 0 });
    Object.assign(earth, { pillars: [], spikes: [], dust: [], cd: 0, longCd: 0 });
    light.x = 40; light.y = 190;
    Dialogue.start([
      ['Light', 'The Stone Depths. Earth answers you now, Max!'],
      ['Light', 'Earth: J axe, K raises stone under an enemy, L spikes.'],
      ['Light', 'Stone only hits enemies on the ground. Use E for flyers!']
    ]);
  },
  update(h, oldX, dt) {
    fightFrame(h, dt);
    fallTimer -= dt;
    if (fallTimer <= 0 && ROCKFALL.some(z => h.x > z.x && h.x < z.x + z.w)) {   // rocks fall in these zones
      fallTimer = 1.8;
      addFall(h.x + 12 + (Math.random() - 0.3) * 120, 1.0);
    }
    updateFall(dt, h);
    if (h.hp <= 0) {
      startStage(6, h.checkpoint || 40, h.checkpoint);
      Dialogue.start([]);
      showMessage('Try again!');
      return;
    }
    for (const x of DEPTH_CHECKS) {
      if (h.x >= x && x > (h.checkpoint || 0)) {
        h.checkpoint = x; storeHero(); showMessage('Checkpoint!'); beep(880, 0.2);
      }
    }
    if (h.x > DEPTH_END) { startStage('gaiakron'); storeHero(); }
  },
  draw(h) {
    ['#1f1a16', '#2b231c', '#372d24', '#44382c'].forEach((c, i) => box(0, i * 68, W, 68, c));
    parallax(0.3, 100, (x, i) => { box(x + 20, 0, 24, 40 + i % 3 * 22, '#171310'); box(x + 26, 40 + i % 3 * 22, 12, 14, '#171310'); });
    parallax(0.6, 170, (x, i) => { box(x, 150 - i % 2 * 20, 60, 100, '#2f261e'); box(x + 10, 140 - i % 2 * 20, 40, 14, '#2f261e'); });
    box(0, GROUND, W, H - GROUND, '#3b3226');
    box(0, GROUND, W, 5, '#7f8a4a');
    for (const p of PLATFORMS) { const x = Math.round(p.x - camera); box(x, GROUND - p.top, p.w, 12, '#6b5d48'); box(x, GROUND - p.top, p.w, 4, '#a3c26b'); }
    for (const x of DEPTH_CHECKS) {
      const sx = Math.round(x - camera);
      box(sx, GROUND - 36, 3, 36, '#d8cdb0');
      box(sx + 3, GROUND - 36, 16, 11, h.checkpoint >= x ? '#f4d35e' : '#8b3a3a');
    }
    drawFall();
  },
  front: h => STAGES[3].front(h)
};