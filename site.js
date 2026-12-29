const $ = q => document.querySelector(q), $$ = q => [...document.querySelectorAll(q)];
const slides = $$('.slide');

// ---- languages: Russian is the page itself, English is here ----
const EN = {
  first: 'Ilia', last: 'Konovalov', name: 'Ilia Konovalov', rail: 'Slides', eps: 'Episodes',
  lead: 'I make <a href="#s-motors">websites</a>, <a href="#what-if">cartoons</a> and&nbsp;<a href="#game">games</a>.',
  studio: 'The cartoons come out under the studio name Tea Before Doom. The chick up there is from the show, his name is Pip.',
  cta: 'Discuss a project', hint: 'Use the arrow keys, like in a slide show', open: 'Open the site', openapp: 'Open the app',
  sm1: 'A shop for engines and gearboxes for Chinese cars.',
  sm2: 'Built like an Instagram profile: stories on top, videos, product cards. The buyer fills a cart and the order reaches the manager as a ready WhatsApp message. Russian and Kazakh versions.',
  bx: 'Boxing in&nbsp;Kostanay', bx1: 'A site for a boxing club: children from 5 and adults.',
  bx2: 'Everything leads to one action: booking a free trial class. The form turns the answers into a ready WhatsApp message, and the site itself stores no data.',
  fg1: 'Seven training and meal programmes: a site and an&nbsp;app.',
  fg2: 'On the site you pick a programme and look inside. The app installs on a phone straight from the browser: workouts, menus, calories and progress. Three languages: Russian, English, German.',
  wi1: 'A science cartoon series: Pip drinks tea while the laws of physics fall apart.',
  wi2: 'Five films of 6 to 8 minutes, from script to sound. Every frame is drawn in code.',
  sv: 'How Long Will Pip Last',
  sv1: 'A vertical series for TikTok, in Russian. Pip lands in a dangerous era while the viewer watches the “chance to survive” meter. Ten episodes, a little over a minute each.',
  gm: 'Tea before the end of the world', gm1: 'Play it right here. Keep Pip away from rocks, ice and meteors, and catch the tea.',
  gm2: 'Controls: the ← → keys or a finger on the screen.', gmlabel: 'Game: Pip dodges falling rocks', gmgo: 'Play',
  ct: 'Write before the tea gets cold', ct1: 'Tell me what you need: a website, a cartoon or a game. When you need it and which examples you like.', copy: 'Copy the address',
};
const S = {
  ru: { title: document.title, again: 'Ещё раз', cont: 'Продолжить', copied: 'Адрес скопирован', chance: 'Шанс выжить', eras: ['Помпеи, 79 год', '«Титаник», 1912', 'Последний день динозавров'], play: 'Включить', pause: 'Пауза', watch: 'Смотреть на YouTube', tiktok: 'Смотреть в TikTok', soon: 'Скоро премьера', on: 'Премьера ',
    secs: n => `${n} ${{ one: 'секунду', few: 'секунды' }[new Intl.PluralRules('ru').select(n)] ?? 'секунд'}`, end: n => `Пип прожил ${n}`, best: n => `Рекорд: ${n}` },
  en: { title: 'Ilia Konovalov: websites, cartoons and games', again: 'Play again', cont: 'Continue', copied: 'Address copied', chance: 'Chance to survive', eras: ['Pompeii, 79 AD', 'Titanic, 1912', 'The last day of the dinosaurs'], play: 'Play', pause: 'Pause', watch: 'Watch on YouTube', tiktok: 'Watch on TikTok', soon: 'Coming soon', on: 'Premieres on ',
    secs: n => n + (n === 1 ? ' second' : ' seconds'), end: n => `Pip lasted ${n}`, best: n => `Best: ${n}` },
};
const RU = {}; for (const e of $$('[data-i]')) RU[e.dataset.i] ??= e.innerHTML; for (const e of $$('[data-i-label]')) RU[e.dataset.iLabel] = e.getAttribute('aria-label');
const store = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { } } };
let lang = 'ru', tr = S.ru;

// ---- the works; a link appears by itself on the day of the premiere ----
const FILMS = [
  { k: 'earth', ru: 'Земля остановилась на секунду', en: 'Earth Stopped for One Second', len: '6:07', yt: 'eLnpUIZjY8w', at: '2026-12-22T07:00+01:00' },
  { k: 'moon', ru: 'Луна исчезла этой ночью', en: 'The Moon Disappeared Tonight', len: '6:34', yt: 'PZ3nh6yQFvI', at: '2026-12-26T07:00+01:00' },
  { k: 'hole', ru: 'Вы упали в чёрную дыру', en: 'You Fell Into a Black Hole', len: '7:32', yt: '_LGq-9yA9dE', at: '2027-01-02T07:00+01:00' },
  { k: 'sun', ru: 'Солнце погасло прямо сейчас', en: 'The Sun Went Out Right Now', len: '7:34', yt: 'LiHE1PgOLEo', at: '2027-01-09T07:00+01:00' },
  { k: 'planets', ru: 'По минуте на каждой планете', en: 'You Spent One Minute on Every Planet', len: '7:54' },
];
const TT = 'https://www.tiktok.com/@iluhafitua';
const EPISODES = [['Лондон, 1348', 'London, 1348', '2026-12-23'], ['Помпеи, 79 год', 'Pompeii, 79 AD', '2026-12-29'], ['«Титаник», 1912', 'Titanic, 1912', '2027-01-01'], ['Арена Рима', 'The Roman arena', '2027-01-05'], ['Последний день динозавров', 'The last day of the dinosaurs', '2027-01-08'], ['Пираты, 1718', 'Pirates, 1718', '2027-01-12'], ['Пирамида Хеопса', 'The Great Pyramid', '2027-01-15'], ['Бостон, 1919', 'Boston, 1919', '2027-01-19'], ['Викинги, 985 год', 'Vikings, 985', '2027-01-22'], ['Ледниковый период', 'The Ice Age', '2027-01-26']]
  .map(([ru, en, d], i) => ({ ru, en, at: d + 'T18:00+01:00', url: i ? TT : TT + '/video/7722571907337440534' }));
const status = (o, url, label) => {
  if (o.at && new Date(o.at) <= Date.now()) { const a = document.createElement('a'); a.className = 'link'; a.href = url; a.target = '_blank'; a.rel = 'noopener'; a.textContent = label; return a; }
  return o.at ? tr.on + new Intl.DateTimeFormat(lang, { day: 'numeric', month: 'long', timeZone: 'Europe/Berlin' }).format(new Date(o.at)) : tr.soon;
};

const film = $('#film'), toggle = $('#film-toggle'); let cur = 0, wanted = !calm;
const run = v => v.play().catch(() => { }); // a browser may refuse autoplay; the button still works
function pick(i) {
  if (i !== cur || !film.src) { cur = i; film.poster = `media/${FILMS[i].k}.jpg`; film.src = `media/${FILMS[i].k}.mp4`; }
  $$('#films button').forEach((b, j) => b.setAttribute('aria-pressed', j === cur));
  film.setAttribute('aria-label', FILMS[cur][lang]);
  $('#film-status').replaceChildren(status(FILMS[cur], 'https://www.youtube.com/watch?v=' + FILMS[cur].yt, tr.watch));
}
$('#films').append(...FILMS.map((f, i) => { const li = document.createElement('li'); li.innerHTML = `<button type="button"><span></span><span>${f.len}</span></button>`; li.firstChild.onclick = () => { pick(i); wanted = true; run(film); }; return li; }));
const label = () => { toggle.textContent = film.paused ? tr.play : tr.pause; };
film.onplay = film.onpause = label;
toggle.onclick = film.onclick = () => { wanted = film.paused; wanted ? run(film) : film.pause(); };
new IntersectionObserver(([e]) => e.isIntersecting && wanted ? run(film) : film.pause(), { threshold: .5 }).observe(film);

$('#episodes').append(...EPISODES.map((e, i) => {
  const li = document.createElement('li'); li.innerHTML = `<button type="button"><video muted loop playsinline preload="none" poster="media/ep${i + 1}.jpg" src="media/ep${i + 1}.mp4"></video></button><b></b><span></span>`;
  const b = li.firstChild, v = b.firstChild, start = () => { $$('#episodes video').forEach(o => o !== v && o.pause()); run(v); };
  b.onclick = () => v.paused ? start() : v.pause();
  if (!calm) { b.onpointerenter = q => q.pointerType === 'mouse' && start(); b.onpointerleave = q => q.pointerType === 'mouse' && v.pause(); }
  new IntersectionObserver(([q]) => q.isIntersecting || v.pause()).observe(v);
  return li;
}));

function setLang(l) {
  lang = l; tr = S[l]; document.documentElement.lang = l; document.title = tr.title;
  const D = l === 'en' ? EN : RU;
  for (const e of $$('[data-i]')) e.innerHTML = D[e.dataset.i];
  for (const e of $$('[data-i-label]')) e.setAttribute('aria-label', D[e.dataset.iLabel]);
  const b = $('.lang'); b.textContent = l === 'en' ? 'Русский' : 'English'; b.lang = b.dataset.lang = l === 'en' ? 'ru' : 'en';
  slides.forEach((s, i) => $$('.rail a')[i].setAttribute('aria-label', l === 'en' && s.dataset.nameEn || s.dataset.name));
  $$('#films li').forEach((li, i) => { li.querySelector('span').textContent = FILMS[i][l]; });
  $$('#episodes li').forEach((li, i) => { const e = EPISODES[i]; li.querySelector('button').setAttribute('aria-label', e[l]); li.querySelector('b').textContent = e[l]; li.querySelector('span').replaceChildren(status(e, e.url, tr.tiktok)); });
  pick(cur); label(); if (game?.over) finish(); else if (game?.t) $('#go').textContent = tr.cont; $('#copy').textContent = D.copy;
}
$('.lang').onclick = e => { setLang(e.currentTarget.dataset.lang); store.set('lang', lang); };

// ---- slides ----
$('.rail').innerHTML = slides.map(s => `<a href="#${s.id}"></a>`).join('') + '<svg aria-hidden="true"><use href="#meteor"/></svg>';
const now = () => slides.reduce((best, s, i) => Math.abs(s.getBoundingClientRect().top) < Math.abs(slides[best].getBoundingClientRect().top) ? i : best, 0);
let here = -1;
const track = () => {
  const i = now(), d = document.documentElement; $('.rail').style.setProperty('--p', Math.min(1, scrollY / Math.max(1, d.scrollHeight - innerHeight)));
  if (i !== here) { here = i; document.body.dataset.tone = slides[i].dataset.tone; $$('.rail a').forEach((a, j) => j === i ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')); if (slides[i].id !== 'game') pauseGame(); }
};
addEventListener('scroll', track, { passive: true }); addEventListener('resize', track);
addEventListener('keydown', e => {
  if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || !matchMedia('(min-width:900px) and (min-height:640px)').matches) return;
  const d = { ArrowRight: 1, ArrowDown: 1, PageDown: 1, ArrowLeft: -1, ArrowUp: -1, PageUp: -1 }[e.key];
  if (!d || /^Arrow(Left|Right)$/.test(e.key) && e.target.closest?.('.strip')) return;
  e.preventDefault(); slides[Math.max(0, Math.min(slides.length - 1, now() + d))].scrollIntoView();
});

// ---- live screens of the sites, shrunk to their frames ----
const fit = new ResizeObserver(es => es.forEach(({ target: t }) => { t.firstElementChild.style.transform = `scale(${Math.max(t.clientWidth / t.dataset.w, t.clientHeight / 800)})`; }));
$$('.screen').forEach(s => fit.observe(s));

// ---- Pip on the letters ----
let mx = innerWidth * .8, my = 0; addEventListener('pointermove', e => { mx = e.clientX; my = e.clientY; }, { passive: true });
const sitting = (c, o) => stage(c, (t, w, h) => {
  const k = w / 345, r = c.getBoundingClientRect(), q = t % 8, sip = calm ? 0 : clamp(Math.min(q - 5, 7.6 - q) * 1.6);
  at(w * .43, h * .5, { s: k }, () => pip(0, 0, 1, { t, sip, lx: clamp((mx - r.left - w * .44) / 300, -1, 1), ly: clamp((my - r.top - h * .4) / 300, -1, 1), ...o(q) }));
});
sitting($('#pip-hero'), () => ({}));
sitting($('#pip-end'), () => ({ lid: .45, lx: .8, ly: -.9 })); // the meteor does not impress him

// ---- game ----
const cv = $('#arcade'), box = $('.arcade'), held = new Set(); let game = null, playing = false, aim = null, last = 0;
const width = () => 720 * cv.clientWidth / Math.max(1, cv.clientHeight);
function finish() {
  playing = false; box.classList.remove('on'); held.clear(); aim = null;
  const n = Math.floor(game.t), best = Math.max(n, +store.get('pip-best') || 0); store.set('pip-best', best);
  $('#result').textContent = `${tr.end(tr.secs(n))}\n${tr.best(best)}`; $('#go').textContent = tr.again;
}
function pauseGame() { if (playing) { playing = false; box.classList.remove('on'); held.clear(); aim = null; $('#go').textContent = tr.cont; } }
$('#go').onclick = () => { if (!game || game.over || !game.t) game = newGame(width()); $('#result').textContent = ''; playing = true; last = 0; box.classList.add('on'); };
stage(cv, (t, w, h) => {
  const W = width(); game ??= newGame(W); game.w = W; if (!playing && !game.t) game.x = W / 2;
  if (playing) { const dt = Math.min(.05, last ? t - last : 0); last = t; step(game, dt, (held.has('ArrowRight') || held.has('KeyD')) - (held.has('ArrowLeft') || held.has('KeyA')), aim, Math.random); if (game.over) finish(); }
  g.scale(h / 720, h / 720); paintGame(game, W, tr);
}, false);
addEventListener('keydown', e => { if (playing && /^(Arrow(Left|Right|Up|Down)|Key[AD])$/.test(e.code)) { e.preventDefault(); held.add(e.code); } }, true);
addEventListener('keyup', e => held.delete(e.code)); addEventListener('blur', pauseGame);
document.addEventListener('visibilitychange', () => document.hidden && pauseGame());
const point = e => { if (playing) aim = (e.clientX - cv.getBoundingClientRect().left) / cv.clientWidth * width(); };
cv.onpointerdown = e => { point(e); if (playing) cv.setPointerCapture(e.pointerId); };
cv.onpointermove = e => { if (aim != null) point(e); }; cv.onpointerup = cv.onpointercancel = () => { aim = null; };

// ---- mail ----
$('#copy').onclick = async e => {
  const b = e.currentTarget, a = $('#mail');
  try { await navigator.clipboard.writeText(a.textContent); b.textContent = tr.copied; setTimeout(() => { b.textContent = lang === 'en' ? EN.copy : RU.copy; }, 2000); }
  catch { getSelection().selectAllChildren(a); } // no clipboard access: the address is selected, ready for Ctrl+C
};

const q = new URLSearchParams(location.search).get('lang');
setLang(S[q] ? q : store.get('lang') || (/^(ru|kk|uk|be)/.test(navigator.language) ? 'ru' : 'en')); track();
