// stage4.js: the sky temple (Air stage). Load this AFTER air.js
const SKY_CHECKS = [1100, 1900];
const SKY_END = 2480;                          // the boss arrives in Step 6C
const GUSTS = [{ x: 650, w: 220, push: -70 }, { x: 1250, w: 220, push: 80 }, { x: 2000, w: 200, push: -70 }];

// Shared by every fighting stage: element switch, Air, axe swing, enemies
function fightFrame(h, dt) {
    if (Input.wasPressed('switch') && unlocked.length > 1) {
      current = (current + 1) % unlocked.length;
      beep(600 + current * 200, 0.1);
    }
    swing -= dt; cooldown -= dt;
    updateAir(h, dt);
    if (Input.wasPressed('attack') && cooldown <= 0 && h.dodge <= 0) {   // axe swing
      swing = 0.22; cooldown = 0.4;
      beep(330, 0.08);
      const left = h.dir > 0 ? h.x + 12 : h.x - 26;
      for (const e of enemies) if (hits(e, left, left + 38, h.y, h.y + 34)) e.damage(h.dir);
    }
    for (const e of enemies) e.update(dt, h);
    enemies = enemies.filter(e => e.hp > 0);
    updateRocks(dt, h);
}

STAGES[4] = {
  setup() {
    LEVEL_W = 2600;
    PLATFORMS = [
      { x: 300, top: 40, w: 90 },  { x: 430, top: 80, w: 80 },
      { x: 900, top: 42, w: 100 }, { x: 1020, top: 84, w: 90 },
      { x: 1480, top: 40, w: 80 }, { x: 1600, top: 80, w: 80 }, { x: 1720, top: 120, w: 90 },
      { x: 2150, top: 42, w: 110 }
    ];
    enemies = [
      ...[600, 1000, 1400, 1700, 2000, 2250].map(x => new Bat(x)),
      ...[800, 1550, 2100].map(x => new RockImp(x)),
      ...[1200, 1900].map(x => new ShadowWolf(x))
    ];
    unlocked = ['bare', 'air']; current = 1;   // Air is always available here
    rocks = []; swing = cooldown = 0;
    Object.assign(air, { axe: null, winds: [], spin: 0, cd: 0 });
    light.x = 40; light.y = 190;
    Dialogue.start([
      ['Light', 'The Sky Temple. Aeolon, the Storm Hawk, rules these winds.'],
      ['Light', 'Gusts will push you. Use them, or fight them!']
    ]);
  },
  update(h, oldX, dt) {
    fightFrame(h, dt);
    for (const g of GUSTS) {                   // wind pushes Max sideways
      if (h.x + 12 > g.x && h.x + 12 < g.x + g.w) h.x = Math.max(0, Math.min(LEVEL_W - 24, h.x + g.push * dt));
    }
    if (h.hp <= 0) {                           // back to the last checkpoint
      startStage(4, h.checkpoint || 40, h.checkpoint);
      Dialogue.start([]);
      showMessage('Try again!');
      return;
    }
    for (const x of SKY_CHECKS) {
      if (h.x >= x && x > (h.checkpoint || 0)) {
        h.checkpoint = x; storeHero(); showMessage('Checkpoint!'); beep(880, 0.2);
      }
    }
    if (h.x > SKY_END) { startStage('aeolon'); storeHero(); }
  },
  draw(h) {
    ['#9fd8f5', '#b7e3f7', '#d4f0fa', '#eaf8fc'].forEach((c, i) => box(0, i * 68, W, 68, c));
    parallax(0.2, 130, (x, i) => {             // far floating islands
      box(x + 20, 60 + i % 3 * 25, 70, 14, '#8fb8c8');
      box(x + 35, 74 + i % 3 * 25, 40, 12, '#7aa3b5');
    });
    parallax(0.5, 160, (x, i) => {             // drifting clouds
      const drift = Math.round(Game.time * 6);
      box(x + drift % 40, 120 + i % 2 * 40, 80, 14, '#ffffff');
      box(x + 14 + drift % 40, 112 + i % 2 * 40, 46, 10, '#ffffff');
    });
    box(0, GROUND, W, H - GROUND, '#6b7a8f');   // stone floor
    box(0, GROUND, W, 5, '#c8d6e5');
    for (const p of PLATFORMS) {
      const x = Math.round(p.x - camera), y = GROUND - p.top;
      box(x, y, p.w, 12, '#8d9bb0'); box(x, y, p.w, 4, '#dfe9f3');
    }
    for (const g of GUSTS) {                    // moving streaks show the wind
      for (let i = 0; i < 6; i++) {
        const dir = Math.sign(g.push);
        const gx = g.x + ((Game.time * 90 * dir + i * g.w / 6) % g.w + g.w) % g.w;
        box(Math.round(gx - camera), 150 + i * 14, 14, 2, 'rgba(255,255,255,0.8)');
      }
    }
    for (const x of SKY_CHECKS) {
      const sx = Math.round(x - camera);
      box(sx, GROUND - 36, 3, 36, '#e8f0f8');
      box(sx + 3, GROUND - 36, 16, 11, h.checkpoint >= x ? '#f4d35e' : '#8b3a3a');
    }
  },
  front: h => STAGES[3].front(h)               // axe, Light, element icon, Air effects
};

Game.screens.stage4end = menuScreen({
  title: 'The sky grows dark', top: 225, back: 'home',
  lines: () => ['', '', 'A great shadow circles above...', '', 'Aeolon arrives in Step 6C.'],
  items: () => [{ label: 'Back', action: () => Game.go('home') }]
});
Game.screens.stage4end.click = () => Game.go('home');
Game.screens.stage4end.key = () => Game.go('home');