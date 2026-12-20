// art.js: pixel-art tools and Max. Load this right AFTER player.js.
// A tiny drawing kit: make a picture from dots, rectangles, ellipses and lines,
// then finish() adds light/dark edges and a dark outline automatically.

function shade(hex, amount) {                              // amount > 0 = lighter, < 0 = darker
  const n = parseInt(hex.slice(1), 16);
  const c = [n >> 16, (n >> 8) & 255, n & 255].map(v => Math.round(amount > 0 ? v + (255 - v) * amount : v * (1 + amount)));
  return '#' + c.map(v => v.toString(16).padStart(2, '0')).join('');
}

function makePix(w, h) {
  const g = Array.from({ length: h }, () => Array(w).fill(null));
  const p = {
    w, h,
    dot(x, y, c) { x = Math.round(x); y = Math.round(y); if (x >= 0 && x < w && y >= 0 && y < h) g[y][x] = c; return p; },
    rect(x, y, rw, rh, c) { for (let j = 0; j < rh; j++) for (let i = 0; i < rw; i++) p.dot(x + i, y + j, c); return p; },
    ell(cx, cy, rx, ry, c) {
      for (let j = Math.floor(cy - ry); j <= Math.ceil(cy + ry); j++)
        for (let i = Math.floor(cx - rx); i <= Math.ceil(cx + rx); i++)
          if (((i - cx) / rx) ** 2 + ((j - cy) / ry) ** 2 <= 1) p.dot(i, j, c);
      return p;
    },
    line(x0, y0, x1, y1, c, t = 1) {                          // t = thickness
      const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
      for (let s = 0; s <= n; s++) p.rect(Math.round(x0 + (x1 - x0) * s / n - (t - 1) / 2), Math.round(y0 + (y1 - y0) * s / n - (t - 1) / 2), t, t, c);
      return p;
    },
    // Colours starting with "!" are never shaded (good for eyes). tint paints everything one colour (for flashes).
    finish(tint, opts = {}) {
      const pic = document.createElement('canvas');
      pic.width = w + 2; pic.height = h + 2;
      const gc = pic.getContext('2d');
      const P = Array.from({ length: h + 2 }, () => Array(w + 2).fill(null));
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        let c = g[y][x];
        if (!c) continue;
        const fixed = c[0] === '!';
        if (fixed) c = c.slice(1);
        if (tint && !fixed) c = tint;
        else if (!tint && !fixed && !opts.noShade) {
          if (!(g[y - 1] && g[y - 1][x])) c = shade(c, 0.22);        // top edge catches light
          else if (!(g[y + 1] && g[y + 1][x])) c = shade(c, -0.28);  // bottom edge is in shadow
        }
        P[y + 1][x + 1] = c;
      }
      for (let y = 0; y < h + 2; y++) for (let x = 0; x < w + 2; x++) {
        let c = P[y][x];
        if (!c && !opts.noOutline && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => P[y + dy] && P[y + dy][x + dx])) c = '#17100a';
        if (c) { gc.fillStyle = c; gc.fillRect(x, y, 1, 1); }
      }
      return pic;
    }
  };
  return p;
}

// A picture in three versions: normal, red (warning) and white (just hit)
function picSet(w, h, draw) {
  const make = tint => { const p = makePix(w, h); draw(p); return p.finish(tint); };
  return { n: make(), red: make('#ff4d3d'), white: make('#ffffff') };
}

// ---------- Max ----------
const MAX_COLORS = { H: '#b57a3f', h: '#7a4f28', B: '#2e1c10', S: '#f2c496', s: '#d6a070', E: '#1b1b1b',
                     C: '#d2c07e', c: '#a8975a', G: '#8a5a32', g: '#5e3b1f', T: '#4a2c18' };
const MAX_TOP = [                                           // head, hat, body and bag (20 columns wide)
  ".......hhhhhh.......", "......hHHHHHHh......", "......HHHHHHHHh.....", "......HBBBBBBBh.....",
  "..hhhhHHHHHHHHhhhh..", "...hhhhhhhhhhhhhh...", ".......sSSSSSSS.....", ".......sSSSSSSES....",
  ".......sSSSSSSSSS...", "........sSSSSSSs....", "..........ssss......", "...GGGGGCCCCCCCC....",
  "..GGGGGGTCCCCCCc....", "..GGggGGCTCCCCCc....", "..GGggGGCCTCCCCc....", "..GGGGGGCCCCCCCC....",
  "...gggggCCCCCCcc....", "....ggggTTTTTTTT...."
];
const MAX_HAND = { fwd: [16, 15], mid: [12, 16], back: [8, 16], up: [16, 11] };   // where the hand ends up
// Each leg is hip, knee, foot (x, y). "far" is the leg behind (darker), "near" is in front.
const MAX_POSES_DATA = {
  stand: { far: [[9, 0], [9, 4], [9, 8]], near: [[13, 0], [13, 4], [13, 8]], hand: 'mid' },
  run0:  { far: [[9, 0], [7, 4], [5, 7]], near: [[13, 0], [15, 4], [17, 8]], hand: 'back' },
  run1:  { far: [[9, 0], [11, 4], [7, 6]], near: [[13, 0], [13, 4], [12, 8]], hand: 'mid' },
  run2:  { far: [[9, 0], [12, 4], [15, 8]], near: [[13, 0], [10, 4], [7, 7]], hand: 'fwd' },
  run3:  { far: [[9, 0], [9, 4], [10, 8]], near: [[13, 0], [13, 4], [9, 6]], hand: 'mid' },
  jump:  { far: [[9, 0], [8, 3], [6, 6]], near: [[13, 0], [15, 3], [16, 6]], hand: 'up' }
};

function makeMaxPose(topShift, pose) {
  const p = makePix(22, 30);
  const leg = (pts, colour) => {
    const [hip, knee, foot] = pts;
    p.line(1 + hip[0], 20 + hip[1], 1 + knee[0], 20 + knee[1], colour, 3);
    p.line(1 + knee[0], 20 + knee[1], 1 + foot[0], 20 + foot[1], colour, 3);
    p.rect(1 + foot[0] - 2, 20 + foot[1], 5, 2, '#3a2414');                 // boot
    p.dot(1 + foot[0] + 3, 20 + foot[1] + 1, '#3a2414');
  };
  leg(pose.far, '#47603a');
  leg(pose.near, '#6a8450');
  MAX_TOP.forEach((row, j) => [...row].forEach((ch, i) => { if (MAX_COLORS[ch]) p.dot(1 + i, 2 + topShift + j, MAX_COLORS[ch]); }));
  const [hx, hy] = MAX_HAND[pose.hand], sx = 1 + 11, sy = 2 + topShift + 12;  // the arm: sleeve, then hand
  p.line(sx, sy, 1 + hx - 1, 2 + topShift + hy - 1, MAX_COLORS.C, 2);
  p.rect(1 + hx - 1, 2 + topShift + hy - 1, 2, 2, MAX_COLORS.S);
  return p.finish(null, { noShade: true });
}
const MAX_POSES = {
  stand: makeMaxPose(0, MAX_POSES_DATA.stand), standb: makeMaxPose(1, MAX_POSES_DATA.stand),   // standb = breathing
  run0: makeMaxPose(0, MAX_POSES_DATA.run0), run1: makeMaxPose(0, MAX_POSES_DATA.run1),
  run2: makeMaxPose(0, MAX_POSES_DATA.run2), run3: makeMaxPose(0, MAX_POSES_DATA.run3),
  jump: makeMaxPose(0, MAX_POSES_DATA.jump)
};

// Replaces the old drawHero from player.js (same position, same size)
drawHero = h => {
  if (h.hurt > 0 && Math.floor(Game.time * 12) % 2) return;       // blink when hit
  let pose = 'stand', lift = 0;
  if (!h.grounded) pose = 'jump';
  else if (h.moving) {
    const k = Math.floor(Game.time * 9) % 4;                       // 4-step run cycle
    pose = 'run' + k;
    lift = k % 2;                                                  // body rises a little while a leg passes under
  } else if (Math.floor(Game.time * 2) % 2) pose = 'standb';
  ctx.save();
  ctx.translate(Math.round(h.x - camera) + 12, Math.round(GROUND - h.y) - 16 - lift);
  ctx.scale(h.dir, 1);                                             // flip when facing left
  if (h.dodge > 0) {                                               // spinning, see-through roll
    ctx.globalAlpha = 0.6;
    ctx.rotate((1 - h.dodge / 0.35) * Math.PI * 2);
    ctx.scale(0.8, 0.8);
    pose = 'jump';
  }
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(MAX_POSES[pose], -12, -16);
  ctx.restore();
};