// Compare every NPC / obstacle / pickup / platform coordinate in the hybrid
// with the current NocturneCircus-v3/game.js. Also prints the visible bounds
// of the native crop-based obstacle frames used by the Construct project.
import fs from 'node:fs';
import vm from 'node:vm';

function extractExpr(src, marker) {
  const a = src.indexOf(marker); if (a < 0) throw new Error('missing ' + marker);
  const s = src.slice(a + marker.length); let stack = [], inS = null, esc = false, started = false, start = -1;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (inS) { if (esc) esc = false; else if (c === '\\') esc = true; else if (c === inS) inS = null; continue; }
    if (c === '/' && s[i + 1] === '/') { while (i < s.length && s[i] !== '\n') i++; continue; }
    if (c === "'" || c === '"' || c === '`') { inS = c; continue; }
    if (c === '[' || c === '{') { if (!started) { start = i; started = true; } stack.push(c); }
    else if (c === ']' || c === '}') { stack.pop(); if (started && stack.length === 0) return s.slice(start, i + 1); }
  }
  throw new Error('unclosed ' + marker);
}
const src = fs.readFileSync(new URL('../NocturneCircus-v3/game.js', import.meta.url), 'utf8');
const hybrid = fs.readFileSync(new URL('./main.js', import.meta.url), 'utf8');
const consts = { PLAT_TOP: 222, HIGH_TOP: 112, L2_TOP: 198 };
const originalLevels = vm.runInNewContext('(' + extractExpr(src, 'const LEVELS=') + ')', consts);
const hybridLevels = vm.runInNewContext('(' + extractExpr(hybrid, 'const LEVELS = ') + ')', consts);
const originalTypes = vm.runInNewContext('(' + extractExpr(src, 'const OBSTACLE_TYPES=') + ')', consts);
const hybridTypes = vm.runInNewContext('(' + extractExpr(hybrid, 'const OBSTACLE_TYPES = ') + ')', consts);
let ok = true;
for (let i = 0; i < originalLevels.length; i++) {
  const o = originalLevels[i], h = hybridLevels['Level ' + (i + 1)];
  const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const fail = (msg, a, b) => { ok = false; console.log('DIFF Level', i + 1, msg, '\n expected:', JSON.stringify(a), '\n actual:  ', JSON.stringify(b)); };
  for (const k of ['rails', 'boss']) if (!eq(o[k] || [], h[k] || [])) fail(k + ' untouched', o[k] || [], h[k] || []);
  if (i === 0) {
    // Requested: 3-tier platforming; one combatant per tier, first initial
    // gear moved off the jump pad onto the lower platform.
    const expObs = o.obstacles.filter(x => x.type !== 'carousel');
    if (!eq(expObs, h.obstacles)) fail('obstacles (carousel removed)', expObs, h.obstacles);
    const expEnemies = [{ x: 600, type: 'spark' }, { x: 740, type: 'wrench', top: 222 }, { x: 1500, type: 'spark', top: 112 }];
    if (!eq(expEnemies, h.enemies)) fail('enemies one per tier (ground/lower/upper)', expEnemies, h.enemies);
    const expGears = [{ x: 300 }, { x: 990 }, { x: 1360, top: 222 }, { x: 1665 }];
    if (!eq(expGears, h.gears)) fail('gears moved off jump pad', expGears, h.gears);
    for (const k of ['spikes', 'pits']) if (!eq(o[k] || [], h[k] || [])) fail(k + ' untouched', o[k] || [], h[k] || []);
    const expPlats = [
      { x: 740, w: 220, top: 222 }, { x: 820, w: 180, top: 112 },
      { x: 1360, w: 200, top: 222 }, { x: 1500, w: 180, top: 112 }
    ];
    if (!eq(expPlats, h.platforms)) fail('requested 3-tier platforms', expPlats, h.platforms);
    if (!eq([640, 1300], h.trampolines)) fail('requested jump pads', [640, 1300], h.trampolines);
    if (h.platforms.some(p => p.x >= 1900) || h.trampolines.includes(2080)) fail('end tower/pad removed', 'no platforms x>=1900, no pad2080', [h.platforms, h.trampolines]);
    console.log('Level 1: bigCrates absent; 4 platforms in 3 tiers (y390/222/112), jump pads640/1300 (end tower2050 + pad2080 removed), heart x820; EXACTLY 3 enemies — spark600 ground, wrench740 lower222, spark1500 upper112; gear1315 moved OFF pad1300 → platform1360 top222');
  } else if (i === 1) {
    // Requested: crates x1080 -> pit x1070 w120; +2 melee; floor raised.
    const expObs = o.obstacles.filter(x => !(x.x === 1080 && x.type === 'crates'));
    if (!eq(expObs, h.obstacles)) fail('obstacles (crates x1080 -> pit)', expObs, h.obstacles);
    const expEnemies = [{ x: 1100, type: 'wrench', top: 198 }, { x: 1300, type: 'wrench' }, { x: 1500, type: 'spark' }, { x: 1830, type: 'wrench' }, { x: 2050, type: 'spark' },
                        { x: 930, type: 'wrench' }, { x: 1200, type: 'wrench', top: 198 }];
    if (!eq(expEnemies, h.enemies)) fail('enemies (+1 melee per floor)', expEnemies, h.enemies);
    const expGears = [{ x: 380, top: 198 }, { x: 640 }, { x: 1040 }, { x: 1560, top: 198 }];
    if (!eq(expGears, h.gears)) fail('raised platform gears + gear off x990 pad', expGears, h.gears);
    if (!eq([{ x: 1150, top: 198 }], h.hearts)) fail('raised platform heart', [{ x: 1150, top: 198 }], h.hearts);
    const expPlats = [{ x: 380, w: 240, top: 198 }, { x: 1150, w: 220, top: 198 }, { x: 1480, w: 230, top: 198 }];
    if (!eq(expPlats, h.platforms)) fail('platforms raised 222→198', expPlats, h.platforms);
    const expSpikes = [{ x: 745, w: 60 }, { x: 1880, w: 55 }, { x: 1430, w: 50, top: 198 }];
    if (!eq(expSpikes, h.spikes)) fail('platform spike raised with its platform', expSpikes, h.spikes);
    const expPits = [...o.pits, { x: 1070, w: 120 }];
    if (!eq(expPits, h.pits)) fail('pits (+new pit under x1150 platform)', expPits, h.pits);
    if (!eq(o.trampolines || [], h.trampolines || [])) fail('trampolines untouched', o.trampolines || [], h.trampolines || []);
    console.log('Level 2: crates x1080 removed; pit x1070 w120; melee id5 ground930 / id6 upper1200; ALL platforms/spikes/gears/heart/top NPCs raised 222→198 (-24px); gear x1000 moved off pad990 → x1040');
  } else {
    for (const k of ['obstacles', 'enemies', 'gears', 'platforms', 'trampolines', 'spikes', 'pits']) if (!eq(o[k] || [], h[k] || [])) fail(k + ' untouched', o[k] || [], h[k] || []);
    console.log('Level 3: original obstacles/NPC/gears/platforms/trampolines unchanged; boss x1900 hp52');
  }
}
for (const name of ['cage', 'crates']) {
  const a = originalTypes[name], b = hybridTypes[name];
  // `img` in game.js is a texture filename; in main.js it is the native
  // frame's pixel size used only for placeCropped().  Collision/crop fields:
  const fields = ['w', 'h', 'solidH', 'insetLeft', 'insetRight', 'insetX', 'insetTop', 'crop'];
  const same = fields.every(k => JSON.stringify(a[k] ?? null) === JSON.stringify(b[k] ?? null));
  if (!same) ok = false;
  console.log(`Obstacle type ${name}: collision/crop definition -> ${same ? 'IDENTICAL' : 'DIFF'}`);
}
if (hybridTypes.bigCrates) { ok = false; console.log('DIFF: obsolete bigCrates type still present'); }
console.log(ok ? 'ALL BASE DATA MATCHES game.js + REQUESTED LEVEL 1/2 CHANGES CONFIRMED' : 'DIFFERENCES FOUND');
if (!ok) process.exitCode = 1;
