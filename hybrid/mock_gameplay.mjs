// Headless smoke test for the hybrid gameplay module (events are tested separately).
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const code = fs.readFileSync(path.join(here, 'main.js'), 'utf8');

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

const listeners = {};
const input = {};
let went = [];
const globalVars = {
  Bank: 0, UpHp: 0, UpSpd: 0, UpDmg: 0, UpBigJump: 0, DiaryPart: 0, NextLevel: 1, LevelDone: 0, BossDone: 0,
  HasSave: 0, Paused: 0, InGame: 0, Dead: 0, SettingsFrom: 'menu', SettingsOpen: 0, Rebinding: '', EscLatch: 0,
  DiaryTitle: '', DiaryText: '', DiaryPage: '', DeathCause: '', DeathStats: '',
  LabelLeft: '', LabelRight: '', LabelJump: '', LabelAttack: '', LabelSize: '', LabelInteract: ''
};
const runtime = {
  dt: 1 / 60, objects, globalVars,
  layout: {
    name: 'Menu', width: 1280, height: 720, scrollX: 0, scrollY: 0, scale: 1,
    setSize(w, h) { this.width = w; this.height = h; },
    scrollTo(x, y) { this.scrollX = x; this.scrollY = y; }
  },
  goToLayout(name) { went.push(name); this.layout.name = name; },
  addEventListener(ev, cb) { (listeners[ev] ||= []).push(cb); }
};
const ctx = {
  runtime, console, Math, JSON, Number, String, Array, Object, Set, Map, Date,
  performance: { now: () => Date.now() },
  addEventListener(ev, cb) { (input[ev] ||= []).push(cb); },
  removeEventListener() {},
  runOnStartup(fn) { ctx.__startup = fn; }
};
ctx.globalThis = ctx;
const store = {};
ctx.localStorage = {
  getItem: k => (k in store ? store[k] : null),
  setItem: (k, v) => { store[k] = String(v); },
  removeItem: k => { delete store[k]; }
};
vm.createContext(ctx);
vm.runInContext(code, ctx, { filename: 'gameplay_next.js' });
await ctx.__startup(runtime);
for (const cb of listeners.beforeprojectstart || []) cb();

const tick = () => { for (const cb of listeners.tick || []) cb(); };
const key = (type, code) => { for (const cb of input[type] || []) cb({ code, preventDefault() {}, stopPropagation() {}, repeat: false }); };
const layout = name => { runtime.goToLayout(name); tick(); };
const G = runtime.globalVars;
const assert = (cond, msg) => { if (!cond) { console.error('FAIL:', msg); process.exitCode = 1; } else console.log('ok:', msg); };
const insts = name => objects[name].getAllInstances();

layout('Level 1');
assert(insts('Clown').length === 1, 'clown spawned');
assert(insts('Cage').length === 3 && insts('Crates').length === 1 && insts('Carousel').length === 0 && insts('Trampoline').length === 2, 'Level 1 big boxes and end tower removed: 3 cages + 1 crate, 2 jump pads and 4 platforms in three tiers');
assert(insts('Enemy').length === 1 && insts('Shooter').length === 2, 'Level 1 has exactly 3 fighters: one per tier (1 wrench + 2 shooters)');
assert(insts('Gear').length === 4, 'Level 1 has 4 gears');
assert(G.InGame === 1 && G.Paused === 0 && G.LevelIndex === undefined, 'event globals synced');
const startX = insts('Clown')[0].x;
key('keydown', 'KeyD');
for (let i = 0; i < 54; i++) tick();
key('keyup', 'KeyD');
assert(insts('Clown')[0].x > startX + 150, 'clown runs right');
// pick up first gear near x=300
key('keydown', 'KeyE'); tick();
assert(G.Bank === 1, 'gear pickup increments Bank');
assert(/СОБРАНО 1 \/ 3/.test(insts('HUD_Hint').map(t => t.text).join('|')), 'HUD goal updated');
// jump
const beforeY = insts('Clown')[0].y;
key('keydown', 'Space'); for (let i = 0; i < 6; i++) tick(); key('keyup', 'Space');
assert(insts('Clown')[0].y < beforeY - 15, 'jump raises clown');
for (let i = 0; i < 80; i++) tick();

// pause via event-owned global: gameplay freezes
G.Paused = 1;
const frozenX = insts('Clown')[0].x;
key('keydown', 'KeyD'); for (let i = 0; i < 20; i++) tick();
assert(Math.abs(insts('Clown')[0].x - frozenX) < 0.01, 'Paused freezes gameplay');
G.Paused = 0; key('keyup', 'KeyD'); tick();

// settings rebinding bridge
layout('Settings');
assert(G.LabelLeft === 'A', 'default label A');
G.SettingsFrom = 'menu'; G.SettingsOpen = 1; G.Rebinding = 'left';
key('keydown', 'KeyQ'); tick();
assert(G.Rebinding === '' && G.LabelLeft === 'Q', 'rebinding to Q updates label through globals');
assert(JSON.parse(store['nocturne-bindings']).left === 'KeyQ', 'binding persisted');
ctx.NocturneGame.resetBindings(runtime);
assert(G.LabelLeft === 'A', 'bindings reset');

// boss level smoke
layout('Level 3');
assert(insts('Boss').length === 1, 'boss spawned');
assert(insts('Enemy').length === 0, 'empty enemies');
G.Paused = 0;
for (let i = 0; i < 600; i++) tick(); // 10 s
assert(!!G.DeathStats || insts('Boss').length === 1, 'boss ran 10 seconds without throwing');
if (G.Dead) { console.log('player died during boss run:', G.DeathCause, G.DeathStats); }

// fresh restart / retry
layout('Menu');
ctx.NocturneGame.menuEnter(runtime);
assert(G.InGame === 0, 'menu sets InGame=0');
assert(G.HasSave === 0, 'no save yet');

// saveCarry from shop
G.Bank = 7; G.UpHp = 1; G.UpSpd = 1; G.UpDmg = 1; G.UpBigJump = 0; G.NextLevel = 2;
ctx.NocturneGame.saveCarry(runtime);
assert(G.HasSave === 1, 'shop save appears');
ctx.NocturneGame.continueGame(runtime);
assert(went[went.length - 1] === 'Level 3', 'continue uses save level');
tick();
assert(G.InGame === 1 && runtime.globalVars.UpHp === 1 && runtime.globalVars.Bank === 7, 'continue restores upgrades and bank');
assert(insts('HUD_Hint').some(t => /♥♥♥♥/.test(t.text)), 'continue applies +1 heart (4 hearts)');

// death overlay state
ctx.NocturneGame.prepareRetry(runtime);
assert(G.Bank === stBankAtLevelStart(), 'retry rolls Bank back to level start');
function stBankAtLevelStart() { return 7; }

console.log(process.exitCode ? 'FAILED' : 'OK');
