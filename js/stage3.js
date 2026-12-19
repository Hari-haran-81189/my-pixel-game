// stage3.js: unknown forest, Light, axe attack, slimes and bats
const light = { x: 0, y: 0 };                 // the fairy guide
let swing = 0, cooldown = 0;                  // axe timers

// Box overlap. e.y is height above ground; left/right are level positions
function hits(e, left, right, bottom, top) {
  return right > e.x && left < e.x + e.w && top > e.y && bottom < e.y + e.h;
}

class Foe extends Enemy {                     // an enemy that can be defeated
  constructor(x, w, h, hp) { super(x, w, h); this.hp = hp; this.y = 0; this.flash = 0; }
  damage(fromDir) {
    this.hp--; this.flash = 0.15; this.x += fromDir * 14; beep(200, 0.1);
  }
  contact(h, amount) {
    if (hits(this, h.x + 4, h.x + 20, h.y, h.y + 32)) hurtHero(h, amount);
  }
  color(normal) {
    if (this.flash > 0) return '#ffffff';
    return this.state === 'warn' && Math.floor(Game.time * 10) % 2 === 0 ? '#ff4d3d' : normal;
  }
}

class Slime extends Foe {                     // slow patrol, then a short lunge
  constructor(x) { super(x, 24, 16, 3); this.home = x; this.state = 'patrol'; }
  update(dt, h) {
    this.timer -= dt; this.flash -= dt;
    const gap = h.x + 12 - (this.x + 12);
    if (this.state === 'patrol') {
      this.x += this.dir * 20 * dt;
      if (Math.abs(this.x - this.home) > 50) this.dir = Math.sign(this.home - this.x);
      if (Math.abs(gap) < 60) { this.dir = Math.sign(gap) || 1; this.setState('warn', 0.6); }
    } else if (this.state === 'warn' && this.timer <= 0) this.setState('lunge', 0.4);
    else if (this.state === 'lunge') {
      this.x += this.dir * 120 * dt;
      this.contact(h, 12);
      if (this.timer <= 0) this.setState('rest', 1.1);
    } else if (this.state === 'rest' && this.timer <= 0) this.setState('patrol');
  }
  draw() {
    const x = Math.round(this.x - camera), c = this.color('#8b5fd1');
    box(x, GROUND - 10, 24, 10, c);
    box(x + 4, GROUND - 16, 16, 6, c);
    box(x + 7, GROUND - 10, 3, 3, '#14120f');
    box(x + 15, GROUND - 10, 3, 3, '#14120f');
  }
}

class Bat extends Foe {                       // hovers, warns, swoops, climbs
  constructor(x) { super(x, 18, 12, 2); this.home = x; this.y = 80; }
  moveTo(x, y, speed, dt) {
    const dx = x - this.x, dy = y - this.y, d = Math.hypot(dx, dy);
    if (d <= speed * dt) { this.x = x; this.y = y; return true; }
    this.x += dx / d * speed * dt; this.y += dy / d * speed * dt;
    return false;
  }
  update(dt, h) {
    this.timer -= dt; this.flash -= dt;
    if (this.state === 'idle' && Math.abs(h.x - this.x) < 110) this.setState('warn', 0.7);
    else if (this.state === 'warn' && this.timer <= 0) {
      this.target = h.x + 3;                  // aim where Max is now
      this.setState('swoop');
    } else if (this.state === 'swoop') {
      this.contact(h, 12);
      if (this.moveTo(this.target, 8, 170, dt)) this.setState('low', 0.6);
    } else if (this.state === 'low' && this.timer <= 0) this.setState('climb');
    else if (this.state === 'climb' && this.moveTo(this.home, 80, 70, dt)) this.setState('rest', 1);
    else if (this.state === 'rest' && this.timer <= 0) this.setState('idle');
  }
  draw() {
    const x = Math.round(this.x - camera), y = Math.round(GROUND - this.y - 12);
    const c = this.color('#3b2a4d'), wing = Math.floor(Game.time * 8) % 2 ? -3 : 3;
    box(x + 5, y + 2, 8, 9, c);
    box(x - 3, y + 2 + wing, 8, 4, c);
    box(x + 13, y + 2 + wing, 8, 4, c);
    box(x + 7, y + 4, 2, 2, '#ffd23f');
    box(x + 10, y + 4, 2, 2, '#ffd23f');
  }
}

STAGES[3] = {
  setup() {
    LEVEL_W = 2000;
    PLATFORMS = [{ x: 600, top: 40, w: 80 }, { x: 1380, top: 42, w: 90 }];
    enemies = [...[500, 900, 1300, 1650].map(x => new Slime(x)),
               ...[750, 1150, 1500].map(x => new Bat(x))];
    swing = cooldown = 0;
    light.x = 80; light.y = 190;
    Dialogue.start([
      ['Light', 'I am Light, your guide. You are not in your world now.'],
      ['Light', 'Defeat the evil, and you will return home.'],
      ['Light', "Use your will to unlock the axe's powers."],
      ['Light', 'Press J (ATK) to swing. Watch for the warning flash!']
    ]);
  },
  update(h, oldX, dt) {
    swing -= dt; cooldown -= dt;
    if (Input.wasPressed('attack') && cooldown <= 0 && h.dodge <= 0) {
      swing = 0.22; cooldown = 0.4;
      beep(330, 0.08);
      const left = h.dir > 0 ? h.x + 12 : h.x - 26;          // reach in front
      for (const e of enemies) {
        if (hits(e, left, left + 38, h.y, h.y + 34)) e.damage(h.dir);
      }
    }
    for (const e of enemies) e.update(dt, h);
    enemies = enemies.filter(e => e.hp > 0);
    if (h.hp <= 0) {
      startStage(3);
      Dialogue.start([]);                     // don't repeat the intro
      showMessage('Try again!');
    } else if (h.x > 1940) {
      if (enemies.length) { h.x = 1940; showMessage('Defeat them all!'); }
      else { startStage(4); storeHero(); }   // on to the Sky Temple
    }
  },
  draw() {
    ['#241b3a', '#2d2a4f', '#2f3f5c', '#2c5261'].forEach((c, i) => box(0, i * 68, W, 68, c));
    parallax(0.3, 100, (x, i) => { box(x + 30, 100, 10, 150, '#1d2b3f'); box(x, 70 + i % 3 * 16, 70, 36, '#24364d'); });
    parallax(0.7, 180, (x, i) => { box(x + 40, 0, 18, 250, '#151c2c'); box(x, 0, 110, 14 + i % 2 * 12, '#182236'); });
    box(0, GROUND, W, H - GROUND, '#2b2438');
    box(0, GROUND, W, 5, '#4fa39a');
    for (const p of PLATFORMS) box(Math.round(p.x - camera), GROUND - p.top, p.w, 10, '#5d6a7a');
  },
  front(h) {                                  // drawn after Max
    const attacking = swing > 0;
    ctx.save();
    ctx.translate(Math.round(h.x - camera) + 12, Math.round(GROUND - h.y) - 12);
    ctx.scale(h.dir * 0.8, 0.8);
    ctx.rotate(attacking ? -1 + (1 - swing / 0.22) * 2.8 : -0.5);
    drawAltarAxe(0, -26);
    ctx.restore();
    light.x += (h.x - h.dir * 22 - light.x) * 0.05;          // Light follows
    light.y += (GROUND - h.y - 46 + Math.sin(Game.time * 3) * 4 - light.y) * 0.05;
    const x = Math.round(light.x - camera), y = Math.round(light.y);
    box(x - 5, y - 5, 12, 12, 'rgba(255,240,160,0.3)');
    box(x - 1, y - 1, 4, 4, '#fff6c0');
  }
};

Game.screens.part2 = menuScreen({
  title: 'The forest is quiet', top: 225, back: 'home',
  lines: () => ['', '', 'The axe starts to hum in your hands...', '', 'Its powers arrive in Step 5B.'],
  items: () => [{ label: 'Back', action: () => Game.go('home') }]
});
Game.screens.part2.click = () => Game.go('home');
Game.screens.part2.key = () => Game.go('home');