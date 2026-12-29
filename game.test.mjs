// node game.test.mjs
import assert from 'node:assert'; import fs from 'node:fs'; import vm from 'node:vm';
const c = vm.createContext({ Math }); vm.runInContext(fs.readFileSync(new URL('game.js', import.meta.url), 'utf8') + ';globalThis.G={newGame,step,eraOf,GROUND}', c);
const { newGame, step, eraOf, GROUND } = c.G, seeded = (n = 1) => () => (n = n * 16807 % 2147483647) / 2147483647;
const drop = (s, tea) => { s.next = 99; s.items = [{ tea, r: 30, kind: 'rock', x: s.x, y: GROUND - 70, v: 0, a: 0 }]; return step(s, .016, 0, null, seeded()); };

let s = drop(newGame(1280), false); assert.equal(s.hp, 75, 'a hit costs 25'); assert.equal(s.items.length, 0);
assert.equal(drop(s, false).hp, 75, 'no second hit right after the first');
assert.equal(drop(s, true).hp, 85, 'tea heals 10');
s = newGame(1280); s.hp = 95; assert.equal(drop(s, true).hp, 100, 'never above 100');
s = newGame(1280); s.hp = 25; assert.equal(drop(s, false).over, true); const t = s.t; assert.equal(step(s, 1, 1, null, seeded()).t, t, 'nothing moves after the end');
for (const w of [480, 1280]) for (const d of [-1, 1]) { s = newGame(w); s.hp = 1e9; for (let i = 0; i < 600; i++) step(s, .016, d, null, seeded(i + 1)); assert.ok(s.x >= 50 && s.x <= w - 50, 'stays on the screen'); }
s = newGame(1280); s.next = 99; for (let i = 0; i < 120; i++) step(s, .016, 0, 300, seeded()); assert.ok(Math.abs(s.x - 300) < 5, 'follows the finger');
assert.deepEqual([0, 12, 24, 36].map(eraOf), [0, 1, 2, 0]);
// Difficulty: standing still must lose, stepping aside from the nearest falling thing must last clearly longer
const play = (w, seed, smart) => { const r = seeded(seed), s = newGame(w); while (!s.over && s.t < 300) { let d = 0; if (smart) { const b = s.items.filter(i => !i.tea && i.y > 150 && Math.abs(i.x - s.x) < i.r + 60).sort((a, b) => b.y - a.y)[0]; if (b) d = s.x < 160 ? 1 : s.x > w - 160 ? -1 : b.x > s.x ? -1 : 1; } step(s, 1 / 60, d, null, r); } return s.t; };
for (const w of [540, 1280]) { const avg = smart => Array.from({ length: 40 }, (_, i) => play(w, i * 97 + 3, smart)).reduce((a, b) => a + b) / 40, idle = avg(false), good = avg(true); console.log(`width ${w}: idle ${idle.toFixed(0)} s, dodging ${good.toFixed(0)} s`); assert.ok(idle > 5 && idle < 40 && good > idle * 1.4 && good < 299); }
console.log('ok');
