// save.js: one save slot and settings, kept in the browser
function readStore(key) {
  try { return JSON.parse(localStorage.getItem(key)); } catch (e) { return null; }
}
function writeStore(key, data) {
  try { localStorage.setItem(key, JSON.stringify(data)); } catch (e) { /* storage blocked */ }
}

const loadGame = () => readStore('mythical-save');
const saveGame = data => writeStore('mythical-save', data);
const hasSave = () => loadGame() !== null;

// Load saved settings now, and save them after every tap or key press
Object.assign(Game.settings, readStore('mythical-settings'));
const saveSettings = () => writeStore('mythical-settings', Game.settings);
addEventListener('pointerup', saveSettings);
addEventListener('keyup', saveSettings);