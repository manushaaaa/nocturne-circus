// Headless integration test: real built event sheet + packed main.js executed
// against a small Construct-runtime emulator (layout instances, triggers,
// object clicks, keyboard, script actions and the expressions used by the project).
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';

const ROOT = process.env.HYBRID_TEST_DIR || 'C:\\C3Test\\hybrid_test';
const packed = fs.readFileSync(path.join(ROOT, 'scripts', 'main.js'), 'utf8');
// Test-only hook: exposes lexical bindings of the module to assert internal state.
const code = packed + '\n;globalThis.__test = { get st(){ return st; }, get bindings(){ return bindings; }, get runDeaths(){ return runDeaths; }, get obstacleTypes(){ return OBSTACLE_TYPES; }, die, hurtPlayer, bossDamage, scoreHit, moveEnemy, inPit, forceWin: onBossDefeated };\n';
const layoutNames = ['Menu', 'Diary', 'Shop', 'Win', 'Settings', 'Level 1', 'Level 2', 'Level 3'];
const layoutDefs = {};
for (const n of layoutNames) layoutDefs[n] = JSON.parse(fs.readFileSync(path.join(ROOT, 'layouts', n + '.json'), 'utf8'));
const eventSheet = JSON.parse(fs.readFileSync(path.join(ROOT, 'eventSheets', 'Game.json'), 'utf8'));

class Inst {
  constructor(type, layer, x, y) {
    this.type = type; this.layer = layer; this.x = x; this.y = y;
    this.width = 1; this.height = 1; this.angle = 0; this.opacity = 1;
    this.isVisible = true; this.colorRgb = [1, 1, 1]; this.text = '';
    this.fontFace = 'Arial'; this.sizePt = 10; this.fontColor = [1, 1, 1];
    this.horizontalAlign = 'left'; this.verticalAlign = 'top';
    this.animationFrame = 0; this.isMirrored = false; this.destroyed = false;
  }
  setOrigin() {} setSize(w, h) { this.width = w; this.height = h; }
  setAnimation() {} stopAnimation() {} moveToBottom() {}
  destroy() { this.destroyed = true; const arr = objects[this.type].list; const i = arr.indexOf(this); if (i >= 0) arr.splice(i, 1); }
}
class ObjClass {
  constructor(name) { this.name = name; this.list = []; }
  createInstance(layer, x, y) { const i = new Inst(this.name, layer, x, y); this.list.push(i); return i; }
  getAllInstances() { return this.list; }
  getFirstInstance() { return this.list[0] || null; }
}
const objects = new Proxy({}, { get(t, k) { if (typeof k !== 'string') return undefined; if (!t[k]) t[k] = new ObjClass(k); return t[k]; } });
function clearObjects() { for (const k of Object.keys(objects)) objects[k].list = []; }

const listeners = {}, input = {};
const downKeys = new Set(), pressedKeys = new Set();
let pendingClick = null, layoutStarted = false, frameNo = 0, lastWent = [];
const G = {
  Bank: 0, UpHp: 0, UpSpd: 0, UpDmg: 0, UpBigJump: 0, DiaryPart: 0, NextLevel: 1, LevelDone: 0, BossDone: 0,
  HasSave: 0, Paused: 0, InGame: 0, Dead: 0, SettingsFrom: 'menu', SettingsOpen: 0, Rebinding: '', EscLatch: 0,
  DiaryTitle: '', DiaryText: '', DiaryPage: '', DeathCause: '', DeathStats: '',
  LabelLeft: 'A', LabelRight: 'D', LabelJump: 'ПРОБЕЛ', LabelAttack: 'J', LabelSize: 'SHIFT', LabelInteract: 'E',
  BrightnessPct: 100, VolumePct: 35
};
const store = {};
const localStorage = {
  getItem: k => (k in store ? store[k] : null),
  setItem: (k, v) => { store[k] = String(v); },
  removeItem: k => { delete store[k]; }
};
const runtime = {
  dt: 1 / 60, objects, globalVars: G,
  layout: null,
  get mouse() { return { x: 0, y: 0 }; },
  goToLayout(name) { lastWent.push(name); loadLayout(name); },
  restartLayout() { loadLayout(runtime.layout.name); },
  addEventListener(ev, cb) { (listeners[ev] ||= []).push(cb); }
};
const ctx = {
  runtime, console, Math, JSON, Number, String, Array, Object, Set, Map, Date,
  performance: { now: () => Date.now() },
  addEventListener(ev, cb) { (input[ev] ||= []).push(cb); },
  removeEventListener() {},
  runOnStartup(fn) { ctx.__startup = fn; },
  localStorage
};
ctx.globalThis = ctx;
vm.createContext(ctx);

function loadLayout(name) {
  const def = layoutDefs[name];
  if (!def) throw new Error('unknown layout ' + name);
  clearObjects();
  const lay = {
    name, width: def.width, height: def.height, scrollX: 0, scrollY: 0, scale: 1,
    setSize(w, h) { this.width = w; this.height = h; },
    scrollTo(x, y) { this.scrollX = x; this.scrollY = y; }
  };
  runtime.layout = lay;
  for (const l of def.layers) {
    for (const src of l.instances) {
      const inst = new Inst(src.type, l.name, src.world ? src.world.x : 0, src.world ? src.world.y : 0);
      if (src.world) { inst.width = src.world.width; inst.height = src.world.height; inst.angle = src.world.angle || 0; }
      if (src.properties) {
        inst.text = src.properties.text ?? '';
        inst.isVisible = src.properties['initially-visible'] !== false;
        inst.fontFace = src.properties.font || 'Arial'; inst.sizePt = src.properties.size || 10;
        inst.fontColor = src.properties.color || [1, 1, 1, 1];
        inst.horizontalAlign = src.properties['horizontal-alignment'] || 'left';
        inst.verticalAlign = src.properties['vertical-alignment'] || 'top';
      }
      objects[src.type].list.push(inst);
    }
  }
  layoutStarted = true;
}

function evalExpr(expr) {
  const names = Object.keys(G);
  let js = String(expr);
  // C3: '=' is equality in expressions, '&' is string concatenation.
  js = js.replace(/(?<![<>!=])=(?!=)/g, '==').replace(/&/g, '+');
  try {
    const fn = new Function('LayoutName', ...names, 'return (' + js + ');');
    return fn(runtime.layout.name, ...names.map(n => G[n]));
  } catch (e) {
    throw new Error('Expression failed: ' + expr + ' -> ' + js + ' (' + e.message + ')');
  }
}

function compare(a, op, b) {
  if (op === 0) return a == b; // loose equality (C3 converts text/numeric automatically)
  if (op === 1) return a != b;
  // C3 comparisons are numeric for numeric operands; strings compare lexically only for =/!=.
  const na = Number(a), nb = Number(b);
  if (op === 2) return na < nb; if (op === 3) return na <= nb; if (op === 4) return na > nb; if (op === 5) return na >= nb;
  throw new Error('bad comparison ' + op);
}
function condTrue(c) {
  let r;
  switch (c.id) {
    case 'every-tick': r = true; break;
    case 'on-start-of-layout': r = layoutStarted; break;
    case 'compare-two-values': r = compare(evalExpr(c.parameters['first-value']), c.parameters.comparison, evalExpr(c.parameters['second-value'])); break;
    case 'compare-eventvar': r = compare(G[c.parameters.variable], c.parameters.comparison, evalExpr(c.parameters.value)); break;
    case 'on-object-clicked': r = pendingClick === c.parameters['object-clicked'] && (c.parameters['mouse-button'] === 'left') && (c.parameters['click-type'] === 'clicked'); break;
    case 'on-key-pressed': r = pressedKeys.has(c.parameters.key); break;
    case 'key-is-down': r = downKeys.has(c.parameters.key); break;
    default: throw new Error('Unsupported condition: ' + c.id + ' / ' + c.objectClass);
  }
  return c.isInverted ? !r : r;
}
function instsOf(name) { return objects[name].list; }
function execAction(a) {
  if (a.type === 'script') {
    vm.runInContext(a.script.join('\n'), ctx, { filename: 'event-sheet-script.js' });
    return;
  }
  switch (a.id) {
    case 'set-eventvar-value': G[a.parameters.variable] = evalExpr(a.parameters.value); break;
    case 'set-text': { const v = String(evalExpr(a.parameters.text)); for (const i of instsOf(a.objectClass).slice()) i.text = v; break; }
    case 'set-visible': {
      const v = ['visible', '1', 'true'].includes(String(a.parameters.visibility));
      for (const i of instsOf(a.objectClass).slice()) i.isVisible = v;
      break;
    }
    case 'set-opacity': {
      const v = Number(evalExpr(a.parameters.opacity));
      for (const i of instsOf(a.objectClass).slice()) i.opacity = v; // events use 0..100
      break;
    }
    case 'go-to-layout': runtime.goToLayout(a.parameters.layout); break;
    case 'restart-layout': runtime.restartLayout(); break;
    default: throw new Error('Unsupported action: ' + a.id + ' / ' + a.objectClass);
  }
}
function runBlock(b) {
  for (const c of b.conditions) if (!condTrue(c)) return;
  for (const a of b.actions) execAction(a);
  for (const ch of b.children || []) runNode(ch);
}
function runNode(e) {
  if (!e || e.eventType === 'variable' || e.eventType === 'comment') return;
  if (e.eventType === 'group') { if (!e.disabled) for (const c of e.children) runNode(c); return; }
  if (e.eventType === 'block') { runBlock(e); return; }
  throw new Error('Unknown eventType ' + e.eventType);
}
const jsTick = () => { for (const cb of listeners.tick || []) cb(); };
function frame(n = 1) {
  for (let k = 0; k < n; k++) {
    frameNo++;
    jsTick();
    for (const e of eventSheet.events) runNode(e);
    pressedKeys.clear(); pendingClick = null; layoutStarted = false;
  }
}
function jsInput(type, code) { for (const cb of input[type] || []) cb({ code, button: 0, target: { tagName: 'CANVAS' }, preventDefault() {}, stopPropagation() {}, repeat: false }); }
function keyNum(code) { return code === 'Escape' ? 27 : code === 'Enter' ? 13 : code === 'Space' ? 32 : code === 'ArrowUp' ? 38 : code === 'ArrowDown' ? 40 : code === 'ArrowLeft' ? 37 : code === 'ArrowRight' ? 39 : (code.startsWith('Key') ? code.charCodeAt(3) : code.startsWith('Digit') ? 48 + Number(code.slice(5)) : 0); }
function press(code) { downKeys.add(keyNum(code)); pressedKeys.add(keyNum(code)); jsInput('keydown', code); }
function release(code) { downKeys.delete(keyNum(code)); jsInput('keyup', code); }
function tap(code) { press(code); frame(); release(code); }
function clickObject(type) {
  const vis = instsOf(type).some(i => i.isVisible);
  if (!vis) throw new Error('No visible instance to click: ' + type + ' on ' + runtime.layout.name);
  pendingClick = type;
}
function click(type) { clickObject(type); frame(); }
function text(type) { return instsOf(type).map(i => i.text).join('\n'); }
function visible(type) { return instsOf(type).some(i => i.isVisible); }
function visibleCount(type) { return instsOf(type).filter(i => i.isVisible).length; }

// boot
loadLayout('Menu');
vm.runInContext(code, ctx, { filename: 'main.js' });
await ctx.__startup(runtime);
for (const cb of listeners.beforeprojectstart || []) cb();
frame(2);
let failures = 0;
function check(cond, label, extra = '') { if (cond) console.log('ok:', label); else { failures++; console.error('FAIL:', label, extra); } }

// ===== Menu =====
check(runtime.layout.name === 'Menu', 'boot layout is Menu');
check(text('Menu_Continue').includes('НЕТ СОХРАНЕНИЯ'), 'no-save label is rendered by events', text('Menu_Continue'));
check(text('Menu_Hint').includes('A / D') && text('Menu_Hint').includes('ПРОБЕЛ'), 'menu foot built from binding globals', text('Menu_Hint'));
check(text('Menu_Title').includes('NOCTURNE'), 'menu title exists');
check(text('Menu_Sub') === 'последний клоун ночного цирка' && !/v3/i.test(text('Menu_Sub')), 'entry-page tagline has no v3 label', text('Menu_Sub'));
check(!instsOf('UI_Text').some(i => /N[º°o]?\s*02/i.test(i.text)), 'entry-page Nº 02 badge is removed', instsOf('UI_Text').map(i => i.text).join(' | '));
check(!text('Menu_Hint').includes('ЛКМ') && text('Menu_Hint').includes('J — АТАКА'), 'entry-page footer says only J — АТАКА (no ЛКМ)', text('Menu_Hint'));
check(G.InGame === 0, 'InGame=0 on menu');

// Settings from menu
click('Menu_Settings'); frame(1);
check(runtime.layout.name === 'Settings' && G.SettingsOpen === 1 && G.SettingsFrom === 'menu', 'Menu -> Settings');
check(text('Brightness_Label') === 'ЯРКОСТЬ: 100%' && text('Volume_Label') === 'ГРОМКОСТЬ: 35%', 'settings shows brightness/volume values', text('Brightness_Label') + ' | ' + text('Volume_Label'));
check(instsOf('Brightness_Dim')[0].opacity === 0 && instsOf('Brightness_Boost')[0].opacity === 0, 'default brightness adds no overlays');
click('Brightness_Down');
frame(1);
check(G.BrightnessPct === 95 && text('Brightness_Label') === 'ЯРКОСТЬ: 95%' && instsOf('Brightness_Dim')[0].opacity === 5.5 && instsOf('Brightness_Boost')[0].opacity === 0, 'brightness -5 darkens scene overlay by 5.5%', `${G.BrightnessPct} / ${instsOf('Brightness_Dim')[0].opacity}`);
click('Brightness_Up');
frame(1);
check(G.BrightnessPct === 100 && instsOf('Brightness_Dim')[0].opacity === 0, 'brightness back to 100 removes dark overlay');
for (let i = 0; i < 7; i++) click('Brightness_Up');
frame(1);
check(G.BrightnessPct === 125 && text('Brightness_Label') === 'ЯРКОСТЬ: 125%' && instsOf('Brightness_Boost')[0].opacity === 16.25, 'brightness caps at 125% with warm boost overlay', `${G.BrightnessPct} / ${instsOf('Brightness_Boost')[0].opacity}`);
for (let i = 0; i < 6; i++) click('Brightness_Down');
check(G.BrightnessPct === 95, 'brightness decreases from 125 to 95');
click('Brightness_Up'); click('Brightness_Down'); click('Brightness_Up');
check(G.BrightnessPct === 100, 'brightness restored to 100 for remaining checks');
click('Volume_Up');
frame(1);
check(G.VolumePct === 40 && text('Volume_Label') === 'ГРОМКОСТЬ: 40%', 'volume +5 works');
click('Volume_Down');
for (let i = 0; i < 9; i++) click('Volume_Down');
check(G.VolumePct === 0 && text('Volume_Label') === 'ГРОМКОСТЬ: 0%', 'volume clamps at 0');
for (let i = 0; i < 25; i++) click('Volume_Up');
check(G.VolumePct === 100 && text('Volume_Label') === 'ГРОМКОСТЬ: 100%', 'volume clamps at 100');
for (let i = 0; i < 13; i++) click('Volume_Down');
check(G.VolumePct === 35, 'volume restored to original default 35');
check(text('Bind_Left') === 'ВЛЕВО: A', 'bind label rendered', text('Bind_Left'));
click('Bind_Left');
check(G.Rebinding === 'left', 'clicking Bind_Left waits for a key');
press('KeyQ'); frame(1); release('KeyQ');
check(G.Rebinding === '' && G.LabelLeft === 'Q' && G.BindLeft === undefined, 'Q captured by JS bridge and displayed through globals');
check(text('Bind_Left') === 'ВЛЕВО: Q', 'event tick shows rebound key', text('Bind_Left'));
check(JSON.parse(store['nocturne-bindings']).left === 'KeyQ', 'rebind saved to localStorage');
click('Bind_Right');
check(G.Rebinding === 'right', 'Bind_Right is waiting for a key');
press('Escape'); frame(1); release('Escape'); frame(1);
check(runtime.layout.name === 'Settings' && G.Rebinding === '' && G.SettingsOpen === 1 && G.LabelRight === 'D', 'Esc cancels rebind first without leaving Settings');
click('Settings_Reset'); frame(1);
check(G.LabelLeft === 'A' && text('Bind_Left') === 'ВЛЕВО: A', 'reset bindings works');
tap('Escape'); frame(1);
check(runtime.layout.name === 'Menu' && G.SettingsOpen === 0, 'Esc leaves menu Settings');

// New game -> Diary 0 -> Level 1
click('Menu_New'); frame(1);
check(runtime.layout.name === 'Diary' && G.Bank === 0 && G.UpHp === 0 && G.DiaryPart === 0, 'New game goes to Diary with clean globals');
check(text('Diary_Title') === 'Запись первая', 'diary title 1', text('Diary_Title'));
check(text('Diary_Page') === 'СТРАНИЦА 1 / 4 · УРОВЕНЬ 1 / 3', 'diary page 1', text('Diary_Page'));
check(text('Diary_Text').length === 579 && text('Diary_Text').includes('Двенадцатое марта'), 'diary body 1 is full text', String(text('Diary_Text').length));
click('Diary_Next'); frame(2);
check(runtime.layout.name === 'Level 1' && G.InGame === 1 && runtime.layout.scale === 1 && G.Dead === 0, 'Diary -> Level 1, JS initialized');
check(instsOf('Clown').length === 1 && instsOf('Enemy').length === 1 && instsOf('Shooter').length === 2, 'JS spawned Level 1 actors: exactly 3 fighters');
check(instsOf('Gear').length === 4 && instsOf('HUD_Hint').some(i => /СОБРАНО 0 \/ 3/.test(i.text)), 'Level 1 gears/HUD present');
check(!instsOf('HUD_Hint').some(i => i.text.includes('ЛКМ')) && instsOf('HUD_Hint').some(i => i.text.includes('J — БРОСОК НОСА')), 'HUD control hint mentions only J for nose attack (no ЛКМ)', instsOf('HUD_Hint').map(i => i.text).filter(t => /НОС|ЛКМ|СТРЕЛ/.test(t)).join('|'));
check(!visible('Pause_Resume') && !visible('Death_Retry') && !visible('Bind_Left'), 'overlays start hidden');

// Latest requested Level 1 redesign: big boxes and carousel are gone; four
// platforms form three tiers (ground -> y222 -> y112), with 2 jump pads.
// The rightmost/end tower x2050 and its pad x2080 were removed.
const lv1 = ctx.__test.st;
check(lv1.obstacles.length === 4 && lv1.obstacles.every(o => o.type !== 'bigCrates') && instsOf('Carousel').length === 0 && instsOf('Crates').length === 1 && instsOf('Cage').length === 3, 'Level 1 big boxes & carousel fully removed (4 original obstacles remain)', `obst=${JSON.stringify(lv1.obstacles)} crates=${instsOf('Crates').length}`);
check(lv1.platforms.length === 4 && lv1.platforms.filter(p => p.top === 222).length === 2 && lv1.platforms.filter(p => p.top === 112).length === 2 && lv1.platforms.every(p => p.top !== undefined) && JSON.stringify(lv1.platforms.map(p => [p.x, p.w, p.top])) === JSON.stringify([[740, 220, 222], [820, 180, 112], [1360, 200, 222], [1500, 180, 112]]) && JSON.stringify(lv1.trampolines.map(t => t.x)) === JSON.stringify([640, 1300]) && instsOf('Trampoline').length === 2, 'Level 1 end tower removed: only 4 platforms / 2 towers / 2 jump pads remain (three tiers preserved)', JSON.stringify(lv1.platforms));
check(lv1.platforms.every(p => p.x < 1900) && !lv1.trampolines.some(t => t.x === 2080) && instsOf('Trampoline').every(t => t.x !== 2080), 'Level 1 finish corridor x1900..2160 is clear: no platforms and no trampoline at the very end', JSON.stringify(lv1.platforms.map(p => p.x)));
check(lv1.platforms[0].x === 740 && lv1.platforms[0].w === 220 && lv1.platforms[1].x === 820 && lv1.platforms[1].w === 180, 'Level 1 towers form jumpable low→high stairways', JSON.stringify(lv1.platforms.map(p => [p.x, p.w, p.top])));
check(lv1.enemies.length === 3 && lv1.enemies.filter(e => e.spawnX === 600 && e.groundY === 390 && e.type === 'spark').length === 1 && lv1.enemies.filter(e => e.spawnX === 740 && e.groundY === 222 && e.type === 'wrench').length === 1 && lv1.enemies.filter(e => e.spawnX === 1500 && e.groundY === 112 && e.type === 'spark').length === 1, 'Level 1: exactly one fighter per tier — spark on ground, wrench on lower floor, spark on upper floor', JSON.stringify(lv1.enemies.map(e => ({ x: e.spawnX, y: e.groundY, type: e.type }))));
{
  const trampX = lv1.trampolines.map(t => t.x);
  const badGear = lv1.gears.filter(g => g.active && trampX.some(tx => Math.abs(g.x - tx) < 34));
  check(lv1.gears.length === 4 && badGear.length === 0 && lv1.gears[2].x === 1360 && lv1.gears[2].y === 194 && Math.abs(lv1.gears[2].x - 1300) === 60, 'no initial gear lies on a jump pad; moved gear now on lower platform x1360 y194', JSON.stringify(lv1.gears.map(g => [g.x, g.y, g.active])));
}
check(!lv1.jumpBtnBg && !lv1.jumpBtnText && !lv1.jumpBtnBorder && !instsOf('HUD_Hint').some(i => i.text.includes('▲') || i.text.includes('ПРЫЖОК  ')), 'on-screen ПРЫЖОК button and its caption are completely removed from HUD');
check(!(input.pointerdown || []).length && !(input.mousedown || []).length, 'no mouse/touch handler remains: LMB neither shoots nor has a jump button');
const pyBeforeSpace = lv1.player.y;
press('Space'); frame(1); release('Space');
check(lv1.player.y < pyBeforeSpace - 1 && lv1.player.vy < -500 && lv1.noses.length === 0, 'keyboard Space still makes the clown jump after removing the HUD button', `y ${pyBeforeSpace}->${lv1.player.y} vy=${lv1.player.vy} noses=${lv1.noses.length}`);
// Let him land and finish the previous nose test cooldown before later checks.
for (let i = 0; i < 70; i++) frame(1);

// Optional additive heart pickup (restores 1 HP only when hurt).
const heart0 = lv1.hearts[0];
check(lv1.hearts.length === 1 && heart0.active && !!heart0.inst && heart0.x === 820 && heart0.y === 78, 'optional heart pickup sits on the new top floor (x820,y78)', JSON.stringify(heart0 && {x:heart0.x,y:heart0.y}));
ctx.__test.st.player.hp = 1; ctx.__test.st.player.invuln = 0;
ctx.__test.st.player.x = heart0.x; ctx.__test.st.player.y = heart0.y - ctx.__test.st.player.h * 0.5;
frame(1);
check(ctx.__test.st.player.hp === 2 && !heart0.active && ctx.__test.st.player.heartsTaken.includes(0) && heart0.inst === null, 'heart pickup restores exactly 1 HP and disappears', `hp=${ctx.__test.st.player.hp} active=${heart0.active}`);
ctx.__test.st.player.hp = ctx.__test.st.player.maxHp; ctx.__test.st.player.invuln = 0; ctx.__test.st.player.x = 90; ctx.__test.st.player.y = 348; ctx.__test.st.player.vy = 0; ctx.__test.st.player.onGround = true;
ctx.__test.st.score = 0; ctx.__test.st.combo = 0; ctx.__test.st.comboTimer = 0; frame(1);

// Optional score/combo layer: two hits multiply the second by 1.1; damage resets the streak.
ctx.__test.scoreHit(100); const sAfter1 = ctx.__test.st.score;
ctx.__test.scoreHit(100); const sAfter2 = ctx.__test.st.score; const combo2 = ctx.__test.st.combo;
frame(1);
check(sAfter1 === 100 && sAfter2 === 210 && combo2 === 2, 'score/combo: 100 + (100 * 1.1) = 210 at combo 2', `${sAfter1}/${sAfter2} combo${combo2}`);
check(instsOf('HUD_Hint').some(i => i.text === 'СЧЁТ 000210  ×2'), 'HUD shows score and current combo', instsOf('HUD_Hint').map(i => i.text).filter(t => /СЧЁТ/.test(t)).join('|'));
ctx.__test.st.score = 0; ctx.__test.st.combo = 0; ctx.__test.st.comboTimer = 0; frame(1);

// Клёпа turns his whole body toward the shot: facing/shooting left mirrors
// the Clown sprite (negative Construct width); facing right restores it.
lv1.player.dir = -1;
press('KeyJ'); frame(1); release('KeyJ');
const leftShot = lv1.noses[lv1.noses.length - 1];
check(!!leftShot && leftShot.vx === -430 && lv1.clown.width < 0 && lv1.clown.height > 0, 'Clown faces and shoots left as a mirrored body (nose vx -430, negative sprite width)', `dir=${lv1.player.dir} vx=${leftShot?.vx} width=${lv1.clown.width}`);
for (let i = 0; i < 55; i++) frame(1);
lv1.player.dir = 1; frame(1);
check(lv1.clown.width > 0, 'Clown sprite restores right-facing positive width when aiming right', String(lv1.clown.width));

// Reported bug 1 regression: emulate Construct's async RestartLayout wiping
// instances while the JS state object still says "Level 1" (same wrapper).
const stateBeforeWipe = ctx.__test.st;
for (const n of ['Clown', 'Background', 'Ground', 'Cage', 'Crates', 'Gear', 'Enemy', 'Shooter', 'Nose', 'Spark', 'Rail', 'HUD_Hint', 'Trampoline']) objects[n].list.length = 0;
frame(1);
check(ctx.__test.st !== stateBeforeWipe && instsOf('Clown').length === 1 && instsOf('Background').length === 1 && instsOf('Cage').length === 3 && instsOf('Crates').length === 1 && instsOf('Trampoline').length === 2 && instsOf('HUD_Hint').some(i => /СОБРАНО 0 \/ 3/.test(i.text)), 'stale wiped layout is rebuilt on next tick (Retry black-screen fix)', `clown=${instsOf('Clown').length} crates=${instsOf('Crates').length}`);

// Camera regression (reported bug 1): Construct's layout.scrollTo takes the
// viewport CENTRE.  The old call passed camera, so the view stayed stuck until
// camera>480 and the background slid right exposing black.  Verify the call
// target, the viewport left edge, and background coverage at a nonzero camera.
check(Math.abs(runtime.layout.scrollX - 480) < 0.001 && Math.abs(runtime.layout.scrollY - 270) < 0.001, 'camera at level start uses viewport-centre (480,270)');
ctx.__test.st.player.x = 900; frame(1);
const camProbe = ctx.__test.st.camera;
const bgProbe = instsOf('Background')[0];
const viewLeft = runtime.layout.scrollX - 480;
const bgScreenLeft = bgProbe.x - viewLeft;
check(camProbe > 500 && Math.abs(runtime.layout.scrollX - (camProbe + 480)) < 0.001, 'camera scroll target = camera + half viewport', `camera=${camProbe} scrollX=${runtime.layout.scrollX}`);
check(Math.abs(viewLeft - camProbe) < 0.12 && bgScreenLeft <= 0.01 && bgScreenLeft + bgProbe.width >= 960, 'background stays glued to viewport and covers full width when running', `cam=${camProbe} viewLeft=${viewLeft} bgScreenLeft=${bgScreenLeft} bgW=${bgProbe.width}`);
ctx.__test.st.player.x = 90; frame(1);

// Reported bug 2: J must fire a real visible projectile through the same
// keyboard path a player uses.
press('KeyJ'); frame(1); release('KeyJ');
check(ctx.__test.st.noses.length === 1 && ctx.__test.st.noses[0].inst.isVisible && ctx.__test.st.noses[0].inst.width >= 14, 'J fires a visible nose projectile (keyboard -> JS attack)', `noses=${ctx.__test.st.noses.length} w=${ctx.__test.st.noses[0]?.inst.width}`);
check(ctx.__test.st.noses[0].damage === 1 && ctx.__test.st.noses[0].vx === 430, 'small-form nose stats: speed 430, damage 1+UpDmg');

// movement / pickup integration through real keyboard listeners
const sx = ctx.__test.st.player.x;
press('KeyD'); frame(55); release('KeyD'); frame(1);
check(ctx.__test.st.player.x > sx + 170, 'D moves player through JS layer', String(ctx.__test.st.player.x));
press('KeyE'); frame(1); release('KeyE'); frame(1);
check(G.Bank === 1 && instsOf('HUD_Hint').some(i => /СОБРАНО 1 \/ 3/.test(i.text)), 'E picks up gear and updates Bank/HUD', 'Bank=' + G.Bank);

// Pause with Esc, freeze, resume
press('Escape'); frame(1); release('Escape'); frame(1);
check(G.Paused === 1 && visible('Pause_Resume') && visible('Pause_Panel') && visible('Pause_Text'), 'Esc opens pause overlay via events', `Paused=${G.Paused}`);
const fx = ctx.__test.st.player.x;
press('KeyD'); frame(20); release('KeyD'); frame(1);
check(Math.abs(ctx.__test.st.player.x - fx) < 0.001, 'paused JS does not update player');
check(G.Paused === 1, 'Esc release latch does not unpause');
press('Escape'); frame(1); release('Escape'); frame(1);
check(G.Paused === 0 && !visible('Pause_Resume'), 'second Esc resumes');

// Pause -> inline settings -> bind -> back -> pause overlay is intact
press('Escape'); frame(1); release('Escape'); frame(1);
click('Pause_Settings'); frame(1);
check(runtime.layout.name === 'Level 1' && G.SettingsOpen === 1 && G.SettingsFrom === 'pause' && G.Paused === 1, 'pause settings open inline without leaving level');
check(visible('Bind_Left') && visible('Settings_Panel') && visible('Brightness_Down') && visible('Volume_Up') && !visible('Pause_Resume'), 'inline settings shown (including brightness/volume), pause hidden');
check(text('Brightness_Label') === 'ЯРКОСТЬ: 100%' && text('Volume_Label') === 'ГРОМКОСТЬ: 35%', 'inline settings labels rendered', text('Brightness_Label') + ' | ' + text('Volume_Label'));
click('Brightness_Down'); frame(1);
check(G.BrightnessPct === 95 && instsOf('Brightness_Dim').some(i => i.opacity === 5.5), 'brightness overlay works inline while game is paused', String(instsOf('Brightness_Dim')[0]?.opacity));
click('Brightness_Up'); frame(1);
check(G.BrightnessPct === 100, 'inline brightness restored');
click('Bind_Jump');
press('KeyK'); frame(1); release('KeyK');
check(G.LabelJump === 'K' && text('Bind_Jump') === 'ПРЫЖОК: K', 'inline rebind of jump works', text('Bind_Jump'));
click('Bind_Attack');
press('Escape'); frame(1); release('Escape'); frame(1);
check(G.Rebinding === '' && G.SettingsOpen === 1 && G.Paused === 1 && runtime.layout.name === 'Level 1', 'Esc during inline rebind only cancels rebind');
press('Escape'); frame(1); release('Escape'); frame(1);
check(G.SettingsOpen === 0 && G.Paused === 1 && visible('Pause_Resume'), 'next Esc closes inline Settings back to pause');
click('Pause_Settings'); frame(1);
check(G.SettingsOpen === 1 && visible('Bind_Left'), 'inline settings reopened');
click('Settings_Back'); frame(1);
check(G.SettingsOpen === 0 && G.Paused === 1 && visible('Pause_Resume') && !visible('Bind_Left'), 'Back returns to pause overlay');
click('Pause_Settings'); frame(1);
click('Bind_Left');
click('Settings_Back'); frame(1);
check(G.Rebinding === '' && G.SettingsOpen === 0 && visible('Pause_Resume'), 'Back while waiting for a key cancels rebinding');
click('Pause_Resume'); frame(1);
check(G.Paused === 0 && !visible('Pause_Resume'), 'Resume button resumes');

// Death overlay -> retry rollback
ctx.__test.hurtPlayer('ТЕСТОВЫЙ УДАР'); // player has 3 hearts, not dead: use direct hp to force death next
ctx.__test.st.player.hp = 1; ctx.__test.st.player.invuln = 0; ctx.__test.hurtPlayer('ТЕСТОВЫЙ УДАР'); frame(2);
check(G.Dead === 1 && visible('Death_Retry') && visible('Death_Panel') && visible('Death_Text'), 'death overlay shown by events', `Dead=${G.Dead}`);
check(text('Death_Cause') === 'ТЕСТОВЫЙ УДАР' && text('Death_Stats').includes('СМЕРТЕЙ 1'), 'death texts set from JS globals', text('Death_Cause') + ' | ' + text('Death_Stats'));
check(!instsOf('HUD_Hint').some(i => i.isVisible), 'HUD hidden on death');
click('Death_Retry'); frame(2);
check(runtime.layout.name === 'Level 1' && G.Dead === 0 && G.InGame === 1, 'Retry restarts level');
check(G.Bank === 0 && ctx.__test.st.player.hp === 3 && ctx.__test.st.player.x === 90, 'Retry rolls back Bank/level progress', `Bank=${G.Bank} hp=${ctx.__test.st.player.hp} x=${ctx.__test.st.player.x}`);
check(ctx.__test.runDeaths === 1, 'death counter persists across retry');
// death menu
ctx.__test.die('В МЕНЮ'); frame(1);
check(G.Dead === 1 && visible('Death_Menu'), 'died again');
click('Death_Menu'); frame(2);
check(runtime.layout.name === 'Menu' && G.Dead === 0 && G.InGame === 0, 'Death menu button goes to Menu');

// ===== Level completion -> Shop events =====
// Start a fresh run via the UI, skip to Level 1.
click('Menu_New'); frame(1); click('Diary_Next'); frame(2);
// Reported bug 3: reaching the right edge must never let the clown vanish
// into an empty corridor.  Without the required gears he stops fully visible
// at the gate and sees the hint; with 3/3 gears the event sheet moves to Shop.
ctx.__test.st.player.x = 2160; frame(2);
check(runtime.layout.name === 'Level 1' && G.LevelDone === 0 && ctx.__test.st.player.x <= 2160 - ctx.__test.st.player.w / 2 + 0.001, 'world edge clamps clown fully on screen', `layout=${runtime.layout.name} x=${ctx.__test.st.player.x}`);
check(instsOf('HUD_Hint').some(i => /НУЖНО СОБРАТЬ ШЕСТЕРЁНКИ: 0 \/ 3/.test(i.text) && i.isVisible), 'insufficient gears keeps player at gate with visible hint', instsOf('HUD_Hint').map(i => i.text).filter(t => /НУЖНО/.test(t)).join('|'));
ctx.__test.st.player.gears = 3; ctx.__test.st.player.collected = [0, 1, 2]; G.Bank = 8; ctx.__test.st.player.x = 2160;
frame(2);
check(runtime.layout.name === 'Shop' && G.LevelDone === 0 && G.NextLevel === 1, 'level finish -> Shop via event', runtime.layout.name + ' Next=' + G.NextLevel);
check(text('Shop_HP').includes('4 ⚙') && !text('Shop_HP').includes('КУПЛЕНО'), 'shop shows unbought price', text('Shop_HP'));
check(text('Shop_BigJump').includes('ПРЫЖОК БОЛЬШОГО'), 'fourth shop item (big jump) visible', text('Shop_BigJump'));
click('Shop_HP'); frame(1);
check(G.Bank === 4 && G.UpHp === 1 && text('Shop_HP').includes('КУПЛЕНО'), 'buy HP: Bank 8->4, UpHp=1, label bought');
check(G.HasSave === 1 && JSON.parse(store['nocturne-save']).level === 1, 'purchase calls JS saveCarry (next level saved)');
click('Shop_HP'); frame(1);
check(G.Bank === 4, 'cannot buy HP twice');
click('Shop_BigJump'); frame(1);
check(G.Bank === 0 && G.UpBigJump === 1, 'buy big jump for 4');
click('Shop_Speed'); frame(1);
check(G.Bank === 0 && G.UpSpd === 0, 'cannot buy without enough gears');
click('Shop_Next'); frame(1);
check(runtime.layout.name === 'Diary' && G.DiaryPart === 1, 'shop Next -> Diary part 1');
check(text('Diary_Title') === 'Запись вторая. Последняя' && text('Diary_Page') === 'СТРАНИЦА 2 / 4 · УРОВЕНЬ 2 / 3', 'diary 2 content', text('Diary_Title') + ' | ' + text('Diary_Page'));
click('Diary_Next'); frame(2);
check(runtime.layout.name === 'Level 2' && G.InGame === 1, 'Diary 2 -> Level 2');
{
  const lv2 = ctx.__test.st;
  const newMelee = lv2.enemies.filter(e => e.id >= 5);
  check(lv2.obstacles.length === 3 && !lv2.obstacles.some(o => o.x === 1080) && instsOf('Crates').length === 1, 'Level 2 old crates at x=1080 removed', JSON.stringify(lv2.obstacles));
  check(lv2.pits.length === 2 && lv2.pits.some(p => p.x === 1070 && p.w === 120) && lv2.pits.some(p => p.x === 1330 && p.w === 90) && instsOf('Ground').length === 3, 'Level 2 new pit x=1070 w=120 under the x=1150 platform (plus original pit)', JSON.stringify(lv2.pits));
  check(lv2.enemies.length === 7 && lv2.enemies.filter(e => e.type === 'wrench').length === 5 && newMelee.length === 2, 'Level 2 adds exactly 2 melee NPCs (one per floor)', JSON.stringify(newMelee.map(e => ({ id: e.id, x: e.spawnX, gy: e.groundY, type: e.type }))));
  check(newMelee[0].type === 'wrench' && newMelee[0].spawnX === 930 && newMelee[0].groundY === 390 && newMelee[1].type === 'wrench' && newMelee[1].spawnX === 1200 && newMelee[1].groundY === 198 && lv2.enemies[0].groundY === 198, 'new Level 2 melee: ground x=930 and raised upper floor x=1200 top198', JSON.stringify(newMelee.map(e => [e.spawnX, e.groundY])));
  check(lv2.platforms.length === 3 && lv2.platforms.every(p => p.top === 198) && lv2.hearts.length === 1 && lv2.hearts[0].x === 1150 && lv2.hearts[0].y === 164, 'Level 2 platforms raised slightly: top 222→198 (-24px), heart follows to y164', JSON.stringify(lv2.platforms));
  check(lv2.spikes.some(s => s.x === 1430 && s.top === 198) && lv2.gears[0].y === 170 && lv2.gears[3].y === 170, 'Level 2 upper-floor spikes and gears follow raised platform top198', JSON.stringify(lv2.spikes));
  const l2InitialGears = lv2.gears.slice(0, 4), l2PadGear = l2InitialGears.filter(g => lv2.trampolines.some(t => Math.abs(g.x - t.x) < 35));
  check(l2PadGear.length === 0 && l2InitialGears[2].x === 1040 && l2InitialGears[2].y === 362, 'Level 2 initial gear x1000 moved off jump pad x990 to x1040; no initial gear overlaps any pad', JSON.stringify(l2InitialGears.map(g => [g.x, g.y])));
  // Every ground NPC moving toward any abyss stops exactly at its lip (radius14)
  // and never falls in: test both sides of both pits, 60 steps each.
  let pitSafe = true; const pitTrace = [];
  for (const pit of lv2.pits) {
    const leftProbe = { type: 'wrench', groundY: 390, x: pit.x - 25, spawnX: pit.x - 25, moving: false, walk: 0, dir: 1, pdir: 1 };
    const rightProbe = { type: 'wrench', groundY: 390, x: pit.x + pit.w + 25, spawnX: pit.x + pit.w + 25, moving: false, walk: 0, dir: -1, pdir: -1 };
    for (let k = 0; k < 60; k++) { ctx.__test.moveEnemy(leftProbe, 1, 1 / 60); ctx.__test.moveEnemy(rightProbe, -1, 1 / 60); }
    const okL = Math.abs(leftProbe.x - (pit.x - 14)) < 0.001 && !ctx.__test.inPit(leftProbe.x) && leftProbe.moving === false;
    const okR = Math.abs(rightProbe.x - (pit.x + pit.w + 14)) < 0.001 && !ctx.__test.inPit(rightProbe.x) && rightProbe.moving === false;
    if (!okL || !okR) pitSafe = false;
    pitTrace.push({ pit, left: +leftProbe.x.toFixed(3), right: +rightProbe.x.toFixed(3), okL, okR });
  }
  check(pitSafe, 'ground NPCs stop at both edges of every pit and never enter it (chase-move probe)', JSON.stringify(pitTrace));
  // Ranged NPC projectile speed is intentionally reduced from 305 to 220 px/s.
  const ranged = lv2.enemies.find(e => e.id === 2 && e.alive && e.type === 'spark');
  const px0 = lv2.player.x, py0 = lv2.player.y, hp0 = lv2.player.hp, inv0 = lv2.player.invuln;
  for (const f of lv2.fireworks) if (f.inst) f.inst.destroy();
  lv2.fireworks.length = 0;
  lv2.player.x = 1460; lv2.player.y = 348; lv2.player.vy = 0; lv2.player.onGround = true; lv2.player.invuln = 999; ranged.attackCd = 0;
  frame(1);
  const shot = lv2.fireworks[0];
  const shotSpeed = shot ? Math.hypot(shot.vx, shot.vy) : 0;
  check(!!shot && Math.abs(shotSpeed - 220) < 0.01 && shot.life > 2.1 && shot.life <= 2.2 && Math.abs(ranged.attackCd - 1.45) < 0.001, 'ranged NPC bullet speed reduced 305→220 px/s (damage/lifetime/cadence unchanged)', `speed=${shotSpeed.toFixed(3)} v=${shot && [shot.vx.toFixed(1), shot.vy.toFixed(1)]} cd=${ranged.attackCd}`);
  for (const f of lv2.fireworks) if (f.inst) f.inst.destroy();
  lv2.fireworks.length = 0; lv2.player.x = px0; lv2.player.y = py0; lv2.player.vy = 0; lv2.player.onGround = true; lv2.player.invuln = inv0; lv2.player.hp = hp0; frame(1);
}
if (process.env.DEBUG_HYBRID) console.log('DBG Level2 ' + JSON.stringify({gears: ctx.__test.st.gears.map(g => [g.id, g.x, g.y, g.active]), enemies: ctx.__test.st.enemies.map(e => [e.id, e.alive, Math.round(e.x), e.hp, e.type, e.groundY, e.falling]), level: ctx.__test.st.level}));
// Level 2's spawn at x=2050 starts 1px inside the crate's horizontal radius;
// the original game.js immediately deflects that spark onto the spikes and it
// may drop a 5th gear.  The hybrid reproduces this faithfully, so both 4 and 5
// Gear instances are valid here.
check(instsOf('Clown').length === 1 && instsOf('Trampoline').length === 3 && [4, 5].includes(instsOf('Gear').length) && ctx.__test.st.gears.filter(g => g.active).length === instsOf('Gear').length, 'Level 2 actors spawned (trampolines/gears)', `clown=${instsOf('Clown').length} tramp=${instsOf('Trampoline').length} gear=${instsOf('Gear').length} layout=${runtime.layout.name}`);
check(G.UpHp === 1 && ctx.__test.st.player.maxHp === 4, 'shop HP upgrade applied on next level');

// Pause -> Save and exit -> Menu -> Continue restores the mid-level save
const savedX = ctx.__test.st.player.x;
press('Escape'); frame(1); release('Escape'); frame(1);
click('Pause_SaveExit'); frame(2);
check(runtime.layout.name === 'Menu' && G.HasSave === 1 && text('Menu_Continue').includes('ЗАГРУЗИТЬ'), 'Save & exit writes save and returns to Menu', text('Menu_Continue'));
const sv = JSON.parse(store['nocturne-save']);
check(sv.level === 1 && sv.totalGears === 0 && sv.upgrades.hp === 1 && sv.upgrades.bigJump === 1, 'saveGame stores mid-level state/upgrades', JSON.stringify(sv));
click('Menu_Continue'); frame(2);
check(runtime.layout.name === 'Level 2' && G.InGame === 1 && G.Bank === 0 && G.UpHp === 1 && ctx.__test.st.player.maxHp === 4, 'Continue restores level/upgrades through JS');
check(ctx.__test.st.player.x === savedX, 'Continue restores saved player x');

// ===== Boss -> Diary 4 -> Win =====
runtime.goToLayout('Level 3'); frame(2);
check(instsOf('Boss').length === 1 && instsOf('Gear').length === 0, 'Level 3 boss spawned');
ctx.__test.st.player.invuln = 999; ctx.__test.st.player.hp = 999; ctx.__test.st.player.maxHp = 999;
ctx.__test.bossDamage(999, ctx.__test.st.player.x, 300);
frame(160); // > 2.2 s dying animation triggers onBossDefeated via tick
check(runtime.layout.name === 'Diary' && G.DiaryPart === 3, 'boss defeat -> Diary final via events', runtime.layout.name + ' part=' + G.DiaryPart);
check(text('Diary_Title') === 'Запись четвёртая. Аплодисменты' && text('Diary_Page') === 'СТРАНИЦА 4 / 4 · ФИНАЛ', 'diary final content', text('Diary_Title') + ' | ' + text('Diary_Page'));
check(G.HasSave === 0 && !('nocturne-save' in store), 'boss defeat clears save');
click('Diary_Next'); frame(2);
check(runtime.layout.name === 'Win' && instsOf('Win_Title').length === 1 && text('Win_Title') === 'ПАРК' && instsOf('UI_Text').some(t => t.text === 'ПРОСНУЛСЯ'), 'final diary -> Win layout', `${runtime.layout.name} / ${text('Win_Title')}`);
click('Win_Menu'); frame(2);
check(runtime.layout.name === 'Menu' && G.InGame === 0 && G.HasSave === 0, 'Win -> Menu');

console.log(failures ? `\n${failures} FAILURE(S)` : '\nALL HYBRID EVENTSCREEN TESTS PASSED');
if (failures) process.exitCode = 1;
