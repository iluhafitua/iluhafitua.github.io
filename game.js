// «Чай до конца света»: Pip runs along the ground, things fall, tea heals. World height is 720, width follows the canvas.
const GROUND = 640, ERA = 12, KINDS = ['rock', 'ice', 'meteor'];
const newGame = w => ({ t: 0, w, x: w / 2, vx: 0, hp: 100, safe: 0, next: .8, items: [], hits: [], over: false });
const eraOf = t => Math.floor(t / ERA) % 3;

// One step of the rules. dir -1|0|1 from the keys, aim = x of the finger or null, rand() 0..1
function step(s, dt, dir, aim, rand) {
  if (s.over) return s;
  s.t += dt; s.safe = Math.max(0, s.safe - dt);
  if (aim != null) dir = Math.max(-1, Math.min(1, (aim - s.x) / 40));
  s.vx += (dir * 640 - s.vx) * Math.min(1, dt * 12);
  s.x = Math.max(50, Math.min(s.w - 50, s.x + s.vx * dt));
  if ((s.next -= dt) <= 0) {
    s.next = Math.max(.3, .9 - s.t * .009) * Math.min(1.7, 1280 / s.w);
    const tea = rand() < .16, r = tea ? 30 : 26 + rand() * 22, near = rand() < .35;
    s.items.push({ tea, r, kind: KINDS[eraOf(s.t)], x: near ? s.x : r + rand() * (s.w - 2 * r), y: -60, v: 290 + s.t * 4 + rand() * 120, a: rand() * 6 });
  }
  for (const i of s.items) {
    i.y += i.v * dt; i.a += dt * 2;
    if (Math.hypot(i.x - s.x, i.y - (GROUND - 70)) < i.r + 40) {
      if (i.tea) { s.hp = Math.min(100, s.hp + 10); i.y = 1e4; }
      else if (!s.safe) { s.hp -= 25; s.safe = 1.2; i.y = 1e4; }
    }
    if (i.y > GROUND - i.r * .4 && i.y < 9e3) { if (!i.tea) s.hits.push({ x: i.x, t: s.t, kind: i.kind }); i.y = 1e4; }
  }
  s.items = s.items.filter(i => i.y < 9e3); s.hits = s.hits.filter(h => s.t - h.t < .4);
  s.over = s.hp <= 0;
  return s;
}

const SKY = [['#4b2430', '#e8683a', '#5b432e'], ['#0b1030', '#2c4a86', '#8a5a3a'], ['#ff9a4a', '#ffd98a', '#4f8f47']];
function scenery(s, W) {
  const e = eraOf(s.t), [a, b, floor] = SKY[e], q = g.createLinearGradient(0, 0, 0, GROUND);
  q.addColorStop(0, a); q.addColorStop(1, b); g.fillStyle = q; g.fillRect(0, 0, W, 720);
  if (e === 0) { poly([[W * .5, GROUND], [W * .72, 250], [W * .8, 250], [W * 1.05, GROUND]], '#3a2a2c'); poly([[W * .72, 250], [W * .745, 330], [W * .765, 280], [W * .8, 250]], '#ff8a2a', 5); }
  if (e === 1) { for (let i = 0; i < 50; i++) { g.fillStyle = 'rgba(255,255,255,.7)'; g.fillRect(rnd(i) * W, rnd(i * 3) * 400, 3, 3); } g.fillStyle = '#16305e'; g.fillRect(0, 520, W, 200); poly([[W * .1, 540], [W * .16, 330], [W * .22, 400], [W * .27, 300], [W * .36, 540]], '#cfe9f7'); }
  if (e === 2) for (let i = 0; i < 9; i++) { const x = (i + .5) * W / 9, h = 120 + rnd(i) * 150; poly([[x - 70, GROUND], [x, GROUND - h], [x + 70, GROUND]], i % 2 ? '#3f7d58' : '#57a05f'); }
  g.fillStyle = floor; g.fillRect(0, GROUND, W, 90); line([[0, GROUND], [W, GROUND]]);
}
const ROCK = [[-1, -.2], [-.5, -.9], [.3, -.95], [.95, -.35], [.85, .5], [.2, .98], [-.65, .8]];
function thing(i) {
  g.save(); g.globalAlpha *= .28; ell(i.x, GROUND + 14, i.r * clamp(.3 + i.y / 700), 7, '#000', 0); g.restore(); // the shadow shows where it will land
  if (i.tea) return cup(i.x, i.y, .95, { t: i.a, steam: 1 });
  at(i.x, i.y, {}, () => {
    if (i.kind === 'meteor') { pth(`M${-i.r} 0C${-i.r} ${-i.r * 2} ${-i.r * .2} ${-i.r * 2} 0 ${-i.r * 3.4}C${i.r * .4} ${-i.r * 2} ${i.r} ${-i.r * 1.8} ${i.r} 0Z`, ORG, 6); pth(`M${-i.r * .5} 0C${-i.r * .5} ${-i.r * 1.4} 0 ${-i.r * 1.3} 0 ${-i.r * 2.3}C${i.r * .3} ${-i.r * 1.3} ${i.r * .5} ${-i.r} ${i.r * .5} 0Z`, YEL, 0); }
    at(0, 0, { r: i.a }, () => { poly(ROCK.map(([x, y]) => [x * i.r, y * i.r]), i.kind === 'ice' ? '#d9f3ff' : '#8b7f6e', 6); i.kind === 'ice' ? line([[-i.r * .4, -i.r * .4], [0, -i.r * .6]], 6, '#fff') : ell(i.r * .25, i.r * .2, i.r * .25, i.r * .2, '#6e6355', 0); });
  });
}
function paintGame(s, W, tr) {
  scenery(s, W); s.items.forEach(thing);
  for (const h of s.hits) for (let k = -2; k < 3; k++) ell(h.x + k * 60 * (s.t - h.t) * 3, GROUND - 60 * Math.sin((s.t - h.t) / .4 * Math.PI) * (1 - Math.abs(k) * .3), 7, 7, h.kind === 'ice' ? '#d9f3ff' : '#8b7f6e', 4);
  const run = Math.abs(s.vx) / 640, hurt = s.safe > 0;
  g.save(); if (hurt && Math.floor(s.t * 14) % 2) g.globalAlpha = .45;
  pip(s.x, GROUND - 74 - Math.abs(wob(s.t, 2.2)) * 22 * run, .5, { t: s.t, legs: 'stand', r: s.vx / 640 * .16, wind: -s.vx / 640 * .9 || 0, ly: -.7, lx: s.vx / 900, brow: 1, shut: hurt, mouth: hurt ? .8 : 0, pr: 9 });
  g.restore();
  rr(20, 20, 330, 76, 20, INK, 0); rr(38, 62, 294, 18, 9, '#453a34', 0); if (s.hp > 0) rr(38, 62, 294 * s.hp / 100, 18, 9, s.hp > 60 ? '#8cc152' : s.hp > 30 ? '#f2b134' : '#ff6b52', 0);
  g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.font = '700 23px "PT Sans",sans-serif'; g.textAlign = 'left'; g.fillText(tr.chance, 38, 42); g.textAlign = 'right'; g.fillText(Math.max(0, s.hp) + '%', 332, 42);
  g.font = '800 44px Unbounded,sans-serif'; g.lineWidth = 10; g.strokeStyle = INK; g.lineJoin = 'round'; const sec = String(Math.floor(s.t)); g.strokeText(sec, W - 28, 50); g.fillText(sec, W - 28, 50);
  if (s.t % ERA < 2.2) { g.textAlign = 'center'; g.font = '800 38px Unbounded,sans-serif'; const n = tr.eras[eraOf(s.t)], fit = W - 60; g.strokeText(n, W / 2, 180, fit); g.fillStyle = YEL; g.fillText(n, W / 2, 180, fit); }
}
