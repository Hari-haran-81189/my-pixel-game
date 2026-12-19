// stage2.js: temple room with a lever puzzle and a pressure plate puzzle
let temple;                                   // puzzle progress

const LEVERS = [{ x: 210, top: 40 }, { x: 330, top: 80 }];
const PLATES = [{ x: 540, order: 2 }, { x: 620, order: 3 }, { x: 700, order: 1 }];
const GATES = [420, 800];

STAGES[2] = {
  setup() {
    LEVEL_W = 960;
    PLATFORMS = [{ x: 180, top: 40, w: 70 }, { x: 290, top: 80, w: 80 }];
    enemies = [];
    temple = { levers: [false, false], step: 0, onPlate: null };
    Dialogue.start([
      ['Max', 'The temple! The artifact must be somewhere inside.'],
      ['Max', 'A stone gate... those levers might open it. (J / ATK)']
    ]);
  },
  update(h, oldX) {
    const centre = h.x + 12;
    LEVERS.forEach((l, i) => {                // pull a lever
      if (Input.wasPressed('attack') && h.y === l.top && Math.abs(centre - l.x) < 24 && !temple.levers[i]) {
        temple.levers[i] = true;
        beep(300, 0.2);
        if (temple.levers.every(Boolean)) {
          Dialogue.start([['Max', 'The gate opened! Now, marks on the floor: I, II, III.']]);
        }
      }
    });
    const plate = h.y === 0 ? PLATES.find(p => Math.abs(centre - p.x - 14) < 18) : null;
    if (plate && plate !== temple.onPlate && temple.step < 3 && plate.order > temple.step) {
      if (plate.order === temple.step + 1) { temple.step++; beep(400 + temple.step * 150, 0.2); }
      else { temple.step = 0; beep(120, 0.3); }          // wrong order: reset
      if (temple.step === 3) Dialogue.start([['Max', 'Click! The inner gate is open.']]);
    }
    temple.onPlate = plate;

    const open = [temple.levers.every(Boolean), temple.step === 3];
    GATES.forEach((g, i) => {                 // closed gates block the way
      if (!open[i] && oldX + 20 <= g && h.x + 20 > g) h.x = g - 20;
    });
    if (h.x > 900) { startStage('vault'); storeHero(); }   // inner temple
  },
  draw() {
    box(0, 0, W, H, '#2b2a24');               // stone wall
    parallax(0.5, 120, x => { box(x, 30, 26, 220, '#3b3a31'); box(x - 6, 20, 38, 10, '#4a483c'); });
    box(0, GROUND, W, H - GROUND, '#55513f');
    box(0, GROUND, W, 4, '#8d8a6e');
    const sx = x => Math.round(x - camera);
    for (const p of PLATFORMS) box(sx(p.x), GROUND - p.top, p.w, 10, '#8d8a6e');
    LEVERS.forEach((l, i) => {
      const on = temple.levers[i], y = GROUND - l.top;
      box(sx(l.x) - 6, y - 5, 12, 5, '#1c1b16');
      box(sx(l.x) + (on ? 4 : -7), y - 18, 3, 15, '#c9a15a');
      box(sx(l.x) + (on ? 2 : -9), y - 22, 7, 6, on ? '#7dffb0' : '#e5484d');
    });
    for (const p of PLATES) {
      const lit = temple.step >= p.order;
      box(sx(p.x), GROUND - 3, 28, 5, lit ? '#f4d35e' : '#a8a48a');
      text('I'.repeat(p.order), sx(p.x) + 14, GROUND + 11, 11, '#e8f5d8');
    }
    const open = [temple.levers.every(Boolean), temple.step === 3];
    GATES.forEach((g, i) => box(sx(g), open[i] ? -130 : 0, 14, GROUND, '#6e6a55'));
  }
};