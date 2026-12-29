const $ = q => document.querySelector(q), $$ = q => [...document.querySelectorAll(q)];
const C = CONTENT;

// ---- words of the interface; everything else comes from content.js ----
const S = {
  ru: { rail: 'Слайды', start: 'Начало', eps: 'Серии', gmlabel: 'Игра: Пип уворачивается от падающих камней', open: 'Открыть сайт', openapp: 'Открыть приложение', copy: 'Скопировать адрес', copied: 'Адрес скопирован',
    legal: 'Impressum и защита данных', play: 'Включить', pause: 'Пауза', go: 'Играть', again: 'Ещё раз', cont: 'Продолжить', chance: 'Шанс выжить', eras: ['Помпеи, 79 год', '«Титаник», 1912', 'Последний день динозавров'],
    youtube: 'Смотреть на YouTube', tiktok: 'Смотреть в TikTok', watch: 'Смотреть', soon: 'Скоро премьера', on: 'Премьера ',
    ask: 'Оставить заявку', fname: 'Имя', femail: 'Емейл', fphone: 'Телефон (необязательно)', fkind: 'Что нужно', ksite: 'Сайт', kfilm: 'Мультик', kgame: 'Игра', kother: 'Другое', fmessage: 'Комментарии (необязательно)', send: 'Отправить заявку', close: 'Закрыть',
    fine: 'Эти данные придут автору сайта на почту через Google и нужны только для ответа вам. Попросите, и они будут удалены.', sending: 'Отправляю…', thanks: 'Спасибо за вашу заявку!', sent: 'Ответ придёт на ваш емейл.', back: 'Вернуться на сайт', failed: m => `Не отправилось. Напишите на ${m}, текст останется здесь.`,
    finemail: 'Откроется ваша почта с готовым письмом, останется его отправить. Сам сайт ничего не сохраняет.', sendmail: 'Подготовить письмо', mailed: m => `Письмо ждёт в вашей почтовой программе. Если она не открылась, напишите на ${m}: текст останется здесь.`,
    secs: n => `${n} ${{ one: 'секунду', few: 'секунды' }[new Intl.PluralRules('ru').select(n)] ?? 'секунд'}`, end: n => `Пип прожил ${n}`, best: n => `Рекорд: ${n}` },
  en: { rail: 'Slides', start: 'Start', eps: 'Episodes', gmlabel: 'Game: Pip dodges falling rocks', open: 'Open the site', openapp: 'Open the app', copy: 'Copy the address', copied: 'Address copied',
    legal: 'Legal notice and privacy', play: 'Play', pause: 'Pause', go: 'Play', again: 'Play again', cont: 'Continue', chance: 'Chance to survive', eras: ['Pompeii, 79 AD', 'Titanic, 1912', 'The last day of the dinosaurs'],
    youtube: 'Watch on YouTube', tiktok: 'Watch on TikTok', watch: 'Watch', soon: 'Coming soon', on: 'Premieres on ',
    ask: 'Send a request', fname: 'Name', femail: 'Email', fphone: 'Phone (optional)', fkind: 'What you need', ksite: 'Website', kfilm: 'Cartoon', kgame: 'Game', kother: 'Something else', fmessage: 'Comments (optional)', send: 'Send the request', close: 'Close',
    fine: 'This data reaches the site author by email through Google and is used only to reply to you. Ask, and it will be deleted.', sending: 'Sending…', thanks: 'Thank you for your request!', sent: 'The reply will come to your email.', back: 'Back to the site', failed: m => `It did not go through. Write to ${m}, your text stays here.`,
    finemail: 'Your own mail app will open with the message ready to send. The site itself keeps nothing.', sendmail: 'Prepare the email', mailed: m => `The message is waiting in your mail app. If it did not open, write to ${m}: your text stays here.`,
    secs: n => n + (n === 1 ? ' second' : ' seconds'), end: n => `Pip lasted ${n}`, best: n => `Best: ${n}` },
};
const store = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { } } };
let lang = 'ru', tr = S.ru;
const L = o => o[lang] || o.ru; // no English text yet: show the Russian one
const make = (tag, cls = '', ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...kids); return e; };
const link = (cls, href, text = '') => { const a = make('a', cls, text); a.href = href; a.target = '_blank'; a.rel = 'noopener'; return a; };
// [word](#slide) or [word](https://...) becomes a link, the rest is plain text
const rich = (e, s) => e.replaceChildren(...s.split(/(\[[^\]]+\]\((?:#[\w-]+|https:\/\/[^\s)]+)\))/).map(p => { const m = p.match(/^\[([^\]]+)\]\((.+)\)$/); if (!m) return p; const a = m[2][0] === '#' ? make('a', '', m[1]) : link('', m[2], m[1]); a.href = m[2]; return a; }));

// ---- assembly: letters fly in from everywhere, see .fx in style.css ----
const fly = (e, i, n, far = 1) => { e.style.cssText += `;--x:${((rnd(i * 3 + n) - .5) * 110 * far).toFixed(0)}vw;--y:${((rnd(i * 7 + n) - .5) * 110 * far).toFixed(0)}vh;--r:${((rnd(i * 5 + n) - .5) * 260).toFixed(0)}deg;--d:${(38 * i ** .8).toFixed(0)}ms`; return e; };
function split(e, s) { // for a screen reader the heading stays one phrase
  let i = 0; const text = make('span', 'sr', s), show = make('span', ''); show.ariaHidden = 'true';
  s.split(/( )/).forEach(w => show.append(w === ' ' ? ' ' : make('span', 'w', ...[...w].map(c => fly(make('span', 'ch', c), i++, s.length)))));
  e.replaceChildren(text, show);
}
const fitText = () => $$('h1,h2').forEach(e => { e.style.fontSize = ''; const need = Math.max(...[...e.querySelectorAll('.w')].map(w => w.offsetWidth)), k = e.clientWidth / need; if (k < 1) e.style.fontSize = `${parseFloat(getComputedStyle(e).fontSize) * k * .99}px`; });

// ---- a slide per site ----
const KIT = { // blocks of a page, in % of the screen: x, y, width, height
  desk: [[3, 4, 94, 9], [6, 21, 40, 10], [6, 35, 30, 6], [6, 46, 18, 10], [54, 20, 40, 38], [6, 66, 27, 27], [36.5, 66, 27, 27], [67, 66, 27, 27]],
  phone: [[5, 3, 90, 7], [5, 13, 90, 30], [5, 46, 70, 5], [5, 53, 52, 4], [5, 60, 42, 22], [53, 60, 42, 22], [5, 86, 90, 9]],
};
function screen(kind, src, name, n, shot) {
  const s = make('div', 'screen ' + kind), glass = make('div', 'glass'), kit = make('div', 'kit'), w = kind === 'phone' ? 390 : 1280, v = make(shot ? 'img' : 'iframe');
  v.onload = () => s.classList.add('ready'); v.loading = 'lazy';
  if (shot) v.alt = name; else { v.inert = true; v.tabIndex = -1; v.width = w; v.height = 800; v.title = name; s.dataset.w = w; }
  v.src = src; kit.ariaHidden = 'true';
  KIT[kind].forEach(([x, y, a, b], i) => { const k = fly(make('i'), i, n + 11); k.style.cssText += `;left:${x}%;top:${y}%;width:${a}%;height:${b}%`; kit.append(k); });
  glass.append(v); s.append(kit, glass); return s;
}
const NEON = ['#00f0e0', '#ff8a1f', '#b8ff2c'];
const onLang = []; // everything to rewrite when the language changes
C.sites.forEach((o, i) => {
  const s = make('section', `slide work${i % 2 ? ' flip' : ''}`), h = make('h2'), lead = make('p', 'lead'), about = make('p'), open = link('btn', o.url), acts = make('p', 'acts', open), show = make('div', 'show', screen(o.frame, o.shot || o.url, o.name.ru, i * 9, o.shot));
  s.id = `site-${i + 1}`; s.style.setProperty('--neon', NEON[i % NEON.length]);
  if (o.app) { const a = link('link', o.app); acts.append(a); onLang.push(() => { a.textContent = tr.openapp; }); show.classList.add('pair'); show.append(screen('phone', o.app, o.name.ru, i * 9 + 5)); }
  onLang.push(() => { split(h, L(o.name)); rich(lead, L(o.lead)); rich(about, L(o.about)); open.textContent = tr.open; });
  s.append(make('div', 'say', h, lead, about, acts), show); $('#what-if').before(s);
});
if (!C.films.length) $('#what-if').remove(); if (!C.episodes.length) $('#survive').remove();
const slides = $$('.slide');
slides.forEach(s => { s.label = () => s.dataset.name ? L(C.text[s.dataset.name]) : s.id === 'start' ? tr.start : L(C.sites[s.id.slice(5) - 1].name); });

// ---- cartoons; a link appears by itself on the day of the premiere ----
const status = o => {
  if (o.url && (!o.at || new Date(o.at) <= Date.now())) return link('link', o.url, /youtu/.test(o.url) ? tr.youtube : /tiktok/.test(o.url) ? tr.tiktok : tr.watch);
  return o.at && new Date(o.at) > Date.now() ? tr.on + new Intl.DateTimeFormat(lang, { day: 'numeric', month: 'long', timeZone: 'Europe/Berlin' }).format(new Date(o.at)) : tr.soon;
};
const run = v => v.play().catch(() => { }); // a browser may refuse autoplay; the button still works
if (C.films.length) {
  const film = $('#film'), toggle = $('#film-toggle'), label = () => { toggle.textContent = film.paused ? tr.play : tr.pause; }; let cur = -1, wanted = !calm;
  const pick = i => {
    if (i !== cur) { cur = i; film.poster = C.films[i].poster; film.src = C.films[i].clip; }
    $$('#films button').forEach((b, j) => b.setAttribute('aria-pressed', j === cur)); film.setAttribute('aria-label', L(C.films[cur].name)); $('#film-status').replaceChildren(status(C.films[cur]));
  };
  $('#films').append(...C.films.map((f, i) => { const name = make('span'), b = make('button', '', name, make('span', '', f.len)); b.type = 'button'; b.onclick = () => { pick(i); wanted = true; run(film); }; onLang.push(() => { name.textContent = L(f.name); }); return make('li', '', b); }));
  film.onplay = film.onpause = label;
  toggle.onclick = film.onclick = () => { wanted = film.paused; wanted ? run(film) : film.pause(); };
  new IntersectionObserver(([e]) => e.isIntersecting && wanted ? run(film) : film.pause(), { threshold: .5 }).observe(film);
  onLang.push(() => { pick(Math.max(0, cur)); label(); });
}
$('#episodes')?.append(...C.episodes.map((o, i) => {
  const v = make('video'), b = make('button', '', v), name = make('b'), st = make('span'), li = make('li', '', b, name, st), start = () => { $$('#episodes video').forEach(x => x !== v && x.pause()); run(v); };
  v.muted = v.loop = v.playsInline = true; v.preload = 'none'; v.poster = o.poster; v.src = o.clip; b.type = 'button';
  li.style.cssText = `--i:${Math.min(i, 7)};--d:${(70 * i ** .7).toFixed(0)}ms`;
  b.onclick = () => v.paused ? start() : v.pause();
  if (!calm) { b.onpointerenter = q => q.pointerType === 'mouse' && start(); b.onpointerleave = q => q.pointerType === 'mouse' && v.pause(); }
  new IntersectionObserver(([q]) => q.isIntersecting || v.pause()).observe(v);
  onLang.push(() => { b.setAttribute('aria-label', L(o.name)); name.textContent = L(o.name); st.replaceChildren(status(o)); });
  return li;
}));

$('#mail').textContent = C.email; $('#mail').href = 'mailto:' + C.email;
for (const k of ['youtube', 'tiktok']) C[k] ? $('#' + k).href = C[k] : $('#' + k).remove();

$('.rail').append(...slides.map(s => { const a = make('a'); a.href = '#' + s.id; return a; })); $('.rail').insertAdjacentHTML('beforeend', '<svg aria-hidden="true"><use href="#meteor"/></svg>');
function setLang(l) {
  lang = l; tr = S[l]; document.documentElement.lang = l; document.title = L(C.text.title);
  $$('[data-t]').forEach(e => rich(e, L(C.text[e.dataset.t]))); $$('[data-split]').forEach(e => split(e, L(C.text[e.dataset.split]))); $$('[data-u]').forEach(e => { e.textContent = tr[e.dataset.u]; });
  $$('.legal').forEach(a => { a.href = 'legal.html#' + l; a.textContent = tr.legal; });
  onLang.forEach(f => f());
  const b = $('.lang'); b.textContent = l === 'en' ? 'Русский' : 'English'; b.lang = b.dataset.lang = l === 'en' ? 'ru' : 'en';
  $('.rail').setAttribute('aria-label', tr.rail); $$('.rail a').forEach((a, i) => a.setAttribute('aria-label', slides[i].label())); $('#episodes')?.setAttribute('aria-label', tr.eps); $('#arcade').setAttribute('aria-label', tr.gmlabel);
  if (game?.over) finish(); else $('#go').textContent = game?.t ? tr.cont : tr.go;
  fitText();
}
$('.lang').onclick = e => { setLang(e.currentTarget.dataset.lang); store.set('lang', lang); };

// ---- slides ----
// A slide puts itself together when it comes into view and falls apart, unseen, once it has left.
const assemble = () => { const io = new IntersectionObserver(es => es.forEach(({ target: t, intersectionRatio: r }) => { if (r >= .3) t.classList.add('in'); else if (r < .01) t.classList.remove('in'); }), { threshold: [.01, .3] }); slides.forEach(s => io.observe(s)); };
if (!calm) { document.documentElement.classList.add('fx');
  // Tab into a slide that is still in pieces: put it together at once, or the focus lands on something nobody sees
  document.addEventListener('focusin', e => { const s = e.target.closest('.slide:not(.in)'); if (s) { s.classList.add('in'); s.getAnimations({ subtree: true }).forEach(a => a.finish()); e.target.scrollIntoView({ block: 'center' }); } }); }
const now = () => slides.reduce((best, s, i) => Math.abs(s.getBoundingClientRect().top) < Math.abs(slides[best].getBoundingClientRect().top) ? i : best, 0);
let here = -1;
const track = () => {
  const i = now(), d = document.documentElement; $('.rail').style.setProperty('--p', Math.min(1, scrollY / Math.max(1, d.scrollHeight - innerHeight)));
  if (i !== here) { here = i; document.body.style.setProperty('--neon', getComputedStyle(slides[i]).getPropertyValue('--neon')); $$('.rail a').forEach((a, j) => j === i ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')); if (slides[i].id !== 'game') pauseGame(); }
};
addEventListener('scroll', track, { passive: true }); addEventListener('resize', () => { fitText(); track(); });
let goal = null, goalEnd; // quick presses add up while the page is still gliding
addEventListener('keydown', e => {
  if (e.defaultPrevented || $('dialog[open]') || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || !matchMedia('(min-width:900px) and (min-height:640px)').matches) return;
  const d = { ArrowRight: 1, ArrowDown: 1, PageDown: 1, ArrowLeft: -1, ArrowUp: -1, PageUp: -1 }[e.key];
  if (!d || /^Arrow(Left|Right)$/.test(e.key) && e.target.closest?.('.strip')) return;
  e.preventDefault(); goal = Math.max(0, Math.min(slides.length - 1, (goal ?? now()) + d)); slides[goal].scrollIntoView(); clearTimeout(goalEnd); goalEnd = setTimeout(() => { goal = null; }, 700);
});

// ---- live screens of the sites, shrunk to their frames ----
const fit = new ResizeObserver(es => es.forEach(({ target: t }) => { t.querySelector('iframe').style.transform = `scale(${Math.max(t.clientWidth / t.dataset.w, t.clientHeight / 800)})`; }));
$$('.screen[data-w]').forEach(s => fit.observe(s));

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
  try { await navigator.clipboard.writeText(a.textContent); b.textContent = tr.copied; setTimeout(() => { b.textContent = tr.copy; }, 2000); }
  catch { getSelection().selectAllChildren(a); } // no clipboard access: the address is selected, ready for Ctrl+C
};

// ---- requests. They go to the owner's Google script (admin/inbox.gs.txt), which mails them on; until its address is in content.js the form prepares an email instead ----
const ask = $('#ask'), form = $('#ask-form'), note = $('#ask-note'), openAsk = e => { e.preventDefault(); note.textContent = ''; ask.showModal(); };
$('#ask-open').onclick = $('#cta').onclick = openAsk; $('#ask-close').onclick = () => ask.close();
if (!C.inbox) { $('#ask-fine').dataset.u = 'finemail'; $('#ask-send').dataset.u = 'sendmail'; }
form.onsubmit = async e => {
  e.preventDefault(); const b = $('#ask-send'), d = Object.fromEntries(new FormData(form));
  if (!C.inbox) { location.href = `mailto:${C.email}?subject=${encodeURIComponent(`${d.kind}: ${d.name}`)}&body=${encodeURIComponent([d.message, '', d.name, d.email, d.phone].join('\r\n'))}`; note.textContent = tr.mailed(C.email); return; }
  b.disabled = true; note.textContent = tr.sending;
  try { const r = await (await fetch(C.inbox, { method: 'POST', body: JSON.stringify({ do: 'lead', ...d }) })).json(); if (!r.ok) throw 0; form.reset(); ask.close(); $('#thanks').showModal(); }
  catch { note.textContent = tr.failed(C.email); }
  b.disabled = false;
};
if (C.inbox && location.protocol === 'https:' && performance.getEntriesByType('navigation')[0]?.type !== 'reload') {
  // One count per opened page and where the visitor came from. No cookies, no visitor id.
  let from = new URLSearchParams(location.search).get('utm_source') || ''; try { from ||= new URL(document.referrer).hostname; } catch { }
  navigator.sendBeacon(C.inbox, JSON.stringify({ do: 'visit', from }));
}

const q = new URLSearchParams(location.search).get('lang');
setLang(S[q] ? q : store.get('lang') || (/^(ru|kk|uk|be)/.test(navigator.language) ? 'ru' : 'en')); track();
// The first slide starts once the cup is full and the fonts are here, and in any case after 4 seconds
const boot = $('#boot'), late = new Promise(r => setTimeout(r, 4000));
Promise.race([Promise.all([document.fonts.ready, $('.tea').getAnimations()[0]?.finished]), late]).then(() => { fitText(); boot.classList.add('gone'); setTimeout(() => boot.remove(), 400); if (!calm) assemble(); });
