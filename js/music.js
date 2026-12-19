// music.js: plays music files from the audio/ folder. Load AFTER sounds.js
// 1) Put your .mp3 or .ogg files in a folder called "audio" next to index.html
// 2) Change the file names below. Missing files are simply skipped (the game stays silent).
const MUSIC = {
  menu:   'audio/menu.mp3',      // title screen and menus
  jungle: 'audio/stage.mp3',     // Stage 1
  temple: 'audio/stage.mp3',     // Stage 2
  forest: 'audio/stage.mp3',     // Stage 3
  sky:    'audio/stage.mp3',     // Stage 4 (Air)
  water:  'audio/stage.mp3',     // Stage 5
  earth:  'audio/stage.mp3',     // Stage 6
  fire:   'audio/stage.mp3',     // Stage 7
  boss:   'audio/boss.mp3',      // the four element bosses
  final:  'audio/final.mp3',     // Basileon
  ending: 'audio/ending.mp3'     // ending scene and credits
};
const MUSIC_LEVEL = 0.5;         // how loud music is compared with the volume setting (0 to 1)

// Which track belongs to which stage
const STAGE_TRACK = { 1: 'jungle', 2: 'temple', vault: 'temple', 3: 'forest', 4: 'sky', 5: 'water', 6: 'earth',
                      7: 'fire', aeolon: 'boss', thalassos: 'boss', gaiakron: 'boss', pyrokles: 'boss', basileon: 'final' };

const jukebox = { audios: {}, failed: new Set(), current: null, vol: 0 };

function wantedMusic() {
  const s = Game.screen;
  const key = (s === 'play' || s === 'pause') ? STAGE_TRACK[hero.stage] : s === 'ending' ? 'ending' : 'menu';
  return key ? MUSIC[key] : null;
}

function musicTick() {                                   // runs 5 times a second
  const j = jukebox, file = wantedMusic();
  const loud = Game.settings.sound && Game.settings.volume > 0 && !document.hidden;
  const level = Game.settings.volume / 10 * MUSIC_LEVEL * (Game.screen === 'pause' ? 0.4 : 1);
  const old = j.audios[j.current];
  if (file !== j.current) {                              // a new track is wanted: fade the old one out first
    j.vol = Math.max(0, j.vol - 0.25);
    if (old) { old.volume = Math.min(1, j.vol * level); if (j.vol <= 0) { old.pause(); old.currentTime = 0; } }
    if (j.vol <= 0) j.current = file;
    return;
  }
  if (!file || j.failed.has(file)) return;
  if (!old) {                                            // first time: load the file
    const a = new Audio(file);
    a.loop = true;
    a.addEventListener('error', () => j.failed.add(file));
    j.audios[file] = a;
    return;
  }
  j.vol += ((loud ? 1 : 0) - j.vol) * 0.3;               // fade in or out
  old.volume = Math.min(1, Math.max(0, j.vol * level));
  if (loud && old.paused) old.play().catch(() => {});   // browsers block this until the first tap: we just retry
  if (!loud && j.vol < 0.02 && !old.paused) old.pause();
}
setInterval(musicTick, 200);