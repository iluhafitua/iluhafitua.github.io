// Pip and the drawing helpers, copied from cartoon-videos/src/lib.js and pip-earth-stopped/src/pip.js (the films' own code).
const TAU = Math.PI * 2, LW = 7, INK = '#17120f', YEL = '#ffd43b', YELL = '#ffe98a', ORG = '#ff8a2a', RED = '#e5383b';
let g;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, k) => a + (b - a) * k;
const rnd = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const wob = (t, f, ph = 0) => Math.sin((t * f + ph) * TAU);
const clip = (p, fn) => { g.save(); g.clip(p); fn(); g.restore(); };
const P = d => new Path2D(d);
const pEll = (x, y, rx, ry = rx, rot = 0) => { const p = new Path2D(); p.ellipse(x, y, Math.abs(rx), Math.abs(ry), rot, 0, TAU); return p; };
const pRR = (x, y, w, h, r = 0) => { const p = new Path2D(); p.roundRect(x, y, w, h, r); return p; };
const pPoly = (pts, close = true) => { const p = new Path2D(); pts.forEach(([x, y], i) => i ? p.lineTo(x, y) : p.moveTo(x, y)); if (close) p.closePath(); return p; };
const pth = (d, ...a) => paint(P(d), ...a);
const ell = (x, y, rx, ry, ...a) => paint(pEll(x, y, rx, ry), ...a);
const rr = (x, y, w, h, r, ...a) => paint(pRR(x, y, w, h, r), ...a);
const poly = (pts, ...a) => paint(pPoly(pts), ...a);
const line = (pts, lw = LW, ink = INK) => paint(pPoly(pts, false), null, lw, ink);
const blink = (t, seed = 0, every = 2.7) => { const p = (t + seed) % every; return p < .14 ? Math.sin(p / .14 * Math.PI) : 0; };
const mix = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k)];
const at = (x, y, o, fn) => {
  g.save(); g.translate(x, y); if (o.r) g.rotate(o.r);
  g.scale((o.sx ?? 1) * (o.s ?? 1), (o.sy ?? 1) * (o.s ?? 1)); if (o.a != null) g.globalAlpha *= o.a; fn(); g.restore();
};
const paint = (p, fill, lw = LW, ink = INK) => {
  if (fill) { g.fillStyle = fill; g.fill(p); }
  if (lw) { g.lineWidth = lw; g.strokeStyle = ink; g.lineJoin = g.lineCap = 'round'; g.stroke(p); }
};
const pCurve = pts => {
  const p = new Path2D(); p.moveTo(...pts[0]);
  if (pts.length === 2) p.lineTo(...pts[1]);
  else { for (let i = 1; i < pts.length - 2; i++) p.quadraticCurveTo(...pts[i], (pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2); p.quadraticCurveTo(...pts[pts.length - 2], ...pts[pts.length - 1]); }
  return p;
};
const tube = (pts, w, fill, lw = LW, ink = INK, cap = 'round') => {
  const p = pCurve(pts); g.lineJoin = 'round'; g.lineCap = cap;
  if (lw) { g.lineWidth = w + lw; g.strokeStyle = ink; g.stroke(p); }
  g.lineCap = cap; g.lineWidth = w - lw; g.strokeStyle = fill; g.stroke(p);
};
const limb = (pts, w, fill, lw = LW, ink = INK, cap = 'round') => {
  const p = pPoly(pts, false); g.lineJoin = 'round'; g.lineCap = cap;
  if (lw) { g.lineWidth = w + lw; g.strokeStyle = ink; g.stroke(p); } g.lineWidth = w - lw; g.strokeStyle = fill; g.stroke(p);
};
const eye = (x, y, r, skin, o = {}) => {
  const { lx = 0, ly = 0, lid = 0, low = 0, pr = r * .17, shut = 0, lw = LW, ry = r } = o;
  if (shut) { ell(x, y, r, ry, skin, lw); line([[x - r * .6 * shut, y - r * .3], [x + r * .5 * shut, y + r * .05], [x - r * .6 * shut, y + r * .4]], lw); return; }
  const p = pEll(x, y, r, ry); paint(p, '#fff', 0);
  clip(p, () => {
    ell(x + lx * (r - pr) * .8, y + ly * (ry - pr) * .8, pr, pr, INK, 0);
    const lidR = (h, flip) => { const yy = flip ? y + ry - 2 * ry * h : y - ry + 2 * ry * h; g.fillStyle = skin; flip ? g.fillRect(x - r, yy, 2 * r, 3 * ry) : g.fillRect(x - r, y - 3 * ry, 2 * r, yy - y + 3 * ry); line([[x - r, yy], [x + r, yy]], lw); };
    if (lid > .02) lidR(lid); if (low > .02) lidR(low, true);
  });
  paint(p, null, lw);
};
function cup(x, y, s, o = {}) {
  const t = o.t || 0;
  at(x, y, { s, r: o.r || 0 }, () => {
    if (o.steam) for (const k of [-1, 1]) { const p = [], ph = (t * .5 + k * .2) % 1; for (let i = 0; i < 7; i++) p.push([k * 13 + Math.sin(i * 1.1 + t * 2.4 + k) * 7, -48 - i * 16 - ph * 8]); g.save(); g.globalAlpha *= .75 * o.steam; paint(pCurve(p), null, 9, '#fff'); g.restore(); }
    const h = pEll(38, -2, 20, 16); paint(h, null, 18); paint(h, null, 7, '#fff');
    const b = P('M-40 -30L40 -30C40 12 26 34 14 34L-14 34C-26 34 -40 12 -40 -30Z'); paint(b, '#fff', 0); clip(b, () => { g.fillStyle = '#3f8efc'; g.fillRect(-50, -10, 100, 14); }); paint(b, null, 6);
    ell(0, -30, 40, 9, '#fff', 6); if (!o.empty) ell(0, -29, 32, 5.5, o.ice ? '#d9f3ff' : '#b8692b', 0);
    if (o.ring) { g.save(); g.globalAlpha *= 1 - o.ring; ell(0, -29, 32 * o.ring, 5.5 * o.ring, null, 3, '#ffe1b8'); g.restore(); }
  });
}
function pip(x, y, s, o = {}) {
  const t = o.t || 0, m = o.mouth ?? 0, sip = o.sip || 0, wd = o.wind || 0, legs = o.legs || 'sit';
  at(x, y, { s, r: o.r || 0 }, () => {
    const tail = (bx, by, L, ph) => { const a = lerp(TAU / 4, wd > 0 ? 0 : TAU / 2, Math.min(1, Math.abs(wd))), p = []; for (let i = 0; i < 5; i++) { const q = Math.sin(t * (4 + Math.abs(wd) * 14) - i * 1.1 + ph) * i * (2.5 + Math.abs(wd) * 4); p.push([bx + Math.cos(a) * L * i / 4 - Math.sin(a) * q, by + Math.sin(a) * L * i / 4 + Math.cos(a) * q]); } tube(p, 34, RED, 7, INK, 'butt'); const [e, d] = [p[4], p[3]], n = Math.hypot(e[0] - d[0], e[1] - d[1]) || 1, ux = (e[0] - d[0]) / n, uy = (e[1] - d[1]) / n; for (const k of [-1, 0, 1]) line([[e[0] - uy * k * 11, e[1] + ux * k * 11], [e[0] - uy * k * 12 + ux * 14, e[1] + ux * k * 12 + uy * 14]], 6, '#b3262e'); };
    if (wd < 0) { tail(-74, 56, 170, 0); tail(-70, 68, 130, 2); } else if (wd > .2) { tail(80, 56, 170, 0); tail(76, 68, 130, 2); }
    for (const k of [-1, 1]) { const f = legs === 'stand' ? [k * 34, 144] : legs === 'fly' ? [k * 34 - 34 - wob(t, 1.3, k * .2) * 9, 138] : [k * 34 + wob(t, .5, k * .2) * 4, 142]; limb([[k * 32, 84], [(k * 32 + f[0]) / 2 + (legs === 'sit' ? 5 : 0), 114], f], 15, ORG, 6); at(f[0], f[1], { r: legs === 'fly' ? .5 : 0 }, () => pth('M-20 12L-4 -7L8 -7L30 12L12 9L6 13L-4 9Z', ORG, 5)); }
    for (const a of [-.5, 0, .5]) at(a * 26, -88, { r: a + wd * .4 + wob(t, .7, a) * .06 }, () => pth('M-13 12C-22 -18 -8 -44 0 -52C8 -44 22 -18 13 12Z', YEL, 6));
    const wing = (k, r) => at(k * 94, 16, { r }, () => pth('M-15 -14C-30 18 -26 62 0 78C26 62 30 18 15 -14C8 -24 -8 -24 -15 -14Z', YEL, 6));
    if (o.wings !== false) { wing(-1, o.wl ?? .32 + wob(t, .5) * .05); if (o.cup === false) wing(1, o.wr ?? -.32 - wob(t, .5) * .05); }
    const b = pEll(0, 0, 104 * (1 + (o.sq || 0)), 100 * (1 - (o.sq || 0) + wob(t, .4) * .008)); paint(b, YEL, 0); clip(b, () => { ell(0, 62, 66, 60, YELL, 0); }); paint(b, null, 7);
    if (Math.abs(wd) <= .2) tail(-52, 78, 74, 1);
    pth('M-100 32C-62 78 62 78 100 32L95 60C58 104 -58 104 -95 60Z', RED, 6); if (Math.abs(wd) <= .2) rr(-72, 58, 40, 36, 10, '#c92f34', 5);
    ell(-76, 10, 14, 9, '#ff9f6b', 0); ell(76, 10, 14, 9, '#ff9f6b', 0);
    const lid = Math.max(o.lid || 0, blink(t, .4, 3.3)); for (const k of [-1, 1]) o.shut ? line([[k * 58, -40], [k * 24, -26], [k * 58, -14]], 8) : eye(k * 36, -28, 33, YEL, { lx: o.lx || 0, ly: o.ly || 0, lid, pr: o.pr ?? 13, lw: 6 });
    if (o.brow) for (const k of [-1, 1]) line([[k * 62, -70 + o.brow * 9], [k * 20, -74 - o.brow * 9]], 8);
    if (m > .06) { const q = pEll(0, 18 + m * 9, 17, 5 + m * 17); paint(q, '#8b1f3d', 6); clip(q, () => ell(0, 30 + m * 16, 12, 9, '#ff7b8a', 0)); }
    pth('M-25 10C-14 -10 14 -10 25 10C12 20 -12 20 -25 10Z', ORG, 6);
    if (o.hat) { pth('M-88 -58C-84 -140 84 -140 88 -58Z', '#3f8efc', 7); rr(-96, -72, 192, 30, 14, '#fff', 6); ell(0, -128, 22, 22, '#fff', 6); }
    if (o.cup !== false) { const c = mix([136, 40], [30, 8], sip); cup(c[0], c[1], .82, { t, r: -sip * .42 + (o.cr || 0), steam: o.steam ?? 1, ring: o.ring, ice: o.ice, empty: o.empty }); tube([[90, 26], [lerp(116, 104, sip), lerp(66, 62, sip)], [c[0] + 8, c[1] + 22]], 34, YEL, 7); }
  });
}

const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
// Draws draw(t, w, h) on a canvas while it is on screen; one still frame if the visitor asked for less motion.
function stage(canvas, draw, still = calm) {
  let seen = false, raf = 0;
  const frame = ms => {
    const k = Math.min(devicePixelRatio || 1, 2), w = canvas.clientWidth, h = canvas.clientHeight;
    if (canvas.width !== Math.round(w * k) || canvas.height !== Math.round(h * k)) { canvas.width = Math.round(w * k); canvas.height = Math.round(h * k); }
    g = canvas.getContext('2d'); g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, w, h); draw(ms / 1000, w, h);
    raf = seen && !still ? requestAnimationFrame(frame) : 0;
  };
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen && !raf) raf = requestAnimationFrame(frame); }).observe(canvas);
  if (still) new ResizeObserver(() => frame(2000)).observe(canvas);
}
