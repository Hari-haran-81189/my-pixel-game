// player.js: Max's pixel art, movement, jump and dodge
const GROUND = 250;          // y position of the floor
const PX = 2;                // size of one sprite pixel

// Each letter is one coloured pixel, "." is empty. Max faces right.
const COLORS = { H: '#a9713d', h: '#4a2c18', S: '#f0c090', E: '#1b1b1b',
                 C: '#cdbb7a', B: '#6b4226', b: '#3a2414', P: '#566b45', O: '#2b1c12' };
const BODY = [
  '....HHHH....', '...HHHHHH...', '...hhhhhh...', '.HHHHHHHHHH.',
  '...SSSSSS...', '...SSSESE...', '....SSSS....', '..BBCCCC....',
  '.BBBCCCCC...', '.BBBCCCCSS..', '.BBBCCCC....', '..BBbbbb....'
];
const LEGS = {
  stand: ['....PPPP....', '....PP.PP...', '....PP.PP...', '....OOO.OOO.'],
  run1:  ['...PPPPPP...', '..PP....PP..', '.PP......PP.', '.OO......OOO'],
  run2:  ['....PPPP....', '.....PPP....', '.....PP.....', '.....OOO....'],
  jump:  ['...PPPPPP...', '...PP..PP...', '..OOO..OOO..', '............']
};

function makeHero(x = 230, stage = 1) {
  return { x, stage, y: 0, vy: 0, dir: 1, moving: false, grounded: true,
           hp: 100, stamina: 100, hurt: 0,   // health, energy, safe time after a hit
           coyote: 0, buffer: 0,            // make jumping feel forgiving
           dodge: 0, cooldown: 0, invincible: false };
}

function updateHero(h, dt) {
  const move = (Input.down('right') ? 1 : 0) - (Input.down('left') ? 1 : 0);
  const onGround = h.grounded;
  h.coyote = onGround ? 0.1 : h.coyote - dt;                       // jump just after leaving ground
  h.buffer = Input.wasPressed('jump') ? 0.1 : h.buffer - dt;       // jump pressed a bit early
  h.cooldown -= dt;
  h.hurt -= dt;
  h.stamina = Math.min(100, h.stamina + 25 * dt);   // stamina refills

  if (Input.wasPressed('dodge') && onGround && h.cooldown <= 0 && h.stamina >= 30) {
    h.stamina -= 30;
    h.dodge = 0.35;          // roll lasts 0.35 s
    h.cooldown = 0.7;        // wait before the next roll
    beep(240, 0.12);
  }
  h.invincible = h.dodge > 0;   // enemies will check this in Step 3

  if (h.invincible) {
    h.dodge -= dt;
    h.x += h.dir * 220 * dt;
  } else {
    if (move) h.dir = move;
    h.x += move * 110 * dt;
  }
  h.moving = move !== 0;

  if (h.buffer > 0 && h.coyote > 0) {
    h.vy = 270; h.buffer = 0; h.coyote = 0; h.dodge = 0;
    beep(520);
  }
  if (h.vy > 90 && !Input.down('jump')) h.vy = 90;   // short tap = small jump
  h.vy -= 750 * dt;                                  // gravity
  const before = h.y;                                // height before moving
  h.y += h.vy * dt;
  h.x = Math.max(0, Math.min(LEVEL_W - 12 * PX, h.x));
  const floor = floorUnder(h, before);
  h.grounded = h.vy <= 0 && h.y <= floor;
  if (h.grounded) { h.y = floor; h.vy = 0; }
}

// Highest surface under Max that he was already above
function floorUnder(h, height) {
  let floor = 0;
  for (const p of PLATFORMS) {
    const over = h.x + 20 > p.x && h.x + 4 < p.x + p.w;
    if (over && height >= p.top && p.top > floor) floor = p.top;
  }
  return floor;
}

function drawHero(h) {
  if (h.hurt > 0 && Math.floor(Game.time * 12) % 2) return;   // blink when hit
  let legs = LEGS.stand, bob = 0;
  if (!h.grounded) legs = LEGS.jump;
  else if (h.moving) legs = [LEGS.run1, LEGS.stand, LEGS.run2, LEGS.stand][Math.floor(Game.time * 10) % 4];
  else bob = Math.floor(Game.time * 2) % 2;          // slow breathing when idle

  ctx.save();
  ctx.translate(Math.round(h.x - camera) + 6 * PX, Math.round(GROUND - h.y) - 8 * PX);  // centre of Max
  ctx.scale(h.dir, 1);                               // flip when facing left
  if (h.dodge > 0) {                                 // spinning, see-through roll
    ctx.globalAlpha = 0.6;
    ctx.rotate((1 - h.dodge / 0.35) * Math.PI * 2);
    ctx.scale(0.8, 0.8);
  }
  const paint = (rows, top, shift) => rows.forEach((row, j) => [...row].forEach((c, i) => {
    if (COLORS[c]) box((i - 6) * PX, (top + j - 8) * PX + shift, PX, PX, COLORS[c]);
  }));
  paint(BODY, 0, bob);
  paint(legs, 12, 0);
  ctx.restore();
}