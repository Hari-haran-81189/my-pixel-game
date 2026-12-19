// ending.js: the ending scene and the credits. Load AFTER basileon.js

// Edit the credits here
const CREDITS = [
  'MYTHICAL', '', 'A story of a brave explorer', '', '',
  'Story and game design', 'The creator of this game', '',
  'Programming', 'Built step by step with Claude', '',
  'Music and sound', 'Made in code with Web Audio', '', '',
  'Special thanks', 'Everyone who played', '', '', 'THE END'
];

// Each entry: scene, who speaks, words, and optional auto = seconds before it moves on
const ENDING_SCRIPT = [
  { s: 'altar', who: 'Max', t: 'It is over, Light. Basileon has fallen.' },
  { s: 'altar', who: 'Light', t: 'The world is free, thanks to you, Max.' },
  { s: 'altar', who: 'Max', t: 'Now the axe must rest. But where?' },
  { s: 'altar', who: 'Light', t: "Here. I am the axe's spirit, Max. I always was." },
  { s: 'altar', who: 'Max', t: 'You were the axe all along?' },
  { s: 'altar', who: 'Light', t: 'I chose you, so I could guide you home.' },
  { s: 'altar', who: 'Light', t: 'Now I rest with it. A portal opens for you.' },
  { s: 'altar', who: 'Max', t: 'Thank you, Light. I will never forget you.' },
  { s: 'portal', who: '', t: 'Max stepped into the light...', auto: 4.5 },
  { s: 'camp', who: '', t: 'The Amazon forest. A quiet morning.', auto: 3.5 },
  { s: 'camp', who: 'Max', t: "It was real. Wasn't it?" },
  { s: 'camp', who: '', t: 'In his bag, something glowed softly.', auto: 4 }
];

const fin = { step: 0, stepT: 0, t: 0, credits: false, creditT: 0 };
const fakeMax = { x: 170, y: 0, dir: 1, grounded: true, moving: false, dodge: 0, hurt: 0 };

function nextEnding() {
  if (fin.t < 0.5) return;                        // ignore taps that started earlier
  fin.step++; fin.stepT = 0;
  if (fin.step >= ENDING_SCRIPT.length) { fin.credits = true; fin.creditT = 0; }
}

function templeBackground() {
  box(0, 0, W, H, '#231f2b');
  for (let i = 0; i < 5; i++) { box(i * 110 + 20, 30, 26, 220, '#342e3f'); box(i * 110 + 14, 20, 38, 10, '#443c52'); }
  box(0, GROUND, W, H - GROUND, '#55513f');
  box(0, GROUND, W, 4, '#8d8a6e');
}

Game.screens.ending = {
  enter() {
    Object.assign(fin, { step: 0, stepT: 0, t: 0, credits: false, creditT: 0 });
    camera = 0;
    saveGame({ stage: 'ending', x: 0, checkpoint: 0 });   // Continue now replays the ending
  },
  update(dt) {
    fin.t += dt; fin.stepT += dt;
    if (fin.credits) { fin.creditT += dt; return; }
    const item = ENDING_SCRIPT[fin.step];
    if (item.auto && fin.stepT > item.auto) nextEnding();
  },
  click() { if (fin.credits && fin.creditT > 4) Game.go('home'); else if (!fin.credits) nextEnding(); },
  key(code) {
    if (code === 'Escape' && fin.credits) Game.go('home');
    else if (fin.credits) { if (fin.creditT > 4) Game.go('home'); }
    else nextEnding();
  },
  draw() {
    if (fin.credits) return this.drawCredits();
    const item = ENDING_SCRIPT[fin.step], step = fin.step, tt = fin.stepT;
    fakeMax.moving = false;
    if (item.s === 'altar') {
      templeBackground();
      box(220, GROUND - 24, 60, 24, '#a5a994');          // altar
      box(212, GROUND - 30, 76, 8, '#c9c5a8');
      if (step >= 3) {                                    // the axe is placed on the altar
        const glow = step >= 6 ? Math.min(1, (step === 6 ? tt / 1.5 : 1)) : 0;
        if (glow > 0) box(236 - 30, GROUND - 90, 76, 70, `rgba(160,255,220,${0.25 * glow})`);
        drawAltarAxe(250, GROUND - 74);
      }
      let lx = 205, ly = 168 + Math.sin(fin.t * 3) * 5, a = 1;       // Light
      if (step === 6) { const p = Math.min(1, tt / 1.5); lx = 205 + 40 * p; ly = 168 - 22 * p; a = 1 - p * 0.7; }
      else if (step > 6) { lx = 245; ly = GROUND - 66; a = 0; }
      if (a > 0) {
        box(lx - 8, ly - 8, 20, 20, `rgba(255,240,160,${0.3 * a})`);
        box(lx - 2, ly - 2, 6, 6, `rgba(255,246,192,${a})`);
      }
      fakeMax.x = 170; drawHero(fakeMax);
    } else if (item.s === 'portal') {
      templeBackground();
      box(220, GROUND - 24, 60, 24, '#a5a994'); box(212, GROUND - 30, 76, 8, '#c9c5a8');
      drawAltarAxe(250, GROUND - 74);
      for (let i = 0; i < 6; i++) {                       // swirling portal
        const w = 60 - i * 8 + Math.sin(fin.t * 6 + i) * 3;
        box(400 - w / 2, GROUND - 100 + i * 4, w, 100 - i * 8, i % 2 ? '#e8fff6' : '#8ae6c4');
      }
      fakeMax.x = 170 + Math.min(1, tt / 3) * 205; fakeMax.moving = tt < 3;
      if (tt < 3.3) drawHero(fakeMax);
      box(0, 0, W, H, `rgba(255,255,255,${Math.max(0, (tt - 3) / 1.5)})`);   // fade to white
    } else {
      drawForest();                                       // the Amazon forest (menu background)
      box(0, 0, W, H, 'rgba(255,220,150,0.15)');          // morning light
      box(262, GROUND - 6, 20, 6, '#4a2c18');             // camp fire logs
      box(268, GROUND - 16 - Math.floor(fin.t * 8) % 3 * 2, 8, 12, '#ff8a3d');
      fakeMax.x = 200; drawHero(fakeMax);
      if (step >= 11) box(200, GROUND - 22 + Math.round(Math.sin(fin.t * 4) * 2), 5, 5, `rgba(180,255,230,${0.6 + 0.4 * Math.sin(fin.t * 4)})`);  // glowing bag
    }
    if (item.t) {                                         // text box
      box(20, 14, 440, 54, 'rgba(6,18,15,0.92)');
      if (item.who) text(item.who, 32, 28, 12, item.who === 'Light' ? '#fff6c0' : '#f4d35e', 'left');
      text(item.t, 32, 50, 11, '#e8f5d8', 'left');
    }
  },
  drawCredits() {
    box(0, 0, W, H, '#07110f');
    for (let i = 0; i < 20; i++) box((i * 83) % W, (i * 47 + fin.creditT * 6) % H, 2, 2, 'rgba(255,230,160,0.7)');
    const top = H - fin.creditT * 30, end = top + CREDITS.length * 22;
    CREDITS.forEach((line, i) => {
      const y = top + i * 22, big = i === 0 || line === 'THE END';
      if (y > -20 && y < H + 20) text(line, W / 2, y, big ? 26 : 12, big ? '#f4d35e' : '#e8f5d8');
    });
    if (end < 140) {                                      // credits finished
      text('Thank you for playing!', W / 2, 150, 16, '#ffffff');
      if (fin.creditT > 4) text('Tap or press a key to return', W / 2, 190, 11, '#8fb5ac');
    }
  }
};