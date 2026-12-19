// air.js: the three Air attacks. Load this AFTER play.js
const air = { axe: null, winds: [], spin: 0, tick: 0, cd: 0, practiced: false };
const SPECIAL_WAIT = 9;                              // seconds between specials

// Hide the axe in Max's hand while it is flying or spinning
const realAxe = drawAltarAxe;
drawAltarAxe = (x, y) => {
  if (Game.screen === 'play' && (air.axe || air.spin > 0)) return;
  realAxe(x, y);
};

// Damage every enemy in a box, but only once per "seen" list
function strike(left, right, bottom, top, dir, seen) {
  for (const e of enemies) {
    if (!seen.has(e) && hits(e, left, right, bottom, top)) { seen.add(e); e.damage(dir); }
  }
}

function updateAir(h, dt) {
  air.cd -= dt;
  const on = unlocked[current] === 'air';
  const free = !air.axe && air.spin <= 0 && h.dodge <= 0;
  if (on && free && Input.wasPressed('attack') && cooldown <= 0) {      // short: wind slash
    air.winds.push({ x: h.x + 12 + h.dir * 24, y: h.y + 16, dir: h.dir, left: 0.25, seen: new Set() });
  } else if (on && free && Input.wasPressed('long')) {                  // long: throw
    air.axe = { x: h.x + 12, y: h.y + 16, dir: h.dir, t: 0, back: false, seen: new Set() };
    beep(420, 0.2);
  } else if (on && free && Input.wasPressed('special') && air.cd <= 0) { // special: spin
    air.spin = 1.2; air.tick = 0; air.cd = SPECIAL_WAIT;
  }
  if (air.axe || air.spin > 0) cooldown = 0.15;        // no normal swing meanwhile

  for (const w of air.winds) {
    w.left -= dt; w.x += w.dir * 260 * dt;
    strike(w.x - 8, w.x + 8, w.y - 14, w.y + 14, w.dir, w.seen);
  }
  air.winds = air.winds.filter(w => w.left > 0);

  const a = air.axe;
  if (a) {
    a.t += dt;
    if (!a.back) {
      a.x += a.dir * 300 * dt;
      if (a.t > 0.5) { a.back = true; a.seen.clear(); }  // can hit again on the way back
    } else {
      const dx = h.x + 12 - a.x, dy = h.y + 16 - a.y, d = Math.hypot(dx, dy);
      if (d < 14) air.axe = null;                        // caught
      else { a.x += dx / d * 340 * dt; a.y += dy / d * 340 * dt; }
    }
    if (air.axe) strike(a.x - 12, a.x + 12, a.y - 12, a.y + 12, a.dir, a.seen);
  }

  if (air.spin > 0) {
    air.spin -= dt; air.tick -= dt;
    h.y = Math.max(h.y, 30); h.vy = 0; h.grounded = false;   // float in mid-air
    if (air.tick <= 0) {
      air.tick = 0.3; beep(500, 0.08);
      strike(h.x - 28, h.x + 52, h.y - 30, h.y + 55, h.dir, new Set());
    }
  }
}

function drawAir(h) {
  const colour = ELEMENTS.air.color;
  for (const w of air.winds) {
    const x = w.x - camera, y = GROUND - w.y;
    for (let i = 0; i < 3; i++) box(x - i * w.dir * 5, y - 10 + i * 8, 10, 3, colour);
  }
  function spinningAxe(x, y) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Game.time * 25);
    realAxe(0, -15);
    ctx.restore();
  }
  if (air.axe) spinningAxe(air.axe.x - camera, GROUND - air.axe.y);
  if (air.spin > 0) {
    const cx = h.x - camera + 12, cy = GROUND - h.y - 14;
    ctx.strokeStyle = colour;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, 36, Game.time * 20, Game.time * 20 + 4.5);
    ctx.stroke();
    spinningAxe(cx + Math.cos(Game.time * 20) * 26, cy + Math.sin(Game.time * 20) * 26);
  }
  if (unlocked[current] === 'air') {                     // special cooldown indicator
    box(8, 52, 52, 12, '#06120f');
    box(10, 54, 48 * (1 - Math.max(0, air.cd) / SPECIAL_WAIT), 8, air.cd > 0 ? '#4f7a6c' : colour);
    text(air.cd > 0 ? Math.ceil(air.cd) + 's' : 'L ready', 34, 58, 9, air.cd > 0 ? '#ffffff' : '#06120f');
  }
}

// Plug Air into Stage 3 and add a practice wave after the power reveal
const stage3 = { ...STAGES[3] };
STAGES[3].setup = () => {
  stage3.setup();
  Object.assign(air, { axe: null, winds: [], spin: 0, cd: 0, practiced: false });
};
STAGES[3].update = (h, oldX, dt) => {
  if (revealed) h.hp = Math.max(h.hp, 40);              // Light protects Max in practice
  updateAir(h, dt);
  stage3.update(h, oldX, dt);
  if (revealed && !air.practiced) {
    air.practiced = true;
    const side = h.x > 1500 ? -1 : 1;
    enemies.push(new Slime(h.x + side * 150), new Slime(h.x + side * 220), new Bat(h.x + side * 260));
    Dialogue.lines.push(['Light', 'First try K (LONG) and L (SPC) on these creatures!']);
    storeHero();
  }
};
STAGES[3].front = h => { stage3.front(h); drawAir(h); };

// Remember unlocked elements in the save (Stage 4 will use them)
storeHero = () => saveGame({ stage: hero.stage, x: hero.x, checkpoint: hero.checkpoint || 0, elements: unlocked });