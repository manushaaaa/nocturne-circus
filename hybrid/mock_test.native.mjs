// Headless smoke test for the native Construct port script.
// Mocks the Construct runtime API and simulates input; no browser needed.
import fs from "node:fs";
import vm from "node:vm";

const code = fs.readFileSync("C:\\C3Test\\native\\main.js", "utf8");

class Inst {
  constructor(type, layer, x, y) {
    this.type = type; this.layer = layer; this.x = x; this.y = y;
    this.width = 1; this.height = 1; this.angle = 0; this.opacity = 1;
    this.isVisible = true; this.colorRgb = [1, 1, 1]; this.text = "";
    this.fontFace = "Arial"; this.sizePt = 10; this.fontColor = [1, 1, 1];
    this.horizontalAlign = "left"; this.verticalAlign = "top";
    this.animationFrame = 0; this.behaviors = {}; this.destroyed = false;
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
const objects = new Proxy({}, { get(t, k) { if (typeof k !== "string") return undefined; if (!t[k]) t[k] = new ObjClass(k); return t[k]; } });

const LEVEL_NAME = process.argv[2] || "Level 1";
const listeners = {};
const input = {};
const runtime = {
  dt: 1 / 60,
  objects,
  layout: {
    name: LEVEL_NAME, width: 1280, height: 720, scrollX: 0, scrollY: 0,
    setSize(w, h) { this.width = w; this.height = h; },
    scrollTo(x, y) { this.scrollX = x; this.scrollY = y; }
  },
  addEventListener(ev, cb) { (listeners[ev] ||= []).push(cb); }
};
const ctx = {
  runtime,
  console,
  Math,
  JSON,
  Number,
  String,
  Array,
  Object,
  Set,
  Map,
  Date,
  performance: { now: () => Date.now() },
  addEventListener(ev, cb) { input[ev] = cb; },
  removeEventListener() {},
  runOnStartup(fn) { ctx.__startup = fn; }
};
ctx.globalThis = ctx;
vm.createContext(ctx);
try {
  vm.runInContext(code, ctx, { filename: "main.js" });
} catch (e) {
  console.error("SCRIPT EVAL ERROR:", e);
  process.exit(1);
}

await ctx.__startup(runtime);
for (const cb of listeners.beforeprojectstart || []) await cb();

const tick = () => { for (const cb of listeners.tick || []) cb(); };
const key = (type, code) => input[type] && input[type]({ code, preventDefault() {} });

tick(); // init

const clown = () => objects.Clown.getFirstInstance();
const startX = clown().x;
console.log("init: clown=", !!clown(), "cages=", objects.Cage.getAllInstances().length,
  "crates=", objects.Crates.getAllInstances().length, "carousel=", objects.Carousel.getAllInstances().length,
  "enemies=", objects.Enemy.getAllInstances().length + objects.Shooter.getAllInstances().length,
  "gears=", objects.Gear.getAllInstances().length, "layout=", runtime.layout.width + "x" + runtime.layout.height,
  "rails=", objects.Rail.getAllInstances().length, "tramp=", objects.Trampoline.getAllInstances().length,
  "spikes=", objects.Spike.getAllInstances().length, "boss=", objects.Boss.getAllInstances().length,
  "bossUI=", objects.HUD_Hint.getAllInstances().filter(t => /ХРАНИТЕЛЬ/.test(t.text)).length);

// run right for 1 second
key("keydown", "KeyD");
for (let i = 0; i < 60; i++) tick();
key("keyup", "KeyD");
const movedX = clown().x;
console.log("move right: startX=", Math.round(startX), "->", Math.round(movedX), "camera=", runtime.layout.scrollX);

// jump
const groundY = clown().y;
key("keydown", "Space");
for (let i = 0; i < 8; i++) tick();
key("keyup", "Space");
const jumpY = clown().y;
for (let i = 0; i < 90; i++) tick();
console.log("jump: groundY=", Math.round(groundY), "peakY=", Math.round(jumpY), "landedY=", Math.round(clown().y));

// get to the first gear at x=300 and pick it up
for (let i = 0; i < 120; i++) tick();
key("keydown", "KeyE");
key("keyup", "KeyE");
tick();
console.log("gear after E: gears=", objects.Gear.getAllInstances().length,
  "hud=", objects.HUD_Hint.getAllInstances().map(t => t.text).filter(t => /СОБРАНО/.test(t))[0]);

// let the game run 5 more seconds to exercise enemies/projectiles
for (let i = 0; i < 300; i++) tick();
const hintTexts = objects.HUD_Hint.getAllInstances().map(t => t.text);
console.log("after 5s: clownX=", Math.round(clown().x), "clownY=", Math.round(clown().y),
  "ui=", hintTexts.filter(t => /УРОВЕНЬ|СОБРАНО|ВСЕГО/.test(t)).slice(0, 4),
  "sparks=", objects.Spark.getAllInstances().length);

// extra long run: exercises boss state machine on Level 3 and enemy AI on 1/2
for (let i = 0; i < 1200; i++) tick();
console.log("after long run: clownX=", Math.round(clown().x), "clownY=", Math.round(clown().y),
  "bossHpBar=", objects.Rail.getAllInstances().filter(r => Math.round(r.width) > 0 && r.width <= 400).map(r => Math.round(r.width)).join(","));
console.log("OK");
