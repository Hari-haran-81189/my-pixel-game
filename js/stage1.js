// stage1.js: checkpoints, temple goal and enemy positions
// The length of Stage 1. Change this one number to make the stage longer or shorter.
const STAGE1_LEN = 7600;
const CHECKPOINTS = [1500, 3000, 4500, 6000];
const GOAL_X = STAGE1_LEN - 180;

// Stone ledges every so often: small stairs of two or three steps
const STAGE1_LEDGES = (() => {
  const list = [];
  for (let x = 300, i = 0; x < STAGE1_LEN - 400; x += 420, i++) {
    list.push({ x, top: 40, w: 90 }, { x: x + 120, top: 80, w: 80 });
    if (i % 3 === 0) list.push({ x: x + 250, top: 44, w: 90 }, { x: x + 370, top: 88, w: 70 });
  }
  return list;
})();

// Animals are spread along the whole stage, but never right at the start,
// the checkpoints or the temple, so the player always has a calm moment
function spawnEnemies() {
  const safe = x => x > 400 && x < GOAL_X - 250 && CHECKPOINTS.every(c => Math.abs(x - c) > 170);
  const spread = (first, gap, make) => {
    for (let x = first; x < STAGE1_LEN; x += gap) if (safe(x)) enemies.push(make(x));
  };
  enemies = [];
  spread(520, 650, x => new Jaguar(x));
  spread(860, 480, x => new Snake(x));
  spread(1100, 560, x => new Spider(x));
}

function drawStage1(hero) {
  for (const x of CHECKPOINTS) {                    // flags turn gold when reached
    const sx = Math.round(x - camera);
    box(sx, GROUND - 36, 3, 36, '#d8c9a0');
    box(sx + 3, GROUND - 36, 16, 11, hero.checkpoint >= x ? '#f4d35e' : '#8b3a3a');
  }
  const t = Math.round(GOAL_X - camera);            // temple entrance
  box(t - 6, GROUND - 100, 92, 100, '#8d917f');
  box(t - 14, GROUND - 112, 108, 14, '#a5a994');
  box(t + 8, GROUND - 126, 64, 14, '#8d917f');
  box(t + 18, GROUND - 62, 44, 62, '#14120f');      // doorway
}

const JUNGLE_PLATFORMS = STAGE1_LEDGES;

STAGES[1] = {
  setup() { LEVEL_W = STAGE1_LEN + 100; PLATFORMS = JUNGLE_PLATFORMS; spawnEnemies(); },
  update(h, oldX, dt) {
    for (const e of enemies) e.update(dt, h);
    if (h.hp <= 0) {                          // back to the last checkpoint
      startStage(1, h.checkpoint || 230, h.checkpoint);
      showMessage('Try again!');
      return;
    }
    for (const x of CHECKPOINTS) {
      if (h.x >= x && x > (h.checkpoint || 0)) {
        h.checkpoint = x;
        storeHero();
        showMessage('Checkpoint!');
        beep(880, 0.2);
      }
    }
    if (h.x >= GOAL_X) { startStage(2); storeHero(); }   // into the temple
  },
  draw(h) {
    drawLevel();
    box(0, 0, W, H, `rgba(10,25,60,${Math.min(1, camera / STAGE1_LEN) * 0.3})`);   // the jungle gets darker as you go deeper
    drawStage1(h);
  }
};