// menu.js: all menu screens

// Draws a filled rectangle (our basic "pixel" brush)
function box(x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

// Pixel-art forest at night, drawn with blocks
function drawForest() {
  ['#0b1d26', '#0f2a30', '#143a38', '#1b4a3e'].forEach((c, i) => box(0, i * 60, W, 60, c));
  box(384, 24, 32, 32, '#e8f5d8');                       // moon
  box(378, 30, 44, 20, '#e8f5d8');
  function tree(x, base, size, color) {                  // stepped pine tree
    for (let i = 0; i < 5; i++) {
      const w = size * (i + 1) / 2;
      box(x - w / 2, base - (5 - i) * size / 2, w, size / 2 + 1, color);
    }
    box(x - 3, base, 6, 20, color);
  }
  for (let i = 0; i < 14; i++) tree(i * 38, 215 + (i % 3) * 8, 24, '#10302a');   // far trees
  for (let i = 0; i < 8; i++) tree(i * 72 - 10, 250 + (i % 2) * 8, 34, '#091c19'); // near trees
  box(0, 250, W, 20, '#06120f');                         // ground
}

// Glowing axe stuck in the ground
function drawAxe(x, y) {
  const r = 46 + Math.sin(Game.time * 2) * 6;            // pulsing glow
  const g = ctx.createRadialGradient(x, y + 12, 4, x, y + 12, r);
  g.addColorStop(0, 'rgba(160,255,220,0.65)');
  g.addColorStop(1, 'rgba(160,255,220,0)');
  box(x - r, y + 12 - r, r * 2, r * 2, g);
  box(x - 3, y, 6, 74, '#8a5a32');                       // handle
  box(x + 3, y + 4, 10, 18, '#cfe8e0');                  // blade
  box(x + 13, y - 2, 8, 30, '#cfe8e0');
  box(x + 21, y - 6, 4, 38, '#ffffff');                  // sharp edge
  box(x - 11, y + 8, 8, 10, '#8fb5ac');                  // back of head
}

// Builds a menu screen from a title, some text lines and a list of buttons
function menuScreen({ title, lines = () => [], items, top, back, home }) {
  return {
    selected: 0,
    enter() { this.selected = 0; },
    buttons() {                                          // positions of buttons
      return items().map((item, i) => ({ ...item, x: 165, y: top + i * 27, w: 150, h: 22 }));
    },
    draw() {
      drawForest();
      if (home) {
        drawAxe(405, 160);
        text(title, W / 2 + 3, 68, 48, '#06120f');       // title shadow
        text(title, W / 2, 65, 48, '#f4d35e');
      } else {
        box(60, 14, 360, 244, 'rgba(6,18,15,0.88)');
        text(title, W / 2, 40, 22, '#f4d35e');
        lines().forEach((l, i) => text(l, W / 2, 70 + i * 17, 11, '#e8f5d8'));
      }
      this.buttons().forEach((b, i) => {
        const on = i === this.selected && !b.disabled;
        box(b.x, b.y, b.w, b.h, on ? '#f4d35e' : '#143a38');
        const color = b.disabled ? '#5d756c' : on ? '#06120f' : '#e8f5d8';
        text(b.label, W / 2, b.y + 12, 12, color);
      });
    },
    // which button is under the pointer (-1 if none)
    hit(x, y) {
      return this.buttons().findIndex(b =>
        !b.disabled && x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h);
    },
    press(i) {
      const b = this.buttons()[i];
      if (!b || b.disabled) return;
      beep(660);
      b.action();
    },
    pointerMove(x, y) { const i = this.hit(x, y); if (i >= 0) this.selected = i; },
    click(x, y) { const i = this.hit(x, y); if (i >= 0) { this.selected = i; this.press(i); } },
    key(code) {
      const list = this.buttons();
      const move = (code === 'ArrowDown' || code === 'KeyS') ? 1
                 : (code === 'ArrowUp' || code === 'KeyW') ? -1 : 0;
      if (move) {                                        // skip disabled buttons
        do this.selected = (this.selected + move + list.length) % list.length;
        while (list[this.selected].disabled);
        beep(330, 0.04);
      }
      if (['Enter', 'Space', 'KeyJ'].includes(code)) this.press(this.selected);
      if (code === 'Escape' && back) Game.go(back);
    }
  };
}

const backButton = () => [{ label: 'Back', action: () => Game.go('home') }];
const S = Game.settings;

Game.screens.home = menuScreen({
  title: 'MYTHICAL', home: true, top: 112,
  items: () => [
    { label: 'New game', action: () => startGame() },
    { label: 'Continue', disabled: !hasSave(), action: () => continueGame() },               // enabled in Step 1B
    { label: 'Settings', action: () => Game.go('settings') },
    { label: 'How to play', action: () => Game.go('howTo') },
    { label: 'Credits', action: () => Game.go('credits') }
  ]
});

Game.screens.settings = menuScreen({
  title: 'Settings', top: 105, back: 'home',
  lines: () => [`Volume: ${S.volume} / 10`],
  items: () => [
    { label: `Sound: ${S.sound ? 'on' : 'off'}`, action: () => S.sound = !S.sound },
    { label: 'Volume up', action: () => S.volume = Math.min(10, S.volume + 1) },
    { label: 'Volume down', action: () => S.volume = Math.max(0, S.volume - 1) },
    { label: 'Controls', action: () => Game.go('controls') },
    ...backButton()
  ]
});

Game.screens.controls = menuScreen({
  title: 'Controls', top: 225, back: 'settings',
  lines: () => [
    'Move: A / D or arrows', 'Jump: W or Space', 'Dodge: Shift', 'Attack: J',
    'Long-range: K', 'Special: L', 'Switch element: E', 'Ultimate: I', 'Pause: Esc'
  ],
  items: () => [{ label: 'Back', action: () => Game.go('settings') }]
});

Game.screens.howTo = menuScreen({
  title: 'How to play', top: 225, back: 'home',
  lines: () => [
    'Watch for the warning flash,', 'then dodge or jump.', '',
    'Dodging costs stamina.', '',
    'Master the axe and its elements', 'to defeat evil and get home.'
  ],
  items: backButton
});

Game.screens.credits = menuScreen({
  title: 'Credits', top: 225, back: 'home',
  lines: () => ['', 'Mythical', '', 'A game by me,', 'built step by step with Claude.'],
  items: backButton
});