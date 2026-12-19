// Headless test for the UI layer (menu -> diary -> level 1) of the native port.
import fs from "node:fs";
import vm from "node:vm";

const code = fs.readFileSync("C:\\C3Test\\native\\main.js", "utf8");

class Inst {
  constructor(type) { this.type = type; this.text = ""; this.isVisible = true; this.width = 1; this.height = 1; this.x = 0; this.y = 0; }
  setOrigin() {} setSize(w, h) { this.width = w; this.height = h; }
  setAnimation() {} stopAnimation() {} moveToBottom() {}
  destroy() { const a = objects[this.type].list; const i = a.indexOf(this); if (i >= 0) a.splice(i, 1); }
}
class ObjClass {
  constructor(n) { this.name = n; this.list = []; }
  createInstance(layer, x, y) { const i = new Inst(this.name); i.x = x; i.y = y; this.list.push(i); return i; }
  getAllInstances() { return this.list; }
  getFirstInstance() { return this.list[0] || null; }
}
const objects = new Proxy({}, { get(t, k) { if (typeof k !== "string") return undefined; if (!t[k]) t[k] = new ObjClass(k); return t[k]; } });

const listeners = {};
const input = {};
let went = null;
const runtime = {
  dt: 1 / 60,
  objects,
  layout: {
    name: "Menu", width: 1280, height: 720, scrollX: 0, scrollY: 0, scale: 1,
    setSize(w, h) { this.width = w; this.height = h; },
    scrollTo(x, y) { this.scrollX = x; this.scrollY = y; }
  },
  goToLayout(name) { went = name; this.layout.name = name; },
  addEventListener(ev, cb) { (listeners[ev] ||= []).push(cb); }
};
const canvas = { getBoundingClientRect: () => ({ left: 0, top: 0, width: 960, height: 540 }) };
const ctx = {
  runtime, console, Math, JSON, Number, String, Array, Object, Set, Map, Date,
  performance: { now: () => Date.now() },
  document: { querySelector: sel => (sel === "canvas" ? canvas : null) },
  addEventListener(ev, cb) { input[ev] = cb; },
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
vm.runInContext(code, ctx, { filename: "main.js" });
await ctx.__startup(runtime);
for (const cb of listeners.beforeprojectstart || []) await cb();

// UI text objects that already exist in the Menu/Diary layouts
for (const n of ["Menu_New", "Menu_Continue", "Menu_Settings", "Menu_Hint", "Diary_Title", "Diary_Text", "Diary_Next",
  "Settings_Title", "Settings_Text", "Settings_Back", "Shop_Title", "Shop_Coins", "Shop_HP", "Shop_Speed", "Shop_Damage", "Shop_Next"]) {
  objects[n].createInstance("UI", 0, 0);
}

const tick = () => { for (const cb of listeners.tick || []) cb(); };
const click = (x, y) => input.click && input.click({ clientX: x, clientY: y });

tick();
console.log("menu: scale=", runtime.layout.scale, "new=", objects.Menu_New.getFirstInstance().text,
  "continue=", objects.Menu_Continue.getFirstInstance().text);

// New game button: layout 460,340 360x46 -> screen 0.75 => 345,255..270x35
click(480, 272);
console.log("after New: went=", went);
tick();
console.log("diary: title=", objects.Diary_Title.getFirstInstance().text,
  "textLen=", objects.Diary_Text.getFirstInstance().text.length);

// Diary Next: 500,580 280x46 -> 375,435..210x35
click(480, 452);
console.log("after Diary Next: went=", went);
tick();
console.log("level: clown=", objects.Clown.getAllInstances().length,
  "obstacles=", objects.Cage.getAllInstances().length + objects.Crates.getAllInstances().length + objects.Carousel.getAllInstances().length,
  "layout=", runtime.layout.width + "x" + runtime.layout.height, "scale=", runtime.layout.scale);

input.keydown({ code: "Escape", preventDefault() {} });
const pause = objects.HUD_Hint.getAllInstances().find(t => t.text === "ПАУЗА");
console.log("pause visible=", !!(pause && pause.isVisible));
input.keydown({ code: "Escape", preventDefault() {} });
console.log("pause hidden=", !(pause && pause.isVisible));

// Menu -> Settings -> rebind left to Q
runtime.goToLayout("Menu");
tick();
click(480, 362);
tick();
console.log("settings head=", objects.Settings_Text.getFirstInstance().text.split("\n")[0]);
click(300, 127);
input.keydown({ code: "KeyQ", preventDefault() {} });
console.log("rebind left=", objects.Settings_Text.getFirstInstance().text.split("\n")[0]);

// Save/Continue: save with upgrades, then Continue from Menu
store["nocturne-native-save"] = JSON.stringify({ target: "Level 3", bank: 7, upgrades: { hp: 1, spd: 1, dmg: 2 } });
runtime.goToLayout("Menu");
tick();
click(480, 317);
tick();
const hearts = objects.HUD_Hint.getAllInstances().filter(t => /^♥+$/.test(t.text)).map(t => t.text);
console.log("continue layout=", runtime.layout.name, "hearts=", hearts.join("/"));
console.log("OK");
