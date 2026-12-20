// art3.js: the five bosses, drawn in the same style as Max. Load this AFTER basileon.js.

function pickBoss(set, e) {                               // white when hit, red while about to attack
  if (e.flash > 0) return set.white;
  if (e.state.startsWith('warn') && Math.floor(Game.time * 10) % 2 === 0) return set.red;
  return set.n;
}
const isWarning = e => e.state.startsWith('warn');

// ---------- Aeolon, the Storm Hawk (48 x 30) ----------
function aeolonPic(f) {                                    // 0 = wings up, 1 = wings down, 2 = wings folded (diving)
  return picSet(48, 30, p => {
    const W = '#a89a86', D = '#7d6b58', L = '#d8ccb4';
    if (f === 0) p.line(22, 12, 8, 1, W, 6).line(27, 12, 20, 0, W, 5);
    else if (f === 1) p.line(22, 15, 8, 28, W, 6).line(27, 16, 20, 29, W, 5);
    else p.line(24, 13, 3, 9, W, 5).line(26, 15, 4, 15, W, 4);
    p.line(14, 16, 2, 19, '#5d4e3f', 4).line(14, 14, 3, 14, '#5d4e3f', 3);          // tail feathers
    p.ell(24, 16, 10, 6, D).ell(25, 19, 7, 3, L).ell(36, 11, 5, 4, D);                // body, chest, head
    p.rect(40, 10, 6, 3, '#f4d35e').dot(45, 13, '#f4d35e').dot(46, 12, '#c9a73a');    // beak
    p.dot(38, 9, '!#ff4d3d').dot(39, 9, '!#ff4d3d').rect(33, 5, 3, 2, D);             // eye, crest
    p.rect(22, 21, 2, 4, '#f4d35e').rect(28, 21, 2, 4, '#f4d35e');                    // talons
  });
}
const AEOLON = [0, 1, 2].map(aeolonPic);
Aeolon.prototype.draw = function () {
  const dive = this.state === 'dive' || this.state === 'low';
  const f = dive ? 2 : Math.floor(Game.time * 8) % 2;
  const left = Math.round(this.x - camera), top = Math.round(GROUND - this.y - 30);
  putPic(pickBoss(AEOLON[f], this), left, top, 48, this.dir);
  if (isWarning(this)) text('!', left + 24, top - 10, 18, '#ff4d3d');
};

// ---------- Thalassos, the Drowned Serpent (head 48 x 36, neck to the ground) ----------
function thalassosPic(open) {
  return picSet(48, 36, p => {
    const G = '#2f8f83', D = '#1f6f66', F = '#2fb3a3';
    p.line(14, 12, 9, 2, F, 3).line(22, 10, 19, 1, F, 3);                              // head fins
    p.ell(24, 21, 16, 10, G).rect(34, 18, 12, 7, G).ell(40, 21, 6, 4, G);              // head and snout
    p.rect(32, open ? 28 : 25, 14, open ? 6 : 3, D);                                   // lower jaw
    if (open) p.rect(34, 25, 11, 3, '!#17100a');                                       // open mouth
    for (let i = 0; i < 4; i++) p.dot(35 + i * 3, open ? 28 : 25, '!#ffffff');         // teeth
    p.rect(28, 12, 6, 6, '!#ffe066').rect(30, 13, 2, 4, '!#17100a');                   // big eye with a slit
    p.dot(44, 19, '!#17100a');
  });
}
const THAL = [thalassosPic(false), thalassosPic(true)];
Thalassos.prototype.draw = function () {
  const x = Math.round(this.x - camera), y = Math.round(GROUND - this.y - this.h), neckTop = y + this.h - 4;
  box(x + 13, neckTop, 22, GROUND - neckTop, '#17100a');                               // neck with outline
  box(x + 14, neckTop, 20, GROUND - neckTop, '#1f6f66');
  for (let n = neckTop + 4; n < GROUND; n += 8) box(x + 14, n, 20, 3, '#2f8f83');       // belly scales
  box(x + 14, neckTop, 3, GROUND - neckTop, '#2a8277');
  putPic(pickBoss(THAL[this.state === 'warnSpit' ? 1 : 0], this), x - 8, y, 48, this.dir);
  if (this.state === 'warnSpit') text('!', x + 20, y - 8, 18, '#ff4d3d');
};

// ---------- Gaiakron, the Stone Warden (56 x 90, arms drawn separately) ----------
const GAIA = picSet(56, 90, p => {
  const S = '#6f6a5e', M = '#a3c26b';
  p.ell(8, 36, 8, 7, S).ell(48, 36, 8, 7, S);                                          // shoulders
  p.rect(10, 30, 36, 50, S).rect(14, 76, 12, 14, S).rect(30, 76, 12, 14, S);           // body and legs
  p.rect(14, 4, 28, 28, S);                                                            // head
  p.rect(18, 15, 8, 3, '!#ffb347').rect(31, 15, 8, 3, '!#ffb347').rect(22, 24, 12, 2, '!#3a352d');
  [[14, 40, 8], [30, 56, 10], [20, 68, 6]].forEach(([x, y, l]) => p.line(x, y, x + l, y + 3, '!#4a463d', 1));   // cracks
  [[12, 34], [40, 33], [16, 6], [38, 7], [24, 60]].forEach(([x, y]) => p.rect(x, y, 3, 2, M));              // moss
});
const GAIA_ARM_UP = picSet(20, 56, p => { p.rect(2, 0, 16, 16, '#6f6a5e').rect(5, 16, 10, 40, '#6f6a5e').rect(4, 8, 4, 2, '#a3c26b'); });
const GAIA_ARM_DOWN = picSet(20, 30, p => { p.rect(5, 0, 11, 14, '#6f6a5e').rect(0, 12, 20, 18, '#6f6a5e').rect(3, 14, 4, 2, '#a3c26b'); });
const GAIA_BACK = picSet(16, 40, p => { p.rect(2, 0, 12, 40, '#5d584d'); });
Gaiakron.prototype.draw = function () {
  const x = Math.round(this.x - camera), y = GROUND - 90, up = this.state === 'warnSlam' || this.state === 'warnBoulder';
  putPic(pickBoss(GAIA_BACK, this), x + 44, y + 36, 16, 1);
  putPic(pickBoss(GAIA, this), x, y, 56, 1);
  putPic(pickBoss(up ? GAIA_ARM_UP : GAIA_ARM_DOWN, this), x - 16, up ? y - 6 : GROUND - 30, 20, 1);
  if (this.state === 'stuck') {                                                        // glowing core
    const glow = 0.5 + 0.5 * Math.sin(Game.time * 10);
    box(x + 21, y + 49, 14, 14, '#17100a');
    box(x + 22, y + 50, 12, 12, glow > 0.5 ? '#ffd27a' : '#ffb347');
  }
  if (up) text('!', x + 28, y - 18, 18, '#ff4d3d');
};

// ---------- Pyrokles, the Ember Drake (52 x 30) ----------
function pyroklesPic(f) {
  return picSet(52, 30, p => {
    const R = '#c8402c', W = '#8b2a1c', B = '#e8d8c8';
    if (f === 0) p.line(20, 11, 11, 0, W, 5).line(20, 11, 27, 0, W, 5);                // wings up
    else p.line(20, 16, 11, 29, W, 5).line(20, 16, 27, 29, W, 5);                      // wings down
    p.line(14, 17, 2, 22, W, 4).dot(1, 22, '#ff8a3d').dot(0, 21, '#ffe066');           // tail with a flame tip
    p.ell(26, 15, 12, 6, R).ell(27, 18, 8, 3, '#e8a070').line(31, 14, 38, 11, R, 5);   // body, belly, neck
    p.ell(40, 11, 6, 5, R).rect(44, 12, 8, 4, R).rect(36, 4, 3, 6, B).rect(41, 4, 3, 6, B);
    p.dot(42, 10, '!#ffe066').dot(43, 10, '!#ffe066').dot(50, 13, '!#17100a');
    p.rect(20, 20, 3, 5, W).rect(30, 20, 3, 5, W);
  });
}
const PYRO = [pyroklesPic(0), pyroklesPic(1)];
Pyrokles.prototype.draw = function () {
  const left = Math.round(this.x - camera), top = Math.round(GROUND - this.y - 30);
  putPic(pickBoss(PYRO[Math.floor(Game.time * 8) % 2], this), left, top, 52, this.dir);
  if (isWarning(this)) text('!', left + 20, top - 12, 18, '#ff4d3d');
};

// ---------- Basileon, the Lion King (56 x 78) ----------
function basileonPic(pose) {                                // 'n' normal, 'open' roaring, 'tired' resting
  return picSet(56, 78, p => {
    const M = '#7a3b1c', Y = '#c9892e', F = '#e0a54a', H = '#e8e0c8', Hoof = '#1a1210', Leg = '#4a3020';
    p.line(9, 50, 2, 44, Y, 3).ell(2, 43, 2, 3, M);                                      // tail with a tuft
    p.line(33, 60, 37, 68, Leg, 5).line(37, 68, 32, 74, Leg, 4).rect(29, 74, 9, 4, Hoof);   // goat legs and hooves
    p.line(15, 60, 11, 68, Leg, 5).line(11, 68, 15, 74, Leg, 4).rect(11, 74, 9, 4, Hoof);
    p.ell(24, 51, 15, 12, Y).ell(25, 56, 10, 4, '#e8b866');                              // body and belly
    p.ell(26, 30, 22, 18, M);                                                            // mane
    p.line(22, 14, 17, 6, H, 4).line(17, 6, 22, 1, H, 3).line(34, 13, 40, 6, H, 4).line(40, 6, 36, 1, H, 3);   // goat horns
    p.ell(38, 28, 10, 9, F).rect(44, 29, 10, 7, F).dot(53, 30, '!#3a1d17');            // face and muzzle
    p.rect(24, 10, 14, 5, '#f4d35e').dot(25, 8, '#f4d35e').dot(29, 7, '#f4d35e').dot(33, 8, '#f4d35e').dot(37, 8, '#f4d35e');   // crown
    if (pose === 'tired') p.rect(40, 25, 4, 1, '!#17100a'); else p.rect(40, 24, 3, 3, '!#ff4d3d');   // eye
    if (pose === 'open') p.rect(45, 35, 8, 5, '!#3a1d17').dot(46, 35, '!#ffffff').dot(51, 35, '!#ffffff');
    else p.rect(46, 35, 7, 1, '!#3a1d17');
    p.line(30, 44, 40, 53, Y, 5).rect(39, 52, 5, 3, '!#e8e0c8');                      // front paw with claws
  });
}
const BASIL = { n: basileonPic('n'), open: basileonPic('open'), tired: basileonPic('tired') };
Basileon.prototype.draw = function () {
  const x = Math.round(this.x), set = this.state === 'tired' ? BASIL.tired : this.state === 'warnFan' ? BASIL.open : BASIL.n;
  putPic(pickBoss(set, this), x, GROUND - 78, 56, this.dir);
  if (isWarning(this)) text('!', x + 28, GROUND - 90, 20, '#ff4d3d');
};