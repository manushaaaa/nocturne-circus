// Numerical parity harness: runs the original standalone game.js and the hybrid JS
// gameplay module side by side on the same deterministic inputs.
import fs from 'node:fs';
import vm from 'node:vm';
import { runOriginal } from './original_harness.mjs';

function runHybrid(seed) {
  const srcFile = process.env.HYBRID_SRC || 'C:\\C3Test\\hybrid_test\\scripts\\main.js';
  const packed = fs.readFileSync(srcFile, 'utf8');
  const code = packed + '\n;globalThis.__h = { get st(){return st;}, get prevLayout(){return rt.layout;}, setKey(action,on){ if(!st)return; if(on) st.keys.add(action); else st.keys.delete(action); }, doJump(){ if(st) st.jumpBuffer = JUMP_BUFFER; }, doAttack(){ attack(); }, doInteract(){ interact(); }, doSize(s){ setPlayerSize(s); }, get bindings(){return bindings;} };\n';
  class Inst {
    constructor(type) { this.type = type; this.x = 0; this.y = 0; this.width = 1; this.height = 1; this.text = ''; this.isVisible = true; this.opacity = 1; this.angle = 0; this.animationFrame = 0; }
    setOrigin() {} setSize(w, h) { this.width = w; this.height = h; } setAnimation() {} stopAnimation() {} moveToBottom() {} destroy() {}
  }
  class Cls { constructor(n) { this.n = n; this.list = []; } createInstance(layer, x, y) { const i = new Inst(this.n); i.x = x; i.y = y; i.layer = layer; this.list.push(i); return i; } getAllInstances() { return this.list; } getFirstInstance() { return this.list[0] || null; } }
  const objects = new Proxy({}, { get(t, k) { if (typeof k !== 'string') return undefined; return t[k] || (t[k] = new Cls(k)); } });
  const G = { Bank: 0, UpHp: 0, UpSpd: 0, UpDmg: 0, UpBigJump: 0, DiaryPart: 0, NextLevel: 1, LevelDone: 0, BossDone: 0, HasSave: 0, Paused: 0, InGame: 0, Dead: 0, SettingsFrom: 'menu', SettingsOpen: 0, Rebinding: '', EscLatch: 0, DiaryTitle: '', DiaryText: '', DiaryPage: '', DeathCause: '', DeathStats: '', LabelLeft: 'A', LabelRight: 'D', LabelJump: 'ПРОБЕЛ', LabelAttack: 'J', LabelSize: 'SHIFT', LabelInteract: 'E' };
  const listeners = {}, input = {};
  const runtime = { dt: 1 / 60, objects, globalVars: G, layout: { name: 'Menu', width: 1280, height: 720, scale: 1, setSize(w, h) { this.width = w; this.height = h; }, scrollTo() {} }, goToLayout(n) { this.layout.name = n; }, addEventListener(e, cb) { (listeners[e] ||= []).push(cb); } };
  const store = {};
  const ctx = { runtime, console, addEventListener(e, cb) { (input[e] ||= []).push(cb); }, runOnStartup(fn) { ctx.__startup = fn; }, localStorage: { getItem: k => k in store ? store[k] : null, setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } } };
  ctx.globalThis = ctx;
  vm.createContext(ctx);
  ctx.__rand = (() => { let s = seed >>> 0; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; })();
  vm.runInContext('Math.random = __rand;', ctx);
  vm.runInContext(code, ctx, { filename: 'hybrid-gameplay.js' });
  const tick = () => { for (const cb of listeners.tick || []) cb(); };
  return { ctx, G, objects, runtime, tick, H: ctx.__h, listeners };
}

function hySetup(H, layout) {
  H.G.Bank = 0; H.G.UpHp = 0; H.G.UpSpd = 0; H.G.UpDmg = 0; H.G.UpBigJump = 0; H.G.Paused = 0; H.G.Dead = 0; H.G.InGame = 0;
  // simulate a real layout change through a menu (st is discarded on UI layouts)
  H.runtime.goToLayout('Menu'); H.tick();
  H.runtime.goToLayout(layout); H.tick();
}
function hp(h) { h.tick(); }
const q = (v, n = 4) => Number(v.toFixed(n));
let bad = 0;
function eq(label, a, b, tol = 0.0005) {
  const ok = typeof a === 'number' && typeof b === 'number' ? Math.abs(a - b) <= tol : JSON.stringify(a) === JSON.stringify(b);
  console.log((ok ? 'ok: ' : 'FAIL: ') + label + (ok ? '' : `  original=${JSON.stringify(a)} hybrid=${JSON.stringify(b)}`));
  if (!ok) bad++;
}

(async () => {
  // ===== Scenario 1: running, jumping, wall collision, form switching on Level 1 =====
  const seed = 12345;
  const O = runOriginal(seed); O.setup(false, 0); O.enemies.length = 0;
  const H = runHybrid(seed); await H.ctx.__startup(H.runtime); for (const cb of H.listeners.beforeprojectstart || []) cb();
  hySetup(H, 'Level 1'); H.H.st.enemies.length = 0;
  const h = H.H.st, op = O.player;
  O.keys.add('right'); h.keys.add('right');
  for (let i = 0; i < 54; i++) { O.update(1 / 60); hp(H); }
  O.keys.delete('right'); h.keys.delete('right');
  eq('run54 x', op.x, h.player.x); eq('run54 y', op.y, h.player.y); eq('run54 walk', op.walk, h.player.walk); eq('run54 camera', O.camera, h.camera);
  // single jump
  O.jumpQueued = true; h.jumpBuffer = 0.1;
  for (let i = 0; i < 80; i++) { O.update(1 / 60); hp(H); if (i === 0 || i === 5 || i === 10 || i === 20) { eq('jump frame ' + i + ' y', op.y, h.player.y); eq('jump frame ' + i + ' vy', op.vy, h.player.vy); } }
  eq('jump landed y', op.y, h.player.y); eq('jump landed onGround', op.onGround, h.player.onGround); eq('jump walk changes allowed', op.walk, h.player.walk);

  // run into the first cage (solid collision at x=351 for left edge, small form)
  O.keys.add('right'); h.keys.add('right');
  for (let i = 0; i < 80; i++) { O.update(1 / 60); hp(H); }
  O.keys.delete('right'); h.keys.delete('right');
  eq('cage collision x', op.x, h.player.x); eq('cage collision y', op.y, h.player.y); eq('cage wallSide', O.wallSide, h.player.wallSide); eq('cage wallTimer', O.wallTimer, h.player.wallTimer);
  // double jump mid-air
  O.jumpQueued = true; h.jumpBuffer = 0.1;
  for (let i = 0; i < 10; i++) { O.update(1 / 60); hp(H); }
  O.jumpQueued = true; h.jumpBuffer = 0.1;
  for (let i = 0; i < 70; i++) { O.update(1 / 60); hp(H); if (i === 1 || i === 8 || i === 20) { eq('double jump ' + i + ' y', op.y, h.player.y); eq('double jump ' + i + ' vy', op.vy, h.player.vy); } }
  eq('double jump landed y', op.y, h.player.y); eq('double jump landed onGround', op.onGround, h.player.onGround);

  // size switch to big and back on flat ground
  O.setup(false, 0); O.enemies.length = 0; hySetup(H, 'Level 1'); H.H.st.enemies.length = 0;
  const o2 = O.player, h2 = H.H.st.player;
  O.setPlayerSize('big'); H.H.doSize('big');
  eq('big transform hp', o2.hp, h2.hp); eq('big transform maxHp', o2.maxHp, h2.maxHp); eq('big transform h', o2.h, h2.h); eq('big transform y', o2.y, h2.y);
  O.setPlayerSize('small'); H.H.doSize('small');
  eq('small back hp', o2.hp, h2.hp); eq('small back maxHp', o2.maxHp, h2.maxHp); eq('small back y', o2.y, h2.y);

  // ===== Scenario 2: Level 2 rail, trampoline, spikes, pit =====
  O.setup(false, 1); O.enemies.length = 0; hySetup(H, 'Level 2'); H.H.st.enemies.length = 0;
  O.player.x = 885; H.H.st.player.x = 885;
  O.keys.add('right'); H.H.st.keys.add('right');
  // 30 frames keep the clown on the original rail stretch before the newly
  // requested Level 2 pit at x=1070 (an intentional hybrid-only difference).
  for (let i = 0; i < 30; i++) { O.update(1 / 60); hp(H); }
  O.keys.delete('right'); H.H.st.keys.delete('right');
  eq('rail movement x after 30', O.player.x, H.H.st.player.x); eq('rail movement y', O.player.y, H.H.st.player.y);
  // above check has obstacle interactions? x885 on level2: no obstacle until1080, rails x880..955, platform at1150. fine.
  // trampoline at x=280
  O.setup(false, 1); O.enemies.length = 0; hySetup(H, 'Level 2'); H.H.st.enemies.length = 0;
  O.player.x = 280; H.H.st.player.x = 280;
  O.update(1 / 60); hp(H);
  eq('trampoline launches vy', O.player.vy, H.H.st.player.vy, 0.01); eq('trampoline y', O.player.y, H.H.st.player.y);
  for (let i = 0; i < 50; i++) { O.update(1 / 60); hp(H); if (i === 10 || i === 25) eq('trampoline air ' + i + ' y', O.player.y, H.H.st.player.y); }
  // spikes at x745..805 (ground). place at 740 and walk right
  O.setup(false, 1); O.enemies.length = 0; hySetup(H, 'Level 2'); H.H.st.enemies.length = 0;
  O.player.x = 740; H.H.st.player.x = 740;
  for (let i = 0; i < 25; i++) { O.update(1 / 60); hp(H); }
  eq('spike damage hp', O.player.hp, H.H.st.player.hp); eq('spike bounce vy', O.player.vy, H.H.st.player.vy); eq('spike position x', O.player.x, H.H.st.player.x); eq('spike position y', O.player.y, H.H.st.player.y);
  // pit at 1330..1420: place at 1350, remove any platform interaction
  O.setup(false, 1); O.enemies.length = 0; hySetup(H, 'Level 2'); H.H.st.enemies.length = 0;
  O.player.x = 1350; O.player.y = 348 - 42; O.player.vy = 0; O.player.onGround = true; H.H.st.player.x = 1350; H.H.st.player.y = 348 - 42; H.H.st.player.vy = 0; H.H.st.player.onGround = true;
  for (let i = 0; i < 60; i++) { O.update(1 / 60); hp(H); if (O.mode !== 'game') break; }
  eq('pit death mode', O.mode, H.G.Dead ? 'death' : 'game'); eq('pit player y', O.player.y, H.H.st.player.y, 1);
  eq('pit death cause', O.__deathCause ?? 'ПРОПАСТЬ', H.G.DeathCause);

  // ===== Scenario 3: deterministic setup + NPC AI/projectile parity on Level 1 =====
  const O3 = runOriginal(seed); O3.setup(false, 0);
  const H3 = runHybrid(seed); await H3.ctx.__startup(H3.runtime); for (const cb of H3.listeners.beforeprojectstart || []) cb(); hySetup(H3, 'Level 1');
  // User-requested Level 1 change removed the carousel and redistributed the
  // cast: ground spark600, lower-floor wrench740, upper-floor spark1500.
  // Mirror those intentional edits in the reference world so the remaining
  // NPC AI / projectile math can still be compared exactly.
  const removedCarousel = O3.obstacles.findIndex(o => o.type === 'carousel');
  if (removedCarousel >= 0) O3.obstacles.splice(removedCarousel, 1);
  O3.enemies.length = 3;
  Object.assign(O3.enemies[1], { x: 740, spawnX: 740, groundY: 222, y: 179, pl: undefined, pr: undefined, pdir: -1, dir: -1 });
  Object.assign(O3.enemies[2], { x: 1500, spawnX: 1500, groundY: 112, y: 69, pl: undefined, pr: undefined, pdir: 1, dir: 1 });
  O3.platforms.push({ x: 740, w: 220, top: 222 }, { x: 1500, w: 180, top: 112 });
  // A freshly loaded Construct layout ticks once without input; mirror that here.
  O3.update(1 / 60);
  eq('seeded enemy attackCd initial', O3.enemies.map(e => q(e.attackCd)), H3.H.st.enemies.map(e => q(e.attackCd)));
  eq('seeded drop count', H3.H.st.enemies.filter(e => !!e.dropsGear).length, 2);
  // The shuffled drop assignment differs only because the original pool had
  // 4 entries and the requested roster has 3; align flags for downstream AI.
  O3.enemies.forEach((e, i) => { e.dropsGear = H3.H.st.enemies[i].dropsGear; });
  const meleeSprites = ['melee-01-gearbrawler.png', 'melee-02-pipewrench-automaton.png', 'melee-03-spring-hammer-toy.png'];
  const sparkSprites = ['ranged-01-firework-mortar.png', 'ranged-02-gear-slinger.png', 'ranged-03-ferris-launcher.png'];
  eq('seeded NPC variants', O3.enemies.map(e => e.type === 'wrench' ? meleeSprites.indexOf(e.spriteName) : sparkSprites.indexOf(e.spriteName)), H3.H.st.enemies.map(e => e.variant));
  // teleport both clowns to the same observation spot near the first two NPCs
  O3.player.x = 340; H3.H.st.player.x = 340;
  for (let i = 0; i < 180; i++) { O3.update(1 / 60); hp(H3); if (O3.mode !== 'game' || H3.G.Dead) break; }
  eq('NPC combat mode after 3s', O3.mode, H3.G.Dead ? 'death' : 'game');
  eq('NPC combat player hp', O3.player.hp, H3.H.st.player.hp);
  eq('NPC combat player x', O3.player.x, H3.H.st.player.x, 0.001);
  eq('NPC combat player y', O3.player.y, H3.H.st.player.y, 0.001);
  eq('NPC combat invuln', O3.player.invuln, H3.H.st.player.invuln, 0.001);
  eq('NPC combat enemies x/hp/alive snapshots', O3.enemies.map(e => [q(e.x, 2), q(e.hp, 2), !!e.alive, q(e.attackCd, 2), q(e.windup, 2), q(e.recover, 2)]), H3.H.st.enemies.map(e => [q(e.x, 2), q(e.hp, 2), !!e.alive, q(e.attackCd, 2), q(e.windup, 2), q(e.recover, 2)]));
  eq('NPC combat live fireworks', O3.fireworks.length, H3.H.st.fireworks.length);

  // ===== Scenario 4: boss state machine / phase timers (Level 3) =====
  const bossSeed = 1;
  const O4 = runOriginal(bossSeed); O4.setup(false, 2); O4.update(1 / 60);
  const H4 = runHybrid(bossSeed); await H4.ctx.__startup(H4.runtime); for (const cb of H4.listeners.beforeprojectstart || []) cb(); hySetup(H4, 'Level 3');
  // Use the same seeded RNG stream in both worlds.  This is stricter than a
  // fixed constant: even particle/shake Math.random() consumption must match.
  const bOrig = [], bHyb = [];
  for (let i = 0; i < 3000; i++) {
    // Keep both clowns alive so we can exercise all boss actions and phases.
    O4.player.invuln = 999; H4.H.st.player.invuln = 999;
    if (O4.mode === 'game' && !H4.G.Dead) { O4.update(1 / 60); O4.draw(); hp(H4); }
    if (i % 30 === 0) {
      bOrig.push(O4.boss ? O4.boss.state : '-'); bHyb.push(H4.H.st.boss ? H4.H.st.boss.state : '-');
    }
  }
  eq('boss state timeline (30-frame samples, 50s)', bOrig, bHyb);
  console.log('boss states covered:', [...new Set(bOrig)].join(', '));
  const ob = O4.boss, hb = H4.H.st.boss;
  if (ob && hb) {
    eq('boss final hp', ob.hp, hb.hp); eq('boss final x', ob.x, hb.x, 0.01); eq('boss final y', ob.y, hb.y, 0.01);
    eq('boss final timer', ob.timer, hb.timer, 0.01); eq('boss final daze', ob.daze, hb.daze, 0.01); eq('boss final enraged', ob.enraged, hb.enraged);
    eq('boss keys snapshot', ['timer', 'daze', 'canopy', 'crouch', 'lean', 'stomp', 'dust', 'ringN', 'blastT', 'tuck', 'recoil', 'recDir', 'jumpCd', 'flyCd', 'burrowCd'].map(k => q(ob[k])), ['timer', 'daze', 'canopy', 'crouch', 'lean', 'stomp', 'dust', 'ringN', 'blastT', 'tuck', 'recoil', 'recDir', 'jumpCd', 'flyCd', 'burrowCd'].map(k => q(hb[k])));
  }
  eq('bossShots count after 50s', O4.bossShots.length, H4.H.st.bossShots.length);
  eq('player mode/hp after boss 50s', [O4.mode, O4.player.hp], [H4.G.Dead ? 'death' : 'game', H4.H.st.player.hp]);

  // ===== Scenario 5: nose throw, big spring punch, stomps, gear pickup =====
  const seed5 = 12345;
  const O5 = runOriginal(seed5); O5.setup(false, 0); O5.update(1 / 60); O5.draw();
  const H5 = runHybrid(seed5); await H5.ctx.__startup(H5.runtime); for (const cb of H5.listeners.beforeprojectstart || []) cb(); hySetup(H5, 'Level 1');
  // Mirror the requested move of the initial gear off the x1300 jump pad:
  // original gear id2 now sits on the lower platform at x1360/top222.
  Object.assign(O5.gears.find(g => g.id === 2), { x: 1360, y: 194 });
  // Put both worlds into the free alley between the cage and the carousel.
  O5.player.x = 565; H5.H.st.player.x = 565; O5.player.dir = 1; H5.H.st.player.dir = 1;
  O5.enemies[0].x = 650; H5.H.st.enemies[0].x = 650;
  O5.enemies[0].attackCd = 999; H5.H.st.enemies[0].attackCd = 999;
  H5.H.st.player.dir = 1;
  O5.attack(); H5.H.doAttack();
  eq('small attack creates one nose', O5.noses.length, H5.H.st.noses.length);
  eq('small attack nose speed/damage', [O5.noses[0].vx, O5.noses[0].damage], [H5.H.st.noses[0].vx, H5.H.st.noses[0].damage]);
  for (let i = 0; i < 30; i++) { O5.update(1 / 60); O5.draw(); hp(H5); }
  eq('nose hits first shooter (hp 3->2)', [O5.enemies[0].hp, !!O5.enemies[0].alive, O5.noses.length, O5.fireworks.length], [H5.H.st.enemies[0].hp, !!H5.H.st.enemies[0].alive, H5.H.st.noses.length, H5.H.st.fireworks.length]);
  O5.attack(); H5.H.doAttack();
  for (let i = 0; i < 30; i++) { O5.update(1 / 60); O5.draw(); hp(H5); }
  eq('second nose kills shooter (hp 2->0)', [O5.enemies[0].hp, !!O5.enemies[0].alive, O5.totalGears + 0], [H5.H.st.enemies[0].hp, !!H5.H.st.enemies[0].alive, H5.G.Bank]);
  eq('defeated enemy leaves a pickup (dropGear assigned)', O5.gears.length, H5.H.st.gears.length);
  eq('live gear x/y parity', O5.gears.filter(g => g.active).map(g => [q(g.x, 2), q(g.y, 2)]), H5.H.st.gears.filter(g => g.active).map(g => [q(g.x, 2), q(g.y, 2)]));
  // Pick up the nearest active gear by teleporting both to its position.
  const og = O5.gears.find(g => g.active), hg = H5.H.st.gears.find(g => g.active);
  O5.player.x = hg.x = og.x; H5.H.st.player.x = og.x; H5.H.st.player.y = og.y ? 348 : 0;
  O5.player.y = 348; H5.H.st.player.y = 348;
  O5.interact(); H5.H.doInteract();
  eq('gear interaction: gears/total/inactive', [O5.player.gears, O5.totalGears, O5.gears.find(g => g.id === og.id).active], [H5.H.st.player.gears, H5.G.Bank, H5.H.st.gears.find(g => g.id === og.id).active]);

  // big spring punch
  const O6 = runOriginal(seed5); O6.setup(false, 0); O6.update(1 / 60);
  const H6 = runHybrid(seed5); await H6.ctx.__startup(H6.runtime); for (const cb of H6.listeners.beforeprojectstart || []) cb(); hySetup(H6, 'Level 1');
  O6.player.x = 580; H6.H.st.player.x = 580; O6.player.dir = 1; H6.H.st.player.dir = 1;
  O6.enemies[0].x = 640; H6.H.st.enemies[0].x = 640; O6.enemies[0].attackCd = 999; H6.H.st.enemies[0].attackCd = 999;
  O6.setPlayerSize('big'); H6.H.doSize('big'); O6.attack(); H6.H.doAttack();
  eq('big spring punch immediately damages 2', [O6.enemies[0].hp, O6.player.attackHit, O6.player.attack], [H6.H.st.enemies[0].hp, H6.H.st.player.attackHit, H6.H.st.player.attack]);
  for (let i = 0; i < 30; i++) { O6.update(1 / 60); O6.draw(); hp(H6); }
  O6.attack(); H6.H.doAttack();
  eq('second big punch kills', [O6.enemies[0].hp, !!O6.enemies[0].alive], [H6.H.st.enemies[0].hp, !!H6.H.st.enemies[0].alive]);

  // stomps: light enemy dies and bounces -590; armoured wrench-bot only bounces -520, takes no damage
  for (const test of [{ which: 0, label: 'light stomp', enemyIndex: 0 }, { which: 1, label: 'armoured stomp', enemyIndex: 1 }]) {
    const Ot = runOriginal(seed5); Ot.setup(false, 0); Ot.update(1 / 60);
    const Ht = runHybrid(seed5); await Ht.ctx.__startup(Ht.runtime); for (const cb of Ht.listeners.beforeprojectstart || []) cb(); hySetup(Ht, 'Level 1');
    const oe = Ot.enemies[test.enemyIndex], he = Ht.H.st.enemies[test.enemyIndex];
    if (test.enemyIndex === 1) {
      // The armoured wrench now stands on the lower platform; mirror that
      // requested relocation in the reference so both stomps happen on the
      // same surface.  Bounce/damage math itself is unchanged.
      Object.assign(oe, { x: he.x, spawnX: he.spawnX, groundY: he.groundY, y: he.y, pdir: he.pdir, dir: he.dir, pl: he.pl, pr: he.pr });
      Ot.platforms.push({ x: 740, w: 220, top: 222 });
    }
    Ot.player.x = oe.x; Ot.player.y = oe.y - 11 - 42 + 1; Ot.player.vy = 1; Ot.player.onGround = false;
    Ht.H.st.player.x = he.x; Ht.H.st.player.y = he.y - 11 - 42 + 1; Ht.H.st.player.vy = 1; Ht.H.st.player.onGround = false;
    Ot.update(1 / 60); Ot.draw(); hp(Ht);
    eq(test.label + ': enemy hp/alive', [oe.hp, !!oe.alive], [he.hp, !!he.alive]);
    eq(test.label + ': player bounce vy', Ot.player.vy, Ht.H.st.player.vy, 0.001);
    eq(test.label + ': player y', Ot.player.y, Ht.H.st.player.y, 0.001);
  }

  console.log(bad ? `\n${bad} PARITY FAILURE(S)` : '\nALL ORIGINAL↔HYBRID PARITY CHECKS PASSED');
  if (bad) process.exitCode = 1;
})();
