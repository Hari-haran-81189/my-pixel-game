// art2.js: Light and the small enemies, drawn in the same style as Max.
// Load this AFTER powers.js (the enemy classes must already exist).

// ---------- helpers ----------
function pickPic(set, e) {                                // red while warning, white when hit
  if (e.flash > 0) return set.white;
  if (e.state === 'warn' && Math.floor(Game.time * 10) % 2 === 0) return set.red;
  return set.n;
}
function putPic(pic, left, top, w, flip) {                // draws a picture facing right, flipped if flip = -1
  ctx.save();
  ctx.translate(Math.round(left + w / 2), Math.round(top));
  ctx.scale(flip, 1);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(pic, -w / 2 - 1, -1);
  ctx.restore();
}

// ---------- Light, the fairy ----------
const LIGHT = [0, 1].map(f => {
  const p = makePix(12, 12);
  const wing = '#d8fbff';
  if (f === 0) { p.line(5, 6, 1, 2, wing, 2).line(7, 6, 11, 2, wing, 2); }      // wings up
  else { p.line(5, 6, 1, 9, wing, 2).line(7, 6, 11, 9, wing, 2); }              // wings down
  p.ell(6, 7.5, 1.5, 3, '#ffe680').ell(6, 3.5, 1.7, 1.7, '#fff2c8').dot(5, 11, '#ffd34d').dot(7, 11, '#ffd34d');
  return p.finish(null, { noOutline: true });
});
function drawLight(x, y, a = 1) {                        // x, y = centre of the fairy
  const g = ctx.createRadialGradient(x, y, 1, x, y, 16);
  g.addColorStop(0, `rgba(255,240,160,${0.45 * a})`); g.addColorStop(1, 'rgba(255,240,160,0)');
  box(x - 16, y - 16, 32, 32, g);
  ctx.globalAlpha = a;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(LIGHT[Math.floor(Game.time * 8) % 2], x - 7, y - 7 + Math.round(Math.sin(Game.time * 6)));
  ctx.globalAlpha = 1;
}

// ---------- Jaguar ----------
function jaguarPic(frame) {
  return picSet(32, 18, p => {
    const Y = '#e8a33a', L = '#f4cc7a', K = '!#3a2410';
    p.line(5, 8, 1, 3, Y, 2).dot(1, 2, K).dot(0, 3, K);                       // tail
    const legs = [[[8, 12], [8, 17]], [[12, 12], [12, 17]], [[20, 12], [20, 17]], [[24, 12], [24, 17]]];
    if (frame === 1) { legs[0] = [[8, 12], [4, 17]]; legs[1] = [[12, 12], [14, 17]]; legs[2] = [[20, 12], [25, 17]]; legs[3] = [[24, 12], [21, 17]]; }
    if (frame === 2) { legs[0] = [[8, 12], [11, 17]]; legs[1] = [[12, 12], [7, 17]]; legs[2] = [[20, 12], [18, 17]]; legs[3] = [[24, 12], [28, 17]]; }
    legs.forEach(([a, b]) => p.line(a[0], a[1], b[0], b[1], Y, 3));
    p.ell(14, 9, 10, 5, Y).ell(14, 11.5, 7, 2, L);                            // body and belly
    p.ell(25, 6, 5, 4, Y).rect(28, 6, 4, 3, L).rect(22, 1, 2, 3, Y).rect(26, 1, 2, 3, Y);
    p.dot(31, 6, '!#3a2410').dot(27, 4, '!#8fff6a').dot(28, 4, '!#8fff6a');
    [[8, 6], [12, 5], [16, 7], [11, 9], [19, 5], [15, 9], [6, 9]].forEach(([x, y]) => p.dot(x, y, K));   // spots
  });
}
const JAG = [jaguarPic(0), jaguarPic(1), jaguarPic(2)];
Jaguar.prototype.draw = function () {
  const f = this.state === 'charge' ? 1 + Math.floor(Game.time * 12) % 2 : 0;
  putPic(pickPic(JAG[f], this), this.x - camera, GROUND - 18, 32, this.dir);
  if (this.state === 'warn') text('!', this.x - camera + 16, GROUND - 34, 18, '#ff4d3d');
};

// ---------- Snake ----------
const SNAKE_COIL = picSet(20, 6, p => {
  p.ell(10, 3.5, 10, 2.5, '#9bd13f').ell(8, 1.5, 6, 1.5, '#7fb52e');
  [[5, 4], [9, 4], [13, 4], [7, 2], [11, 2]].forEach(([x, y]) => p.dot(x, y, '!#5f8a24'));
});
const SNAKE_HEAD = picSet(8, 7, p => {
  p.ell(4, 3.5, 4, 3, '#9bd13f').dot(5, 2, '!#1b1b1b').dot(7, 4, '!#e5484d');
});
Snake.prototype.draw = function () {
  const mid = Math.round(this.x - camera) + 10, warn = this.state === 'warn' && Math.floor(Game.time * 10) % 2 === 0;
  const pick = set => warn ? set.red : set.n;
  putPic(pick(SNAKE_COIL), mid - 10, GROUND - 6, 20, 1);
  const head = mid + this.dir * (6 + this.reach), left = Math.min(mid, head), len = Math.abs(head - mid);
  box(left, GROUND - 11, len, 4, '#17100a');                                   // neck with an outline
  box(left, GROUND - 10, len, 2, warn ? '#ff4d3d' : '#9bd13f');
  putPic(pick(SNAKE_HEAD), head - 4, GROUND - 14, 8, this.dir);
  if (this.state === 'warn') text('!', mid, GROUND - 26, 16, '#ff4d3d');
};

// ---------- Spider ----------
function spiderPic(f) {
  return picSet(16, 14, p => {
    const dy = f ? 1 : -1;
    [3, 6, 9, 12].forEach((ly, i) => {                                           // four legs each side, wiggling
      const tip = ly + (i % 2 ? dy : -dy);
      p.line(5, 8, 1, tip, '#3d2f55', 1).line(11, 8, 14, tip, '#3d2f55', 1);
    });
    p.ell(8, 9, 4.5, 3.5, '#4a3a6a').ell(8, 4.5, 3, 2.5, '#5a4880');
    p.dot(7, 4, '!#ff6b5a').dot(9, 4, '!#ff6b5a').dot(8, 9, '!#ff6b5a');
  });
}
const SPIDER = [spiderPic(0), spiderPic(1)];
Spider.prototype.draw = function () {
  const x = Math.round(this.x - camera), y = Math.round(GROUND - this.y - this.h);
  box(x + 7, 0, 1, y + 4, '#dfeee8');                                            // thread
  putPic(pickPic(SPIDER[Math.floor(Game.time * 6) % 2], this), x, y, 16, 1);
};

// ---------- Slime ----------
const SLIME = [0, 1].map(f => picSet(24, 16, p => {
  const col = '#9a6fe0';
  if (f === 0) p.ell(12, 14, 11, 9, col); else p.ell(12, 15, 12, 7.5, col);     // second frame is squashed
  p.rect(6, 8 + f, 4, 4, '!#ffffff').dot(8, 9 + f, '!#1b1b1b').dot(8, 10 + f, '!#1b1b1b');
  p.rect(14, 8 + f, 4, 4, '!#ffffff').dot(16, 9 + f, '!#1b1b1b').dot(16, 10 + f, '!#1b1b1b');
}));
Slime.prototype.draw = function () {
  const f = (this.state === 'lunge' ? 1 : Math.floor(Game.time * 2.5) % 2);
  putPic(pickPic(SLIME[f], this), this.x - camera, GROUND - 16, 24, 1);
};

// ---------- Bat ----------
const BAT = [0, 1].map(f => picSet(18, 12, p => {
  const wing = '#5d4580';
  if (f === 0) p.line(6, 5, 0, 1, wing, 2).line(6, 6, 1, 6, wing, 2).line(12, 5, 17, 1, wing, 2).line(12, 6, 16, 6, wing, 2);
  else p.line(6, 6, 0, 10, wing, 2).line(6, 5, 1, 7, wing, 2).line(12, 6, 17, 10, wing, 2).line(12, 5, 16, 7, wing, 2);
  p.ell(9, 6.5, 3.5, 4.5, '#4a3566').rect(6, 1, 2, 3, '#4a3566').rect(10, 1, 2, 3, '#4a3566');
  p.dot(8, 5, '!#ffd23f').dot(10, 5, '!#ffd23f').dot(8, 9, '!#ffffff').dot(10, 9, '!#ffffff');
}));
Bat.prototype.draw = function () {
  putPic(pickPic(BAT[Math.floor(Game.time * 8) % 2], this), this.x - camera, GROUND - this.y - 12, 18, 1);
};

// ---------- Rock imp ----------
const IMP = [0, 1].map(f => picSet(16, 24, p => {
  const col = '#b5654a';
  p.rect(4, 19, 3, 5, col).rect(9, 19, 3, 5, col).ell(8, 15, 4.5, 4.5, col);
  p.line(4, 12, 1, 18, col, 2);                                                  // left arm
  if (f === 0) p.line(12, 12, 15, 18, col, 2); else p.line(12, 12, 15, 4, col, 2);   // right arm goes up to throw
  p.ell(8, 6, 5, 5, col).rect(3, 0, 2, 3, '!#e8d8c8').rect(11, 0, 2, 3, '!#e8d8c8');
  p.rect(5, 5, 2, 2, '!#ffe066').rect(9, 5, 2, 2, '!#ffe066').rect(7, 9, 3, 1, '!#3a1d17');
}));
RockImp.prototype.draw = function () {
  putPic(pickPic(IMP[this.state === 'warn' ? 1 : 0], this), this.x - camera, GROUND - 24, 16, 1);
};

// ---------- Shadow wolf ----------
function wolfPic(frame) {
  return picSet(30, 18, p => {
    const D = '#3b3358', L = '#5a4f82';
    p.line(5, 8, 0, 4, D, 3);                                                    // bushy tail
    const legs = [[[7, 12], [7, 17]], [[11, 12], [11, 17]], [[19, 12], [19, 17]], [[23, 12], [23, 17]]];
    if (frame === 1) { legs[0] = [[7, 12], [3, 17]]; legs[1] = [[11, 12], [13, 17]]; legs[2] = [[19, 12], [24, 17]]; legs[3] = [[23, 12], [20, 17]]; }
    if (frame === 2) { legs[0] = [[7, 12], [10, 17]]; legs[1] = [[11, 12], [6, 17]]; legs[2] = [[19, 12], [17, 17]]; legs[3] = [[23, 12], [27, 17]]; }
    legs.forEach(([a, b]) => p.line(a[0], a[1], b[0], b[1], D, 3));
    p.ell(13, 9, 9, 4.5, D).ell(13, 11, 6, 1.5, L);
    p.ell(22, 6, 4.5, 3.5, D).rect(25, 6, 5, 3, D).rect(20, 0, 2, 4, D).rect(24, 0, 2, 4, D);
    p.dot(24, 4, '!#c77dff').dot(25, 4, '!#c77dff').dot(29, 6, '!#17100a').dot(27, 9, '!#ffffff').dot(29, 9, '!#ffffff');
  });
}
const WOLF = [wolfPic(0), wolfPic(1), wolfPic(2)];
ShadowWolf.prototype.draw = function () {
  const f = this.state === 'charge' ? 1 + Math.floor(Game.time * 14) % 2 : 0;
  putPic(pickPic(WOLF[f], this), this.x - camera, GROUND - 18, 30, this.dir);
};