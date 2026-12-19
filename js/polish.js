// polish.js: visual polish (sparks, shake, glow, dust, vignette). Load this LAST.
// Switch any effect off by setting it to false
const POLISH = { particles: true, shake: true, glow: true, vignette: true, hitstop: 0.04 };

let parts = [], shake = 0, hitstop = 0, dustT = 0, trailT = 0;
let prevGrounded = true, prevEnemies = [];

function hexRgb(hex) {                                   // '#ff8a3d' -> '255,138,61'
  const n = parseInt(hex.slice(1), 16);
  return `${n >> 16},${(n >> 8) & 255},${n & 255}`;
}
function burst(x, y, n, colors, speed, size = 3) {       // x, y are level positions (y = height)
  if (!POLISH.particles) return;
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, v = speed * (0.4 + Math.random() * 0.6);
    parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v + speed * 0.3,
                 t: 0.4 + Math.random() * 0.3, max: 0.7, size, color: colors[i % colors.length] });
  }
}
function addShake(seconds) { if (POLISH.shake) shake = Math.max(shake, seconds); }
function elementColour() { return (ELEMENTS[unlocked[current]] || ELEMENTS.bare).color; }

// Max gets sparks and a shake when he is hit
const plainHurt = hurtHero;
hurtHero = (h, damage) => {
  const before = h.hp;
  plainHurt(h, damage);
  if (h.hp < before) { burst(h.x + 12, h.y + 16, 10, ['#ff4d3d', '#ffffff'], 140); addShake(0.25); }
};

// A soft glow around Max in the colour of his current element
const plainDrawHero = drawHero;
drawHero = h => {
  if (POLISH.glow && Game.screen === 'play' && unlocked[current] && unlocked[current] !== 'bare') {
    const cx = h.x - camera + 12, cy = GROUND - h.y - 16, r = 28 + Math.sin(Game.time * 4) * 3;
    const g = ctx.createRadialGradient(cx, cy, 2, cx, cy, r), rgb = hexRgb(elementColour());
    g.addColorStop(0, `rgba(${rgb},0.35)`); g.addColorStop(1, `rgba(${rgb},0)`);
    box(cx - r, cy - r, r * 2, r * 2, g);
  }
  plainDrawHero(h);
};

const play = Game.screens.play, playUpdate = play.update, playDraw = play.draw;
play.update = dt => {
  if (hitstop > 0) { hitstop -= dt; return; }              // a tiny freeze when a hit lands
  playUpdate(dt);
  shake -= dt;

  for (const e of enemies) {                               // hit sparks, boss shake
    if (e.flash > (e._pf || 0) + 0.05) {
      burst(e.x + e.w / 2, e.y + e.h / 2, 6, ['#ffffff', elementColour()], 120);
      if (e.maxHp) hitstop = POLISH.hitstop;
    }
    e._pf = e.flash;
    if (e.maxHp && e.state !== e._ps && ['slam', 'charge', 'dive', 'run'].includes(e.state)) addShake(0.2);
    e._ps = e.state;
  }
  for (const e of prevEnemies) {                           // enemy defeated: burst
    if (!enemies.includes(e) && e.hp <= 0) {
      const big = !!e.maxHp;
      burst(e.x + e.w / 2, e.y + e.h / 2, big ? 36 : 14, ['#ffffff', '#ffe066', elementColour()], big ? 220 : 130, big ? 4 : 3);
      addShake(big ? 0.6 : 0.1);
    }
  }
  prevEnemies = enemies.slice();
  if (ultFlash > 0.45) addShake(0.5);                      // the ultimate shakes the screen

  if (!Dialogue.active) {                                  // dust and trails
    dustT -= dt; trailT -= dt;
    if (hero.grounded && hero.moving && !(hero.dodge > 0) && dustT <= 0) {
      dustT = 0.14; burst(hero.x + 12 - hero.dir * 6, 2, 2, ['#c9b98a', '#a89a86'], 30, 2);
    }
    if (hero.grounded && !prevGrounded) burst(hero.x + 12, 2, 6, ['#c9b98a', '#a89a86'], 60, 2);   // landing
    if (hero.dodge > 0 && trailT <= 0) { trailT = 0.04; burst(hero.x + 12, hero.y + 14, 2, ['#e8f5d8', elementColour()], 20, 3); }
    prevGrounded = hero.grounded;
  }

  for (const p of parts) { p.t -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy -= 320 * dt; }
  parts = parts.filter(p => p.t > 0 && p.y > -4);
  if (parts.length > 300) parts.splice(0, parts.length - 300);              // never too many
};

const vignette = (() => {                                   // dark edges, made once
  const g = ctx.createRadialGradient(W / 2, H / 2, 110, W / 2, H / 2, 300);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.28)');
  return g;
})();

play.draw = () => {
  const shaking = shake > 0 && POLISH.shake;
  if (shaking) {
    ctx.save();
    const m = Math.min(4, shake * 16);
    ctx.translate(Math.round((Math.random() - 0.5) * 2 * m), Math.round((Math.random() - 0.5) * 2 * m));
  }
  playDraw();
  for (const p of parts) {                                  // particles
    ctx.globalAlpha = Math.max(0, Math.min(1, p.t / 0.4));
    box(Math.round(p.x - camera), Math.round(GROUND - p.y), p.size, p.size, p.color);
  }
  ctx.globalAlpha = 1;
  if (POLISH.vignette) box(0, 0, W, H, vignette);
  if (shaking) ctx.restore();
};

// Clear effects when a new stage starts
const plainStart = startStage;
startStage = (...args) => { parts = []; shake = 0; hitstop = 0; prevEnemies = []; plainStart(...args); };