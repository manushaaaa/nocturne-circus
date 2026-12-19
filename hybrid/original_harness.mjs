// Runs the original standalone game.js headlessly with a tiny DOM/Canvas shim.
// Used only for numerical parity checks of gameplay logic against the hybrid port.
import fs from 'node:fs';
import vm from 'node:vm';

function seeded(seed) { let s = seed >>> 0; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; }

class ClassList {
  constructor() { this.s = new Set(); }
  add(...a) { for (const x of a) this.s.add(x); }
  remove(...a) { for (const x of a) this.s.delete(x); }
  toggle(x, force) { if (force === undefined) { if (this.s.has(x)) this.s.delete(x); else this.s.add(x); } else if (force) this.s.add(x); else this.s.delete(x); }
  contains(x) { return this.s.has(x); }
}
class El {
  constructor(sel = '') {
    this.selector = sel; this.textContent = ''; this.innerHTML = ''; this.style = { width: '', setProperty() {} };
    this.classList = new ClassList(); this.dataset = {}; this.disabled = false; this.title = ''; this.value = '100';
    this.offsetWidth = 0; this._listeners = {}; this.children = [];
  }
  addEventListener(t, fn) { (this._listeners[t] ||= []).push(fn); }
  append(...c) { this.children.push(...c); }
  appendChild(c) { this.children.push(c); }
  querySelectorAll() { return []; }
  closest() { return null; }
}
const gradient = { addColorStop() {} };
function make2d() {
  const c = { fillStyle: '', strokeStyle: '', lineWidth: 1, globalAlpha: 1, font: '', lineCap: 'butt', imageSmoothingEnabled: false };
  for (const m of ['save', 'restore', 'clearRect', 'fillRect', 'translate', 'beginPath', 'arc', 'fill', 'drawImage', 'ellipse', 'stroke', 'moveTo', 'lineTo', 'closePath', 'quadraticCurveTo', 'rotate', 'scale', 'clip'])
    c[m] = () => {};
  c.createLinearGradient = () => gradient; c.createRadialGradient = () => gradient;
  return c;
}
class Canvas extends El {
  constructor() { super('canvas'); this.width = 960; this.height = 540; this.naturalWidth = 0; this.complete = false; this._ctx = make2d(); }
  getContext() { return this._ctx; }
  addEventListener() {}
}
class ImageStub extends Canvas { constructor() { super(); } }

export function runOriginal(seed = 12345) {
  const elems = new Map();
  const canvas = new Canvas();
  const doc = new El('document');
  doc.documentElement = new El('html');
  doc.createElement = tag => tag === 'canvas' ? new Canvas() : new El(tag);
  doc.querySelector = sel => {
    if (sel === '#game') return canvas;
    if (!elems.has(sel)) elems.set(sel, new El(sel));
    return elems.get(sel);
  };
  doc.querySelectorAll = () => [];
  const winListeners = {}, docListeners = {};
  const ctx = {
    console, JSON, Number, String, Array, Object, Set, Map, Date, performance: { now: () => 0 },
    document: doc, Image: ImageStub,
    addEventListener(t, fn, cap) { (winListeners[t] ||= []).push(fn); },
    removeEventListener() {},
    requestAnimationFrame() { return 0; }
  };
  ctx.window = ctx; ctx.globalThis = ctx;
  vm.createContext(ctx);
  ctx.__rand = seeded(seed);
  vm.runInContext('Math.random = __rand;', ctx);
  let src = fs.readFileSync('NocturneCircus-v3/game.js', 'utf8');
  // Parity reference mirrors the one intentional combat tuning from the
  // latest user request: enemy ranged bullets fly at 220 px/s instead of 305.
  // Everything else in the original source is left untouched.
  src = src.replace('speed=305', 'speed=220');
  const end = src.lastIndexOf('})();');
  if (end < 0) throw new Error('IIFE end not found');
  const expose = `;globalThis.__orig={
    get player(){return player}, get enemies(){return enemies}, get gears(){return gears}, get boss(){return boss},
    get level(){return level}, get mode(){return mode}, get totalGears(){return totalGears}, get upgrades(){return upgrades},
    get bindings(){return bindings}, get save(){return save}, get bossShots(){return bossShots}, get fireworks(){return fireworks},
    get noses(){return noses}, get particles(){return particles}, get obstacles(){return obstacles}, get platforms(){return platforms},
    get trampolines(){return trampolines}, get railsArr(){return railsArr}, get spikes(){return spikes}, get pits(){return pits},
    get levelTime(){return levelTime}, get runDeaths(){return runDeaths}, get time(){return time}, get keys(){return keys},
    get jumpQueued(){return jumpQueued}, set jumpQueued(v){jumpQueued=v}, get camera(){return camera}, get levelReq(){return levelReq},
    get wallSide(){return player.wallSide}, get wallTimer(){return player.wallTimer}, get jumpCount(){return player.jumpCount}, get coyote(){return coyote},
    setup, update, draw, attack, interact, setPlayerSize, handleKeyDown, hurtPlayer, die, bossHit, bossDamage, defeat, moveEnemy,
    setBindings(b){bindings={...b}}, setKey(code,down){if(down)keys.add(actionForCode(code)||code);else keys.delete(actionForCode(code)||code)}
  };})();`;
  src = src.slice(0, end) + expose;
  vm.runInContext(src, ctx, { filename: 'game.js' });
  ctx.__orig.__ctx = ctx;
  return ctx.__orig;
}

if (process.argv[1] && process.argv[1].endsWith('original_harness.mjs')) {
  const O = runOriginal();
  O.setup(false, 0);
  console.log('mode', O.mode, 'player', O.player.x, O.player.y, O.player.hp, 'enemies', O.enemies.length, 'gears', O.gears.length);
  O.keys.add('right');
  for (let i = 0; i < 54; i++) O.update(1 / 60);
  console.log('after right 54', O.player.x, O.player.y, 'walk', O.player.walk, 'camera', O.camera);
  O.keys.delete('right');
  O.jumpQueued = true;
  const ys = [];
  for (let i = 0; i < 80; i++) { O.update(1 / 60); if (i < 10) ys.push(+O.player.y.toFixed(2)); }
  console.log('jump ys', ys.join(','), 'landed', O.player.y, 'onGround', O.player.onGround, 'hp', O.player.hp);
  console.log('boss samples', O.bossShots.length, O.enemies.map(e => [Math.round(e.x), e.hp, e.alive]));
}
