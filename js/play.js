// play.js: runs the current stage, plus the pause menu
let hero = makeHero();
let messageTime = 0, message = '';

function showMessage(words) { message = words; messageTime = 2; }
function drawBar(y, value, color) {
  box(8, y, 104, 9, '#06120f');
  box(10, y + 2, value, 5, color);
}
function startStage(stage, x = 40, checkpoint = 0) {
  hero = makeHero(x, stage);
  hero.checkpoint = checkpoint;
  Dialogue.start([]);
  STAGES[stage].setup();
  snapCamera(hero);
}
function startGame() { startStage(1, 230); storeHero(); Game.go('play'); }
function continueGame() {
  const data = loadGame();
  if (data.stage === 'ending') { Game.go('ending'); return; }   // finished game: watch the ending
  if (data.stage === 1) startStage(1, data.x, data.checkpoint || 0);
  else startStage(data.stage);        // puzzle rooms restart from the door
  Game.go('play');
}
function storeHero() {
  saveGame({ stage: hero.stage, x: hero.x, checkpoint: hero.checkpoint || 0 });
}

Game.screens.play = {
  enter() { Input.pressed.clear(); Input.touches.clear(); },
  update(dt) {
    if (Input.wasPressed('pause')) { Input.endFrame(); Game.go('pause'); return; }
    messageTime -= dt;
    if (!Dialogue.active) {           // the world waits while someone talks
      const oldX = hero.x;
      updateHero(hero, dt);
      STAGES[hero.stage].update(hero, oldX, dt);
    }
    updateCamera(hero, dt);
    Input.endFrame();
  },
  draw() {
    STAGES[hero.stage].draw(hero);
    for (const e of enemies) e.draw();
    drawHero(hero);
    if (hero.stage === 1) drawFront();
    STAGES[hero.stage].front?.(hero);   // axe and Light in Stage 3
    drawBar(8, hero.hp, '#e5484d');
    drawBar(20, hero.stamina, '#f4d35e');
    if (messageTime > 0) text(message, W / 2, 90, 20, '#ffffff');
    Input.draw();
    Dialogue.draw();
  }
};

Game.screens.pause = menuScreen({
  title: 'Paused', top: 110, back: 'play',
  items: () => [
    { label: 'Resume', action: () => Game.go('play') },
    { label: 'Save and quit', action: () => { storeHero(); Game.go('home'); } }
  ]
});

document.addEventListener('visibilitychange', () => {
  if (document.hidden && Game.screen === 'play') { storeHero(); Game.go('pause'); }
});