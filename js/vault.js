// vault.js: inner temple (symbols, moving block, axe, painting, voice)
const SYMBOLS = ['\u25B2', '\u2248', '\u263C', '\u25CF'];  // mountain, water, sun, moon
const ANSWER = [2, 1, 0];                         // sun, water, mountain
const PILLARS = [180, 250, 320];
let vault;

function drawAltarAxe(x, y) {
  box(x - 2, y, 4, 30, '#8a5a32');
  box(x + 2, y + 2, 11, 14, '#cfe8e0');
  box(x + 13, y - 1, 3, 20, '#ffffff');
}

function drawPainting() {                         // lion king vs the chosen human
  const x = 150, y = 118;
  box(x, y, 180, 96, '#c9a15a');
  box(x + 4, y + 4, 172, 88, '#3a241c');
  box(x + 24, y + 24, 46, 40, '#d98a2b');         // mane
  box(x + 36, y + 34, 22, 22, '#f0c060');         // face
  box(x + 26, y + 12, 6, 16, '#e8e0c8');          // goat horns
  box(x + 62, y + 12, 6, 16, '#e8e0c8');
  box(x + 34, y + 64, 26, 16, '#d98a2b');
  box(x + 34, y + 80, 6, 8, '#2b1c12');           // goat hooves
  box(x + 54, y + 80, 6, 8, '#2b1c12');
  box(x + 134, y + 36, 12, 12, '#f0c090');        // human
  box(x + 132, y + 48, 16, 30, '#cdbb7a');
  drawAltarAxe(x + 122, y + 30);
}

STAGES.vault = {
  setup() {
    LEVEL_W = 960;
    PLATFORMS = [];
    enemies = [];
    vault = { dials: [0, 0, 0], block: 540, placed: false, axe: false, scene: false };
    Dialogue.start([['Max', 'Three pillars... the wall shows an order. Turn them (J).']]);
  },
  update(h, oldX) {
    const centre = h.x + 12, use = Input.wasPressed('attack') && h.y === 0;
    const solved = () => vault.dials.every((d, i) => d === ANSWER[i]);
    PILLARS.forEach((p, i) => {                   // turn a symbol pillar
      if (use && !solved() && Math.abs(centre - p) < 24) {
        vault.dials[i] = (vault.dials[i] + 1) % 4;
        beep(350, 0.1);
        if (solved()) Dialogue.start([['Max', 'It opened! That block might fit the slot ahead.']]);
      }
    });
    const b = vault.block;                        // push the block
    if (!vault.placed && h.y < 20 && h.x + 20 > b && h.x + 4 < b + 24) {
      const next = centre < b + 12 ? h.x + 20 : h.x + 4 - 24;
      vault.block = Math.max(480, Math.min(720, next));
      h.x = centre < b + 12 ? vault.block - 20 : vault.block + 20;
      if (Math.abs(vault.block - 680) < 5) {
        vault.block = 680; vault.placed = true; beep(700, 0.3);
      }
    }
    const open = [solved(), vault.placed];
    [420, 780].forEach((g, i) => {                // closed gates block the way
      if (!open[i] && oldX + 20 <= g && h.x + 20 > g) h.x = g - 20;
    });
    if (use && !vault.axe && Math.abs(centre - 870) < 24) {
      vault.axe = vault.scene = true;
      beep(900, 0.5);
      Dialogue.start([
        ['Max', 'The elemental axe... I actually found it!'],
        ['Max', 'A painting: a chosen human helps good defeat an evil ruler.'],
        ['Max', 'Not my fight. I have what I came for. Time to go home.'],
        ['Voice', 'The way home is gone. It opens only when evil falls.']
      ]);
    } else if (vault.scene) {                     // story finished: next stage
      saveGame({ stage: 3, x: 40 });
      startStage(3);
      storeHero();
    }
  },
  draw() {
    box(0, 0, W, H, '#231f2b');
    parallax(0.5, 120, x => { box(x, 30, 26, 220, '#342e3f'); box(x - 6, 20, 38, 10, '#443c52'); });
    box(0, GROUND, W, H - GROUND, '#55513f');
    box(0, GROUND, W, 4, '#8d8a6e');
    const sx = x => Math.round(x - camera);
    box(sx(196), 128, 108, 34, '#c9b98a');        // wall hint
    ANSWER.forEach((s, i) => text(SYMBOLS[s], sx(220 + i * 30), 145, 20, '#3a241c'));
    PILLARS.forEach((p, i) => {
      box(sx(p) - 12, GROUND - 46, 24, 46, '#8d8a6e');
      text(SYMBOLS[vault.dials[i]], sx(p), GROUND - 32, 18, '#14120f');
    });
    box(sx(678), GROUND, 28, 5, '#f4d35e');       // slot
    box(sx(vault.block), GROUND - 24, 24, 24, '#9a7b52');
    box(sx(vault.block) + 4, GROUND - 20, 16, 16, '#7a5d3a');
    const solved = vault.dials.every((d, i) => d === ANSWER[i]);
    box(sx(420), solved ? -130 : 0, 14, GROUND, '#6e6a55');
    box(sx(780), vault.placed ? -130 : 0, 14, GROUND, '#6e6a55');
    box(sx(850), GROUND - 14, 40, 14, '#a5a994'); // altar
    if (!vault.axe) drawAltarAxe(sx(868), GROUND - 44);
    if (vault.scene) drawPainting();
  }
};