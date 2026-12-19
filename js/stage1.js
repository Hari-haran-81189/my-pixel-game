// stage1.js: checkpoints, temple goal and enemy positions
const CHECKPOINTS = [980, 1540];
const GOAL_X = 2320;

function spawnEnemies() {
  enemies = [
    ...[520, 1250, 1750, 2250].map(x => new Jaguar(x)),
    ...[860, 1420, 2100].map(x => new Snake(x)),
    ...[760, 1330, 1960].map(x => new Spider(x))
  ];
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

const JUNGLE_PLATFORMS = PLATFORMS;

STAGES[1] = {
  setup() { LEVEL_W = 2400; PLATFORMS = JUNGLE_PLATFORMS; spawnEnemies(); },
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
  draw(h) { drawLevel(); drawStage1(h); }
};