// art5.js: enemy and boss attack effects in the new art style.
// Load this AFTER art4.js. It also replaces drawFall (earth.js) and drawGeysers (fire.js).

// ---------- small pictures ----------
const centred = (pic, x, y, rot = 0, alpha = 1) => {         // draws a picture centred on x, y
  ctx.save(); ctx.globalAlpha = alpha; ctx.translate(Math.round(x), Math.round(y)); ctx.rotate(rot);
  ctx.imageSmoothingEnabled = false; ctx.drawImage(pic, -pic.width / 2, -pic.height / 2); ctx.restore();
};
const ROCK_SMALL = makePix(9, 9).ell(4.5, 4.5, 4, 4, '#9a938a').dot(3, 3, '!#cfc9bc').dot(6, 6, '!#6f695e').finish(null);
const FEATHER = makePix(12, 5).ell(6, 2.5, 5.5, 2, '#e9f2ff').line(1, 2, 11, 2, '!#9fb8d8', 1).dot(11, 2, '!#ffffff').finish(null, { noShade: true });
const BLOB = makePix(10, 10).ell(5, 5, 4.5, 4.5, '#2fb3a3').ell(5, 6, 3, 3, '#1f8f84').dot(3, 3, '!#e0fff8').dot(4, 3, '!#e0fff8').finish(null);
const BOMB = makePix(11, 11).ell(5.5, 5.5, 5, 5, '#4a2a22').dot(3, 5, '!#ffb347').dot(7, 6, '!#ffb347').dot(5, 8, '!#ff8a3d').rect(5, 0, 1, 2, '!#8a5a32').finish(null);
const ROCK_BIG = (() => {
  const p = makePix(28, 28).ell(14, 14, 13, 13, '#7a6f5e').ell(10, 10, 5, 4, '#9a8f7a').ell(19, 19, 5, 4, '#5f574a');
  p.line(8, 18, 14, 22, '!#3f392f', 1).line(17, 6, 20, 12, '!#3f392f', 1);
  return p.finish(null);
})();
const WAVE_ROCK = (() => {                                    // a chunk of earth rolling along the ground
  const p = makePix(20, 20).ell(10, 11, 9, 8, '#8c7a55').ell(8, 8, 4, 3, '#a8946a').rect(3, 3, 3, 3, '#a3c26b').rect(11, 1, 4, 3, '#a3c26b');
  p.dot(13, 12, '!#5f4f33').dot(6, 14, '!#5f4f33');
  return p.finish(null);
})();
const SPOUT = (() => {                                        // Thalassos' water spout
  const p = makePix(44, 90);
  for (let y = 0; y < 90; y++) { const w = 14 + Math.round((y / 90) * 14) + Math.round(Math.sin(y * 0.4) * 2); p.rect(22 - w / 2, y, w, 1, y % 14 < 3 ? '#bfeaff' : '#6ec6ff'); }
  p.ell(22, 5, 15, 6, '#e0f4ff').rect(17, 12, 4, 70, '!#bfeaff');
  return p.finish(null, { noShade: true });
})();
const LAVA = (() => {                                         // a lava geyser
  const p = makePix(30, 90);
  for (let y = 0; y < 90; y++) { const w = 12 + Math.round((y / 90) * 8) + Math.round(Math.sin(y * 0.5) * 2); p.rect(15 - w / 2, y, w, 1, '#ff8a3d'); p.rect(15 - w / 4, y, w / 2, 1, '#ffe066'); }
  p.ell(15, 6, 8, 6, '#ffb347');
  return p.finish(null, { noShade: true });
})();
const markCache = {};
function markPic(w, c1, c2) {                                 // a flat ring drawn on the ground as a warning
  const key = w + c1 + c2;
  if (markCache[key]) return markCache[key];
  const p = makePix(w, 9);
  for (let y = 0; y < 9; y++) for (let x = 0; x < w; x++) {
    const f = ((x - w / 2 + 0.5) / (w / 2)) ** 2 + ((y - 4) / 4.4) ** 2;
    if (f <= 1) p.dot(x, y, f > 0.6 ? '!' + c1 : '!' + c2);
  }
  return (markCache[key] = p.finish(null, { noOutline: true, noShade: true }));
}
const warnBlink = () => Math.floor(Game.time * 8) % 2 === 0;
function groundMark(x, w, c1, c2) {
  ctx.imageSmoothingEnabled = false;
  ctx.globalAlpha = 0.75 + 0.25 * Math.sin(Game.time * 14);
  ctx.drawImage(markPic(w, warnBlink() ? c1 : '#ff4d3d', c2), Math.round(x - camera - w / 2), GROUND - 7);
  ctx.globalAlpha = 1;
}
function growUp(pic, x, hgt, full) {                           // draws the bottom part of a tall picture rising from the ground
  hgt = Math.max(1, Math.min(full, Math.round(hgt)));
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(pic, 0, pic.height - hgt - 1, pic.width, hgt + 1, Math.round(x - pic.width / 2), GROUND - hgt - 1, pic.width, hgt + 1);
}

// ---------- the effects ----------
drawEnemyRocks = () => { for (const r of rocks) centred(ROCK_SMALL, r.x - camera, GROUND - r.y, Game.time * 10 + r.x); };
drawFeathers = () => { for (const f of feathers) centred(FEATHER, f.x, GROUND - f.y, Math.atan2(-f.vy, f.vx)); };
drawBlobs = () => {
  for (const b of blobs) {
    for (let i = 1; i <= 3; i++) centred(BLOB, b.x - b.vx * i * 0.03, GROUND - b.y + b.vy * i * 0.03, 0, 0.3 / i);   // a little trail
    centred(BLOB, b.x, GROUND - b.y);
  }
};
drawSlamMark = b => {
  if (b.state === 'warnSlam') {
    groundMark(b.mark, 54, '#6ec6ff', '#1b5a73');
    for (let i = 0; i < 4; i++) ctx.drawImage(DROPS[i % 2], Math.round(b.mark - camera) - 12 + i * 8, GROUND - 14 - Math.round(Math.abs(Math.sin(Game.time * 9 + i)) * 8));   // bubbling water
  } else if (b.state === 'slam') {
    growUp(SPOUT, b.mark - camera, 90 * Math.min(1, (1 - b.timer / 0.4) * 5), 90);
  }
};
drawWaves = () => {
  for (const w of waves) {
    for (let i = 1; i <= 3; i++) centred(PUFF, w.x - camera + 10 + i * 12, GROUND - 6 - i * 2, 0, 0.5 / i);        // dust behind the rock
    centred(WAVE_ROCK, w.x - camera + 10, GROUND - 10, -w.x * 0.12);                                               // it rolls
  }
};
drawGroundFlames = () => {
  for (const f of flames) {
    const a = Math.min(1, f.t * 3);
    flameAt(f.x - camera - 10, GROUND, 2, a); flameAt(f.x - camera + 10, GROUND, 2, a); flameAt(f.x - camera, GROUND, 3, a);
  }
};
function fireball(x, y, vx, vy, s) {                           // an orb with a flame tail behind it
  ctx.save(); ctx.translate(Math.round(x), Math.round(y));
  ctx.rotate(Math.atan2(-vy, vx) + Math.PI * 1.5); ctx.imageSmoothingEnabled = false;
  ctx.drawImage(FLAMES[Math.floor(Game.time * 12) % 3], -7 * s * 0.5, -3 * s, 14 * s * 0.5, 22 * s * 0.5);
  ctx.restore();
  box(Math.round(x) - 3 * s, Math.round(y) - 3 * s, 6 * s, 6 * s, '#ffb347'); box(Math.round(x) - 2 * s, Math.round(y) - 2 * s, 4 * s, 4 * s, '#ffe066');
}
drawBombs = () => {
  for (const b of bombs) {
    if (b.bomb) { centred(BOMB, b.x - camera, GROUND - b.y); flameAt(b.x - camera, GROUND - b.y - 4, 0.5); }
    else fireball(b.x - camera, GROUND - b.y, b.vx, b.vy, 1.4);
  }
};
drawShots = () => { for (const s of shots) fireball(s.x - camera, GROUND - s.y, s.vx, s.vy, 1.8); };

drawFall = () => {                                             // falling rocks: warning mark, shadow, then the rock
  for (const f of fall) {
    const x = Math.round(f.x - camera);
    if (f.t > 0) groundMark(f.x, 36, '#ffb347', '#6b5a3c');
    else {
      const p = f.drop / 0.2;
      box(x - Math.round(6 + p * 8), GROUND - 2, Math.round(12 + p * 16), 3, 'rgba(0,0,0,0.35)');                  // shadow grows
      centred(ROCK_BIG, x, Math.round(p * (GROUND - 28)) - 14, p * 6);
    }
  }
};
drawGeysers = () => {
  for (const g of geysers) {
    if (g.t > 0) { groundMark(g.x, 36, '#ffe066', '#7a2a1c'); ctx.globalAlpha = 0.6; flameAt(g.x - camera, GROUND, 1); ctx.globalAlpha = 1; }
    else {
      const hgt = 90 * Math.min(1, (0.6 - g.up) / 0.12);
      growUp(LAVA, g.x - camera, hgt, 90);
      flameAt(g.x - camera, GROUND - hgt + 10, 2);
    }
  }
};