// art4.js: the axe and the player's element effects in the new art style.
// Load this AFTER fire.js (it replaces drawAltarAxe, drawAir, drawWater, drawEarth and drawFire).

// ---------- The axe: one picture per element colour ----------
const AXE_STYLES = { bare: ['#cfd6d3', '#ffffff'], air: ['#bfffe6', '#ffffff'], water: ['#8fd3ff', '#e0f4ff'],
                     earth: ['#a3c26b', '#f0ffd0'], fire: ['#ffb347', '#fff2a0'] };
const AXES = {};
for (const [key, [blade, glow]] of Object.entries(AXE_STYLES)) {
  const p = makePix(20, 32);
  p.rect(3, 6, 3, 26, '#8a5a32');                                       // wooden handle
  for (let y = 14; y < 30; y += 4) p.rect(3, y, 3, 1, '!#5e3b1f');      // leather wraps
  p.rect(2, 30, 5, 2, '#5e3b1f');                                       // end cap
  p.rect(1, 5, 5, 4, '#8fb5ac');                                        // back spike
  p.rect(6, 3, 8, 11, blade).ell(14, 8.5, 5, 7, blade);                 // the blade
  p.line(18, 4, 19, 12, '!#ffffff', 1);                                 // shiny edge
  p.rect(9, 7, 2, 3, '!' + glow);                                       // glowing rune
  AXES[key] = p.finish(null);
}
function axeAt(x, y, key = 'bare') {                                    // same position as the old axe
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(AXES[key] || AXES.bare, Math.round(x) - 5, Math.round(y) - 2);
}
// The axe takes the colour of the element you are using. It is hidden while thrown or spinning.
drawAltarAxe = (x, y) => {
  if (Game.screen === 'play' && (air.axe || air.spin > 0)) return;
  axeAt(x, y, Game.screen === 'play' ? (unlocked[current] || 'bare') : 'bare');
};
function spinAxe(x, y, angle, alpha, key) {                             // an axe turning around its middle
  ctx.save(); ctx.globalAlpha = alpha; ctx.translate(Math.round(x), Math.round(y)); ctx.rotate(angle);
  axeAt(0, -15, key); ctx.restore();
}

// ---------- Small effect pictures ----------
const CRESCENT = (() => {                                                // a curved wind slash facing right
  const p = makePix(22, 18);
  for (let y = 0; y < 18; y++) for (let x = 0; x < 22; x++) {
    const out = ((x - 8) / 13) ** 2 + ((y - 9) / 9) ** 2, inn = ((x - 4) / 11) ** 2 + ((y - 9) / 8.5) ** 2;
    if (out <= 1 && inn > 1) p.dot(x, y, out > 0.72 ? '!#ffffff' : '!#9ee6d0');
  }
  return p.finish(null, { noOutline: true, noShade: true });
})();
function crescentAt(x, y, dir, alpha = 1, rot = 0) {
  ctx.save(); ctx.globalAlpha = alpha; ctx.translate(Math.round(x), Math.round(y)); ctx.rotate(rot); ctx.scale(dir, 1);
  ctx.imageSmoothingEnabled = false; ctx.drawImage(CRESCENT, -11, -9); ctx.restore();
}
const DROPS = [0, 1].map(f => makePix(5, 7).ell(2.5, 4.5, f ? 1.6 : 2, f ? 2 : 2.5, '#6ec6ff').rect(2, 1, 1, 2, '#9ad8ff').dot(1, 4, '!#e0f4ff').finish(null, { noOutline: true }));
const ORB = makePix(14, 12).ell(7, 6, 6.5, 5.5, '#4fb3ff').ell(7, 7, 4, 3, '#2f8fe0').rect(3, 2, 4, 2, '!#e0f4ff').dot(3, 4, '!#e0f4ff').finish(null, { noOutline: true });
const ringCache = {};
function ringPic(w) {                                                    // one ring of the tornado
  if (ringCache[w]) return ringCache[w];
  const p = makePix(w, 9);
  for (let y = 0; y < 9; y++) for (let x = 0; x < w; x++) {
    const f = ((x - w / 2 + 0.5) / (w / 2)) ** 2 + ((y - 4) / 4.4) ** 2;
    if (f <= 1 && f > 0.55) p.dot(x, y, y < 4 ? '!#e0f4ff' : '!#4fb3ff');
  }
  return (ringCache[w] = p.finish(null, { noOutline: true, noShade: true }));
}
const PILLAR = (() => {                                                  // a rising stone column
  const p = makePix(32, 70);
  p.rect(2, 6, 28, 64, '#7a6a4a').rect(2, 2, 8, 6, '#7a6a4a').rect(12, 0, 8, 8, '#7a6a4a').rect(22, 3, 8, 5, '#7a6a4a');
  p.rect(2, 2, 8, 2, '#a3c26b').rect(12, 0, 8, 2, '#a3c26b').rect(22, 3, 8, 2, '#a3c26b');
  p.rect(6, 22, 8, 4, '#8c7a55').rect(18, 40, 8, 4, '#8c7a55').rect(8, 54, 10, 4, '#8c7a55');
  p.line(14, 10, 17, 18, '!#4a3f2a', 1).line(22, 28, 20, 36, '!#4a3f2a', 1);
  return p.finish(null);
})();
const SPIKE = (() => {                                                   // a stone spike
  const p = makePix(18, 34);
  for (let y = 0; y < 34; y++) { const w = 2 + Math.round(y * 0.46); p.rect(9 - w / 2, y, w, 1, y < 9 ? '#a3c26b' : '#8c7a55'); }
  return p.finish(null);
})();
const PUFF = makePix(10, 8).ell(5, 4, 4.5, 3.5, '#c9b98a').dot(3, 2, '!#e8dcb8').finish(null, { noOutline: true });
const FLAMES = [-1, 0, 1].map(s => {                                     // flame in three flickering frames
  const p = makePix(12, 20);
  p.ell(6, 13, 5.5, 6.5, '#e5484d').ell(6 + s, 6, 3.5, 6, '#e5484d').dot(6 + s * 2, 0, '#e5484d').dot(6 + s * 2, 1, '#e5484d');
  p.ell(6, 14, 3.8, 4.6, '#ff8a3d').ell(6 + s, 9, 2.4, 4, '#ff8a3d');
  p.ell(6, 15, 2.2, 3, '#ffe066').dot(6 + s, 10, '#ffe066');
  return p.finish(null, { noOutline: true, noShade: true });
});
function flameAt(x, bottom, s, alpha = 1) {                              // s = size 1, 2, 3...
  ctx.globalAlpha = alpha; ctx.imageSmoothingEnabled = false;
  ctx.drawImage(FLAMES[Math.floor(Game.time * 10 + x * 0.13) % 3], Math.round(x - 7 * s), Math.round(bottom - 22 * s), 14 * s, 22 * s);
  ctx.globalAlpha = 1;
}
function cooldownBar(wait, left, colour, dim) {                          // the special-attack bar under the element icon
  box(8, 52, 52, 12, '#06120f');
  box(10, 54, 48 * (1 - Math.max(0, left) / wait), 8, left > 0 ? dim : colour);
  text(left > 0 ? Math.ceil(left) + 's' : 'L ready', 34, 58, 9, left > 0 ? '#ffffff' : '#06120f');
}

// ---------- AIR ----------
drawAir = h => {
  const colour = ELEMENTS.air.color;
  for (const w of air.winds) {                                           // wind slashes with a fading trail
    for (let i = 2; i >= 0; i--) crescentAt(w.x - camera - w.dir * i * 9, GROUND - w.y, w.dir, i ? 0.3 / i : 1);
  }
  const a = air.axe;
  if (a) {                                                               // thrown axe with spinning ghosts
    const move = a.back ? -a.dir : a.dir;
    for (let i = 3; i >= 1; i--) spinAxe(a.x - camera - move * i * 11, GROUND - a.y, Game.time * 25 - i * 0.7, 0.35 / i * 1.5, 'air');
    spinAxe(a.x - camera, GROUND - a.y, Game.time * 25, 1, 'air');
  }
  if (air.spin > 0) {                                                    // special: whirlwind around Max
    const cx = h.x - camera + 12, cy = GROUND - h.y - 14, ang = Game.time * 20;
    for (let i = 0; i < 3; i++) crescentAt(cx + Math.cos(ang + i * 2.09) * 28, cy + Math.sin(ang + i * 2.09) * 28, 1, 0.9, ang + i * 2.09 + Math.PI / 2);
    spinAxe(cx + Math.cos(ang) * 22, cy + Math.sin(ang) * 22, ang * 2, 1, 'air');
  }
  if (unlocked[current] === 'air') cooldownBar(SPECIAL_WAIT, air.cd, colour, '#4f7a6c');
};

// ---------- WATER ----------
drawWater = h => {
  const colour = ELEMENTS.water.color;
  for (const s of water.splashes) {                                      // splash droplets fly forward
    const p = 1 - s.t / 0.25;
    for (let i = 0; i < 8; i++) {
      const x = s.x - camera + s.dir * (8 + i * 7 * p), y = GROUND - s.y - 6 - (i % 3) * 7 + p * 8 + Math.sin(i * 2) * 3;
      ctx.drawImage(DROPS[i % 2], Math.round(x) - 3, Math.round(y) - 4);
    }
  }
  for (const b of water.bolts) {                                         // water orb with a trail of drops
    for (let i = 1; i <= 3; i++) { ctx.globalAlpha = 0.5 / i; ctx.drawImage(DROPS[i % 2], Math.round(b.x - camera - b.dir * i * 9) - 3, Math.round(GROUND - b.y) - 4); }
    ctx.globalAlpha = 1;
    ctx.drawImage(ORB, Math.round(b.x - camera) - 8, Math.round(GROUND - b.y) - 7);
  }
  const t = water.tornado;
  if (t) for (let i = 0; i < 9; i++) {                                   // tornado: rings that sway
    const w = 12 + i * 5, wob = Math.sin(Game.time * 14 + i * 0.9) * 4;
    ctx.globalAlpha = i === 8 ? 0.6 : 0.95;
    ctx.drawImage(ringPic(w), Math.round(t.x - camera - w / 2 + wob), Math.round(GROUND - 10 - i * 11));
  }
  ctx.globalAlpha = 1;
  if (unlocked[current] === 'water') cooldownBar(WATER_SPECIAL_WAIT, water.cd, colour, '#3f6f8f');
};

// ---------- EARTH ----------
drawEarth = h => {
  const colour = ELEMENTS.earth.color;
  for (const p of earth.pillars) {
    const x = Math.round(p.x - camera);
    if (p.delay > 0) {                                                   // the ground shakes and cracks first
      box(x - 14 + Math.round(Math.sin(Game.time * 40) * 2), GROUND - 4, 28, 4, '#6b5a3c');
      ctx.drawImage(PUFF, x - 5 + Math.round(Math.sin(Game.time * 30) * 6), GROUND - 12);
    } else {                                                             // the column rises out of the ground
      const hgt = Math.max(1, Math.round(p.t > 0.5 ? 70 : 70 * p.t / 0.5));
      ctx.drawImage(PILLAR, 0, 72 - hgt, 34, hgt, x - 17, GROUND - hgt, 34, hgt);
    }
  }
  for (const s of earth.spikes) {                                        // spikes pop up one after another
    const n = Math.min(8, Math.floor(s.t / 0.07)), fade = s.t > 0.8;
    for (let i = 0; i < n; i++) {
      const x = Math.round(s.x + s.dir * i * 28 - camera), grow = Math.min(1, (s.t - i * 0.07) / 0.08), hgt = Math.max(1, Math.round((fade ? 14 : 34) * grow));
      ctx.drawImage(SPIKE, 0, 36 - hgt - 1, 20, hgt + 1, x - 10, GROUND - hgt - 1, 20, hgt + 1);
    }
  }
  for (const d of earth.dust) {                                          // dust puffs from the axe
    ctx.globalAlpha = d.t / 0.25;
    for (let i = 0; i < 3; i++) ctx.drawImage(PUFF, Math.round(d.x - camera) + (i - 1) * 9 - 5, Math.round(GROUND - 10 - (0.25 - d.t) * 50 - i % 2 * 5));
    ctx.globalAlpha = 1;
  }
  if (unlocked[current] === 'earth') cooldownBar(EARTH_SPECIAL_WAIT, earth.cd, colour, '#5f6f3f');
};

// ---------- FIRE ----------
drawFire = h => {
  const colour = ELEMENTS.fire.color;
  for (const s of fire.splashes) {                                       // little flames fly forward
    const p = 1 - s.t / 0.25;
    for (let i = 0; i < 5; i++) flameAt(s.x - camera + s.dir * (10 + i * 10 * p), GROUND - s.y + 6 - (i % 2) * 8, 1, 1 - p * 0.5);
  }
  for (const s of fire.storms) for (let i = 0; i < 7; i++) {             // storm: tall flames dancing
    const hgt = 30 + Math.abs(Math.sin(Game.time * 12 + i * 2)) * 60;
    flameAt(s.x - camera - 36 + i * 12, GROUND, hgt > 70 ? 4 : hgt > 46 ? 3 : 2);
  }
  for (const b of fire.blasts) {                                         // blast: a wall of fire races forward
    const grow = 1 - b.t / 0.5, len = 130 * Math.min(1, grow * 3), n = Math.ceil(len / 18);
    for (let i = 0; i < n; i++) {
      const x = b.x - camera + b.dir * (10 + i * 18);
      flameAt(x, GROUND, i % 2 ? 4 : 5, Math.min(1, b.t * 3));
      flameAt(x + b.dir * 6, GROUND - 40, 3, Math.min(1, b.t * 3) * 0.8);
    }
    if (b.t > 0.4) box(0, 0, W, H, 'rgba(255,200,120,0.25)');
  }
  for (const e of enemies) if (e.burn > 0) flameAt(e.x - camera + e.w / 2, GROUND - e.y - e.h + 4, 1);   // burning enemies
  if (unlocked[current] === 'fire') cooldownBar(FIRE_SPECIAL_WAIT, fire.cd, colour, '#7a4a2c');
};