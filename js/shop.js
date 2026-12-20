// shop.js: fruit to collect, a shop in the pause menu, health potions and a shield.
// Load this LAST (after music.js).

// Change prices and amounts here
const SHOP = { potionPrice: 5, shieldPrice: 8, potionHeal: 50, maxPotions: 5, dropChance: 0.4, fruitGap: 300 };
const BOSS_STAGES = ['aeolon', 'thalassos', 'gaiakron', 'pyrokles', 'basileon'];

// What the player owns (kept in the browser, separate from the game save)
const bag = { fruit: 0, potions: 0, shield: false };
function loadBag() { Object.assign(bag, { fruit: 0, potions: 0, shield: false }, readStore('mythical-bag') || {}); }
function saveBag() { writeStore('mythical-bag', bag); }
loadBag();

let fruits = [], fruitStage = null, collected = new Set(), prevList = [];

// ---------- Fruit placed along a stage (same places every time) ----------
function placeFruits(stage) {
  if (stage !== fruitStage) { collected = new Set(); fruitStage = stage; }   // new stage: all fruit is back
  fruits = [];
  if (BOSS_STAGES.includes(stage)) return;                                    // no fruit in boss fights
  const n = Math.max(2, Math.floor((LEVEL_W - 500) / SHOP.fruitGap));
  for (let i = 0; i < n; i++) {
    if (collected.has(i)) continue;                                           // already picked up
    const x = 350 + i * SHOP.fruitGap + (i * 53) % 90;
    const ledge = PLATFORMS.find(p => x > p.x + 10 && x < p.x + p.w - 10);
    const y = ledge ? ledge.top + 14 : (i % 4 === 3 ? 70 : 14);               // some hang high: jump for them
    fruits.push({ id: i, x, y });
  }
}
const startBeforeShop = startStage;
startStage = (...args) => { startBeforeShop(...args); placeFruits(args[0]); };

// ---------- Starting and continuing ----------
const plainNewGame = startGame, plainContinue = continueGame;
startGame = () => { Object.assign(bag, { fruit: 0, potions: 0, shield: false }); saveBag(); collected = new Set(); fruitStage = null; plainNewGame(); };
continueGame = () => { loadBag(); plainContinue(); };

// ---------- Shield: soaks up the next hit ----------
const hurtBeforeShield = hurtHero;
hurtHero = (h, damage) => {
  if (bag.shield && !h.invincible && h.hurt <= 0) {
    bag.shield = false; saveBag();
    h.hurt = 1;                                                   // a moment of safety
    beep(700, 0.25);
    burst(h.x + 12, h.y + 16, 12, ['#9ee6ff', '#ffffff'], 150);
    return;
  }
  hurtBeforeShield(h, damage);
};
const drawBeforeShield = drawHero;
drawHero = h => {
  drawBeforeShield(h);
  if (bag.shield && Game.screen === 'play') {                      // a thin blue bubble
    const x = Math.round(h.x - camera) - 4, y = Math.round(GROUND - h.y) - 40;
    box(x, y, 32, 44, 'rgba(120,220,255,0.15)');
    box(x, y, 32, 2, 'rgba(160,235,255,0.8)'); box(x, y + 42, 32, 2, 'rgba(160,235,255,0.8)');
    box(x, y, 2, 44, 'rgba(160,235,255,0.8)'); box(x + 30, y, 2, 44, 'rgba(160,235,255,0.8)');
  }
};

// ---------- H key and HEAL button ----------
KEYS.KeyH = 'heal';
TOUCH.push({ a: 'heal', label: 'HEAL', x: 262, y: 214, w: 48, h: 48,
             show: () => Game.screen === 'play' && bag.potions > 0 && hero.hp < 100 });

// ---------- The play screen: pick up fruit, drops, healing ----------
const shopPlay = Game.screens.play, updateBeforeShop = shopPlay.update, drawBeforeShop = shopPlay.draw;
shopPlay.update = dt => {
  if (!Dialogue.active && Input.wasPressed('heal') && bag.potions > 0 && hero.hp < 100) {
    bag.potions--; hero.hp = Math.min(100, hero.hp + SHOP.potionHeal); saveBag();
    beep(660, 0.3); beep(880, 0.3);
    burst(hero.x + 12, hero.y + 16, 10, ['#7dff9a', '#ffffff'], 100);
  }
  updateBeforeShop(dt);
  if (Dialogue.active) return;
  for (const e of prevList) {                                       // defeated enemies sometimes drop fruit
    if (!enemies.includes(e) && e.hp <= 0 && !e.maxHp && Math.random() < SHOP.dropChance) {
      fruits.push({ id: -1, x: e.x + e.w / 2, y: 14 });
    }
  }
  prevList = enemies.slice();
  for (const f of fruits) {                                         // pick up
    if (Math.abs(hero.x + 12 - f.x) < 14 && hero.y < f.y + 12 && hero.y + 32 > f.y) {
      f.got = true; bag.fruit = Math.min(99, bag.fruit + 1);
      if (f.id >= 0) collected.add(f.id);
      saveBag();
      beep(980, 0.1);
      burst(f.x, f.y, 5, ['#ff5a5a', '#ffe066'], 70);
    }
  }
  fruits = fruits.filter(f => !f.got);
};
shopPlay.draw = () => {
  drawBeforeShop();
  for (const f of fruits) {                                         // little red apples that bob up and down
    const x = Math.round(f.x - camera) - 4, y = Math.round(GROUND - f.y) - 8 + Math.round(Math.sin(Game.time * 4 + f.x) * 2);
    box(x, y, 8, 8, '#e5484d'); box(x + 1, y + 1, 2, 2, '#ff9a9a'); box(x + 4, y - 3, 3, 3, '#4fb34a');
  }
  box(368, 8, 70, 12, '#06120f');                                   // fruit counter
  box(372, 11, 6, 6, '#e5484d');
  text(String(bag.fruit), 384, 14, 10, '#ffffff', 'left');
  if (bag.potions > 0) text('H x' + bag.potions, 404, 14, 9, '#7dff9a', 'left');
  if (bag.shield) box(372, 23, 8, 8, '#9ee6ff');
};

// ---------- Pause menu: Resume, Shop, Save and quit ----------
Game.screens.pause.buttons = function () {
  const inBoss = BOSS_STAGES.includes(hero.stage);
  const items = [
    { label: 'Resume', action: () => Game.go('play') },
    { label: inBoss ? 'Shop (closed in boss fights)' : `Shop  (${bag.fruit} fruit)`, disabled: inBoss, action: () => Game.go('shop') },
    { label: 'Save and quit', action: () => { storeHero(); Game.go('home'); } }
  ];
  return items.map((item, i) => ({ ...item, x: 165, y: 110 + i * 27, w: 150, h: 22 }));
};

function buy(what) {
  if (what === 'potion') { bag.fruit -= SHOP.potionPrice; bag.potions++; }
  else { bag.fruit -= SHOP.shieldPrice; bag.shield = true; }
  saveBag();
  beep(900, 0.15);
}
Game.screens.shop = menuScreen({
  title: 'Shop', top: 118, back: 'pause',
  lines: () => [`Fruit: ${bag.fruit}`, `Potions: ${bag.potions}/${SHOP.maxPotions}    Shield: ${bag.shield ? 'ready' : 'none'}`],
  items: () => [
    { label: `Potion  (${SHOP.potionPrice} fruit)`, disabled: bag.fruit < SHOP.potionPrice || bag.potions >= SHOP.maxPotions, action: () => buy('potion') },
    { label: `Shield  (${SHOP.shieldPrice} fruit)`, disabled: bag.fruit < SHOP.shieldPrice || bag.shield, action: () => buy('shield') },
    { label: 'Back', action: () => Game.go('pause') }
  ]
});

// Controls list with the new H key
Game.screens.controls = menuScreen({
  title: 'Controls', top: 225, back: 'settings',
  lines: () => ['Move: A / D or arrows', 'Jump: W or Space', 'Dodge: Shift    Attack: J', 'Long: K    Special: L',
                'Switch element: E', 'Ultimate: I    Heal: H', 'Pause / Shop: Esc'],
  items: () => [{ label: 'Back', action: () => Game.go('settings') }]
});