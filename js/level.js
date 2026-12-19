// level.js: the jungle scene, platforms and camera
const STAGES = {};                    // each stage file adds itself here
let LEVEL_W = 2400;                 // the level is 5 screens wide
let PLATFORMS = [                   // x, top (height above ground), width
  { x: 300, top: 40, w: 80 },  { x: 420, top: 80, w: 70 },
  { x: 650, top: 42, w: 110 }, { x: 900, top: 40, w: 60 },
  { x: 990, top: 80, w: 60 },  { x: 1080, top: 118, w: 100 },
  { x: 1400, top: 44, w: 90 }, { x: 1545, top: 80, w: 90 },
  { x: 1900, top: 40, w: 70 }, { x: 2020, top: 78, w: 120 }
];
let camera = 0;                       // left edge of the view

function cameraTarget(h) {            // look a little ahead of Max
  return Math.max(0, Math.min(LEVEL_W - W, h.x + 12 - W / 2 + h.dir * 40));
}
function snapCamera(h) { camera = cameraTarget(h); }
function updateCamera(h, dt) {
  camera += (cameraTarget(h) - camera) * Math.min(1, dt * 5);
}

// Repeats a shape across the screen. A smaller speed looks farther away.
function parallax(speed, gap, drawOne) {
  const shift = camera * speed;
  for (let i = Math.floor(shift / gap) - 1; i * gap - shift < W + gap; i++) {
    drawOne(Math.round(i * gap - shift), Math.abs(i));
  }
}

function drawLevel() {
  ['#8fd3c1', '#6dbfa8', '#4ea58c', '#37856f'].forEach((c, i) => box(0, i * 68, W, 68, c));
  parallax(0.15, 90, (x, i) => {                        // far canopy hills
    const top = 130 + (i * 37) % 40;
    box(x, top, 92, H - top, '#2f7560');
    box(x + 16, top - 14, 56, 14, '#2f7560');
  });
  parallax(0.4, 110, (x, i) => {                        // middle trees
    box(x + 30, 110, 12, 140, '#24564a');
    box(x, 80 + (i % 3) * 12, 74, 34, '#2b6b50');
    box(x + 14, 68 + (i % 3) * 12, 46, 14, '#2b6b50');
  });
  parallax(0.7, 190, (x, i) => {                        // near trunks and vines
    box(x + 40, 0, 20, 250, '#1d3b30');
    box(x + 76, 0, 3, 60 + (i * 29) % 70, '#3f8a4c');
    box(x, 0, 120, 16 + (i % 2) * 10, '#1f4a35');
  });
  box(0, GROUND, W, H - GROUND, '#4a3420');             // soil
  box(0, GROUND, W, 5, '#6fbf4a');                      // grass
  parallax(1, 32, x => box(x, GROUND + 9, 6, 3, '#34241a'));
  for (const p of PLATFORMS) {                          // mossy stone ledges
    const x = Math.round(p.x - camera), y = GROUND - p.top;
    box(x, y, p.w, 12, '#6e7568');
    box(x, y, p.w, 4, '#6fbf4a');
    box(x + 6, y + 12, p.w - 12, 4, '#4d5349');
  }
}

function drawFront() {                                  // ferns in front of Max
  parallax(1.25, 170, x => {
    box(x, 258, 6, 12, '#0f2a1f');
    box(x - 10, 260, 26, 4, '#14382a');
    box(x - 4, 254, 14, 4, '#14382a');
  });
}