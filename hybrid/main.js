/* Nocturne Circus - hybrid Construct 3 build.
 *
 * JavaScript layer (this module):
 *   clown physics and collisions, NPC AI, boss state machine, nose/firework
 *   projectiles, gears, particles, camera and save serialization.
 *
 * Construct event sheet "Game" (owned by the project, not by this script):
 *   Menu, diary, shop, pause, death, victory and control settings.
 *
 * The two layers share runtime.globalVars.  The event sheet only calls the
 * small NocturneGame bridge below when it needs serialization, loading or a
 * layout transition that is chosen at runtime.  All UI text/buttons/state live
 * in the event sheet and are editable in Construct.
 */

const W = 960, H = 540, WORLD = 2160, GROUND = 390, PLAT_TOP = GROUND - 168, HIGH_TOP = PLAT_TOP - 110, L2_TOP = PLAT_TOP - 24;

const OBSTACLE_TYPES = {
  cage:     { w: 220, h: 152, solidH: 147, insetLeft: 21, insetRight: 1, crop: [0, 0, 1358, 930], img: [1358, 930] },
  crates:   { w: 110, h: 76, insetX: 8, insetTop: 0, crop: [102, 176, 1205, 833], img: [1402, 1122] }
};

const LEVEL_ORDER = ['Level 1', 'Level 2', 'Level 3'];

// The exact level tables from game.js (v3).  `index` is zero-based; the UI
// uses the one-based number in HUD and in NextLevel.
const LEVELS = {
  'Level 1': {
    index: 0,
    obstacles: [{ x: 440, type: 'cage' }, { x: 1147, type: 'cage' }, { x: 1519, type: 'crates' }, { x: 1853, type: 'cage' }],
    // Exactly one combatant per floor: ground (spark x600), lower (wrench
    // x740 on top222), upper (spark x1500 on top112).  The fourth original
    // ground wrench is removed; two original NPCs were moved onto the tiers.
    enemies: [{ x: 600, type: 'spark' }, { x: 740, type: 'wrench', top: PLAT_TOP }, { x: 1500, type: 'spark', top: HIGH_TOP }],
    // Initial gear x1315 used to lie on the jump pad at x1300.  It now rests
    // on the lower platform at x1360; a gear may still appear on a pad only
    // as a drop from an NPC defeated there.
    gears: [{ x: 300 }, { x: 990 }, { x: 1360, top: PLAT_TOP }, { x: 1665 }],
    // Three playable tiers (ground -> PLAT_TOP -> HIGH_TOP) in two towers.
    // The third tower and its trampoline at the very end were removed at the
    // user's request, leaving the finish corridor clear.
    platforms: [
      { x: 740, w: 220, top: PLAT_TOP }, { x: 820, w: 180, top: HIGH_TOP },
      { x: 1360, w: 200, top: PLAT_TOP }, { x: 1500, w: 180, top: HIGH_TOP }
    ],
    trampolines: [640, 1300],
    hearts: [{ x: 820, top: HIGH_TOP }],
    rails: [], spikes: [], pits: []
  },
  'Level 2': {
    index: 1,
    // Requested Level 2 change: the crates at x=1080 (under the x=1150
    // platform) are replaced by a pit.  Two extra melee NPCs are appended:
    // one on the upper floor and one on the ground floor near the pit.
    obstacles: [{ x: 620, type: 'cage' }, { x: 1700, type: 'cage' }, { x: 1990, type: 'crates' }],
    enemies: [{ x: 1100, type: 'wrench', top: L2_TOP }, { x: 1300, type: 'wrench' }, { x: 1500, type: 'spark' }, { x: 1830, type: 'wrench' }, { x: 2050, type: 'spark' },
              { x: 930, type: 'wrench' }, { x: 1200, type: 'wrench', top: L2_TOP }],
    // Initial gear x1000 also lay on the x990 jump pad; moved to the ground
    // lip at x1040 (before the new pit) so no initial gear sits on a pad.
    gears: [{ x: 380, top: L2_TOP }, { x: 640 }, { x: 1040 }, { x: 1560, top: L2_TOP }],
    hearts: [{ x: 1150, top: L2_TOP }],
    platforms: [{ x: 380, w: 240, top: L2_TOP }, { x: 1150, w: 220, top: L2_TOP }, { x: 1480, w: 230, top: L2_TOP }],
    trampolines: [280, 990, 1450],
    rails: [{ x: 880, w: 75 }, { x: 1760, w: 90 }],
    spikes: [{ x: 745, w: 60 }, { x: 1880, w: 55 }, { x: 1430, w: 50, top: L2_TOP }],
    pits: [{ x: 1330, w: 90 }, { x: 1070, w: 120 }]
  },
  'Level 3': {
    index: 2,
    obstacles: [{ x: 420, type: 'crates' }, { x: 760, type: 'cage' }, { x: 1120, type: 'crates' }, { x: 1460, type: 'cage' }, { x: 1780, type: 'crates' }],
    enemies: [], gears: [],
    hearts: [{ x: 1080, top: PLAT_TOP }],
    platforms: [{ x: 560, w: 200 }, { x: 1080, w: 220 }, { x: 1580, w: 200 }],
    trampolines: [], rails: [], spikes: [], pits: [],
    boss: { hp: 52, w: 79, h: 135, x: 1900 }
  }
};

const DIARY = [
  { title: 'Запись первая', text: 'Двенадцатое марта.\n\nСегодня я в последний раз завёл Главную Карусель Радости — и она запела. Люди говорят, будто я построил парк. Неправда: я построил место, где город учился смеяться. Каждую шестерёнку я вытачивал сам и прятал по аттракционам — пусть радость достаётся тем, кто не боится заглянуть в тёмный угол.\n\nМои заводные помощники разносят смех по аллеям, а клоун Клёпа — лучшая моя работа: в его груди тикает самое доброе сердце из всех, что я собирал. Пока карусель крутится, тьме сюда не пройти. Я знаю: она стоит за оградой и ждёт. Но пока горят огни — нам не страшно.' },
  { title: 'Запись вторая. Последняя', text: 'Оно пришло в ночь большого представления. Не через ворота — через нас: через усталость, зависть и зевки в последних рядах. Хранитель Тишины вырос из тени под каруселью и за один час заглушил смех. Механизмы заржавели, помощники помутились рассудком и встали стражами пустых аллей.\n\nЯ успел лишь разбросать шестерёнки по парку и остановить Главную Карусель, запечатав её сердце. Если ты читаешь это, Клёпа, — прости. Я завёл тебя в последний раз и исчез, чтобы Оно не нашло нас обоих. Собери шестерёнки, пройди парк и запусти карусель. Верни радость. Ты последний, кто помнит, как она звучит.' },
  { title: 'Запись третья. Шпрехшталмейстер', text: 'Оно выбрало себе лицо. Хранитель Тишины не всегда был безымянным: когда-то он выходил на манеж в цилиндре и с улыбкой до ушей, и весь парк хлопал. Потом аплодисменты стихли, и он остался один в пустом шатре. Теперь он ходит, бегает и прыгает по арене, раскрывает над головой рваный купол и летит, а когда ему мало — уходит в землю, как в люк.\n\nКлёпа, запомни: он не устаёт. Но у него есть паузы — после прыжка, после того как он вынырнет из-под земли, и после того как сложит купол. В эти секунды он стоит, будто ждёт аплодисментов. Это твой момент: бей в маску. И не стой на земле — прыгай по ящикам и клеткам, пусть он гоняется.' },
  { title: 'Запись четвёртая. Аплодисменты', text: 'Тишина кончилась. Я слышу, как скрипят пружины, как гудят лампы, как смеётся первый ребёнок у ворот. Шпрехшталмейстер стоит на коленях посреди арены — без цилиндра, без улыбки, но уже не страшный. Я снимаю с него маску, и под ней оказывается обычное заводное лицо, каких я делал десятки.\n\nКлёпа, ты не убил его — ты вернул ему слух. Теперь он слышит, как ему хлопают. Запусти карусель, и пусть этот парк шумит так, чтобы его слышали даже за оградой. Я больше не прячусь. Я здесь, с тобой.' }
];

// Same keys as the standalone v3 build.  Bindings and save are localStorage,
// not baked into the project, so Continue works between Construct previews.
const SAVE_KEY = 'nocturne-save';
const BIND_KEY = 'nocturne-bindings';
const DEFAULT_BINDINGS = { left: 'KeyA', right: 'KeyD', jump: 'Space', attack: 'KeyJ', size: 'ShiftLeft', interact: 'KeyE' };
const BIND_ACTIONS = ['left', 'right', 'jump', 'attack', 'size', 'interact'];
const BIND_NAMES = { left: 'ВЛЕВО', right: 'ВПРАВО', jump: 'ПРЫЖОК', attack: 'АТАКА', size: 'РАЗМЕР', interact: 'ПОДОБРАТЬ' };

const SMALL = { w: 27, h: 42, maxHp: 3, speed: 232, jump: 620 };
const BIG = { w: 39, h: 58, maxHp: 6, speed: 168, jump: 745 };
const COYOTE = 0.1, JUMP_BUFFER = 0.1;
const GRAVITY = 1550, SHOP_PRICE = 4;

// The native Sprite frames keep transparent margins around the painted
// characters.  game.js measures the opaque bounding box and draws it at a
// visible height of 54 px (NPC) / poseH (clown).  Compensate the frame scale
// and bottom padding so feet/positions on screen match the Canvas original.
// [opaqueHeightPx, bottomTransparentPx] within a 1086x1448 NPC frame.
const NPC_OPAQUE = {
  wrench: [[1283, 61], [1332, 47], [1426, 12]],
  spark:  [[1384, 32], [1262, 62], [1332, 44]]
};
function npcFrameSpec(type, variant) {
  const row = (NPC_OPAQUE[type] || NPC_OPAQUE.spark)[variant] || [1283, 61];
  const h = 54 * 1448 / row[0];
  return { h, w: h * 1086 / 1448, pad: row[1] * h / 1448 };
}
const CLOWN_FRAME_H = 1403, CLOWN_OPAQUE_H = 1280, CLOWN_FRAME_W = 1031, CLOWN_BOTTOM_PAD = 70;
function visibleToClownFrame(poseH) {
  const frameH = poseH * CLOWN_FRAME_H / CLOWN_OPAQUE_H;
  return { h: frameH, w: frameH * CLOWN_FRAME_W / CLOWN_FRAME_H, pad: CLOWN_BOTTOM_PAD * frameH / CLOWN_FRAME_H };
}

let rt = null, st = null, pendingLoad = null, runDeaths = 0;
let bindings = readBindings(), inputBound = false, audioCtx = null;

function readBindings() {
  const out = { ...DEFAULT_BINDINGS };
  try {
    const b = JSON.parse(localStorage.getItem(BIND_KEY) || 'null');
    if (b && typeof b === 'object') for (const k of BIND_ACTIONS) if (typeof b[k] === 'string') out[k] = b[k];
  } catch (e) {}
  return out;
}
function saveBindings() { try { localStorage.setItem(BIND_KEY, JSON.stringify(bindings)); } catch (e) {} }
function readSave() { try { return JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); } catch (e) { return null; } }
function writeSave(data) {
  try { if (data) localStorage.setItem(SAVE_KEY, JSON.stringify(data)); else localStorage.removeItem(SAVE_KEY); } catch (e) {}
}

function gv(name, fallback) {
  const g = rt && rt.globalVars;
  if (!g) return fallback;
  const v = g[name];
  return v === undefined || v === null ? fallback : v;
}
function sg(name, value) { const g = rt && rt.globalVars; if (g) g[name] = value; }
function updateHasSave() { sg('HasSave', readSave() ? 1 : 0); }

function bindingLabel(code) {
  if (!code) return '—';
  if (code.startsWith('Key')) return code.slice(3);
  if (code.startsWith('Digit')) return code.slice(5);
  if (code.startsWith('Numpad')) return 'NUM ' + code.slice(6);
  const m = { Space: 'ПРОБЕЛ', ShiftLeft: 'SHIFT', ShiftRight: 'SHIFT', ControlLeft: 'CTRL', ControlRight: 'CTRL', AltLeft: 'ALT', AltRight: 'ALT', ArrowLeft: '←', ArrowRight: '→', ArrowUp: '↑', ArrowDown: '↓', Tab: 'TAB', Enter: 'ENTER', CapsLock: 'CAPS', Backspace: 'BACKSPACE', Escape: 'ESC' };
  return m[code] || code.toUpperCase();
}
function syncBindLabels() {
  sg('LabelLeft', bindingLabel(bindings.left));
  sg('LabelRight', bindingLabel(bindings.right));
  sg('LabelJump', bindingLabel(bindings.jump));
  sg('LabelAttack', bindingLabel(bindings.attack));
  sg('LabelSize', bindingLabel(bindings.size));
  sg('LabelInteract', bindingLabel(bindings.interact));
}

function actionForCode(code) {
  if (code === bindings.left || code === 'ArrowLeft') return 'left';
  if (code === bindings.right || code === 'ArrowRight') return 'right';
  if (code === bindings.jump || code === 'ArrowUp') return 'jump';
  if (code === bindings.attack) return 'attack';
  if (code === bindings.size) return 'size';
  if (code === bindings.interact) return 'interact';
  return null;
}

function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
function solidTop(o) { const t = OBSTACLE_TYPES[o.type]; return t.solidH !== undefined ? GROUND - t.solidH : GROUND - t.h + (t.insetTop || 0); }
function obstacleTopAt(o, x) { if (o.type === 'crates') return x < o.x + 19 ? GROUND - 76 : GROUND - 46; return solidTop(o); }
function obstacleLeft(o) { const t = OBSTACLE_TYPES[o.type]; return o.x - t.w / 2 + (t.insetLeft !== undefined ? t.insetLeft : t.insetX); }
function obstacleRight(o) { const t = OBSTACLE_TYPES[o.type]; return o.x + t.w / 2 - (t.insetRight !== undefined ? t.insetRight : t.insetX); }
function boxHitsObstacle(x, y, r = 4) {
  return st.obstacles.some(o => x + r > obstacleLeft(o) && x - r < obstacleRight(o) && y + r > obstacleTopAt(o, x) && y - r < GROUND);
}
function obstacleBetween(a, b, y) {
  const lo = Math.min(a, b), hi = Math.max(a, b);
  return st.obstacles.some(o => hi > obstacleLeft(o) && lo < obstacleRight(o) && y < GROUND && y > solidTop(o));
}
function losClear(x1, y1, x2, y2) {
  for (let i = 1; i < 6; i++) {
    const x = x1 + (x2 - x1) * i / 6, y = y1 + (y2 - y1) * i / 6;
    if (boxHitsObstacle(x, y, 3)) return false;
  }
  return true;
}
function inPit(x) { return st.pits.some(p => x > p.x && x < p.x + p.w); }
function onRailAt(x) { return st.rails.some(r => x > r.x && x < r.x + r.w); }
function fmtTime(s) { const m = Math.floor(s / 60), r = Math.floor(s % 60); return m + ':' + String(r).padStart(2, '0'); }

function sound(freq = 220, duration = 0.07, type = 'square') {
  try {
    const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!AC) return;
    const vol = Math.max(0, Math.min(100, gv('VolumePct', 35) | 0)) / 100;
    if (vol <= 0) return;
    audioCtx = audioCtx || new AC();
    const o = audioCtx.createOscillator(), g = audioCtx.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(Math.max(0.0001, vol * 0.05), audioCtx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);
    o.connect(g); g.connect(audioCtx.destination); o.start(); o.stop(audioCtx.currentTime + duration);
  } catch (e) {}
}

function shuffled(items) {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const t = out[i]; out[i] = out[j]; out[j] = t; }
  return out;
}

// ---------- Construct instance helpers ----------
function mk(name, layer, x, y) { return rt.objects[name].createInstance(layer, x, y); }
function setOrigin(inst, ox, oy) { try { inst.setOrigin(ox, oy); } catch (e) {} }
function setSize(inst, w, h) { inst.setSize(w, h); }
function setVisible(inst, v) { if (inst) inst.isVisible = !!v; }
function makeText(text, x, y, w, h, size, color, align) {
  const t = mk('HUD_Hint', 'UI', x, y);
  t.setSize(w, h);
  t.fontFace = 'Arial';
  t.sizePt = size;
  t.fontColor = color;
  t.horizontalAlign = align || 'left';
  t.verticalAlign = 'center';
  t.text = text;
  return t;
}
const HEX = { '#b7a894': [0.72, 0.66, 0.58], '#8a7a6a': [0.54, 0.48, 0.42], '#f3c96c': [0.95, 0.79, 0.42], '#df6871': [0.87, 0.41, 0.44], '#fdcb72': [0.99, 0.8, 0.45], '#de5765': [0.87, 0.34, 0.4], '#89c3cf': [0.54, 0.76, 0.81], '#ffd36d': [1, 0.83, 0.43], '#e5534b': [0.9, 0.33, 0.29], '#f4d8d1': [0.96, 0.85, 0.82], '#c9a86a': [0.79, 0.66, 0.42], '#fff2c7': [1, 0.95, 0.78], '#8a7a9a': [0.54, 0.48, 0.6] };
function hexRgb(c) { return HEX[c] || [1, 1, 1]; }
function particle(x, y, vx, vy, life, color, size = 4) {
  if (!st) return;
  const inst = mk('Spark', 'Scene', x, y);
  inst.setSize(size, size);
  inst.colorRgb = hexRgb(color);
  st.particles.push({ x, y, vx, vy, life, inst });
}
function burst(x, y, n, color) {
  for (let i = 0; i < n; i++) particle(x + (Math.random() - 0.5) * 16, y + (Math.random() - 0.5) * 16, (Math.random() - 0.5) * 150, -Math.random() * 150, 0.35 + Math.random() * 0.2, color || '#df6871');
}
function landDust(x, y, power = 1) {
  const n = Math.round(3 + power * 3);
  for (let i = 0; i < n; i++) particle(x + (Math.random() - 0.5) * 24, y - 2, (Math.random() - 0.5) * 110, -Math.random() * 55, 0.24 + Math.random() * 0.24, i % 3 ? '#b7a894' : '#8a7a6a');
}

function destroyDynamic() {
  const names = ['Background', 'Ground', 'Cage', 'Crates', 'Carousel', 'Player_Base', 'Clown', 'Gear', 'Enemy', 'Shooter', 'Nose', 'Spark', 'Spike', 'Trampoline', 'Rail', 'HitBox', 'Boss', 'HUD_Gears', 'HUD_HP', 'HUD_Hint', 'Boss_HP', 'Win_Text', 'Win_Sub'];
  for (const n of names) {
    const c = rt.objects[n]; if (!c) continue;
    const arr = c.getAllInstances(); if (!arr) continue;
    for (const inst of arr.slice()) inst.destroy();
  }
}

function placeCroppedAt(inst, t, x, bottomY) {
  const s = t.w / t.crop[2];
  inst.width = t.img[0] * s;
  inst.height = t.img[1] * s;
  const left = x - t.w / 2 - t.crop[0] * s;
  const top = bottomY - t.h - t.crop[1] * s;
  inst.x = left + inst.width / 2;
  inst.y = top + inst.height;
}
function placeCropped(inst, t, x) { placeCroppedAt(inst, t, x, GROUND); }

function makePlayer(x, size, hp) {
  const d = size === 'big' ? BIG : SMALL;
  const bonus = (st.upg ? st.upg.hp : 0) * (size === 'small' ? 1 : 2);
  const mx = d.maxHp + bonus;
  return { x, y: GROUND - d.h, vy: 0, onGround: true, jumpCount: 0, dir: 1, walk: 0, moving: false, w: d.w, h: d.h, hp: hp ?? mx, maxHp: mx, size, attack: 0, attackHit: false, invuln: 0, gears: 0, collected: [], heartsTaken: [], wallSide: 0, wallTimer: 0 };
}

function initLevel(name) {
  const L = LEVELS[name];
  if (!L) return;
  const saved = pendingLoad && (pendingLoad.level | 0) === L.index ? pendingLoad : null;
  pendingLoad = null;
  rt.layout.setSize(WORLD, H);
  rt.layout.scrollTo(0, 0);
  rt.layout.scale = 1;

  const levelIndex = L.index;
  sg('InGame', 1); sg('Paused', 0); sg('Dead', 0); sg('LevelDone', 0); sg('BossDone', 0);
  sg('SettingsOpen', 0); sg('Rebinding', ''); sg('NextLevel', levelIndex + 1);
  syncBindLabels();

  if (saved && saved.upgrades) {
    const u = saved.upgrades;
    sg('UpHp', u.hp | 0); sg('UpSpd', u.spd | 0); sg('UpDmg', u.dmg | 0); sg('UpBigJump', u.bigJump | 0);
  }
  if (saved && saved.totalGears !== undefined) sg('Bank', saved.totalGears | 0);

  const upg = { dmg: gv('UpDmg', 0) | 0, bigJump: gv('UpBigJump', 0) | 0, hp: gv('UpHp', 0) | 0, spd: gv('UpSpd', 0) | 0 };
  st = {
    name, layout: rt.layout, level: levelIndex, index: levelIndex + 1, beginTotal: gv('Bank', 0) | 0,
    levelReq: Math.min(3, L.gears.length), upg,
    keys: new Set(), time: 0, levelTime: 0, camera: 0, shake: 0, damageFlash: 0, dead: false, finished: false,
    jumpBuffer: 0, coyote: 0, attackHit: false, melee: null,
    obstacles: L.obstacles.map(o => ({ ...o })), platforms: (L.platforms || []).map(p => ({ ...p, top: p.top !== undefined ? p.top : PLAT_TOP })),
    trampolines: (L.trampolines || []).map(x => ({ x, anim: 0 })), rails: (L.rails || []).map(r => ({ ...r })),
    spikes: (L.spikes || []).map(s => ({ ...s })), pits: (L.pits || []).map(p => ({ ...p })),
    enemies: [], gears: [], hearts: [], noses: [], fireworks: [], bossShots: [], particles: [], waves: [], boss: null,
    score: 0, combo: 0, comboTimer: 0,
    bossDead: false, bossBarVisible: false, bg: null, bossSteam: null, bossShadow: null, bossBarBg: null, bossBarFill: null,
    bossName: null, flashInst: null, moveAnim: '', lastControlSig: ''
  };

  destroyDynamic();

  // backdrop, sky and ground
  const bg = mk('Background', 'Scene', 0, -129);
  setOrigin(bg, 0, 0);
  bg.setSize(1200, 675);
  try { bg.moveToBottom(); } catch (e) {}
  st.bg = bg;
  const gr = mk('Ground', 'Scene', 0, GROUND);
  setOrigin(gr, 0, 0);
  gr.setSize(WORLD, 10);
  gr.colorRgb = [0.16, 0.1, 0.2];
  const grLip = mk('Rail', 'Scene', 0, GROUND + 1);
  setOrigin(grLip, 0, 0);
  grLip.setSize(WORLD, 3);
  grLip.colorRgb = [0.38, 0.26, 0.34];

  for (const o of st.obstacles) {
    const t = OBSTACLE_TYPES[o.type];
    const nm = o.type === 'cage' ? 'Cage' : 'Crates';
    placeCropped(mk(nm, 'Scene', o.x, GROUND), t, o.x);
  }

  for (const p of st.platforms) {
    const top = mk('Rail', 'Scene', p.x, p.top);
    setOrigin(top, 0.5, 0);
    top.setSize(p.w, 8);
    top.colorRgb = [0.68, 0.38, 0.19];
    // A thin warm lip keeps upper floors readable against the bright circus
    // backdrop; purely cosmetic, geometry and collision are unchanged.
    const lip = mk('Rail', 'Scene', p.x, p.top);
    setOrigin(lip, 0.5, 0);
    lip.setSize(p.w, 2);
    lip.colorRgb = [1, 0.68, 0.35]; lip.opacity = 0.55;
    for (const off of [-p.w / 2 + 10, p.w / 2 - 14]) {
      const leg = mk('Rail', 'Scene', p.x + off, p.top + 8);
      setOrigin(leg, 0.5, 0);
      leg.setSize(4, GROUND - p.top - 8);
      leg.colorRgb = [0.32, 0.18, 0.2];
    }
  }
  for (const t of st.trampolines) {
    const inst = mk('Trampoline', 'Scene', t.x, GROUND);
    inst.setSize(56, 20);
    t.inst = inst;
  }
  for (const r of st.rails) {
    const inst = mk('Rail', 'Scene', r.x, GROUND);
    setOrigin(inst, 0.5, 0);
    inst.setSize(r.w, 10);
    inst.colorRgb = [0.6, 0.63, 0.7];
  }
  for (const s of st.spikes) {
    const inst = mk('Spike', 'Scene', s.x, s.top || GROUND);
    inst.setSize(s.w, 12);
  }
  for (const p of st.pits) {
    const inst = mk('Ground', 'Scene', p.x, GROUND - 2);
    setOrigin(inst, 0, 0);
    inst.setSize(p.w, 100);
    inst.colorRgb = [0.015, 0.02, 0.05];
  }

  // gears (the last two can be appended later as drops from NPCs)
  for (let i = 0; i < L.gears.length; i++) {
    const src = L.gears[i];
    let surf = src.top !== undefined ? src.top : GROUND;
    if (src.top === undefined) {
      const o = st.obstacles.find(o => src.x > obstacleLeft(o) && src.x < obstacleRight(o));
      if (o) surf = solidTop(o);
    }
    const active = !(saved && Array.isArray(saved.collected) && saved.collected.includes(i));
    const g = { id: i, x: src.x, y: surf - 28, active, inst: null };
    if (active) { g.inst = mk('Gear', 'Scene', g.x, g.y); g.inst.setSize(14, 14); }
    st.gears.push(g);
  }

  // Additive optional pickups: one heart per level on an elevated side route.
  // It is collected only when the player is hurt, restores 1 HP and does not
  // affect any original required mechanic.
  for (let i = 0; i < (L.hearts || []).length; i++) {
    const src = L.hearts[i];
    const hx = src.x, hy = (src.top !== undefined ? src.top : GROUND) - 34;
    const taken = !!(saved && Array.isArray(saved.heartsTaken) && saved.heartsTaken.includes(i));
    let inst = null;
    if (!taken) {
      inst = mk('HUD_Hint', 'Scene', hx, hy);
      inst.setSize(30, 30);
      inst.fontFace = 'Arial'; inst.sizePt = 22;
      inst.fontColor = [1, 0.38, 0.46]; inst.horizontalAlign = 'center'; inst.verticalAlign = 'center';
      inst.text = '♥';
    }
    st.hearts.push({ id: i, x: hx, y: hy, active: !taken, inst });
  }

  // NPCs.  Wrench variants are shuffled without repeats; shooters choose any of 3.
  const meleeOrder = shuffled([0, 1, 2]);
  let meleeIndex = 0;
  const defeated = new Set(saved && Array.isArray(saved.defeated) ? saved.defeated : []);
  for (let i = 0; i < L.enemies.length; i++) {
    const src = L.enemies[i];
    const surf = src.top !== undefined ? src.top : GROUND;
    // Keep the original Math.random() consumption order: the shooter's sprite
    // variant is chosen inside the object literal before its attack cooldown.
    const variant = src.type === 'wrench' ? meleeOrder[meleeIndex++ % meleeOrder.length] : Math.floor(Math.random() * 3);
    const attackCd = 0.45 + Math.random() * 0.65;
    const e = {
      id: i, x: src.x, spawnX: src.x, type: src.type, groundY: surf, y: surf - 43, hp: 3, maxHp: 3,
      attackCd, hit: 0, windup: 0, recover: 0, swingDir: 1, pdir: src.type === 'wrench' ? -1 : 1,
      alive: !defeated.has(i), armored: src.type === 'wrench', variant, spriteName: '', dropsGear: false, dropped: false,
      moving: false, walk: 0, dir: src.type === 'wrench' ? -1 : 1, vy: 0, falling: false, pl: undefined, pr: undefined,
      inst: null, barBg: null, barFill: null, windText: null
    };
    if (!e.alive) e.x = -100;
    const iname = src.type === 'wrench' ? 'Enemy' : 'Shooter';
    const inst = mk(iname, 'Scene', e.x, e.groundY);
    try { inst.setAnimation('Variants', 'beginning'); inst.stopAnimation(); } catch (err) {}
    try { inst.animationFrame = variant; } catch (err) {}
    const frameSpec = npcFrameSpec(src.type, variant);
    inst.setSize(frameSpec.w, frameSpec.h);
    e.framePad = frameSpec.pad;
    inst.isVisible = e.alive;
    e.inst = inst;
    const barBg = mk('Rail', 'Scene', e.x, e.groundY - 66);
    setOrigin(barBg, 0.5, 0.5); barBg.setSize(34, 8); barBg.colorRgb = [0.08, 0.06, 0.11];
    const barFill = mk('Rail', 'Scene', e.x, e.groundY - 66);
    setOrigin(barFill, 0.5, 0.5); barFill.setSize(30, 6); barFill.colorRgb = [0.9, 0.33, 0.3];
    const windText = makeText('!', e.x, e.groundY - 82, 24, 22, 14, [1, 0.82, 0.45], 'center');
    windText.isVisible = false;
    barBg.isVisible = e.alive; barFill.isVisible = e.alive;
    e.barBg = barBg; e.barFill = barFill; e.windText = windText;
    st.enemies.push(e);
  }
  const dropPool = st.enemies.filter(e => e.x > -50);
  for (const e of shuffled(dropPool).slice(0, 2)) e.dropsGear = true;

  if (L.boss) st.boss = makeBoss(L.boss);

  // player state and visible clown
  const startSize = saved && saved.size === 'big' ? 'big' : 'small';
  st.player = makePlayer(saved ? Math.min(saved.x | 0, 1990) : 90, startSize, saved ? saved.hp : null);
  if (saved) {
    st.player.gears = saved.gears | 0;
    st.player.collected = Array.isArray(saved.collected) ? [...saved.collected] : [];
    st.player.heartsTaken = Array.isArray(saved.heartsTaken) ? [...saved.heartsTaken] : [];
    st.score = saved.score | 0;
    st.player.hp = Math.min(st.player.hp, st.player.maxHp);
  }
  const clown = mk('Clown', 'Scene', 90, GROUND);
  try { clown.setAnimation('Walk_Down', 'beginning'); clown.stopAnimation(); } catch (err) {}
  clown.animationFrame = 0;
  { const fs0 = visibleToClownFrame(54.6); clown.setSize(fs0.w, fs0.h); }
  st.clown = clown;

  // HUD.  All HUD pieces are JS-made instances; the pause/death/settings UI
  // belongs to the event sheet and uses separate object types.
  st.brandText = makeText('✦ NOCTURNE CIRCUS', 20, 12, 150, 24, 11, [0.9, 0.84, 0.72], 'left');
  st.levelText = makeText('УРОВЕНЬ ' + (levelIndex + 1) + ' / 3', 178, 12, 110, 24, 11, [0.78, 0.8, 0.95], 'left');
  st.sizeText = makeText('МАЛЕНЬКИЙ', 300, 12, 110, 24, 11, [1, 0.84, 0.55], 'left');
  st.hpText = makeText('♥♥♥', 842, 11, 80, 26, 18, [0.95, 0.45, 0.47], 'right');
  st.escText = makeText('ESC', 925, 14, 30, 20, 9, [0.89, 0.83, 0.68], 'right');
  st.scoreText = makeText('', 650, 13, 178, 22, 10, [1, 0.83, 0.55], 'right');
  st.gearText = makeText('', 14, 510, 520, 24, 11, [1, 0.83, 0.45], 'left');
  st.bankText = makeText('', 700, 510, 246, 24, 11, [1, 0.83, 0.45], 'right');
  st.promptText = makeText('', 330, 464, 300, 22, 11, [0.95, 0.82, 0.45], 'center');
  st.promptText.isVisible = false;
  st.hintText = makeText('', 260, 482, 440, 22, 11, [0.94, 0.86, 0.68], 'center');
  st.hintText.isVisible = false;
  st.controlsText = makeText('', 14, 52, 280, 140, 9, [0.82, 0.78, 0.7], 'left');

  const barBg = mk('Rail', 'UI', 430, 25);
  setOrigin(barBg, 0, 0.5); barBg.setSize(230, 6); barBg.colorRgb = [1, 1, 1]; barBg.opacity = 0.16;
  st.barBg = barBg;
  const barFill = mk('Rail', 'UI', 430, 25);
  setOrigin(barFill, 0, 0.5); barFill.setSize(0, 6); barFill.colorRgb = [0.8, 0.32, 0.39];
  st.barFill = barFill;

  if (L.boss) {
    st.gearText.isVisible = false; st.bankText.isVisible = false;
    const b = st.boss;
    const inst = mk('Boss', 'Scene', b.x, GROUND);
    inst.setSize(96, 160);
    setOrigin(inst, 0.5, 1);
    b.inst = inst;
    const shadow = mk('Rail', 'Scene', b.x, GROUND + 2);
    setOrigin(shadow, 0.5, 0.5); shadow.setSize(b.w * 1.9, 9); shadow.colorRgb = [0.02, 0.01, 0.03]; shadow.opacity = 0.35;
    st.bossShadow = shadow;
    st.bossSteam = [];
    for (let i = 0; i < 6; i++) {
      const p = mk('Spark', 'Scene', b.x, b.y);
      p.setSize(14, 16); p.colorRgb = [0.8, 0.78, 0.85]; p.opacity = 0; p.isVisible = false;
      st.bossSteam.push(p);
    }
    st.bossName = makeText('ХРАНИТЕЛЬ ТИШИНЫ · ШПРЕХШТАЛМЕЙСТЕР', 200, 58, 560, 20, 10, [1, 0.7, 0.48], 'center');
    const bb = mk('Rail', 'UI', 280, 85);
    setOrigin(bb, 0, 0.5); bb.setSize(400, 8); bb.colorRgb = [1, 1, 1]; bb.opacity = 0.16;
    const bf = mk('Rail', 'UI', 280, 85);
    setOrigin(bf, 0, 0.5); bf.setSize(400, 8); bf.colorRgb = [0.76, 0.23, 0.31];
    st.bossBarBg = bb; st.bossBarFill = bf;
  }

  st.flashInst = mk('Rail', 'Scene', 0, 0);
  setOrigin(st.flashInst, 0, 0);
  st.flashInst.setSize(W, H);
  st.flashInst.colorRgb = [0.62, 0.04, 0.1];
  st.flashInst.opacity = 0;

  updateHud();
  updateControlsPanel();
  bindInput();
  syncRender();
  console.log('[hybrid] ' + name + ' init: obstacles=' + st.obstacles.length + ' enemies=' + st.enemies.length + ' gears=' + st.gears.length);
}

function updateControlsPanel() {
  if (!st || !st.controlsText) return;
  const b = bindings, up = st.upg || {};
  const bigJump = st.player.size === 'small' ? (bindingLabel(b.jump) + ' / ↑ — ПРЫЖОК ×2') : (up.bigJump ? (bindingLabel(b.jump) + ' / ↑ — ПРЫЖОК') : 'БОЛЬШОЙ: ПРЫЖОК ЗАПРЕЩЁН');
  const attackHint = bindingLabel(b.attack) + ' — ' + (st.player.size === 'big' ? 'УДАР ПРУЖИНОЙ' : 'БРОСОК НОСА');
  st.controlsText.text = 'УПРАВЛЕНИЕ\n' + bindingLabel(b.left) + '/' + bindingLabel(b.right) + ' или ←/→ — движение\n' + bigJump + '\n' + bindingLabel(b.size) + ' — сменить размер\n' + attackHint + '\n' + bindingLabel(b.interact) + ' — подобрать шестерёнку\nESC — пауза и меню';
}

function updateHud() {
  if (!st || !st.hpText) return;
  const p = st.player;
  st.hpText.text = '♥'.repeat(Math.max(0, p.hp)) + '♡'.repeat(Math.max(0, p.maxHp - p.hp)) || '—';
  st.sizeText.text = p.size === 'big' ? 'БОЛЬШОЙ' : 'МАЛЕНЬКИЙ';
  st.levelText.text = 'УРОВЕНЬ ' + (st.level + 1) + ' / 3';
  st.gearText.text = '⚙ СОБРАНО ' + p.gears + ' / ' + st.levelReq + ' — НУЖНО ДЛЯ ПРОХОЖДЕНИЯ';
  st.bankText.text = '⚙ ВСЕГО ' + (gv('Bank', 0) | 0);
  st.scoreText.text = 'СЧЁТ ' + String(Math.max(0, st.score | 0)).padStart(6, '0') + (st.combo > 1 ? '  ×' + st.combo : '');
  st.promptText.text = bindingLabel(bindings.interact) + ' — подобрать шестерёнку';
  updateControlsPanel();
}

function bindInput() {
  if (inputBound) return;
  inputBound = true;
  const onKeyDown = e => {
    const rebind = gv('Rebinding', '');
    if (rebind) {
      e.preventDefault(); e.stopPropagation();
      if (e.code !== 'Escape') {
        const old = bindings[rebind];
        for (const act of BIND_ACTIONS) if (act !== rebind && bindings[act] === e.code) bindings[act] = old;
        bindings[rebind] = e.code;
        saveBindings();
        sound(520, 0.07, 'sine');
        sg('Rebinding', ''); syncBindLabels();
      } else {
        // Escape only cancels the "waiting for a key" state.  EscLatch makes
        // the event sheet ignore this same key press for closing Settings.
        sg('EscLatch', 1);
        sg('Rebinding', ''); syncBindLabels();
      }
      return;
    }
    if (!st || rt.layout.name !== st.name || gv('Paused', 0) || gv('Dead', 0) || st.finished) return;
    const action = actionForCode(e.code);
    if (!action) return;
    if (action === 'left' || action === 'right' || action === 'jump') e.preventDefault();
    if (e.repeat) return;
    if (action === 'jump') st.jumpBuffer = JUMP_BUFFER;
    else if (action === 'size') setPlayerSize(st.player.size === 'small' ? 'big' : 'small');
    else if (action === 'attack') attack();
    else if (action === 'interact') interact();
    if (action === 'left' || action === 'right') st.keys.add(action);
  };
  const onKeyUp = e => {
    if (!st) return;
    const action = actionForCode(e.code);
    if (action) st.keys.delete(action);
  };
  globalThis.addEventListener('keydown', onKeyDown, true);
  globalThis.addEventListener('keyup', onKeyUp, true);
  globalThis.addEventListener('blur', () => { if (st) { st.keys.clear(); st.jumpBuffer = 0; } });
}

function surfaceUnder(bottom, x, halfW) {
  for (const o of st.obstacles) {
    const top = obstacleTopAt(o, x);
    if (Math.abs(bottom - top) < 5 && x + halfW > obstacleLeft(o) && x - halfW < obstacleRight(o)) return { top, left: obstacleLeft(o), right: obstacleRight(o) };
  }
  for (const p of st.platforms) if (Math.abs(bottom - p.top) < 5 && x > p.x - p.w / 2 && x < p.x + p.w / 2) return { top: p.top, left: p.x - p.w / 2, right: p.x + p.w / 2 };
  return null;
}

function setPlayerSize(size) {
  if (!st || st.dead || st.finished || size === st.player.size) return;
  const p = st.player;
  const oldBottom = p.y + p.h;
  const supported = p.onGround ? surfaceUnder(oldBottom, p.x, p.w / 2) : null;
  const wasBig = p.size === 'big';
  p.size = size;
  const d = size === 'big' ? BIG : SMALL;
  p.w = d.w; p.h = d.h;
  p.maxHp = d.maxHp + st.upg.hp * (size === 'small' ? 1 : 2);
  p.hp = wasBig ? (p.hp <= 1 ? 1 : Math.floor(p.hp / 2)) : Math.min(p.hp * 2, d.maxHp);
  if (supported) {
    const min = supported.left + p.w / 2 + 2, max = supported.right - p.w / 2 - 2;
    p.x = min <= max ? Math.max(min, Math.min(max, p.x)) : (supported.left + supported.right) / 2;
    p.y = supported.top - p.h; p.vy = 0; p.onGround = true; p.jumpCount = 0;
  } else if (p.onGround && !inPit(p.x)) {
    p.y = GROUND - p.h; p.vy = 0;
  } else p.y = oldBottom - p.h;
  for (const o of st.obstacles) {
    if (p.x + p.w / 2 > obstacleLeft(o) && p.x - p.w / 2 < obstacleRight(o) && p.y + p.h > obstacleTopAt(o, p.x) + 2) {
      const dl = p.x + p.w / 2 - obstacleLeft(o), dr = obstacleRight(o) - (p.x - p.w / 2);
      p.x += dl < dr ? -dl : dr;
    }
  }
  updateHud();
  sound(size === 'big' ? 170 : 340, 0.12, 'triangle');
}

function addShake(v) { if (st) st.shake = Math.max(st.shake, v); }

// Optional score-attack layer.  It never changes damage, HP, timing or enemy
// behaviour: it only rewards consecutive hits with a visible score/combo.
function comboMultiplier() { return 1 + Math.min(10, Math.max(0, st.combo - 1)) * 0.1; }
function scoreHit(base) {
  if (!st) return;
  st.combo++;
  st.comboTimer = 3;
  st.score += Math.round(base * comboMultiplier());
}
function scoreFlat(base) { if (st) st.score += base; }

function attack() {
  if (!st || st.dead || st.finished) return;
  const p = st.player, up = st.upg;
  if (p.attack > 0) return;
  p.attack = p.size === 'big' ? 0.38 : 0.28;
  p.attackHit = false;
  if (p.size === 'big') {
    const reach = 78, centerY = p.y + p.h * 0.48;
    for (const e of st.enemies) {
      if (!e.alive) continue;
      const dx = (e.x - p.x) * p.dir;
      if (dx > 0 && dx < reach && Math.abs((e.y + 14) - centerY) < 60 && !obstacleBetween(p.x, e.x, centerY)) {
        defeat(e, 2 + up.dmg); p.attackHit = true;
      }
    }
    if (st.boss && bossHit(p.x + p.dir * 70, centerY, 2 + up.dmg)) p.attackHit = true;
    const m = mk('Nose', 'Scene', p.x + p.dir * 70, centerY);
    m.setSize(22, 22);
    m.angle = p.dir * 0.3;
    st.melee = { x: m.x, y: centerY, dir: p.dir, inst: m };
    sound(155, 0.13, 'sawtooth');
  } else {
    const n = mk('Nose', 'Scene', p.x + p.dir * (p.w / 2 + 7), p.y + p.h * 0.42);
    n.setSize(14, 14);
    // Small deterministic muzzle flash (no Math.random() calls, so the
    // seeded original-vs-hybrid RNG comparison stays exact).  The v3 Canvas
    // projectile is only 8 px; at Construct's fit scale it was easy to miss.
    const flash = mk('Spark', 'Scene', n.x + p.dir * 3, n.y);
    flash.setSize(7, 7);
    flash.colorRgb = [1, 0.82, 0.86];
    st.particles.push({ x: n.x + p.dir * 3, y: n.y, vx: p.dir * 26, vy: 0, life: 0.11, inst: flash });
    st.noses.push({ x: n.x, y: n.y, vx: p.dir * 430, life: 2.5, damage: 1 + up.dmg, inst: n });
    sound(510, 0.07, 'triangle');
  }
}

function interact() {
  if (!st || st.dead || st.finished) return;
  const p = st.player;
  const canReachGear = g => g.active && Math.abs(g.x - p.x) < 46 && Math.abs(g.y - (p.y + p.h)) < 62;
  const nearby = st.gears.filter(canReachGear).sort((a, b) => Math.abs(a.x - p.x) - Math.abs(b.x - p.x))[0];
  if (!nearby) return;
  nearby.active = false;
  if (nearby.inst) { nearby.inst.destroy(); nearby.inst = null; }
  p.collected.push(nearby.id);
  p.gears++;
  sg('Bank', (gv('Bank', 0) | 0) + 1);
  scoreHit(50);
  for (let i = 0; i < 8; i++) particle(nearby.x, nearby.y, (Math.random() - 0.5) * 100, -Math.random() * 130, 0.6, '#f3c96c');
  sound(690, 0.1, 'sine');
  updateHud();
}

function defeat(e, damage = 1, scored = true) {
  if (!e.alive) return;
  e.hp -= damage; e.hit = 0.22;
  if (scored) scoreHit(e.hp <= 0 ? 150 : 50);
  if (e.hp <= 0) {
    e.alive = false;
    if (e.inst) e.inst.isVisible = false;
    if (e.barBg) e.barBg.isVisible = false;
    if (e.barFill) e.barFill.isVisible = false;
    if (e.windText) e.windText.isVisible = false;
    if (e.dropsGear && !e.dropped) {
      e.dropped = true;
      let gx = e.x;
      for (const s of st.spikes) {
        const t = s.top || GROUND;
        if (Math.abs(e.groundY - t) < 6 && gx > s.x - 12 && gx < s.x + s.w + 12) gx = s.x - 24;
      }
      const g = { id: 100 + e.id, x: gx, y: e.groundY - 28, active: true, inst: null };
      g.inst = mk('Gear', 'Scene', g.x, g.y); g.inst.setSize(14, 14);
      st.gears.push(g);
    }
    for (let i = 0; i < 8; i++) particle(e.x, e.y, (Math.random() - 0.5) * 150, -Math.random() * 170, 0.5, '#df6871');
  }
}

function moveEnemy(e, dir, dt) {
  const step = dir * dt * (e.type === 'wrench' ? 54 : 30), radius = 14;
  let nx = e.x + step, blocked = false;
  for (const o of st.obstacles) {
    const left = obstacleLeft(o), right = obstacleRight(o);
    if (nx + radius > left && nx - radius < right && e.groundY > obstacleTopAt(o, nx)) {
      nx = step > 0 ? left - radius : right + radius; blocked = true;
    }
  }
  // Ground NPCs must never walk, chase or patrol into an abyss.  Stop their
  // centre one hurt-radius away from the lip and keep them standing there,
  // facing the gap (blocked=true also plays the idle pose).  This applies to
  // both original and newly added pits and is checked on every horizontal
  // move, not only while patrol bounds are initialised.
  if (e.groundY >= GROUND - 1) {
    for (const pit of st.pits) {
      const pitL = pit.x, pitR = pit.x + pit.w;
      if (nx + radius > pitL && nx - radius < pitR) {
        if (e.x <= pitL) nx = pitL - radius;
        else if (e.x >= pitR) nx = pitR + radius;
        else nx = e.x < (pitL + pitR) / 2 ? pitL - radius : pitR + radius;
        blocked = true;
      }
    }
  }
  if (e.groundY < GROUND) {
    const p = st.platforms.find(p => e.spawnX > p.x - p.w / 2 && e.spawnX < p.x + p.w / 2);
    if (p) nx = Math.max(p.x - p.w / 2 + radius, Math.min(p.x + p.w / 2 - radius, nx));
  }
  e.x = nx; e.moving = !blocked; e.dir = dir;
  if (e.moving) e.walk += dt * (e.type === 'wrench' ? 10 : 8); else e.walk = Math.max(0, e.walk - dt * 9);
}

function patrol(e, dt) {
  if (e.pl === undefined) {
    const radius = 14;
    if (e.groundY < GROUND) {
      const p = st.platforms.find(p => e.spawnX > p.x - p.w / 2 && e.spawnX < p.x + p.w / 2);
      e.pl = p ? p.x - p.w / 2 + 16 : e.spawnX - 90;
      e.pr = p ? p.x + p.w / 2 - 16 : e.spawnX + 90;
    } else {
      e.pl = Math.max(20, e.spawnX - 110); e.pr = e.spawnX + 110;
      for (const o of st.obstacles) {
        if (obstacleRight(o) < e.spawnX + radius) e.pl = Math.max(e.pl, obstacleRight(o) + radius);
        else if (obstacleLeft(o) > e.spawnX - radius) e.pr = Math.min(e.pr, obstacleLeft(o) - radius);
      }
      for (const p of st.pits) {
        if (p.x >= e.pl && p.x <= e.pr && p.x > e.spawnX) e.pr = Math.min(e.pr, p.x - radius);
        if (p.x + p.w >= e.pl && p.x + p.w <= e.pr && p.x + p.w < e.spawnX) e.pl = Math.max(e.pl, p.x + p.w + radius);
      }
      for (const s of st.spikes) {
        const t = s.top || GROUND;
        if (Math.abs(e.groundY - t) < 6) {
          if (s.x >= e.pl && s.x <= e.pr && s.x > e.spawnX) e.pr = Math.min(e.pr, s.x - radius);
          if (s.x + s.w >= e.pl && s.x + s.w <= e.pr && s.x + s.w < e.spawnX) e.pl = Math.max(e.pl, s.x + s.w + radius);
        }
      }
      if (e.pl > e.pr) { const m = (e.pl + e.pr) / 2; e.pl = m - 10; e.pr = m + 10; }
    }
  }
  if (e.x <= e.pl) e.pdir = 1; else if (e.x >= e.pr) e.pdir = -1;
  moveEnemy(e, e.pdir, dt);
}

function hurtPlayer(cause = 'УДАР') {
  if (!st || st.dead || st.finished) return;
  const p = st.player;
  if (p.invuln > 0) return;
  st.combo = 0; st.comboTimer = 0;
  p.hp--; p.invuln = 1.5; st.damageFlash = 0.38; addShake(6);
  sound(90, 0.2, 'sawtooth'); updateHud();
  if (p.hp <= 0) { p.hp = 0; die(cause); }
}

function die(cause = 'УДАР') {
  if (!st || st.dead || st.finished) return;
  const p = st.player;
  runDeaths++;
  st.dead = true; st.combo = 0; st.comboTimer = 0; st.keys.clear(); st.jumpBuffer = 0; addShake(14);
  const gears = LEVELS[st.name].boss ? '—' : (p.gears + ' / ' + st.levelReq);
  sg('Dead', 1); sg('DeathCause', cause);
  sg('DeathStats', 'ВРЕМЯ ' + fmtTime(st.levelTime) + '   ·   ШЕСТЕРЁНКИ ' + gears + '   ·   СМЕРТЕЙ ' + runDeaths);
  sound(70, 0.45, 'sawtooth');
}

// ===================== LEVEL 3: THE RINGMASTER OF SILENCE =====================
function makeBoss(cfg) {
  return {
    hp: cfg.hp, maxHp: cfg.hp, x: cfg.x, y: GROUND, vx: 0, vy: 0, dir: -1, w: cfg.w, h: cfg.h,
    state: 'intro', timer: 1.4, daze: 0, hit: 0, dead: false, dyingT: 0,
    canopy: 0, rotor: 0, stomp: 0, dust: 0, walkPhase: 0, enraged: false,
    arm: 0, crouch: 0, lean: 0, slump: 0, ringN: 0, blastT: 0, tuck: 0, recoil: 0, recDir: 1,
    jumpCd: 1.5, flyCd: 3.5, burrowCd: 5.5, swoopT: 0, swoopX: 0, swoopY: 0, eruptT: 0, targetX: 0, blocked: false, inst: null
  };
}

function bossSupport(b) {
  let best = GROUND;
  for (const o of st.obstacles) {
    const L = obstacleLeft(o), R = obstacleRight(o), T = solidTop(o);
    if (b.x + b.w / 2 > L + 2 && b.x - b.w / 2 < R - 2 && T >= b.y - 10 && T < best) best = T;
  }
  return best;
}

function bossMoveGround(b, step, dt) {
  b.blocked = false;
  let nx = b.x + b.dir * step;
  for (const o of st.obstacles) {
    const L = obstacleLeft(o), R = obstacleRight(o), T = solidTop(o);
    if (nx + b.w / 2 > L + 1 && nx - b.w / 2 < R - 1 && b.y > T + 4) {
      nx = b.dir > 0 ? L - b.w / 2 : R + b.w / 2; b.blocked = true; break;
    }
  }
  b.x = Math.max(b.w / 2, Math.min(WORLD - b.w / 2, nx));
  const sup = bossSupport(b);
  if (b.y < sup - 1) {
    b.vy += GRAVITY * dt; b.y += b.vy * dt;
    if (b.y > sup) { b.y = sup; b.vy = 0; }
  } else { b.y = sup; b.vy = 0; }
}

function bossStomp() {
  const b = st.boss;
  b.stomp = 1; addShake(10);
  const wave = mk('Rail', 'Scene', b.x, b.y + 2);
  setOrigin(wave, 0.5, 0.5); wave.setSize(120, 8); wave.colorRgb = [1, 0.83, 0.43]; wave.opacity = 0.55;
  st.waves.push({ x: b.x, y: b.y + 2, r: 60, life: 0.45, inst: wave });
  const onGround = Math.abs((st.player.y + st.player.h) - b.y) < 12;
  if (onGround && Math.abs(st.player.x - b.x) < 150) hurtPlayer('ШПРЕХШТАЛМЕЙСТЕР');
  sound(95, 0.22, 'sawtooth');
  for (let i = 0; i < 14; i++) particle(b.x + (Math.random() - 0.5) * 170, b.y - 2, (Math.random() - 0.5) * 240, -Math.random() * 130, 0.5, '#c9a86a');
}

function bossErupt() {
  const b = st.boss;
  addShake(7);
  if (Math.abs(st.player.x - b.x) < 110 && (st.player.y + st.player.h) > GROUND - 130) hurtPlayer('ШПРЕХШТАЛМЕЙСТЕР');
  sound(80, 0.3, 'sawtooth');
  for (let i = 0; i < 16; i++) particle(b.x + (Math.random() - 0.5) * 90, GROUND - 4, (Math.random() - 0.5) * 180, -Math.random() * 260, 0.6, '#8a7a6a');
}

function bossPickAction() {
  const b = st.boss, r = Math.random(), fast = b.enraged ? 0.7 : 1;
  if (b.flyCd <= 0 && r < 0.26) { b.state = 'flyWindup'; b.timer = 0.65; return; }
  if (b.burrowCd <= 0 && r < 0.48 && b.y >= GROUND - 2) { b.state = 'burrowDown'; b.dust = 0; return; }
  if (r < 0.72) { b.state = 'blastWindup'; b.timer = 0.6; b.ringN = 0; return; }
  if (r < 0.86) { b.state = 'chargeWindup'; b.timer = 0.5; return; }
  if (b.jumpCd <= 0) { b.state = 'jumpWindup'; b.timer = 0.4; return; }
  b.state = 'run'; b.timer = 1.1 * fast;
}

function bossDamage(dmg, x, y) {
  const b = st.boss;
  if (!b || b.dead || b.state === 'dying') return;
  b.hp = Math.max(0, b.hp - dmg); b.hit = 0.14; b.recoil = 0.22; b.recDir = Math.sign(b.x - x) || 1; addShake(5);
  if (!b.enraged && b.hp <= b.maxHp / 2) { b.enraged = true; sound(120, 0.3, 'sawtooth'); }
  scoreHit(200);
  for (let i = 0; i < 7; i++) particle(x + (Math.random() - 0.5) * 26, y + (Math.random() - 0.5) * 26, (Math.random() - 0.5) * 180, -Math.random() * 180, 0.45, i % 2 ? '#ffd36d' : '#e5534b');
  sound(175, 0.07, 'square');
  if (b.hp <= 0) { b.state = 'dying'; b.dyingT = 0; addShake(12); sound(70, 0.7, 'sawtooth'); }
}

function bossHit(x, y, base) {
  const b = st.boss;
  if (!b || b.dead || b.state === 'dying' || b.state === 'burrowDown' || b.state === 'burrowMove') return false;
  if (Math.abs(x - b.x) > b.w / 2 + 6) return false;
  if (y > b.y + 2 || y < b.y - b.h - 2) return false;
  let mult = b.daze > 0 ? 2 : 1;
  if (b.state === 'fly' || b.state === 'swoop') mult = Math.max(mult, 2);
  bossDamage(base * mult, x, y);
  return true;
}

function bossRectHitsPlayer() {
  const b = st.boss, p = st.player;
  return Math.abs(p.x - b.x) < (b.w / 2 + p.w / 2) && (p.y + p.h) > b.y - b.h + 4 && p.y < b.y - 2;
}
function bossDangerous() {
  const s = st.boss.state;
  return s !== 'daze' && s !== 'burrowDown' && s !== 'burrowMove' && s !== 'intro' && s !== 'dying';
}

function bossSafeX(x) {
  for (const d of [0, 80, -80, 160, -160, 240, -240, 320, -320]) {
    const c = x + d;
    if (c < 130 || c > WORLD - 130) continue;
    let ok = true;
    for (const o of st.obstacles) if (c + 52 > obstacleLeft(o) && c - 52 < obstacleRight(o)) { ok = false; break; }
    if (ok) return c;
  }
  return Math.max(130, Math.min(WORLD - 130, x));
}

function updateBoss(dt) {
  const b = st.boss;
  if (!b) return;
  b.hit = Math.max(0, b.hit - dt); b.recoil = Math.max(0, b.recoil - dt * 5);
  b.stomp = Math.max(0, b.stomp - dt * 1.6); b.dust = Math.max(0, b.dust - dt * 0.8);
  b.rotor += dt * (b.state === 'fly' || b.state === 'swoop' ? 24 : 6);
  if (b.dead) return;
  if (b.state === 'dying') {
    b.canopy = Math.max(0, b.canopy - dt * 2);
    b.slump = Math.min(1, (b.slump || 0) + dt * 1.4);
    b.tuck = Math.max(0, b.tuck - dt * 6);
    b.dyingT += dt;
    if (b.dyingT > 2.2) { b.dead = true; onBossDefeated(); }
    return;
  }
  b.jumpCd -= dt; b.flyCd -= dt; b.burrowCd -= dt;
  const p = st.player, px = p.x, pcy = p.y + p.h * 0.5, fast = b.enraged ? 1.35 : 1;
  b.arm = Math.max(0, b.arm - dt * 4);
  if (b.state !== 'jumpWindup' && b.state !== 'jump' && b.state !== 'flyLand') b.tuck = Math.max(0, b.tuck - dt * 8);
  if (b.state !== 'walk' && b.state !== 'run' && b.state !== 'charge' && b.state !== 'jumpWindup') b.crouch = Math.max(0, b.crouch - dt * 30);
  b.lean *= Math.max(0, 1 - dt * 6);
  switch (b.state) {
    case 'intro': b.timer -= dt; if (b.timer <= 0) { b.state = 'walk'; b.timer = 2.0; } break;
    case 'walk':
      b.dir = px < b.x ? -1 : 1; bossMoveGround(b, 72 * fast * dt, dt); b.walkPhase += dt * 7; b.timer -= dt;
      if (b.blocked && b.jumpCd <= 0) { b.state = 'jumpWindup'; b.timer = 0.35; break; }
      if (b.timer <= 0) bossPickAction(); break;
    case 'run':
      b.dir = px < b.x ? -1 : 1; bossMoveGround(b, 235 * fast * dt, dt); b.walkPhase += dt * 12; b.lean = b.dir * 6; b.timer -= dt;
      if (b.blocked && b.jumpCd <= 0) { b.state = 'jumpWindup'; b.timer = 0.3; break; }
      if (b.timer <= 0) { b.state = 'walk'; b.timer = 1.0; } break;
    case 'chargeWindup': b.dir = px < b.x ? -1 : 1; b.crouch = 8; b.lean = b.dir * 4; b.timer -= dt; if (b.timer <= 0) { b.state = 'charge'; b.timer = 0.9; } break;
    case 'charge':
      b.dir = px < b.x ? -1 : 1; bossMoveGround(b, 350 * fast * dt, dt); b.lean = b.dir * 10; b.walkPhase += dt * 16; b.timer -= dt;
      if (b.blocked || b.timer <= 0) { b.state = 'walk'; b.timer = 1.0; } break;
    case 'jumpWindup': b.crouch = 10; b.tuck = Math.min(1, b.tuck + dt * 10); b.timer -= dt; if (b.timer <= 0) { b.state = 'jump'; b.vy = -830; b.vx = (px < b.x ? -1 : 1) * 220; b.crouch = 0; b.tuck = 1; } break;
    case 'jump': {
      b.vy += GRAVITY * dt; const oldY = b.y; b.x += b.vx * dt; b.y += b.vy * dt;
      b.x = Math.max(b.w / 2, Math.min(WORLD - b.w / 2, b.x)); b.lean = Math.sign(b.vx) * 5;
      if (b.vy > 0) {
        let land = null;
        for (const o of st.obstacles) {
          const L = obstacleLeft(o), R = obstacleRight(o), T = solidTop(o);
          if (b.x + b.w / 2 > L + 2 && b.x - b.w / 2 < R - 2 && oldY <= T + 4 && b.y >= T) { land = T; break; }
        }
        if (land === null && b.y >= GROUND) land = GROUND;
        if (land !== null) {
          b.y = land; b.vy = 0; b.tuck = 0;
          if (land === GROUND) for (const o of st.obstacles) { const L = obstacleLeft(o), R = obstacleRight(o); if (b.x + b.w / 2 > L && b.x - b.w / 2 < R) b.x = (b.x < o.x) ? L - b.w / 2 : R + b.w / 2; }
          bossStomp(); b.state = 'daze'; b.daze = 1.2; b.jumpCd = 2.0;
        }
      } break;
    }
    case 'flyWindup': b.canopy = Math.min(1, b.canopy + dt * 3); b.timer -= dt; if (b.timer <= 0) { b.state = 'fly'; b.timer = 2.4; } break;
    case 'fly':
      b.canopy = Math.min(1, b.canopy + dt * 3); b.dir = px < b.x ? -1 : 1; b.y += ((GROUND - 210) - b.y) * Math.min(1, dt * 3);
      b.x += b.dir * 95 * fast * dt; b.x = Math.max(b.w / 2, Math.min(WORLD - b.w / 2, b.x));
      b.timer -= dt; if (b.timer <= 0) { b.state = 'swoop'; b.swoopT = 0; b.swoopX = px; b.swoopY = pcy; } break;
    case 'swoop':
      b.swoopT += dt; b.x += (b.swoopX - b.x) * Math.min(1, dt * 7); b.y += (Math.min(GROUND, b.swoopY + 30) - b.y) * Math.min(1, dt * 7); b.lean = b.dir * 8;
      if (bossRectHitsPlayer()) hurtPlayer('ШПРЕХШТАЛМЕЙСТЕР');
      if (b.swoopT >= 0.6) { b.state = 'flyLand'; b.vy = 0; } break;
    case 'flyLand':
      b.vy += 1000 * dt; b.y += b.vy * dt;
      { const sup = bossSupport(b); if (b.y >= sup) { b.y = sup; b.vy = 0; bossStomp(); b.state = 'daze'; b.daze = 1.0; b.flyCd = 6.0; b.canopy = 0; } }
      break;
    case 'blastWindup': b.dir = px < b.x ? -1 : 1; b.arm = Math.min(1, b.arm + dt * 4); b.lean = b.dir * 2; b.timer -= dt; if (b.timer <= 0) { b.state = 'blastFire'; b.blastT = 0; b.ringN = 0; } break;
    case 'blastFire':
      b.arm = 1; b.lean = b.dir * 2; b.blastT += dt;
      if (b.ringN < 3 && b.blastT >= 0.1 * (b.ringN + 1)) {
        b.ringN++;
        const ring = mk('Spark', 'Scene', b.x + b.dir * 70, b.y - 60);
        ring.setSize(24, 24); ring.colorRgb = [1, 0.83, 0.43];
        st.bossShots.push({ x: ring.x, y: ring.y, vx: b.dir * 300, r: 12, life: 1.4, inst: ring });
        sound(520, 0.08, 'square');
      }
      if (b.blastT >= 0.45) { b.state = 'walk'; b.timer = 1.2; } break;
    case 'burrowDown':
      b.y += dt * 280; b.dust = Math.min(1, b.dust + dt * 4);
      if (b.y > GROUND + 150) { b.y = GROUND + 150; b.state = 'burrowMove'; b.timer = 0.85; b.targetX = bossSafeX(Math.max(130, Math.min(WORLD - 130, px))); } break;
    case 'burrowMove': b.timer -= dt; if (b.timer <= 0) { b.x = b.targetX; b.state = 'erupt'; b.eruptT = 0; } break;
    case 'erupt':
      b.eruptT += dt; b.y = GROUND + 150 - Math.min(1, b.eruptT / 0.28) * 150;
      if (b.eruptT >= 0.28) { b.y = GROUND; bossErupt(); b.state = 'daze'; b.daze = 1.5; b.burrowCd = 6.5; } break;
    case 'daze': b.daze -= dt; b.walkPhase += dt * 2; b.canopy = Math.max(0, b.canopy - dt * 3); b.crouch = 6; if (b.daze <= 0) { b.state = 'walk'; b.timer = 1.2; } break;
  }
  if (bossDangerous() && bossRectHitsPlayer()) hurtPlayer('ШПРЕХШТАЛМЕЙСТЕР');
}

function onBossDefeated() {
  if (!st) return;
  st.bossDead = true; st.finished = true;
  writeSave(null); updateHasSave();
  sg('BossDone', 1);
  sound(70, 0.7, 'sawtooth');
}

function update(dt) {
  if (!st || st.dead || st.finished) return;
  if (gv('Paused', 0)) {
    if (!st.wasPaused) { st.keys.clear(); st.jumpBuffer = 0; }
    st.wasPaused = true;
    return;
  }
  st.wasPaused = false;
  const p = st.player, L = LEVELS[st.name], up = st.upg;
  st.time += dt; st.levelTime += dt;
  if (st.comboTimer > 0) { st.comboTimer -= dt; if (st.comboTimer <= 0) { st.combo = 0; st.comboTimer = 0; } }
  st.shake = Math.max(0, st.shake - dt * 60);
  st.damageFlash = Math.max(0, st.damageFlash - dt * 1.6);
  p.attack = Math.max(0, p.attack - dt);
  if (p.attack <= 0 && st.melee) { if (st.melee.inst) st.melee.inst.destroy(); st.melee = null; }
  p.invuln = Math.max(0, p.invuln - dt);
  for (const t of st.trampolines) t.anim = Math.max(0, t.anim - dt * 3);

  if (p.onGround) st.coyote = COYOTE; else st.coyote = Math.max(0, st.coyote - dt);
  st.jumpBuffer = Math.max(0, st.jumpBuffer - dt);

  const left = st.keys.has('left'), right = st.keys.has('right');
  const vx = (right ? 1 : 0) - (left ? 1 : 0);
  const onRails = p.onGround && p.y + p.h >= GROUND - 1 && onRailAt(p.x);
  p.wallTimer = Math.max(0, p.wallTimer - dt);
  if (p.wallTimer <= 0) p.wallSide = 0;

  if (vx) {
    const beforeX = p.x;
    const spd = (p.size === 'small' ? SMALL.speed : BIG.speed) * (onRails ? 1.6 : 1) * (1 + up.spd * 0.1);
    p.x += vx * spd * dt;
    for (const o of st.obstacles) {
      const Lf = obstacleLeft(o), Rg = obstacleRight(o);
      if (p.x + p.w / 2 > Lf && p.x - p.w / 2 < Rg && p.y + p.h > obstacleTopAt(o, p.x) + 2) {
        const dl = p.x + p.w / 2 - Lf, dr = Rg - (p.x - p.w / 2);
        if (dl < dr) { p.x = Lf - p.w / 2; p.wallSide = 1; }
        else { p.x = Rg + p.w / 2; p.wallSide = -1; }
        p.wallTimer = 0.28;
      }
    }
    p.dir = Math.sign(vx);
    p.moving = p.onGround && Math.abs(p.x - beforeX) > 0.1;
    if (p.moving) p.walk += dt * (p.size === 'small' ? 13 : 9) * (onRails ? 1.6 : 1);
    else p.walk = Math.max(0, p.walk - dt * 9);
  } else {
    p.moving = false; p.walk = Math.max(0, p.walk - dt * 9);
  }

  // Jumping: ground/coyote jump, wall kick, one air jump for the small form.
  if (st.jumpBuffer > 0 && p.size === 'small') {
    if (p.onGround || st.coyote > 0) {
      p.vy = -SMALL.jump; p.onGround = false; p.jumpCount = 1; st.jumpBuffer = 0; st.coyote = 0; sound(300, 0.06, 'sine');
    } else if (p.wallSide) {
      p.vy = -690; p.x += -p.wallSide * 14; p.dir = -p.wallSide; p.wallSide = 0; p.wallTimer = 0;
      p.jumpCount = Math.min(2, p.jumpCount + 1); st.jumpBuffer = 0; sound(360, 0.08, 'sine');
    } else if (p.jumpCount < 2) {
      p.vy = -590; p.jumpCount++; st.jumpBuffer = 0; sound(380, 0.06, 'sine');
    }
  } else if (st.jumpBuffer > 0 && p.size === 'big' && up.bigJump && (p.onGround || st.coyote > 0)) {
    p.vy = -BIG.jump; p.onGround = false; p.jumpCount = 1; st.jumpBuffer = 0; st.coyote = 0; sound(280, 0.07, 'sine');
  }

  const oldBottom = p.y + p.h;
  p.vy += GRAVITY * dt; p.y += p.vy * dt; p.onGround = false;

  // Stomping an NPC from above.  Armoured wrench-bots only bounce.
  if (p.vy > 0) {
    for (const e of st.enemies) {
      if (!e.alive || e.falling) continue;
      if (p.x + p.w / 2 > e.x - 24 && p.x - p.w / 2 < e.x + 24 && oldBottom <= e.y - 11 + 12 && p.y + p.h >= e.y - 11) {
        if (e.armored) {
          p.vy = -520; p.y = e.y - 11 - p.h; p.onGround = false; sound(180, 0.09, 'square');
          for (let n = 0; n < 4; n++) particle(e.x + (Math.random() - 0.5) * 16, e.y - 12, (Math.random() - 0.5) * 70, -Math.random() * 70, 0.3, '#8a7a9a');
          break;
        }
        defeat(e, e.hp); p.vy = -590; p.y = e.y - 11 - p.h; p.onGround = false; sound(420, 0.1, 'sine'); break;
      }
    }
  }

  if (oldBottom <= GROUND + 2 && p.y + p.h >= GROUND && !inPit(p.x)) {
    if (p.vy > 380) landDust(p.x, GROUND, Math.min(2, p.vy / 700));
    p.y = GROUND - p.h; p.vy = 0; p.onGround = true; p.jumpCount = 0;
  }
  if (p.vy >= 0) {
    for (const o of st.obstacles) {
      const top = obstacleTopAt(o, p.x);
      if (p.x > obstacleLeft(o) && p.x < obstacleRight(o) && oldBottom <= top + 4 && p.y + p.h >= top) {
        if (p.vy > 380) landDust(p.x, top, 1.2);
        p.y = top - p.h; p.vy = 0; p.onGround = true; p.jumpCount = 0; break;
      }
    }
    if (!p.onGround) {
      for (const pl of st.platforms) {
        const top = pl.top !== undefined ? pl.top : PLAT_TOP;
        if (p.x > pl.x - pl.w / 2 && p.x < pl.x + pl.w / 2 && oldBottom <= top + 4 && p.y + p.h >= top) {
          if (p.vy > 380) landDust(p.x, top, 1.2);
          p.y = top - p.h; p.vy = 0; p.onGround = true; p.jumpCount = 0; break;
        }
      }
    }
  }

  for (const t of st.trampolines) {
    if (Math.abs(p.x - t.x) < 34 && p.vy >= 0 && p.y + p.h > GROUND - 12 && p.y + p.h < GROUND + 10) {
      p.vy = -980; p.onGround = false; p.jumpCount = 1; t.anim = 1; sound(520, 0.15, 'sine');
      for (let i = 0; i < 6; i++) particle(t.x + (Math.random() - 0.5) * 40, GROUND - 12, (Math.random() - 0.5) * 80, -Math.random() * 120, 0.4, '#f2e2c4');
    }
  }

  for (const s of st.spikes) {
    const top = s.top || GROUND;
    if (p.x + p.w / 2 > s.x && p.x - p.w / 2 < s.x + s.w && p.y + p.h > top - 11 && p.y + p.h < top + 12) {
      if (p.invuln <= 0) { hurtPlayer('ШИПЫ'); p.vy = -240; p.onGround = false; p.x += p.x < s.x + s.w / 2 ? -14 : 14; }
    }
  }

  // Optional repair hearts: collected only when at least one heart is missing.
  // Deterministic particle burst keeps the original seeded RNG stream intact.
  for (const h of st.hearts) {
    if (!h.active || p.hp >= p.maxHp) continue;
    if (Math.abs(h.x - p.x) < 30 && Math.abs(h.y - (p.y + p.h * 0.5)) < 36) {
      h.active = false;
      if (h.inst) { h.inst.destroy(); h.inst = null; }
      p.heartsTaken.push(h.id);
      p.hp = Math.min(p.maxHp, p.hp + 1);
      sound(760, 0.16, 'sine');
      for (let k = 0; k < 8; k++) {
        const a = k * Math.PI / 4;
        particle(h.x + Math.cos(a) * 5, h.y + Math.sin(a) * 5, Math.cos(a) * 82, Math.sin(a) * 82 - 32, 0.5, k % 2 ? '#ff8894' : '#ffd36d', 5);
      }
      updateHud();
    }
  }

  if (p.y > GROUND + 120) {
    sound(70, 0.3, 'sawtooth');
    for (let i = 0; i < 10; i++) particle(p.x, GROUND + 10, (Math.random() - 0.5) * 120, -Math.random() * 140, 0.5, '#df6871');
    die('ПРОПАСТЬ');
    return;
  }

  // NPC AI
  for (const e of st.enemies) {
    if (!e.alive) continue;
    if (e.falling) {
      e.vy += GRAVITY * dt; e.y += e.vy * dt;
      if (e.y > GROUND + 120) {
        e.alive = false; sound(70, 0.25, 'sawtooth');
        for (let i = 0; i < 10; i++) particle(e.x, GROUND + 20, (Math.random() - 0.5) * 120, -Math.random() * 140, 0.5, '#df6871');
        if (e.inst) e.inst.isVisible = false;
      }
      continue;
    }
    if (st.spikes.some(s => { const t = s.top || GROUND; return Math.abs(e.groundY - t) < 6 && e.x > s.x - 6 && e.x < s.x + s.w + 6; })) {
      defeat(e, 999, false); sound(70, 0.25, 'sawtooth'); continue;
    }
    e.hit = Math.max(0, e.hit - dt); e.attackCd -= dt;
    const d = p.x - e.x, dist = Math.abs(d); e.y = e.groundY - 43;
    const playerMidY = p.y + p.h * 0.5;
    const seesPlayer = dist < 470 && losClear(e.x, e.y - 10, p.x, playerMidY);
    if (e.type === 'wrench') {
      if (e.windup > 0) {
        e.windup -= dt;
        if (e.windup <= 0) {
          if (dist < 62 && Math.abs(playerMidY - (e.y + 20)) < 60 && seesPlayer) hurtPlayer('ЗАВОДНОЙ СТРАЖ');
          e.recover = 0.24; e.moving = false;
        }
      } else if (e.recover > 0) { e.recover -= dt; e.moving = false; }
      else if (seesPlayer) {
        if (dist < 56 && e.attackCd <= 0 && Math.abs(playerMidY - (e.y + 20)) < 62) {
          e.windup = 0.22; e.attackCd = 0.72; e.swingDir = Math.sign(d) || e.dir; e.moving = false;
        } else { moveEnemy(e, Math.sign(d) || 1, dt); e.dir = Math.sign(d) || e.dir; }
      } else patrol(e, dt);
    } else {
      if (seesPlayer) {
        e.dir = Math.sign(d) || e.dir; e.moving = false;
        if (dist < 410 && e.attackCd <= 0) {
          const sx = e.x, sy = e.y - 15, tx = p.x, ty = p.y + p.h * 0.42;
          // Slower ranged projectiles (was 305 px/s): easier to read and dodge,
          // while damage, firing cadence and aim are unchanged.
          const dx = tx - sx, dy = ty - sy, len = Math.max(1, Math.hypot(dx, dy)), speed = 220;
          const inst = mk('Spark', 'Scene', sx, sy);
          inst.setSize(10, 10); inst.colorRgb = [1, 0.83, 0.43];
          st.fireworks.push({ x: sx, y: sy, vx: dx / len * speed, vy: dy / len * speed, life: 2.2, inst });
          e.attackCd = 1.45; sound(450, 0.08, 'sawtooth');
          for (let n = 0; n < 5; n++) particle(sx, sy, (Math.random() - 0.5) * 90, (Math.random() - 0.5) * 90, 0.25, '#fdcb72');
        }
      } else patrol(e, dt);
    }
    if (!e.falling && e.groundY >= GROUND - 1 && inPit(e.x)) { e.falling = true; e.vy = 0; }
  }

  if (st.boss) {
    updateBoss(dt);
    if (st.finished) return;
  }

  // Warlord's horn rings
  for (let i = st.bossShots.length - 1; i >= 0; i--) {
    const s = st.bossShots[i];
    s.x += s.vx * dt; s.r += dt * 42; s.life -= dt;
    if (Math.abs(s.x - p.x) < s.r + p.w / 2 && Math.abs(s.y - (p.y + p.h * 0.5)) < s.r + p.h / 2) hurtPlayer('ВОЙ РУПОРА');
    if (s.life <= 0 || s.x < st.camera - 70 || s.x > st.camera + W + 70) { s.inst.destroy(); st.bossShots.splice(i, 1); }
    else { s.inst.x = s.x; s.inst.y = s.y; s.inst.setSize(s.r * 2, s.r * 2); s.inst.opacity = Math.max(0, Math.min(0.65, s.life)); }
  }

  // Enemy fireworks
  for (let i = st.fireworks.length - 1; i >= 0; i--) {
    const s = st.fireworks[i];
    s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt;
    const blocked = boxHitsObstacle(s.x, s.y, 5);
    const hit = Math.abs(s.x - p.x) < p.w / 2 + 6 && Math.abs(s.y - (p.y + p.h * 0.42)) < p.h * 0.45;
    if (hit) hurtPlayer('ФЕЙЕРВЕРК');
    if (blocked || hit || s.life <= 0) {
      for (let n = 0; n < 9; n++) particle(s.x, s.y, (Math.random() - 0.5) * 130, (Math.random() - 0.5) * 130, 0.4, ['#fdcb72', '#de5765', '#89c3cf'][n % 3]);
      s.inst.destroy(); st.fireworks.splice(i, 1);
    } else { s.inst.x = s.x; s.inst.y = s.y; }
  }

  // Player noses
  for (let i = st.noses.length - 1; i >= 0; i--) {
    const n = st.noses[i], nx = n.x + n.vx * dt;
    n.life -= dt;
    if (Math.random() < 0.35) particle(n.x - n.vx * 0.02, n.y, (Math.random() - 0.5) * 20, (Math.random() - 0.5) * 20, 0.2, '#f4d8d1');
    let hit = boxHitsObstacle(nx, n.y, 4);
    if (!hit) for (const e of st.enemies) {
      if (e.alive && Math.abs(nx - e.x) < 24 && Math.abs(n.y - (e.y + 14)) < 30) { defeat(e, n.damage); hit = true; break; }
    }
    if (!hit && st.boss) hit = bossHit(nx, n.y, n.damage);
    n.x = nx;
    if (hit || n.life <= 0 || n.x < st.camera - 30 || n.x > st.camera + W + 30) {
      if (hit) for (let k = 0; k < 4; k++) particle(n.x, n.y, (Math.random() - 0.5) * 75, (Math.random() - 0.5) * 75, 0.25, '#f4d8d1');
      n.inst.destroy(); st.noses.splice(i, 1);
    } else {
      n.inst.x = n.x; n.inst.y = n.y;
      n.inst.angle = Math.sin(st.time * 22 + n.x * 0.1) * 0.35;
    }
  }

  for (let i = st.particles.length - 1; i >= 0; i--) {
    const q = st.particles[i];
    q.x += q.vx * dt; q.y += q.vy * dt; q.life -= dt;
    if (q.life <= 0) { q.inst.destroy(); st.particles.splice(i, 1); }
    else { q.inst.x = q.x; q.inst.y = q.y; }
  }
  for (let i = st.waves.length - 1; i >= 0; i--) {
    const w = st.waves[i];
    w.life -= dt; w.r += dt * 320;
    w.inst.x = w.x; w.inst.y = w.y; w.inst.width = w.r * 2; w.inst.opacity = Math.max(0, 0.55 * (w.life / 0.45));
    if (w.life <= 0) { w.inst.destroy(); st.waves.splice(i, 1); }
  }

  // The right edge of the park is a finish gate, not an endless corridor.
  // Stop the clown with the whole sprite still on screen (right side touches
  // the world edge); bosses still keep their original +40 overshoot room.
  const finishX = WORLD - p.w / 2 - 6; // 6 px keeps the full pose sprite inside the right edge
  p.x = Math.max(p.w / 2 + 5, Math.min(L.boss ? WORLD + 40 : finishX, p.x));
  st.camera = Math.max(0, Math.min(WORLD - W, p.x - W * 0.4));

  const nearest = st.gears.some(g => g.active && Math.abs(g.x - p.x) < 46 && Math.abs(g.y - (p.y + p.h)) < 62);
  st.promptText.isVisible = nearest;
  if (st.hintText) st.hintText.isVisible = st.hintText.text.length > 0 && st.hintText.text.indexOf('НУЖНО СОБРАТЬ') === 0;

  if (!st.dead && !L.boss && p.x >= finishX - 0.001) {
    if (p.gears >= st.levelReq) {
      writeSave(null); updateHasSave();
      st.finished = true;
      sg('LevelDone', 1); sg('NextLevel', st.level + 1);
    } else {
      st.hintText.text = 'НУЖНО СОБРАТЬ ШЕСТЕРЁНКИ: ' + p.gears + ' / ' + st.levelReq + '. ВЕРНИТЕСЬ ЗА НИМИ';
      st.hintText.isVisible = true;
    }
  } else if (st.hintText && st.hintText.text.indexOf('НУЖНО СОБРАТЬ') === 0) {
    st.hintText.text = ''; st.hintText.isVisible = false;
  }
}

function syncRender() {
  if (!st) return;
  const p = st.player, L = LEVELS[st.name];
  // The original draw() consumes two random values for horizontal and
  // vertical camera shake.  Keep this draw even though the Construct camera
  // only applies horizontal shake, so seeded runs stay in the same RNG state.
  const shR1 = st.shake > 0 ? Math.random() : 0.5;
  const shR2 = st.shake > 0 ? Math.random() : 0.5;
  const shx = st.shake > 0 ? (shR1 - 0.5) * st.shake : 0;
  // Construct's runtime.layout.scrollTo(x, y) scrolls the VIEWPORT CENTRE to
  // (x, y) and clamps it to half a viewport from the layout edges.  Passing
  // st.camera here (the old native-port bug) kept the view stuck at the left
  // until camera > 480 and then let the clown outrun the camera; the moving
  // background was left behind, exposing black on the left.  Add half a
  // viewport so the left edge of the 960x540 view is exactly st.camera.
  rt.layout.scrollTo(Math.round(st.camera + W / 2 + shx), H / 2);

  if (st.flashInst) {
    st.flashInst.x = st.camera; st.flashInst.y = 0;
    st.flashInst.opacity = st.damageFlash > 0 ? Math.min(0.6, st.damageFlash * 0.6) : 0;
  }
  if (st.bg) {
    const shift = Math.min(240, st.camera * 0.2);
    st.bg.x = st.camera - shift;
  }

  // Clown: same state machine and proportions as drawClown/drawWalkingSprite.
  const clown = st.clown;
  if (clown) {
    const poseH = p.onGround ? p.h * 1.3 : (p.vy < 0 ? p.h * 1.36 : p.h * 1.26);
    const tilt = p.onGround ? (p.moving ? Math.sin(p.walk * 2) * 0.05 : 0) : clamp(p.vy / 4800, -0.14, 0.18);
    const bob = p.moving ? -Math.abs(Math.sin(p.walk * 2)) * 2.4 : 0;
    const fs = visibleToClownFrame(poseH);
    // The Clown frames are drawn looking right.  Construct mirrors a sprite
    // when its width is negative, so the whole body (idle, walk, jump and
    // Attack pose alike) turns left whenever the shooting/facing direction is
    // left.  Previously only movement changed the animation name; standing
    // shots to the left still showed the right-facing default frame.
    clown.setSize(p.dir < 0 ? -fs.w : fs.w, fs.h);
    clown.x = Math.round(p.x);
    clown.y = Math.round(p.y + p.h + bob + fs.pad);
    clown.angle = tilt;
    clown.opacity = (p.invuln > 0 && Math.floor(st.time * 14) % 2) ? 0.35 : 1;
    clown.isVisible = true;
    let anim = 'Walk_Down';
    if (p.size === 'big' && p.attack > 0) anim = 'Attack';
    else if (!p.onGround) anim = p.vy < 0 ? 'Walk_Up' : 'Fall';
    else if (p.moving) anim = p.dir < 0 ? 'Walk_Left' : 'Walk_Right';
    if (anim !== st.moveAnim) {
      try { clown.setAnimation(anim, 'beginning'); } catch (e) {}
      if (p.moving && anim === 'Walk_Right' && p.walk > 0) { try { clown.animationFrame = Math.floor(p.walk) % 4; clown.stopAnimation(); } catch (e) {} }
      st.moveAnim = anim;
    }
    if (p.onGround && !p.moving && p.attack <= 0) {
      try { clown.stopAnimation(); clown.animationFrame = 0; } catch (e) {}
    }
    if (st.melee && st.melee.inst) {
      const progress = clamp((0.38 - p.attack) / 0.38, 0, 1);
      const ext = p.attack > 0 ? Math.sin(clamp((progress - 0.12) / 0.88, 0, 1) * Math.PI / 2) : 0;
      const reach = 14 + ext * 57;
      st.melee.inst.x = Math.round(p.x + p.dir * (p.w / 2 + reach + 2));
      st.melee.inst.y = Math.round(p.y + p.h * 0.45);
      st.melee.inst.angle = p.dir * 0.3;
      st.melee.inst.opacity = Math.min(1, p.attack * 4);
      st.melee.inst.isVisible = p.attack > 0;
    }
  }

  // NPCs, their health bars and the wind-up marker.
  for (const e of st.enemies) {
    if (!e.alive) {
      if (e.inst) e.inst.isVisible = false;
      if (e.barBg) e.barBg.isVisible = false;
      if (e.barFill) e.barFill.isVisible = false;
      if (e.windText) e.windText.isVisible = false;
      continue;
    }
    const base = e.falling ? e.y + 43 : e.groundY;
    const bob = e.moving ? Math.abs(Math.sin(e.walk * 2)) * 2.4 : 0;
    const inst = e.inst;
    if (inst) {
      inst.x = Math.round(e.x);
      inst.y = Math.round(base - bob + (e.framePad || 0));
      inst.angle = e.moving ? Math.sin(e.walk * 2) * 0.04 : 0;
      inst.opacity = e.hit > 0 ? 0.55 : 1;
      inst.isVisible = true;
      try { inst.isMirrored = e.dir < 0; } catch (err) {}
    }
    if (e.barBg) {
      const ratio = Math.max(0, e.hp / e.maxHp);
      e.barBg.x = Math.round(e.x); e.barBg.y = base - 66; e.barBg.isVisible = true;
      e.barFill.x = Math.round(e.x) - 15 + 15 * ratio; e.barFill.y = base - 66;
      e.barFill.setSize(30 * ratio, 6); e.barFill.isVisible = true;
    }
    if (e.windText) {
      e.windText.x = Math.round(e.x); e.windText.y = base - 82;
      e.windText.isVisible = e.windup > 0;
      e.windText.text = Math.floor(st.time * 16) % 2 ? '!' : '!';
    }
  }

  for (const g of st.gears) {
    if (!g.active || !g.inst) continue;
    g.inst.x = g.x;
    g.inst.y = g.y + Math.round(Math.sin(st.time * 4 + g.id) * 2);
    g.inst.angle = st.time * 1.2;
  }
  for (const h of st.hearts) {
    if (!h.active || !h.inst) continue;
    h.inst.x = h.x;
    h.inst.y = h.y + Math.sin(st.time * 3 + h.id * 1.7) * 3;
    h.inst.opacity = 0.84 + 0.16 * Math.sin(st.time * 5 + h.id);
  }
  for (const t of st.trampolines) {
    if (t.inst) { t.inst.y = GROUND - Math.round(t.anim * 5); }
  }

  if (st.boss) {
    const b = st.boss, inst = b.inst;
    if (inst) {
      inst.x = Math.round(b.x); inst.y = Math.round(b.y);
      const sq = Math.max(0.84, 1 - (b.crouch || 0) * 0.008 - (b.tuck || 0) * 0.05);
      inst.setSize(96 * sq, 160 * sq);
      inst.angle = ((b.lean || 0) + (b.recDir || 1) * (b.recoil || 0) * 10) * 0.0035;
      inst.opacity = b.state === 'dying' ? Math.max(0, 1 - b.dyingT / 2.2) : (b.hit > 0 ? 0.58 : 1);
      inst.isVisible = !b.dead && b.y <= GROUND + 40;
      try { inst.isMirrored = b.dir > 0; } catch (err) {}
    }
    if (st.bossShadow) {
      st.bossShadow.x = Math.round(b.x); st.bossShadow.y = GROUND + 4;
      st.bossShadow.isVisible = !b.dead && b.y <= GROUND + 40;
    }
    if (st.bossSteam) {
      const c = (b.canopy > 0 || b.state === 'fly' || b.state === 'swoop') ? Math.max(b.canopy || 0, 0.5) : 0;
      for (let i = 0; i < st.bossSteam.length; i++) {
        const q = st.bossSteam[i], side = i % 2 ? -1 : 1, row = Math.floor(i / 2);
        q.x = Math.round(b.x + side * (b.w / 2 + 14));
        q.y = Math.round(b.y - b.h * 0.55 + row * 14);
        q.opacity = c > 0 ? 0.28 * c : 0;
        q.isVisible = c > 0 && !b.dead && b.y <= GROUND + 40;
      }
    }
    const barOn = !b.dead;
    if (st.bossBarFill) { st.bossBarFill.setSize(400 * Math.max(0, b.hp / b.maxHp), 8); st.bossBarFill.isVisible = barOn; }
    if (st.bossBarBg) st.bossBarBg.isVisible = barOn;
    if (st.bossName) st.bossName.isVisible = barOn;
  }

  if (st.barFill) st.barFill.setSize(230 * clamp(p.x / (WORLD - 140), 0, 1), 6);
  updateHud();
}

function tick() {
  if (!rt || !rt.layout) return;
  const name = rt.layout.name;
  if (!name) return;
  if (!LEVELS[name]) {
    if (st) st = null;
    sg('InGame', 0);
    // UI layouts are authored directly in the 960x540 project viewport (the
    // 1280x720 design coordinates are multiplied by 0.75 at build time).
    // layout.scale=1 fills the viewport; scaling with layout.scale=0.75 was
    // wrong because Construct shrinks AND centres content, causing clipping.
    if (rt.layout.width !== 960 || rt.layout.height !== 540) rt.layout.setSize(960, 540);
    if (rt.layout.scale !== 1) rt.layout.scale = 1;
    rt.layout.scrollTo(0, 0);
    return;
  }
  // Construct's RestartLayout action takes effect at the end of the frame,
  // while the script tick can run once more before/around that swap.  The
  // layout wrapper object can even be reused, so identity checks alone are
  // not enough: after a retry the state may claim Level 1 while all of its
  // created instances were already wiped.  Detect the missing clown instance
  // and rebuild the level, otherwise Restart produces a black screen.
  if (!st || st.name !== name || st.layout !== rt.layout || !stateInstancesAlive()) initLevel(name);
  if (!st) return;
  update(Math.min(0.035, rt.dt || 1 / 60));
  if (st) syncRender();
}

function stateInstancesAlive() {
  if (!st || !st.clown) return false;
  const list = rt.objects.Clown.getAllInstances();
  for (let i = 0; i < list.length; i++) if (list[i] === st.clown) return true;
  return false;
}

// ======================= bridge used by the event sheet =======================
function menuEnter(runtime) {
  rt = runtime; st = null; pendingLoad = null;
  sg('InGame', 0); sg('Paused', 0); sg('Dead', 0); sg('SettingsOpen', 0); sg('Rebinding', '');
  updateHasSave(); syncBindLabels();
}

function startNewGame(runtime) {
  rt = runtime; st = null; pendingLoad = null; runDeaths = 0;
  writeSave(null); updateHasSave(); syncBindLabels();
}

function continueGame(runtime) {
  rt = runtime;
  const s = readSave();
  if (!s) { updateHasSave(); return; }
  const u = s.upgrades || {};
  sg('Bank', s.totalGears | 0); sg('UpHp', u.hp | 0); sg('UpSpd', u.spd | 0); sg('UpDmg', u.dmg | 0); sg('UpBigJump', u.bigJump | 0);
  sg('Paused', 0); sg('Dead', 0); sg('InGame', 0); sg('SettingsOpen', 0); sg('Rebinding', '');
  syncBindLabels();
  runDeaths = 0; st = null; pendingLoad = s;
  const idx = Math.max(0, Math.min(LEVEL_ORDER.length - 1, s.level | 0));
  runtime.goToLayout(LEVEL_ORDER[idx]);
}

function prepareDiary(runtime) {
  rt = runtime;
  const p = Math.max(0, Math.min(DIARY.length - 1, gv('DiaryPart', 0) | 0));
  const d = DIARY[p];
  sg('DiaryTitle', d.title); sg('DiaryText', d.text);
  const lvl = p < LEVEL_ORDER.length ? ('УРОВЕНЬ ' + (p + 1) + ' / ' + LEVEL_ORDER.length) : 'ФИНАЛ';
  sg('DiaryPage', 'СТРАНИЦА ' + (p + 1) + ' / ' + DIARY.length + ' · ' + lvl);
}

function saveCarry(runtime) {
  rt = runtime;
  const u = { dmg: gv('UpDmg', 0) | 0, bigJump: gv('UpBigJump', 0) | 0, hp: gv('UpHp', 0) | 0, spd: gv('UpSpd', 0) | 0 };
  const lv = Math.max(1, Math.min(2, gv('NextLevel', 1) | 0));
  const data = { level: lv, x: 90, hp: 3 + u.hp, totalGears: gv('Bank', 0) | 0, upgrades: u };
  writeSave(data); updateHasSave();
}

function saveGame(runtime) {
  rt = runtime;
  if (!st || !st.player) return;
  const p = st.player;
  const u = { dmg: st.upg.dmg | 0, bigJump: st.upg.bigJump | 0, hp: st.upg.hp | 0, spd: st.upg.spd | 0 };
  const data = {
    level: st.level, x: Math.round(p.x), hp: p.hp, size: p.size, gears: p.gears, totalGears: gv('Bank', 0) | 0,
    upgrades: u, collected: [...p.collected], defeated: st.enemies.filter(e => !e.alive).map(e => e.id),
    heartsTaken: [...p.heartsTaken], score: st.score | 0
  };
  writeSave(data); updateHasSave();
}

function winEnter(runtime) {
  rt = runtime; st = null; pendingLoad = null;
  writeSave(null); updateHasSave();
  sg('InGame', 0); sg('Paused', 0); sg('Dead', 0); sg('SettingsOpen', 0); sg('Rebinding', '');
}

function prepareRetry(runtime) {
  rt = runtime;
  if (st) sg('Bank', st.beginTotal | 0);
  writeSave(null); updateHasSave();
  st = null; pendingLoad = null;
  sg('Paused', 0); sg('Dead', 0); sg('SettingsOpen', 0); sg('Rebinding', '');
}

function goMenu(runtime) {
  rt = runtime; st = null; pendingLoad = null;
  sg('InGame', 0); sg('Paused', 0); sg('Dead', 0); sg('SettingsOpen', 0); sg('Rebinding', '');
  updateHasSave();
}

function resetBindings(runtime) {
  rt = runtime; bindings = { ...DEFAULT_BINDINGS }; saveBindings(); sg('Rebinding', ''); syncBindLabels(); sound(300, 0.07, 'sine');
}
function cancelRebind(runtime) { rt = runtime; sg('Rebinding', ''); syncBindLabels(); }
function settingsEnter(runtime) { rt = runtime; sg('Rebinding', ''); syncBindLabels(); }

const NocturneGameBridge = { menuEnter, startNewGame, continueGame, prepareDiary, saveCarry, saveGame, winEnter, prepareRetry, goMenu, resetBindings, cancelRebind, settingsEnter };
if (typeof globalThis !== 'undefined') globalThis.NocturneGame = NocturneGameBridge;

runOnStartup(async runtime => {
  rt = runtime;
  runtime.addEventListener('beforeprojectstart', () => {
    syncBindLabels();
    updateHasSave();
    bindInput();
    runtime.addEventListener('tick', tick);
  });
});
