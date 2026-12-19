/* Nocturne Circus - native Construct port.
   Runs on Construct objects; no iframe, no HTML page.
   Main script, zero events. Levels 1-2 implemented; boss/UI next. */

const W = 960, H = 540, WORLD = 2160, GROUND = 390, PLAT_TOP = GROUND - 168;

const TYPES = {
  cage:      { w: 220, h: 152, solidH: 147, insetLeft: 21, insetRight: 1, crop: [0, 0, 1358, 930], img: [1358, 930] },
  carousel:  { w: 280, h: 195, solidH: 195, insetLeft: 16, insetRight: 16, crop: [0, 0, 1380, 963], img: [1380, 963] },
  crates:    { w: 110, h: 76,  insetX: 8, crop: [102, 176, 1205, 833], img: [1402, 1122] }
};

const LEVELS = {
  "Level 1": {
    index: 1,
    obstacles: [
      { x: 440, type: 'cage' }, { x: 788, type: 'carousel' }, { x: 1147, type: 'cage' },
      { x: 1519, type: 'crates' }, { x: 1853, type: 'cage' }
    ],
    platforms: [], trampolines: [], rails: [], spikes: [], pits: [],
    enemies: [
      { x: 600, type: 'spark' }, { x: 930, type: 'wrench' },
      { x: 1400, type: 'spark' }, { x: 2040, type: 'wrench' }
    ],
    gears: [300, 990, 1315, 1665]
  },
  "Level 2": {
    index: 2,
    obstacles: [
      { x: 620, type: 'cage' }, { x: 1080, type: 'crates' },
      { x: 1700, type: 'cage' }, { x: 1990, type: 'crates' }
    ],
    platforms: [{ x: 380, w: 240 }, { x: 1150, w: 220 }, { x: 1480, w: 230 }],
    trampolines: [280, 990, 1450],
    rails: [{ x: 880, w: 75 }, { x: 1760, w: 90 }],
    spikes: [{ x: 745, w: 60 }, { x: 1880, w: 55 }, { x: 1430, w: 50, top: PLAT_TOP }],
    pits: [{ x: 1330, w: 90 }],
    enemies: [
      { x: 1100, type: 'wrench', top: PLAT_TOP }, { x: 1300, type: 'wrench' },
      { x: 1500, type: 'spark' }, { x: 1830, type: 'wrench' }, { x: 2050, type: 'spark' }
    ],
    gears: [{ x: 380, top: PLAT_TOP }, { x: 640 }, { x: 1000 }, { x: 1560, top: PLAT_TOP }]
  },
  "Level 3": {
    index: 3,
    obstacles: [
      { x: 420, type: 'crates' }, { x: 760, type: 'cage' }, { x: 1120, type: 'crates' },
      { x: 1460, type: 'cage' }, { x: 1780, type: 'crates' }
    ],
    platforms: [{ x: 560, w: 200 }, { x: 1080, w: 220 }, { x: 1580, w: 200 }],
    trampolines: [], rails: [], spikes: [], pits: [],
    enemies: [], gears: [],
    boss: { hp: 52, w: 79, h: 135, x: 1900 }
  }
};

const DIARY = [
  { title: '\u0417\u0410\u041f\u0418\u0421\u042c \u041f\u0415\u0420\u0412\u0410\u042f', text: '\u0414\u0432\u0435\u043d\u0430\u0434\u0446\u0430\u0442\u043e\u0435 \u043c\u0430\u0440\u0442\u0430.\n\n\u0421\u0435\u0433\u043e\u0434\u043d\u044f \u044f \u0432 \u043f\u043e\u0441\u043b\u0435\u0434\u043d\u0438\u0439 \u0440\u0430\u0437 \u0437\u0430\u0432\u0451\u043b \u0413\u043b\u0430\u0432\u043d\u0443\u044e \u043a\u0430\u0440\u0443\u0441\u0435\u043b\u044c \u0420\u0430\u0434\u043e\u0441\u0442\u0438 \u2014 \u0438 \u043e\u043d\u0430 \u0437\u0430\u043f\u0435\u043b\u0430. \u041b\u044e\u0434\u0438 \u0433\u043e\u0432\u043e\u0440\u044f\u0442, \u0431\u0443\u0434\u0442\u043e \u044f \u043f\u043e\u0441\u0442\u0440\u043e\u0438\u043b \u043f\u0430\u0440\u043a. \u041d\u0435\u043f\u0440\u0430\u0432\u0434\u0430: \u044f \u043f\u043e\u0441\u0442\u0440\u043e\u0438\u043b \u043c\u0435\u0441\u0442\u043e, \u0433\u0434\u0435 \u0433\u043e\u0440\u043e\u0434 \u0443\u0447\u0438\u043b\u0441\u044f \u0441\u043c\u0435\u044f\u0442\u044c\u0441\u044f. \u041a\u0430\u0436\u0434\u0443\u044e \u0448\u0435\u0441\u0442\u0435\u0440\u0451\u043d\u043a\u0443 \u044f \u0432\u044b\u0442\u0430\u0447\u0438\u0432\u0430\u043b \u0441\u0430\u043c \u0438 \u043f\u0440\u044f\u0442\u0430\u043b \u043f\u043e \u0430\u0442\u0442\u0440\u0430\u043a\u0446\u0438\u043e\u043d\u0430\u043c \u2014 \u043f\u0443\u0441\u0442\u044c \u0440\u0430\u0434\u043e\u0441\u0442\u044c \u0434\u043e\u0441\u0442\u0430\u0451\u0442\u0441\u044f \u0442\u0435\u043c, \u043a\u0442\u043e \u043d\u0435 \u0431\u043e\u0438\u0442\u0441\u044f \u0437\u0430\u0433\u043b\u044f\u043d\u0443\u0442\u044c \u0432 \u0442\u0451\u043c\u043d\u044b\u0439 \u0443\u0433\u043e\u043b.\n\n\u041c\u043e\u0438 \u0437\u0430\u0432\u043e\u0434\u043d\u044b\u0435 \u043f\u043e\u043c\u043e\u0449\u043d\u0438\u043a\u0438 \u0440\u0430\u0437\u043d\u043e\u0441\u044f\u0442 \u0441\u043c\u0435\u0445 \u043f\u043e \u0430\u043b\u043b\u0435\u044f\u043c, \u0430 \u043a\u043b\u043e\u0443\u043d \u041a\u043b\u0451\u043f\u0430 \u2014 \u043b\u0443\u0447\u0448\u0430\u044f \u043c\u043e\u044f \u0440\u0430\u0431\u043e\u0442\u0430: \u0432 \u0435\u0433\u043e \u0433\u0440\u0443\u0434\u0438 \u0442\u0438\u043a\u0430\u0435\u0442 \u0441\u0430\u043c\u043e\u0435 \u0434\u043e\u0431\u0440\u043e\u0435 \u0441\u0435\u0440\u0434\u0446\u0435 \u0438\u0437 \u0432\u0441\u0435\u0445, \u0447\u0442\u043e \u044f \u0441\u043e\u0431\u0438\u0440\u0430\u043b. \u041f\u043e\u043a\u0430 \u043a\u0430\u0440\u0443\u0441\u0435\u043b\u044c \u043a\u0440\u0443\u0442\u0438\u0442\u0441\u044f, \u0442\u044c\u043c\u0435 \u0441\u044e\u0434\u0430 \u043d\u0435 \u043f\u0440\u043e\u0439\u0442\u0438.' },
  { title: '\u0417\u0410\u041f\u0418\u0421\u042c \u0412\u0422\u041e\u0420\u0410\u042f. \u041f\u041e\u0421\u041b\u0415\u0414\u041d\u042f\u042f', text: '\u041e\u043d\u043e \u043f\u0440\u0438\u0448\u043b\u043e \u0432 \u043d\u043e\u0447\u044c \u0431\u043e\u043b\u044c\u0448\u043e\u0433\u043e \u043f\u0440\u0435\u0434\u0441\u0442\u0430\u0432\u043b\u0435\u043d\u0438\u044f. \u041d\u0435 \u0447\u0435\u0440\u0435\u0437 \u0432\u043e\u0440\u043e\u0442\u0430 \u2014 \u0447\u0435\u0440\u0435\u0437 \u043d\u0430\u0441: \u0447\u0435\u0440\u0435\u0437 \u0443\u0441\u0442\u0430\u043b\u043e\u0441\u0442\u044c, \u0437\u0430\u0432\u0438\u0441\u0442\u044c \u0438 \u0437\u0435\u0432\u043a\u0438 \u0432 \u043f\u043e\u0441\u043b\u0435\u0434\u043d\u0438\u0445 \u0440\u044f\u0434\u0430\u0445. \u0425\u0440\u0430\u043d\u0438\u0442\u0435\u043b\u044c \u0422\u0438\u0448\u0438\u043d\u044b \u0432\u044b\u0440\u043e\u0441 \u0438\u0437 \u0442\u0435\u043d\u0438 \u043f\u043e\u0434 \u043a\u0430\u0440\u0443\u0441\u0435\u043b\u044c\u044e \u0438 \u0437\u0430 \u043e\u0434\u0438\u043d \u0447\u0430\u0441 \u0437\u0430\u0433\u043b\u0443\u0448\u0438\u043b \u0441\u043c\u0435\u0445. \u041c\u0435\u0445\u0430\u043d\u0438\u0437\u043c\u044b \u0437\u0430\u0440\u0436\u0430\u0432\u0435\u043b\u0438, \u043f\u043e\u043c\u043e\u0449\u043d\u0438\u043a\u0438 \u043f\u043e\u043c\u0443\u0442\u0438\u043b\u0438\u0441\u044c \u0440\u0430\u0441\u0441\u0443\u0434\u043a\u043e\u043c \u0438 \u0432\u0441\u0442\u0430\u043b\u0438 \u0441\u0442\u0440\u0430\u0436\u0430\u043c\u0438 \u043f\u0443\u0441\u0442\u044b\u0445 \u0430\u043b\u043b\u0435\u0439.\n\n\u042f \u0443\u0441\u043f\u0435\u043b \u043b\u0438\u0448\u044c \u0440\u0430\u0437\u0431\u0440\u043e\u0441\u0430\u0442\u044c \u0448\u0435\u0441\u0442\u0435\u0440\u0451\u043d\u043a\u0438 \u043f\u043e \u043f\u0430\u0440\u043a\u0443 \u0438 \u043e\u0441\u0442\u0430\u043d\u043e\u0432\u0438\u0442\u044c \u0413\u043b\u0430\u0432\u043d\u0443\u044e \u041a\u0430\u0440\u0443\u0441\u0435\u043b\u044c, \u0437\u0430\u043f\u0435\u0447\u0430\u0442\u0430\u0432 \u0435\u0451 \u0441\u0435\u0440\u0434\u0446\u0435. \u0415\u0441\u043b\u0438 \u0442\u044b \u0447\u0438\u0442\u0430\u0435\u0448\u044c \u044d\u0442\u043e, \u041a\u043b\u0451\u043f\u0430, \u2014 \u043f\u0440\u043e\u0441\u0442\u0438. \u0421\u043e\u0431\u0435\u0440\u0438 \u0448\u0435\u0441\u0442\u0435\u0440\u0451\u043d\u043a\u0438, \u043f\u0440\u043e\u0439\u0434\u0438 \u043f\u0430\u0440\u043a \u0438 \u0437\u0430\u043f\u0443\u0441\u0442\u0438 \u043a\u0430\u0440\u0443\u0441\u0435\u043b\u044c. \u0412\u0435\u0440\u043d\u0438 \u0440\u0430\u0434\u043e\u0441\u0442\u044c.' },
  { title: '\u0417\u0410\u041f\u0418\u0421\u042c \u0422\u0420\u0415\u0422\u042c\u042f. \u0428\u041f\u0420\u0415\u0425\u0428\u0422\u0410\u041b\u041c\u0415\u0419\u0421\u0422\u0415\u0420', text: '\u041e\u043d\u043e \u0432\u044b\u0431\u0440\u0430\u043b\u043e \u0441\u0435\u0431\u0435 \u043b\u0438\u0446\u043e. \u0425\u0440\u0430\u043d\u0438\u0442\u0435\u043b\u044c \u0422\u0438\u0448\u0438\u043d\u044b \u043d\u0435 \u0432\u0441\u0435\u0433\u0434\u0430 \u0431\u044b\u043b \u0431\u0435\u0437\u044b\u043c\u044f\u043d\u043d\u044b\u043c: \u043a\u043e\u0433\u0434\u0430-\u0442\u043e \u043e\u043d \u0432\u044b\u0445\u043e\u0434\u0438\u043b \u043d\u0430 \u043c\u0430\u043d\u0435\u0436 \u0432 \u0446\u0438\u043b\u0438\u043d\u0434\u0440\u0435 \u0438 \u0441 \u0443\u043b\u044b\u0431\u043a\u043e\u0439 \u0434\u043e \u0443\u0448\u0435\u0439, \u0438 \u0432\u0435\u0441\u044c \u043f\u0430\u0440\u043a \u0445\u043b\u043e\u043f\u0430\u043b. \u041f\u043e\u0442\u043e\u043c \u0430\u043f\u043b\u043e\u0434\u0438\u0441\u043c\u0435\u043d\u0442\u044b \u0441\u0442\u0438\u0445\u043b\u0438, \u0438 \u043e\u043d \u043e\u0441\u0442\u0430\u043b\u0441\u044f \u043e\u0434\u0438\u043d \u0432 \u043f\u0443\u0441\u0442\u043e\u043c \u0448\u0430\u0442\u0440\u0435.\n\n\u041a\u043b\u0451\u043f\u0430, \u0437\u0430\u043f\u043e\u043c\u043d\u0438: \u043e\u043d \u043d\u0435 \u0443\u0441\u0442\u0430\u0451\u0442. \u041d\u043e \u0443 \u043d\u0435\u0433\u043e \u0435\u0441\u0442\u044c \u043f\u0430\u0443\u0437\u044b \u2014 \u043f\u043e\u0441\u043b\u0435 \u043f\u0440\u044b\u0436\u043a\u0430, \u043f\u043e\u0441\u043b\u0435 \u0442\u043e\u0433\u043e \u043a\u0430\u043a \u043e\u043d \u0432\u044b\u043d\u044b\u0440\u043d\u0435\u0442 \u0438\u0437-\u043f\u043e\u0434 \u0437\u0435\u043c\u043b\u0438, \u0438 \u043f\u043e\u0441\u043b\u0435 \u0442\u043e\u0433\u043e \u043a\u0430\u043a \u0441\u043b\u043e\u0436\u0438\u0442 \u043a\u0443\u043f\u043e\u043b. \u0412 \u044d\u0442\u0438 \u0441\u0435\u043a\u0443\u043d\u0434\u044b \u043e\u043d \u0441\u0442\u043e\u0438\u0442, \u0431\u0443\u0434\u0442\u043e \u0436\u0434\u0451\u0442 \u0430\u043f\u043b\u043e\u0434\u0438\u0441\u043c\u0435\u043d\u0442\u043e\u0432. \u042d\u0442\u043e \u0442\u0432\u043e\u0439 \u043c\u043e\u043c\u0435\u043d\u0442: \u0431\u0435\u0439 \u0432 \u043c\u0430\u0441\u043a\u0443.' }
];

let nextTarget = 'Level 1';
let saveCache = null;
let uiName = null;

function readSave() { try { return JSON.parse(localStorage.getItem('nocturne-native-save') || 'null'); } catch (e) { return null; } }
function writeSave(data) { try { if (data) localStorage.setItem('nocturne-native-save', JSON.stringify(data)); else localStorage.removeItem('nocturne-native-save'); } catch (e) {} }

const SMALL = { w: 27, h: 42, maxHp: 3, speed: 232, jump: 620 };
const BIG = { w: 39, h: 58, maxHp: 6, speed: 168, jump: 745 };
const COYOTE = 0.1, JUMP_BUFFER = 0.1;

let rt = null, st = null, inputBound = false;
let carry = { bank: 0, upgrades: { hp: 0, spd: 0, dmg: 0 }, bindings: readBindings() };
let uiRebind = null;

function defaultBindings() { return { left: 'KeyA', right: 'KeyD', jump: 'Space', attack: 'KeyJ', size: 'ShiftLeft', interact: 'KeyE' }; }
function readBindings() {
  try {
    const b = JSON.parse(localStorage.getItem('nocturne-native-bindings') || 'null');
    return { ...defaultBindings(), ...(b || {}) };
  } catch (e) { return defaultBindings(); }
}
function writeBindings() {
  try { localStorage.setItem('nocturne-native-bindings', JSON.stringify(carry.bindings)); } catch (e) {}
}
function bindingLabel(code) {
  if (!code) return '\u2014';
  if (code === 'Space') return '\u041f\u0420\u041e\u0411\u0415\u041b';
  if (code === 'ShiftLeft' || code === 'ShiftRight') return 'SHIFT';
  if (code.startsWith('Key')) return code.slice(3);
  if (code.startsWith('Digit')) return code.slice(5);
  return code.toUpperCase();
}

function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
function solidTop(o) { const t = TYPES[o.type]; return t.solidH !== undefined ? GROUND - t.solidH : GROUND - t.h + (t.insetTop || 0); }
function obLeft(o) { const t = TYPES[o.type]; return o.x - t.w / 2 + (t.insetLeft !== undefined ? t.insetLeft : (t.insetX || 0)); }
function obRight(o) { const t = TYPES[o.type]; return o.x + t.w / 2 - (t.insetRight !== undefined ? t.insetRight : (t.insetX || 0)); }
function topAt(o, x) { if (o.type === 'crates') return x < o.x + 19 ? GROUND - 76 : GROUND - 46; return solidTop(o); }

function boxHits(x, y, r = 4) {
  return st.obstacles.some(o => x + r > obLeft(o) && x - r < obRight(o) && y + r > topAt(o, x) && y - r < GROUND);
}
function losClear(x1, y1, x2, y2) {
  for (let i = 1; i < 6; i++) {
    const x = x1 + (x2 - x1) * i / 6, y = y1 + (y2 - y1) * i / 6;
    if (boxHits(x, y, 3)) return false;
  }
  return true;
}
function inPit(x) { return st.pits.some(p => x > p.x && x < p.x + p.w); }
function onRailAt(x) { return st.rails.some(r => x > r.x && x < r.x + r.w); }

function mk(name, layer, x, y) { return rt.objects[name].createInstance(layer, x, y); }

function destroyAll() {
  const names = ['Background', 'Ground', 'Cage', 'Crates', 'Carousel', 'Player_Base', 'Clown', 'Gear',
    'Enemy', 'Shooter', 'Nose', 'Spark', 'Spike', 'Trampoline', 'Rail', 'HitBox', 'Boss',
    'HUD_Gears', 'HUD_HP', 'HUD_Hint', 'Boss_HP', 'Pause_Text', 'Win_Text', 'Win_Sub'];
  for (const n of names) {
    const c = rt.objects[n];
    if (!c) continue;
    for (const i of c.getAllInstances().slice()) i.destroy();
  }
}

function placeCropped(inst, t, x) {
  const s = t.w / t.crop[2];
  inst.width = t.img[0] * s;
  inst.height = t.img[1] * s;
  const left = x - t.w / 2 - t.crop[0] * s;
  const top = GROUND - t.h - t.crop[1] * s;
  inst.x = left + inst.width / 2;
  inst.y = top + inst.height;
}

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

function levelData() {
  return LEVELS[rt.layout.name] || null;
}

function init() {
  const L = levelData();
  if (!L) return;
  uiName = null;
  const levelReq = Math.min(3, L.gears.length);
  st = {
    keys: new Set(), time: 0, camera: 0, hp: 3, maxHp: 3, size: 'small', invuln: 0, attack: 0, melee: null,
    collected: 0, bank: carry.bank, levelReq, levelName: rt.layout.name, levelIndex: L.index,
    jumpBuffer: 0, coyote: 0, wallSide: 0, wallTimer: 0, moveAnim: '', transition: null,
    levelTime: 0, deaths: 0, paused: false, dead: false,
    shake: 0, flash: 0, dust: [], waves: [],
    obstacles: L.obstacles.map(o => ({ ...o })),
    platforms: (L.platforms || []).map(p => ({ ...p })),
    trampolines: (L.trampolines || []).map(x => ({ x, anim: 0 })),
    rails: (L.rails || []).map(r => ({ ...r })),
    spikes: (L.spikes || []).map(s => ({ ...s })),
    pits: (L.pits || []).map(p => ({ ...p })),
    gearList: [], enemies: [], noses: [], sparks: [], bg: null,
    boss: null, bossShots: [], bossDead: false
  };
  rt.layout.setSize(WORLD, H);
  rt.layout.scrollTo(0, 0);
  rt.layout.scale = 1;
  st.upg = carry.upgrades;
  st.maxHp = 3 + st.upg.hp;
  st.hp = st.maxHp;
  destroyAll();

  const bg = mk('Background', 'Scene', 0, -129);
  bg.setOrigin(0, 0);
  bg.setSize(1200, 675);
  bg.moveToBottom();
  st.bg = bg;

  const gr = mk('Ground', 'Scene', 0, GROUND);
  gr.setOrigin(0, 0);
  gr.setSize(WORLD, 10);
  gr.colorRgb = [0.16, 0.1, 0.2];

  for (const o of st.obstacles) {
    const t = TYPES[o.type];
    const name = o.type === 'cage' ? 'Cage' : o.type === 'carousel' ? 'Carousel' : 'Crates';
    const inst = mk(name, 'Scene', o.x, GROUND);
    placeCropped(inst, t, o.x);
  }

  // platforms (wooden planks, approximated with Rail sprite)
  for (const p of st.platforms) {
    const inst = mk('Rail', 'Scene', p.x, PLAT_TOP);
    inst.setOrigin(0.5, 0);
    inst.setSize(p.w, 7);
    inst.colorRgb = [0.55, 0.33, 0.2];
  }

  // trampolines
  for (const t of st.trampolines) {
    const inst = mk('Trampoline', 'Scene', t.x, GROUND);
    inst.setSize(56, 20);
  }

  // rails
  for (const r of st.rails) {
    const inst = mk('Rail', 'Scene', r.x, GROUND);
    inst.setOrigin(0.5, 0);
    inst.setSize(r.w, 10);
    inst.colorRgb = [0.6, 0.63, 0.7];
  }

  // spikes
  for (const s of st.spikes) {
    const inst = mk('Spike', 'Scene', s.x, s.top || GROUND);
    inst.setSize(s.w, 12);
  }

  // pit holes (dark cover above the ground strip)
  for (const p of st.pits) {
    const inst = mk('Ground', 'Scene', p.x, GROUND - 2);
    inst.setOrigin(0, 0);
    inst.setSize(p.w, 100);
    inst.colorRgb = [0.015, 0.02, 0.05];
  }

  // gears
  for (let i = 0; i < L.gears.length; i++) {
    const g = L.gears[i];
    const gx = typeof g === 'number' ? g : g.x;
    let surf = (typeof g === 'object' && g.top !== undefined) ? g.top : GROUND;
    if (typeof g === 'object' && g.top !== undefined) surf = g.top;
    else for (const o of st.obstacles) if (gx > obLeft(o) && gx < obRight(o)) surf = solidTop(o);
    const inst = mk('Gear', 'Scene', gx, surf - 28);
    inst.setSize(14, 14);
    st.gearList.push({ id: i, x: gx, y: surf - 28, active: true, inst });
  }

  // enemies
  for (let i = 0; i < L.enemies.length; i++) {
    const e = L.enemies[i];
    const name = e.type === 'wrench' ? 'Enemy' : 'Shooter';
    const gy = e.top !== undefined ? e.top : GROUND;
    const inst = mk(name, 'Scene', e.x, gy);
    inst.setAnimation('Variants', 'beginning');
    inst.stopAnimation();
    inst.animationFrame = i % 3;
    inst.setSize(54 * 1086 / 1448, 54);
    const barBg = mk('Rail', 'Scene', e.x, gy - 66);
    barBg.setOrigin(0.5, 0.5);
    barBg.setSize(34, 8);
    barBg.colorRgb = [0.08, 0.06, 0.11];
    const barFill = mk('Rail', 'Scene', e.x, gy - 66);
    barFill.setOrigin(0.5, 0.5);
    barFill.setSize(30, 6);
    barFill.colorRgb = [0.9, 0.33, 0.3];
    const windText = makeText('!', e.x, gy - 82, 24, 22, 14, [1, 0.82, 0.45], 'center');
    windText.isVisible = false;

    st.enemies.push({
      id: i, x: e.x, spawnX: e.x, groundY: gy, type: e.type, hp: 3, maxHp: 3,
      alive: true, dir: 1, pdir: 1, moving: false, walk: 0, attackCd: 0, windup: 0, recover: 0,
      hit: 0, pl: undefined, pr: undefined, inst, barBg, barFill, windText
    });
  }

  // player visual + physics box
  const clown = mk('Clown', 'Scene', 90, GROUND);
  clown.setAnimation('Walk_Down', 'beginning');
  clown.stopAnimation();
  clown.animationFrame = 0;
  clown.setSize(54.6 * 1031 / 1403, 54.6);
  st.clown = clown;
  st.player = makePlayer(90);

  // HUD
  st.hpText = makeText('\u2665\u2665\u2665', 856, 10, 90, 26, 18, [1, 0.55, 0.6], 'right');
  st.levelText = makeText('\u0423\u0420\u041e\u0412\u0415\u041d\u042c ' + L.index + ' / 3', 100, 10, 120, 22, 11, [0.78, 0.8, 0.95]);
  st.sizeText = makeText('\u041c\u0410\u041b\u0415\u041d\u042c\u041a\u0418\u0419', 232, 10, 110, 22, 11, [1, 0.84, 0.55]);
  st.gearText = makeText('', 14, 512, 520, 24, 12, [1, 0.83, 0.45]);
  st.bankText = makeText('', 700, 512, 246, 24, 12, [1, 0.83, 0.45], 'right');
  st.hintText = makeText('A / D \u2014 \u0438\u0434\u0442\u0438 \u00b7 \u041f\u0420\u041e\u0411\u0415\u041b \u2014 \u043f\u0440\u044b\u0436\u043e\u043a \u00b7 SHIFT \u2014 \u0440\u0430\u0437\u043c\u0435\u0440 \u00b7 J \u2014 \u0430\u0442\u0430\u043a\u0430', 14, 484, 700, 22, 11, [0.78, 0.73, 0.65]);
  st.promptText = makeText('E \u2014 \u043f\u043e\u0434\u043e\u0431\u0440\u0430\u0442\u044c \u0448\u0435\u0441\u0442\u0435\u0440\u0451\u043d\u043a\u0443', 330, 462, 300, 22, 11, [0.95, 0.82, 0.45], 'center');
  st.promptText.isVisible = false;

  st.controlsText = makeText('\u0423\u041f\u0420\u0410\u0412\u041b\u0415\u041d\u0418\u0415\n' +
    bindingLabel(carry.bindings.left) + ' / ' + bindingLabel(carry.bindings.right) + ' \u2014 \u0438\u0434\u0442\u0438\n' +
    bindingLabel(carry.bindings.jump) + ' \u2014 \u043f\u0440\u044b\u0436\u043e\u043a \u00d72\n' +
    bindingLabel(carry.bindings.size) + ' \u2014 \u0440\u0430\u0437\u043c\u0435\u0440\n' +
    bindingLabel(carry.bindings.attack) + ' \u2014 \u0430\u0442\u0430\u043a\u0430\n' +
    bindingLabel(carry.bindings.interact) + ' \u2014 \u0448\u0435\u0441\u0442\u0435\u0440\u0451\u043d\u043a\u0430\nESC \u2014 \u043f\u0430\u0443\u0437\u0430', 14, 44, 250, 132, 9, [0.82, 0.78, 0.7]);

  if (L.boss) {
    st.gearText.isVisible = false;
    st.bankText.isVisible = false;
  }

  st.pauseText = makeText('\u041f\u0410\u0423\u0417\u0410', 380, 230, 200, 40, 28, [1, 0.88, 0.68], 'center');
  st.pauseHint = makeText('ESC \u2014 \u041f\u0420\u041e\u0414\u041e\u041b\u0416\u0418\u0422\u042c', 380, 278, 200, 22, 11, [0.8, 0.73, 0.65], 'center');
  st.pauseResume = makeText('\u041f\u0420\u041e\u0414\u041e\u041b\u0416\u0418\u0422\u042c', 330, 310, 300, 30, 14, [1, 0.84, 0.55], 'center');
  st.pauseMenu = makeText('\u0412 \u0413\u041b\u0410\u0412\u041d\u041e\u0415 \u041c\u0415\u041d\u042e', 330, 350, 300, 30, 14, [0.85, 0.75, 0.7], 'center');
  st.deathTitle = makeText('\u0422\u0418\u0428\u0418\u041d\u0410 \u041f\u041e\u0411\u0415\u0414\u0418\u041b\u0410', 280, 170, 400, 40, 26, [0.95, 0.3, 0.35], 'center');
  st.deathCause = makeText('', 280, 215, 400, 24, 13, [0.95, 0.82, 0.7], 'center');
  st.deathStats = makeText('', 280, 248, 400, 24, 12, [0.8, 0.73, 0.65], 'center');
  st.retryText = makeText('\u041f\u041e\u0412\u0422\u041e\u0420\u0418\u0422\u042c \u0423\u0420\u041e\u0412\u0415\u041d\u042c', 330, 300, 300, 32, 14, [1, 0.84, 0.55], 'center');
  st.menuText = makeText('\u0412 \u0413\u041b\u0410\u0412\u041d\u041e\u0415 \u041c\u0415\u041d\u042e', 330, 345, 300, 32, 14, [0.85, 0.75, 0.7], 'center');
  for (const t of [st.pauseText, st.pauseHint, st.pauseResume, st.pauseMenu, st.deathTitle, st.deathCause, st.deathStats, st.retryText, st.menuText]) t.isVisible = false;

  // progress bar
  const barBg = mk('Rail', 'UI', 300, 18);
  barBg.setOrigin(0, 0.5);
  barBg.setSize(220, 6);
  barBg.colorRgb = [1, 1, 1];
  barBg.opacity = 0.16;
  st.barBg = barBg;
  const barFill = mk('Rail', 'UI', 300, 18);
  barFill.setOrigin(0, 0.5);
  barFill.setSize(0, 6);
  barFill.colorRgb = [0.78, 0.3, 0.36];
  st.barFill = barFill;

  // boss HUD (level 3)
  if (L.boss) {
    const b = makeBoss(L.boss);
    const inst = mk('Boss', 'Scene', b.x, GROUND);
    inst.setSize(b.w, b.h);
    inst.setOrigin(0.5, 1);
    b.inst = inst;
    st.boss = b;

    st.bossShadow = mk('Rail', 'Scene', b.x, GROUND + 2);
    st.bossShadow.setOrigin(0.5, 0.5);
    st.bossShadow.setSize(b.w * 1.9, 9);
    st.bossShadow.colorRgb = [0.02, 0.01, 0.03];
    st.bossShadow.opacity = 0.35;

    st.bossSteam = [];
    for (let i = 0; i < 6; i++) {
      const p = mk('Spark', 'Scene', b.x, b.y);
      p.setSize(14, 16);
      p.colorRgb = [0.8, 0.78, 0.85];
      p.opacity = 0;
      st.bossSteam.push(p);
    }

    st.bossName = makeText('\u0425\u0420\u0410\u041d\u0418\u0422\u0415\u041b\u042c \u0422\u0418\u0428\u0418\u041d\u042b \u00b7 \u0428\u041f\u0420\u0415\u0425\u0428\u0422\u0410\u041b\u041c\u0415\u0419\u0421\u0422\u0415\u0420', 200, 34, 560, 20, 10, [1, 0.7, 0.48], 'center');
    const bb = mk('Rail', 'UI', 280, 52);
    bb.setOrigin(0, 0.5);
    bb.setSize(400, 8);
    bb.colorRgb = [1, 1, 1];
    bb.opacity = 0.16;
    const bf = mk('Rail', 'UI', 280, 52);
    bf.setOrigin(0, 0.5);
    bf.setSize(400, 8);
    bf.colorRgb = [0.76, 0.23, 0.31];
    st.bossBarBg = bb;
    st.bossBarFill = bf;
  }

  st.flashInst = mk('Rail', 'Scene', 0, 0);
  st.flashInst.setOrigin(0, 0);
  st.flashInst.setSize(960, 540);
  st.flashInst.colorRgb = [0.62, 0.04, 0.1];
  st.flashInst.opacity = 0;

  updateHud();
  bindInput();
  console.log('[native] ' + rt.layout.name + ' init: obstacles=' + st.obstacles.length +
    ' enemies=' + st.enemies.length + ' gears=' + st.gearList.length);
}

function makePlayer(x) {
  return {
    x, y: GROUND - SMALL.h, vy: 0, onGround: true, jumpCount: 0, dir: 1,
    w: SMALL.w, h: SMALL.h, walk: 0, moving: false
  };
}

function bindInput() {
  if (inputBound) return;
  inputBound = true;
  addEventListener('keydown', e => {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'Space', 'ShiftLeft', 'ShiftRight', 'Escape'].includes(e.code)) e.preventDefault();
    if (uiRebind) {
      carry.bindings[uiRebind] = e.code;
      writeBindings();
      uiRebind = null;
      initUI('Settings');
      return;
    }
    if (e.code === 'Escape' && st && LEVELS[rt.layout.name] && !st.dead) {
      st.paused = !st.paused;
      st.pauseText.isVisible = st.paused;
      st.pauseHint.isVisible = st.paused;
      st.pauseResume.isVisible = st.paused;
      st.pauseMenu.isVisible = st.paused;
      return;
    }
    if (st && !st.keys.has(e.code)) {
      const b = carry.bindings;
      if (e.code === b.jump || e.code === 'ArrowUp' || e.code === 'Space') st.jumpBuffer = JUMP_BUFFER;
      if (e.code === b.attack || e.code === 'KeyJ') attack();
      if (e.code === b.interact || e.code === 'KeyE') interact();
      if (e.code === b.size || e.code === 'ShiftLeft' || e.code === 'ShiftRight') setSize(st.size === 'small' ? 'big' : 'small');
    }
    if (st) st.keys.add(e.code);
  });
  addEventListener('keyup', e => { if (st) st.keys.delete(e.code); });
}

function setSize(size) {
  const p = st.player;
  const d = size === 'big' ? BIG : SMALL;
  p.w = d.w; p.h = d.h; p.y = p.onGround ? GROUND - p.h : p.y;
  st.size = size;
  st.maxHp = d.maxHp + (st.upg ? st.upg.hp : 0) * (size === 'big' ? 2 : 1);
  st.hp = Math.max(1, Math.min(st.maxHp, size === 'big' ? st.hp * 2 : Math.floor(st.hp / 2)));
  st.sizeText.text = size === 'big' ? '\u0411\u041e\u041b\u042c\u0428\u041e\u0419' : '\u041c\u0410\u041b\u0415\u041d\u042c\u041a\u0418\u0419';
  updateHud();
}

function updateHud() {
  st.hpText.text = '\u2665'.repeat(Math.max(0, st.hp));
  st.gearText.text = '\u2699 \u0421\u041e\u0411\u0420\u0410\u041d\u041e ' + st.collected + ' / ' + st.levelReq + ' \u2014 \u041d\u0423\u0416\u041d\u041e \u0414\u041b\u042f \u041f\u0420\u041e\u0425\u041e\u0416\u0414\u0415\u041d\u0418\u042f';
  st.bankText.text = '\u2699 \u0412\u0421\u0415\u0413\u041e ' + st.bank;
  st.levelText.text = '\u0423\u0420\u041e\u0412\u0415\u041d\u042c ' + st.levelIndex + ' / 3';
}

function moveEnemy(e, dir, dt) {
  const step = dir * dt * (e.type === 'wrench' ? 54 : 30), r = 14;
  let nx = e.x + step, blocked = false;
  for (const o of st.obstacles) {
    const L = obLeft(o), R = obRight(o);
    if (nx + r > L && nx - r < R && e.groundY > topAt(o, nx)) {
      nx = step > 0 ? L - r : R + r; blocked = true;
    }
  }
  if (e.groundY < GROUND) {
    const p = st.platforms.find(p => e.spawnX > p.x - p.w / 2 && e.spawnX < p.x + p.w / 2);
    if (p) nx = clamp(nx, p.x - p.w / 2 + r, p.x + p.w / 2 - r);
  }
  e.x = nx; e.moving = !blocked; e.dir = dir;
  if (e.moving) e.walk += dt * (e.type === 'wrench' ? 10 : 8);
}

function patrol(e, dt) {
  if (e.pl === undefined) {
    if (e.groundY < GROUND) {
      const p = st.platforms.find(p => e.spawnX > p.x - p.w / 2 && e.spawnX < p.x + p.w / 2);
      e.pl = p ? p.x - p.w / 2 + 16 : e.spawnX - 90;
      e.pr = p ? p.x + p.w / 2 - 16 : e.spawnX + 90;
    } else {
      e.pl = Math.max(20, e.spawnX - 110);
      e.pr = e.spawnX + 110;
      for (const o of st.obstacles) {
        if (obRight(o) < e.spawnX + 14) e.pl = Math.max(e.pl, obRight(o) + 14);
        else if (obLeft(o) > e.spawnX - 14) e.pr = Math.min(e.pr, obLeft(o) - 14);
      }
      for (const p of st.pits) {
        if (p.x >= e.pl && p.x <= e.pr && p.x > e.spawnX) e.pr = Math.min(e.pr, p.x - 14);
        if (p.x + p.w >= e.pl && p.x + p.w <= e.pr && p.x + p.w < e.spawnX) e.pl = Math.max(e.pl, p.x + p.w + 14);
      }
    }
    if (e.pl > e.pr) { const m = (e.pl + e.pr) / 2; e.pl = m - 10; e.pr = m + 10; }
  }
  if (e.x <= e.pl) e.pdir = 1; else if (e.x >= e.pr) e.pdir = -1;
  moveEnemy(e, e.pdir, dt);
}

function attack() {
  const p = st.player;
  st.attack = 0.3;
  if (st.size === 'small') {
    const n = mk('Nose', 'Scene', p.x + p.dir * 24, p.y - 25);
    n.setSize(12, 12);
    st.noses.push({ x: n.x, y: n.y, vx: p.dir * 420, life: 0.8, inst: n });
  } else {
    const m = mk('Nose', 'Scene', p.x + p.dir * 45, p.y + p.h - 30);
    m.setSize(22, 22);
    m.angle = p.dir * 0.3;
    st.melee = { x: m.x, y: m.y, dir: p.dir, life: 0.15, inst: m };
  }
}

function interact() {
  const p = st.player;
  let best = null, bestD = 1e9;
  for (const g of st.gearList) {
    if (!g.active) continue;
    const dx = Math.abs(g.x - p.x), dy = Math.abs(g.y - (p.y + p.h));
    if (dx < 46 && dy < 62 && dx < bestD) { best = g; bestD = dx; }
  }
  if (best) {
    best.active = false;
    best.inst.destroy();
    st.collected++; st.bank++;
    burst(best.x, best.y);
    updateHud();
  }
}

function hurt(cause) {
  if (st.invuln > 0 || st.dead) return;
  st.hp--; st.invuln = 1.5;
  addShake(6);
  st.flash = 0.38;
  updateHud();
  if (st.hp <= 0) {
    st.hp = 0;
    st.dead = true;
    st.deaths++;
    showDeath(cause);
  }
}

function fmtTime(s) { const m = Math.floor(s / 60), r = Math.floor(s % 60); return m + ':' + String(r).padStart(2, '0'); }

function addShake(v) { if (st) st.shake = Math.max(st.shake, v); }

function landDust(x, y, power) {
  const n = Math.round(3 + power * 3);
  for (let i = 0; i < n; i++) {
    const inst = mk('Spark', 'Scene', x + (Math.random() - 0.5) * 24, y - 2);
    inst.setSize(4, 4);
    st.dust.push({
      x: inst.x, y: inst.y, vx: (Math.random() - 0.5) * 70,
      vy: -Math.random() * 60, life: 0.3 + Math.random() * 0.2, inst
    });
  }
}

function burst(x, y, n = 6) {
  for (let i = 0; i < n; i++) {
    const inst = mk('Spark', 'Scene', x + (Math.random() - 0.5) * 16, y + (Math.random() - 0.5) * 16);
    inst.setSize(4, 4);
    st.dust.push({
      x: inst.x, y: inst.y, vx: (Math.random() - 0.5) * 150,
      vy: -Math.random() * 150, life: 0.35 + Math.random() * 0.2, inst
    });
  }
}

function showDeath(cause) {
  if (st.pauseText) { st.pauseText.isVisible = false; st.pauseHint.isVisible = false; }
  st.deathTitle.isVisible = true;
  st.deathCause.text = '\u041f\u0420\u0418\u0427\u0418\u041d\u0410: ' + cause;
  st.deathStats.text = '\u0412\u0420\u0415\u041c\u042f ' + fmtTime(st.levelTime) + '   \u00b7   \u0428\u0415\u0421\u0422\u0415\u0420\u0401\u041d\u041a\u0418 ' + st.collected + ' / ' + st.levelReq + '   \u00b7   \u0421\u041c\u0415\u0420\u0422\u0415\u0419 ' + st.deaths;
  st.deathCause.isVisible = true;
  st.deathStats.isVisible = true;
  st.retryText.isVisible = true;
  st.menuText.isVisible = true;
}

function makeBoss(cfg) {
  return {
    hp: cfg.hp, maxHp: cfg.hp, x: cfg.x, y: GROUND, vx: 0, vy: 0, dir: -1, w: cfg.w, h: cfg.h,
    state: 'intro', timer: 1.4, daze: 0, hit: 0, dead: false, dyingT: 0,
    canopy: 0, rotor: 0, stomp: 0, dust: 0, walkPhase: 0, enraged: false,
    arm: 0, crouch: 0, lean: 0, slump: 0, ringN: 0, blastT: 0, tuck: 0, recoil: 0, recDir: 1,
    jumpCd: 1.5, flyCd: 3.5, burrowCd: 5.5, swoopT: 0, swoopX: 0, swoopY: 0, eruptT: 0,
    targetX: 0, blocked: false
  };
}

function bossSupport(b) {
  let best = GROUND;
  for (const o of st.obstacles) {
    const L = obLeft(o), R = obRight(o), T = solidTop(o);
    if (b.x + b.w / 2 > L + 2 && b.x - b.w / 2 < R - 2 && T >= b.y - 10 && T < best) best = T;
  }
  return best;
}

function bossMoveGround(b, step, dt) {
  b.blocked = false;
  let nx = b.x + b.dir * step;
  for (const o of st.obstacles) {
    const L = obLeft(o), R = obRight(o), T = solidTop(o);
    if (nx + b.w / 2 > L + 1 && nx - b.w / 2 < R - 1 && b.y > T + 4) {
      nx = b.dir > 0 ? L - b.w / 2 : R + b.w / 2; b.blocked = true; break;
    }
  }
  b.x = Math.max(b.w / 2, Math.min(WORLD - b.w / 2, nx));
  const sup = bossSupport(b);
  if (b.y < sup - 1) {
    b.vy += 1550 * dt; b.y += b.vy * dt;
    if (b.y > sup) { b.y = sup; b.vy = 0; }
  } else { b.y = sup; b.vy = 0; }
}

function bossStomp() {
  const b = st.boss;
  b.stomp = 1;
  addShake(10);
  const w = mk('Rail', 'Scene', b.x, GROUND + 2);
  w.setOrigin(0.5, 0.5);
  w.setSize(60, 8);
  w.colorRgb = [1, 0.83, 0.42];
  w.opacity = 0.5;
  st.waves.push({ x: b.x, y: GROUND + 2, r: 60, life: 0.45, inst: w });
  const onGround = Math.abs((st.player.y + st.player.h) - b.y) < 12;
  if (onGround && Math.abs(st.player.x - b.x) < 150) hurt('\u0428\u041f\u0420\u0415\u0425\u0428\u0422\u0410\u041b\u041c\u0415\u0419\u0421\u0422\u0415\u0420');
}

function bossErupt() {
  const b = st.boss;
  addShake(7);
  burst(b.x, GROUND - 4, 10);
  if (Math.abs(st.player.x - b.x) < 110 && (st.player.y + st.player.h) > GROUND - 130) hurt('\u0428\u041f\u0420\u0415\u0425\u0428\u0422\u0410\u041b\u041c\u0415\u0419\u0421\u0422\u0415\u0420');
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
  b.hp = Math.max(0, b.hp - dmg);
  b.hit = 0.14; b.recoil = 0.22; b.recDir = Math.sign(b.x - x) || 1;
  addShake(5);
  if (!b.enraged && b.hp <= b.maxHp / 2) b.enraged = true;
  if (b.hp <= 0) { b.state = 'dying'; b.dyingT = 0; }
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

function updateBoss(dt) {
  const b = st.boss;
  if (!b) return;
  b.hit = Math.max(0, b.hit - dt);
  b.recoil = Math.max(0, b.recoil - dt * 5);
  b.stomp = Math.max(0, b.stomp - dt * 1.6);
  b.dust = Math.max(0, b.dust - dt * 0.8);
  b.rotor += dt * (b.state === 'fly' || b.state === 'swoop' ? 24 : 6);
  if (b.dead) return;

  if (b.state === 'dying') {
    b.canopy = Math.max(0, b.canopy - dt * 2);
    b.slump = Math.min(1, (b.slump || 0) + dt * 1.4);
    b.tuck = Math.max(0, b.tuck - dt * 6);
    if (b.y < GROUND) {
      b.vy += 1000 * dt; b.y += b.vy * dt;
      const sup = bossSupport(b);
      if (b.y > sup) b.y = sup;
    }
    b.dyingT += dt;
    if (b.dyingT > 2.2) { b.dead = true; onBossDefeated(); }
    return;
  }

  b.jumpCd -= dt; b.flyCd -= dt; b.burrowCd -= dt;
  const px = st.player.x, pcy = st.player.y + st.player.h * 0.5, fast = b.enraged ? 1.35 : 1;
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
      b.vy += 1550 * dt; const oldY = b.y; b.x += b.vx * dt; b.y += b.vy * dt;
      b.x = Math.max(b.w / 2, Math.min(WORLD - b.w / 2, b.x));
      b.lean = Math.sign(b.vx) * 5;
      if (b.vy > 0) {
        let land = null;
        for (const o of st.obstacles) {
          const L = obLeft(o), R = obRight(o), T = solidTop(o);
          if (b.x + b.w / 2 > L + 2 && b.x - b.w / 2 < R - 2 && oldY <= T + 4 && b.y >= T) { land = T; break; }
        }
        if (land === null && b.y >= GROUND) land = GROUND;
        if (land !== null) {
          b.y = land; b.vy = 0; b.tuck = 0;
          if (land === GROUND) for (const o of st.obstacles) {
            const L = obLeft(o), R = obRight(o);
            if (b.x + b.w / 2 > L && b.x - b.w / 2 < R) b.x = (b.x < o.x) ? L - b.w / 2 : R + b.w / 2;
          }
          bossStomp(); b.state = 'daze'; b.daze = 1.2; b.jumpCd = 2.0;
        }
      } break;
    }
    case 'flyWindup': b.canopy = Math.min(1, b.canopy + dt * 3); b.timer -= dt; if (b.timer <= 0) { b.state = 'fly'; b.timer = 2.4; } break;
    case 'fly':
      b.canopy = Math.min(1, b.canopy + dt * 3); b.dir = px < b.x ? -1 : 1;
      b.y += ((GROUND - 210) - b.y) * Math.min(1, dt * 3);
      b.x += b.dir * 95 * fast * dt;
      b.x = Math.max(b.w / 2, Math.min(WORLD - b.w / 2, b.x));
      b.timer -= dt; if (b.timer <= 0) { b.state = 'swoop'; b.swoopT = 0; b.swoopX = px; b.swoopY = pcy; } break;
    case 'swoop':
      b.swoopT += dt;
      b.x += (b.swoopX - b.x) * Math.min(1, dt * 7);
      b.y += (Math.min(GROUND, b.swoopY + 30) - b.y) * Math.min(1, dt * 7);
      b.lean = b.dir * 8;
      if (bossRectHitsPlayer()) hurt('\u0428\u041f\u0420\u0415\u0425\u0428\u0422\u0410\u041b\u041c\u0415\u0419\u0421\u0422\u0415\u0420');
      if (b.swoopT >= 0.6) { b.state = 'flyLand'; b.vy = 0; } break;
    case 'flyLand': {
      b.vy += 1000 * dt; b.y += b.vy * dt;
      const sup = bossSupport(b);
      if (b.y >= sup) { b.y = sup; b.vy = 0; bossStomp(); b.state = 'daze'; b.daze = 1.0; b.flyCd = 6.0; b.canopy = 0; }
      break;
    }
    case 'blastWindup': b.dir = px < b.x ? -1 : 1; b.arm = Math.min(1, b.arm + dt * 4); b.lean = b.dir * 2; b.timer -= dt; if (b.timer <= 0) { b.state = 'blastFire'; b.blastT = 0; b.ringN = 0; } break;
    case 'blastFire':
      b.arm = 1; b.lean = b.dir * 2; b.blastT += dt;
      if (b.ringN < 3 && b.blastT >= 0.1 * (b.ringN + 1)) {
        b.ringN++;
        const ring = mk('Spark', 'Scene', b.x + b.dir * 70, b.y - 60);
        ring.setSize(24, 24);
        st.bossShots.push({ x: ring.x, y: ring.y, vx: b.dir * 300, r: 12, life: 1.4, inst: ring });
      }
      if (b.blastT >= 0.45) { b.state = 'walk'; b.timer = 1.2; } break;
    case 'burrowDown':
      b.y += dt * 280; b.dust = Math.min(1, b.dust + dt * 4);
      if (b.y > GROUND + 150) { b.y = GROUND + 150; b.state = 'burrowMove'; b.timer = 0.85; b.targetX = bossSafeX(Math.max(130, Math.min(WORLD - 130, px))); }
      break;
    case 'burrowMove': b.timer -= dt; if (b.timer <= 0) { b.x = b.targetX; b.state = 'erupt'; b.eruptT = 0; } break;
    case 'erupt':
      b.eruptT += dt; b.y = GROUND + 150 - Math.min(1, b.eruptT / 0.28) * 150;
      if (b.eruptT >= 0.28) { b.y = GROUND; bossErupt(); b.state = 'daze'; b.daze = 1.5; b.burrowCd = 6.5; } break;
    case 'daze':
      b.daze -= dt; b.walkPhase += dt * 2; b.canopy = Math.max(0, b.canopy - dt * 3); b.crouch = 6;
      if (b.daze <= 0) { b.state = 'walk'; b.timer = 1.2; } break;
  }
  if (bossDangerous() && bossRectHitsPlayer()) hurt('\u0428\u041f\u0420\u0415\u0425\u0428\u0422\u0410\u041b\u041c\u0415\u0419\u0421\u0422\u0415\u0420');
}

function bossSafeX(x) {
  for (const d of [0, 80, -80, 160, -160, 240, -240, 320, -320]) {
    const c = x + d;
    if (c < 130 || c > WORLD - 130) continue;
    let ok = true;
    for (const o of st.obstacles) if (c + 52 > obLeft(o) && c - 52 < obRight(o)) { ok = false; break; }
    if (ok) return c;
  }
  return Math.max(130, Math.min(WORLD - 130, x));
}

function onBossDefeated() {
  st.bossDead = true;
  if (st.bossBarFill) st.bossBarFill.width = 0;
  st.hintText.text = '\u041f\u0410\u0420\u041a \u041f\u0420\u041e\u0421\u041d\u0423\u041b\u0421\u042f';
  st.transition = 1.6;
}

function update(dt) {
  if (st.paused || st.dead) return;
  const p = st.player;
  st.time += dt;
  st.levelTime += dt;
  st.shake = Math.max(0, st.shake - dt * 60);
  st.flash = Math.max(0, st.flash - dt * 1.6);
  for (let i = st.dust.length - 1; i >= 0; i--) {
    const d = st.dust[i];
    d.x += d.vx * dt; d.y += d.vy * dt; d.life -= dt;
    if (d.life <= 0) { d.inst.destroy(); st.dust.splice(i, 1); }
    else { d.inst.x = d.x; d.inst.y = d.y; }
  }
  for (let i = st.waves.length - 1; i >= 0; i--) {
    const w = st.waves[i];
    w.life -= dt; w.r += dt * 320;
    w.inst.width = w.r * 2;
    w.inst.opacity = Math.max(0, 0.55 * (w.life / 0.45));
    if (w.life <= 0) { w.inst.destroy(); st.waves.splice(i, 1); }
  }
  st.invuln = Math.max(0, st.invuln - dt);
  st.attack = Math.max(0, st.attack - dt);
  st.wallTimer = Math.max(0, st.wallTimer - dt);
  if (st.wallTimer <= 0) st.wallSide = 0;
  for (const t of st.trampolines) t.anim = Math.max(0, t.anim - dt * 3);

  if (p.onGround) st.coyote = COYOTE; else st.coyote = Math.max(0, st.coyote - dt);
  st.jumpBuffer = Math.max(0, st.jumpBuffer - dt);

  const left = st.keys.has('ArrowLeft') || st.keys.has(carry.bindings.left);
  const right = st.keys.has('ArrowRight') || st.keys.has(carry.bindings.right);
  const vx = (right ? 1 : 0) - (left ? 1 : 0);
  const onRails = p.onGround && p.y + p.h >= GROUND - 1 && onRailAt(p.x);
  const spd = (st.size === 'small' ? SMALL.speed : BIG.speed) * (onRails ? 1.6 : 1) * (1 + 0.1 * (st.upg ? st.upg.spd : 0));

  if (vx) {
    p.x += vx * spd * dt;
    for (const o of st.obstacles) {
      const L = obLeft(o), R = obRight(o);
      if (p.x + p.w / 2 > L && p.x - p.w / 2 < R && p.y + p.h > topAt(o, p.x) + 2) {
        const dl = p.x + p.w / 2 - L, dr = R - (p.x - p.w / 2);
        if (dl < dr) { p.x = L - p.w / 2; st.wallSide = 1; }
        else { p.x = R + p.w / 2; st.wallSide = -1; }
        st.wallTimer = 0.28;
      }
    }
    p.dir = Math.sign(vx);
    p.moving = p.onGround;
    if (p.moving) p.walk += dt * (st.size === 'small' ? 13 : 9) * (onRails ? 1.6 : 1);
  } else {
    p.moving = false; p.walk = Math.max(0, p.walk - dt * 9);
  }

  if (st.jumpBuffer > 0 && st.size === 'small') {
    if (p.onGround || st.coyote > 0) {
      p.vy = -SMALL.jump; p.onGround = false; p.jumpCount = 1; st.jumpBuffer = 0; st.coyote = 0;
    } else if (st.wallSide) {
      p.vy = -690; p.x += -st.wallSide * 14; p.dir = -st.wallSide; st.wallSide = 0;
      st.wallTimer = 0; p.jumpCount = Math.min(2, p.jumpCount + 1); st.jumpBuffer = 0;
    } else if (p.jumpCount < 2) {
      p.vy = -590; p.jumpCount++; st.jumpBuffer = 0;
    }
  } else if (st.jumpBuffer > 0 && st.size === 'big' && p.onGround) {
    p.vy = -BIG.jump; p.onGround = false; p.jumpCount = 1; st.jumpBuffer = 0; st.coyote = 0;
  }

  const oldBottom = p.y + p.h;
  p.vy += 1550 * dt;
  p.y += p.vy * dt;
  p.onGround = false;

  // stomp enemies
  if (p.vy > 0) {
    for (const e of st.enemies) {
      if (!e.alive) continue;
      if (p.x + p.w / 2 > e.x - 24 && p.x - p.w / 2 < e.x + 24 && oldBottom <= e.groundY - 11 + 12 && p.y + p.h >= e.groundY - 11) {
        e.hp -= 1 + (st.upg ? st.upg.dmg : 0); e.hit = 0.22;
        if (e.hp <= 0) { e.alive = false; e.inst.isVisible = false; burst(e.x, e.groundY - 18); }
        p.vy = -590; p.y = e.groundY - 11 - p.h; p.onGround = false;
        break;
      }
    }
  }

  if (oldBottom <= GROUND + 2 && p.y + p.h >= GROUND && !inPit(p.x)) {
    if (p.vy > 380) landDust(p.x, GROUND, Math.min(2, p.vy / 700));
    p.y = GROUND - p.h; p.vy = 0; p.onGround = true; p.jumpCount = 0;
  }

  if (p.vy >= 0) {
    for (const o of st.obstacles) {
      const top = topAt(o, p.x);
      if (p.x > obLeft(o) && p.x < obRight(o) && oldBottom <= top + 4 && p.y + p.h >= top) {
        if (p.vy > 380) landDust(p.x, top, 1.2);
        p.y = top - p.h; p.vy = 0; p.onGround = true; p.jumpCount = 0; break;
      }
    }
    if (!p.onGround) {
      for (const pl of st.platforms) {
        if (p.x > pl.x - pl.w / 2 && p.x < pl.x + pl.w / 2 && oldBottom <= PLAT_TOP + 4 && p.y + p.h >= PLAT_TOP) {
          if (p.vy > 380) landDust(p.x, PLAT_TOP, 1.2);
          p.y = PLAT_TOP - p.h; p.vy = 0; p.onGround = true; p.jumpCount = 0; break;
        }
      }
    }
  }

  // trampolines
  for (const t of st.trampolines) {
    if (Math.abs(p.x - t.x) < 34 && p.vy >= 0 && p.y + p.h > GROUND - 12 && p.y + p.h < GROUND + 10) {
      p.vy = -980; p.onGround = false; p.jumpCount = 1; t.anim = 1;
    }
  }

  // spikes
  for (const s of st.spikes) {
    const top = s.top || GROUND;
    if (p.x + p.w / 2 > s.x && p.x - p.w / 2 < s.x + s.w && p.y + p.h > top - 11 && p.y + p.h < top + 12) {
      if (st.invuln <= 0) {
        hurt('\u0428\u0418\u041f\u042b');
        p.vy = -240; p.onGround = false; p.x += p.x < s.x + s.w / 2 ? -14 : 14;
      }
    }
  }

  // pit
  if (p.y > GROUND + 120 || (inPit(p.x) && p.y + p.h > GROUND + 10)) {
    hurt('\u041f\u0420\u041e\u041f\u0410\u0421\u0422\u042c');
    p.x = Math.max(90, st.pits[0] ? st.pits[0].x - 40 : 90);
    p.y = GROUND - p.h; p.vy = 0; p.onGround = true;
  }

  p.x = clamp(p.x, p.w / 2 + 5, WORLD + 40);

  // enemies
  for (const e of st.enemies) {
    if (!e.alive) continue;
    e.hit = Math.max(0, e.hit - dt);
    e.attackCd -= dt;
    const d = p.x - e.x, dist = Math.abs(d);
    const sees = dist < 470 && losClear(e.x, e.groundY - 10, p.x, p.y + p.h * 0.5);
    if (e.type === 'wrench') {
      if (e.windup > 0) {
        e.windup -= dt;
        if (e.windup <= 0) {
          if (dist < 62 && sees) hurt('\u0417\u0410\u0412\u041e\u0414\u041d\u041e\u0419 \u0421\u0422\u0420\u0410\u0416');
          e.recover = 0.24; e.moving = false;
        }
      } else if (e.recover > 0) { e.recover -= dt; e.moving = false; }
      else if (sees) {
        if (dist < 56 && e.attackCd <= 0) { e.windup = 0.22; e.attackCd = 0.72; e.moving = false; }
        else { moveEnemy(e, Math.sign(d) || 1, dt); e.dir = Math.sign(d) || e.dir; }
      } else patrol(e, dt);
    } else {
      if (sees) {
        e.dir = Math.sign(d) || e.dir; e.moving = false;
        if (dist < 410 && e.attackCd <= 0) {
          const sx = e.x, sy = e.groundY - 15;
          const dx = p.x - sx, dy = (p.y + p.h * 0.42) - sy;
          const len = Math.max(1, Math.hypot(dx, dy));
          const s = mk('Spark', 'Scene', sx, sy);
          s.setSize(12, 12);
          st.sparks.push({ x: sx, y: sy, vx: dx / len * 305, vy: dy / len * 305, life: 2.2, inst: s });
          e.attackCd = 1.45;
        }
      } else patrol(e, dt);
    }
    if (e.hit > 0) e.inst.opacity = 0.55; else e.inst.opacity = 1;
  }

  if (st.boss) updateBoss(dt);

  // player projectiles
  for (let i = st.noses.length - 1; i >= 0; i--) {
    const n = st.noses[i];
    n.x += n.vx * dt; n.life -= dt;
    let hit = boxHits(n.x, n.y, 4);
    if (!hit) for (const e of st.enemies) {
      if (e.alive && Math.abs(n.x - e.x) < 24 && Math.abs(n.y - (e.groundY - 29)) < 30) {
        e.hp -= 1 + (st.upg ? st.upg.dmg : 0); e.hit = 0.22; hit = true;
        if (e.hp <= 0) { e.alive = false; e.inst.isVisible = false; burst(e.x, e.groundY - 18); }
        break;
      }
    }
    if (!hit && st.boss) hit = bossHit(n.x, n.y, 1 + (st.upg ? st.upg.dmg : 0));
    if (hit || n.life <= 0) { n.inst.destroy(); st.noses.splice(i, 1); }
    else { n.inst.x = n.x; n.inst.y = n.y; n.inst.angle = st.time * 20; }
  }

  if (st.melee) {
    const m = st.melee;
    m.life -= dt;
    const dmg = 2 + (st.upg ? st.upg.dmg : 0);
    for (const e of st.enemies) {
      if (!e.alive) continue;
      if (Math.abs(e.x - m.x) < 55 && Math.abs((e.groundY - 24) - m.y) < 55) {
        e.hp -= dmg; e.hit = 0.22;
        if (e.hp <= 0) { e.alive = false; e.inst.isVisible = false; burst(e.x, e.groundY - 18); }
      }
    }
    if (st.boss) bossHit(m.x, m.y, dmg);
    if (m.life <= 0) { m.inst.destroy(); st.melee = null; }
  }

  // enemy projectiles
  for (let i = st.sparks.length - 1; i >= 0; i--) {
    const s = st.sparks[i];
    s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt;
    const blocked = boxHits(s.x, s.y, 5);
    const hit = Math.abs(s.x - p.x) < p.w / 2 + 6 && Math.abs(s.y - (p.y + p.h * 0.42)) < p.h * 0.45;
    if (hit) hurt('\u0424\u0415\u0419\u0415\u0420\u0412\u0415\u0420\u041a');
    if (blocked || hit || s.life <= 0) { s.inst.destroy(); st.sparks.splice(i, 1); }
    else { s.inst.x = s.x; s.inst.y = s.y; }
  }

  for (let i = st.bossShots.length - 1; i >= 0; i--) {
    const s = st.bossShots[i];
    s.x += s.vx * dt; s.r += dt * 42; s.life -= dt;
    const hit = Math.abs(s.x - p.x) < s.r + p.w / 2 && Math.abs(s.y - (p.y + p.h * 0.5)) < s.r + p.h / 2;
    if (hit) hurt('\u0412\u041e\u0419 \u0420\u0423\u041f\u041e\u0420\u0410');
    if (s.life <= 0 || s.x < st.camera - 70 || s.x > st.camera + W + 70) {
      s.inst.destroy(); st.bossShots.splice(i, 1);
    } else {
      s.inst.x = s.x; s.inst.y = s.y; s.inst.setSize(s.r * 2, s.r * 2);
    }
  }

  // camera / background
  st.camera = clamp(p.x - W * 0.4, 0, WORLD - W);
  const shx = st.shake > 0 ? (Math.random() - 0.5) * st.shake : 0;
  rt.layout.scrollTo(Math.round(st.camera + shx), 0);
  if (st.flashInst) {
    st.flashInst.x = st.camera;
    st.flashInst.opacity = Math.min(0.6, st.flash * 0.6);
  }
  const shift = Math.min(240, st.camera * 0.2);
  st.bg.x = st.camera - shift;

  // player render
  const clown = st.clown;
  const poseH = p.onGround ? p.h * 1.3 : (p.vy < 0 ? p.h * 1.36 : p.h * 1.26);
  const tilt = p.onGround ? (p.moving ? Math.sin(p.walk * 2) * 0.05 : 0) : clamp(p.vy / 4800, -0.14, 0.18);
  const bob = p.moving ? -Math.abs(Math.sin(p.walk * 2)) * 2.4 : 0;
  clown.setSize(poseH * 1031 / 1403, poseH);
  clown.x = Math.round(p.x);
  clown.y = Math.round(p.y + p.h + bob);
  clown.angle = tilt;
  clown.opacity = st.invuln > 0 && Math.floor(st.time * 14) % 2 ? 0.35 : 1;

  let anim = 'Walk_Down';
  if (st.attack > 0) anim = 'Attack';
  else if (!p.onGround) anim = p.vy < 0 ? 'Walk_Up' : 'Fall';
  else if (p.moving) anim = p.dir < 0 ? 'Walk_Left' : 'Walk_Right';
  if (anim !== st.moveAnim) {
    try { clown.setAnimation(anim, 'beginning'); } catch (e) {}
    st.moveAnim = anim;
  }
  if (!p.moving && p.onGround && st.attack <= 0) clown.stopAnimation();

  // enemy render
  for (const e of st.enemies) {
    if (!e.alive) {
      if (e.barBg) e.barBg.isVisible = false;
      if (e.barFill) e.barFill.isVisible = false;
      if (e.windText) e.windText.isVisible = false;
      continue;
    }
    const inst = e.inst;
    inst.x = Math.round(e.x);
    inst.y = e.groundY - Math.abs(Math.sin(e.walk * 2)) * 2;
    inst.angle = Math.sin(e.walk * 2) * 0.04;
    inst.isVisible = true;
    if (e.barBg) {
      e.barBg.x = Math.round(e.x);
      e.barBg.y = e.groundY - 66;
      e.barBg.isVisible = true;
      e.barFill.x = Math.round(e.x) - 15 + 15 * Math.max(0, e.hp / e.maxHp);
      e.barFill.y = e.groundY - 66;
      e.barFill.width = 30 * Math.max(0, e.hp / e.maxHp);
      e.barFill.isVisible = true;
    }
    if (e.windText) {
      e.windText.x = Math.round(e.x);
      e.windText.y = e.groundY - 82;
      e.windText.isVisible = e.windup > 0;
    }
  }

  // gear render
  for (const g of st.gearList) {
    if (!g.active) continue;
    g.inst.x = g.x;
    g.inst.y = g.y + Math.round(Math.sin(st.time * 4 + g.id) * 2);
    g.inst.angle = st.time * 1.2;
  }

  // trampoline squash
  for (let i = 0; i < st.trampolines.length; i++) {
    const t = st.trampolines[i];
    const inst = rt.objects.Trampoline.getAllInstances()[i];
    if (inst) inst.y = GROUND - Math.round(t.anim * 5);
  }

  // boss render + HUD
  if (st.boss) {
    const b = st.boss, inst = b.inst;
    inst.x = Math.round(b.x);
    inst.y = Math.round(b.y);
    const crouch = b.crouch || 0, tuck = b.tuck || 0;
    inst.setSize(b.w * (1 + crouch * 0.004 + tuck * 0.05), b.h * (1 - crouch * 0.006 - tuck * 0.12));
    inst.angle = (b.lean || 0) * 0.03;
    inst.opacity = b.hit > 0 ? 0.6 : 1;
    inst.isVisible = !(b.dead || b.state === 'burrowDown' || b.state === 'burrowMove');
    if (st.bossShadow) {
      st.bossShadow.x = Math.round(b.x);
      st.bossShadow.isVisible = !(b.dead || b.state === 'burrowDown' || b.state === 'burrowMove');
    }
    if (st.bossSteam) {
      const c = (b.canopy > 0 || b.state === 'fly' || b.state === 'swoop') ? Math.max(b.canopy || 0, 0.5) : 0;
      for (let i = 0; i < st.bossSteam.length; i++) {
        const p = st.bossSteam[i];
        const side = i % 2 ? -1 : 1, row = Math.floor(i / 2);
        p.x = Math.round(b.x + side * (b.w / 2 + 14));
        p.y = Math.round(b.y - b.h * 0.55 + row * 14);
        p.opacity = c > 0 ? 0.28 * c : 0;
        p.isVisible = c > 0 && !b.dead;
      }
    }
    if (b.state === 'dying') inst.opacity = Math.max(0, 1 - b.dyingT / 2.2);
    const barOn = !b.dead;
    if (st.bossBarFill) { st.bossBarFill.width = 400 * Math.max(0, b.hp / b.maxHp); st.bossBarFill.isVisible = barOn; }
    if (st.bossBarBg) st.bossBarBg.isVisible = barOn;
    if (st.bossName) st.bossName.isVisible = barOn;
  }

  // HUD
  st.hpText.text = '\u2665'.repeat(Math.max(0, st.hp));
  st.barFill.width = 220 * clamp(p.x / (WORLD - 140), 0, 1);

  // gear prompt
  const near = st.gearList.some(g => g.active && Math.abs(g.x - p.x) < 46 && Math.abs(g.y - (p.y + p.h)) < 62);
  st.promptText.isVisible = near;

  // level end
  if (!st.boss && p.x >= WORLD - 4) {
    if (st.collected >= st.levelReq) {
      st.hintText.text = '\u0423\u0420\u041e\u0412\u0415\u041d\u042c \u041f\u0420\u041e\u0419\u0414\u0415\u041d';
      if (!st.transition) st.transition = 1.2;
    } else {
      st.hintText.text = '\u041d\u0423\u0416\u041d\u041e \u0421\u041e\u0411\u0420\u0410\u0422\u042c \u0428\u0415\u0421\u0422\u0415\u0420\u0401\u041d\u041a\u0418: ' + st.collected + ' / ' + st.levelReq;
    }
  } else if (!st.bossDead && !st.transition && (st.hintText.text.indexOf('\u041d\u0423\u0416\u041d\u041e \u0421\u041e\u0411\u0420\u0410\u0422\u042c') === 0 || st.hintText.text === '\u0423\u0420\u041e\u0412\u0415\u041d\u042c \u041f\u0420\u041e\u0419\u0414\u0415\u041d')) {
    st.hintText.text = 'A / D \u2014 \u0438\u0434\u0442\u0438 \u00b7 \u041f\u0420\u041e\u0411\u0415\u041b \u2014 \u043f\u0440\u044b\u0436\u043e\u043a \u00b7 SHIFT \u2014 \u0440\u0430\u0437\u043c\u0435\u0440 \u00b7 J \u2014 \u0430\u0442\u0430\u043a\u0430';
  }

  if (st.transition) {
    st.transition -= dt;
    if (st.transition <= 0) {
      st.transition = null;
      carry.bank = st.bank;
      const next = st.levelIndex === 1 ? 'Level 2' : st.levelIndex === 2 ? 'Level 3' : 'Win';
      carry.bank = st.bank;
      if (next === 'Win') {
        writeSave(null);
        try { rt.goToLayout('Win'); } catch (e) {}
      } else {
        nextTarget = next;
        writeSave({ target: next, bank: carry.bank, hp: st.hp, upgrades: carry.upgrades });
        try { rt.goToLayout('Shop'); } catch (e) {}
      }
    }
  }
}

function tick() {
  const name = rt.layout && rt.layout.name;
  if (!name) return;
  if (!LEVELS[name]) { uiTick(); return; }
  if (!st || st.levelName !== name) init();
  if (!st) return;
  update(Math.min(0.035, rt.dt));
}

function setText(objName, text) {
  const cls = rt.objects[objName];
  const inst = cls && cls.getFirstInstance();
  if (inst) inst.text = text;
}

function targetLevelIndex() {
  const m = { 'Level 1': 1, 'Level 2': 2, 'Level 3': 3 };
  return m[nextTarget] || 1;
}

function initUI(name) {
  rt.layout.setSize(1280, 720);
  rt.layout.scrollTo(0, 0);
  rt.layout.scale = 0.75;

  if (name === 'Menu') {
    saveCache = readSave();
    setText('Menu_New', '\u041d\u041e\u0412\u0410\u042f \u0418\u0413\u0420\u0410');
    setText('Menu_Continue', saveCache ? '\u041f\u0420\u041e\u0414\u041e\u041b\u0416\u0418\u0422\u042c' : '\u041f\u0420\u041e\u0414\u041e\u041b\u0416\u0418\u0422\u042c (\u041d\u0415\u0422 \u0421\u041e\u0425\u0420\u0410\u041d\u0415\u041d\u0418\u042f)');
    setText('Menu_Settings', '\u041d\u0410\u0421\u0422\u0420\u041e\u0419\u041a\u0418');
    setText('Menu_Hint', bindingLabel(carry.bindings.left) + ' / ' + bindingLabel(carry.bindings.right) + ' \u2014 \u0418\u0414\u0422\u0418 \u00b7 ' + bindingLabel(carry.bindings.jump) + ' \u2014 \u041f\u0420\u042b\u0416\u041e\u041a \u00b7 ' + bindingLabel(carry.bindings.size) + ' \u2014 \u0420\u0410\u0417\u041c\u0415\u0420 \u00b7 ' + bindingLabel(carry.bindings.attack) + ' \u2014 \u0410\u0422\u0410\u041a\u0410');
  } else if (name === 'Diary') {
    const d = DIARY[Math.max(0, Math.min(DIARY.length - 1, targetLevelIndex() - 1))];
    setText('Diary_Title', d.title);
    setText('Diary_Text', d.text);
    setText('Diary_Next', '\u041f\u0420\u041e\u0414\u041e\u041b\u0416\u0418\u0422\u042c');
  } else if (name === 'Shop') {
    setText('Shop_Title', '\u041b\u0410\u0412\u041a\u0410 \u0428\u0415\u0421\u0422\u0415\u0420\u0401\u041d\u041e\u041a');
    setText('Shop_Coins', '\u2699 \u0423 \u0422\u0415\u0411\u042f: ' + carry.bank);
    setText('Shop_HP', '\u0421\u0415\u0420\u0414\u0426\u0410 +1 \u2014 3   (\u043a\u0443\u043f\u043b\u0435\u043d\u043e: ' + carry.upgrades.hp + ' / 2)');
    setText('Shop_Speed', '\u0421\u041a\u041e\u0420\u041e\u0421\u0422\u042c +10% \u2014 3   (\u043a\u0443\u043f\u043b\u0435\u043d\u043e: ' + carry.upgrades.spd + ' / 2)');
    setText('Shop_Damage', '\u0423\u0420\u041e\u041d +1 \u2014 4   (\u043a\u0443\u043f\u043b\u0435\u043d\u043e: ' + carry.upgrades.dmg + ' / 2)');
    setText('Shop_Next', '\u0414\u0410\u041b\u042c\u0428\u0415');
  } else if (name === 'Win') {
    setText('Win_Title', '\u041f\u0410\u0420\u041a \u041f\u0420\u041e\u0421\u041d\u0423\u041b\u0421\u042f');
    setText('Win_Sub', '\u0425\u0440\u0430\u043d\u0438\u0442\u0435\u043b\u044c \u0422\u0438\u0448\u0438\u043d\u044b \u043f\u043e\u0432\u0435\u0440\u0436\u0435\u043d. \u041a\u0430\u0440\u0443\u0441\u0435\u043b\u044c \u0441\u043d\u043e\u0432\u0430 \u043f\u043e\u0451\u0442, \u043e\u0433\u043e\u043d\u044c\u043a\u0438 \u0433\u043e\u0440\u044f\u0442, \u0430 \u041a\u043b\u0451\u043f\u0430 \u0434\u0430\u0440\u0438\u0442 \u0441\u043c\u0435\u0445.');
    setText('Win_Menu', '\u0412 \u0413\u041b\u0410\u0412\u041d\u041e\u0415 \u041c\u0415\u041d\u042e');
  } else if (name === 'Settings') {
    const b = carry.bindings;
    const actions = { left: '\u0412\u041b\u0415\u0412\u041e', right: '\u0412\u041f\u0420\u0410\u0412\u041e', jump: '\u041f\u0420\u042b\u0416\u041e\u041a', attack: '\u0410\u0422\u0410\u041a\u0410', size: '\u0420\u0410\u0417\u041c\u0415\u0420', interact: '\u041f\u041e\u0414\u041e\u0411\u0420\u0410\u0422\u042c' };
    const head = uiRebind ? '\u041d\u0410\u0416\u041c\u0418 \u041a\u041b\u0410\u0412\u0418\u0428\u0423 \u0414\u041b\u042f: ' + (actions[uiRebind] || uiRebind) + '\n\n' : '';
    setText('Settings_Title', '\u041d\u0410\u0421\u0422\u0420\u041e\u0419\u041a\u0418');
    setText('Settings_Text', head +
      '\u0412\u041b\u0415\u0412\u041e: ' + bindingLabel(b.left) + '\n' +
      '\u0412\u041f\u0420\u0410\u0412\u041e: ' + bindingLabel(b.right) + '\n' +
      '\u041f\u0420\u042b\u0416\u041e\u041a: ' + bindingLabel(b.jump) + '\n' +
      '\u0410\u0422\u0410\u041a\u0410: ' + bindingLabel(b.attack) + '\n' +
      '\u0420\u0410\u0417\u041c\u0415\u0420: ' + bindingLabel(b.size) + '\n' +
      '\u041f\u041e\u0414\u041e\u0411\u0420\u0410\u0422\u042c: ' + bindingLabel(b.interact) + '\n\n' +
      '\u041a\u041b\u0418\u041a \u041f\u041e \u0421\u0422\u0420\u041e\u041a\u0415 \u2014 \u041f\u0415\u0420\u0415\u041d\u0410\u0417\u041d\u0410\u0427\u0418\u0422\u042c');
    setText('Settings_Back', '\u041d\u0410\u0417\u0410\u0414');
  }
}

function uiTick() {
  const name = rt.layout.name;
  if (uiName !== name) { initUI(name); uiName = name; }
}

function screenPoint(e) {
  if (typeof document === 'undefined') return null;
  const c = document.querySelector('canvas');
  if (!c) return null;
  const r = c.getBoundingClientRect();
  if (!r.width || !r.height) return null;
  return { x: (e.clientX - r.left) / r.width * 960, y: (e.clientY - r.top) / r.height * 540 };
}

function hitRect(r, x, y) {
  return x >= r[0] && x <= r[0] + r[2] && y >= r[1] && y <= r[1] + r[3];
}

function handlePointer(x, y) {
  const name = rt.layout.name;
  if (LEVELS[name]) {
    if (st && st.paused) {
      if (hitRect([330, 310, 300, 30], x, y)) {
        st.paused = false;
        st.pauseText.isVisible = false;
        st.pauseHint.isVisible = false;
        st.pauseResume.isVisible = false;
        st.pauseMenu.isVisible = false;
        return;
      }
      if (hitRect([330, 350, 300, 30], x, y)) { st = null; rt.goToLayout('Menu'); return; }
      return;
    }
    if (st && st.dead) {
      if (hitRect([330, 300, 300, 32], x, y)) { st = null; return; }
      if (hitRect([330, 345, 300, 32], x, y)) { st = null; rt.goToLayout('Menu'); return; }
    }
    return;
  }
  if (name === 'Menu') {
    if (hitRect([345, 255, 270, 35], x, y)) {
      writeSave(null);
      carry.bank = 0;
      carry.upgrades = { hp: 0, spd: 0, dmg: 0 };
      nextTarget = 'Level 1';
      rt.goToLayout('Diary');
      return;
    }
    if (hitRect([345, 300, 270, 35], x, y)) {
      saveCache = readSave();
      if (saveCache) {
        carry.bank = saveCache.bank || 0;
        carry.upgrades = saveCache.upgrades || { hp: 0, spd: 0, dmg: 0 };
        nextTarget = saveCache.target || 'Level 1';
        rt.goToLayout(nextTarget);
      } else { nextTarget = 'Level 1'; rt.goToLayout('Diary'); }
      return;
    }
    if (hitRect([345, 345, 270, 35], x, y)) { rt.goToLayout('Settings'); return; }
  }
  if (name === 'Diary' && hitRect([375, 435, 210, 35], x, y)) { rt.goToLayout(nextTarget); return; }
  if (name === 'Shop') {
    if (hitRect([90, 150, 675, 30], x, y)) { buy('hp'); return; }
    if (hitRect([90, 195, 675, 30], x, y)) { buy('spd'); return; }
    if (hitRect([90, 240, 675, 30], x, y)) { buy('dmg'); return; }
    if (hitRect([375, 435, 210, 35], x, y)) { rt.goToLayout(nextTarget); return; }
  }
  if (name === 'Win' && hitRect([375, 345, 210, 35], x, y)) { rt.goToLayout('Menu'); return; }
  if (name === 'Settings') {
    const acts = ['left', 'right', 'jump', 'attack', 'size', 'interact'];
    for (let i = 0; i < acts.length; i++) {
      if (hitRect([90, 113 + 30 * i, 520, 28], x, y)) { uiRebind = acts[i]; initUI('Settings'); return; }
    }
    if (hitRect([375, 435, 210, 35], x, y)) { rt.goToLayout('Menu'); return; }
  }
}

function buy(kind) {
  const price = { hp: 3, spd: 3, dmg: 4 }[kind];
  if (!price || carry.upgrades[kind] >= 2 || carry.bank < price) return;
  carry.bank -= price;
  carry.upgrades[kind]++;
  initUI('Shop');
}

function bindPointer() {
  if (bindPointer.done || typeof addEventListener !== 'function') return;
  bindPointer.done = true;
  addEventListener('click', e => {
    const p = screenPoint(e);
    if (p) handlePointer(p.x, p.y);
  });
}

runOnStartup(async runtime => {
  rt = runtime;
  runtime.addEventListener('beforeprojectstart', () => {
    bindPointer();
    runtime.addEventListener('tick', tick);
  });
});
