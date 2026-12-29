const $ = q => document.querySelector(q), view = $('#view'), saveNote = $('#save-note');
// h('p', { className: 'hint' }, 'text', node...): text always goes in as text, never as HTML
const h = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids.flat().filter(k => k != null)); return e; };
let token = sessionStorage.getItem('gh') || '', head, data, was, tab = 'texts', inbox = null; // inbox = the key of the Google Sheet, '' if not connected
const files = new Map(), shown = new Map(); // new files as base64, and their pictures for this page

$('#newkey').href = 'https://github.com/settings/personal-access-tokens/new?' + new URLSearchParams({ name: 'Admin iluhafitua.github.io', description: 'Страница администратора моего сайта', target_name: 'iluhafitua', expires_in: 366, contents: 'write', actions_variables: 'write' });

$('#copykey').onclick = async e => { const b = e.currentTarget; try { await navigator.clipboard.writeText($('#newkey').href); b.textContent = 'Скопировано: вставьте в адресную строку браузера, где вы вошли в GitHub'; } catch { prompt('Скопируйте адрес', $('#newkey').href); } };

async function gh(path, method = 'GET', body) {
  let r;
  try { r = await fetch('https://api.github.com/repos/' + REPO + path, { method, cache: 'no-store', headers: { Authorization: 'Bearer ' + token, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' }, body: body && JSON.stringify(body) }); }
  catch { throw Error('Нет связи с GitHub. Проверьте интернет и попробуйте ещё раз.'); }
  if (r.ok) return r.status === 204 ? null : r.json();
  const e = Error({ 401: 'GitHub не принял ключ: он введён с ошибкой или его срок закончился. Создайте новый.', 403: 'У ключа не хватает прав. Создайте новый по ссылке со страницы входа.', 404: 'Ключ не видит репозиторий сайта. Проверьте, что при создании отмечен iluhafitua.github.io.', 422: 'Сайт изменился в другом месте, пока вы его правили. Скопируйте свои правки и обновите страницу.' }[r.status] ?? `GitHub ответил ошибкой ${r.status}. Попробуйте позже.`);
  e.status = r.status; throw e;
}
const utf8 = b64 => new TextDecoder().decode(Uint8Array.from(atob(b64.replace(/\s/g, '')), c => c.charCodeAt(0)));
const base64 = blob => new Promise((ok, no) => { const f = new FileReader(); f.onload = () => ok(f.result.split(',')[1]); f.onerror = no; f.readAsDataURL(blob); });

async function open() {
  head = (await gh('/git/ref/heads/main')).object.sha;
  was = parse(utf8((await gh('/contents/content.js?ref=' + head)).content)); data = structuredClone(was);
  try { inbox = (await gh('/actions/variables/INBOX_KEY')).value; } catch (e) { if (![403, 404].includes(e.status)) throw e; inbox = ''; }
  sessionStorage.setItem('gh', token); $('#login').hidden = true; $('#tabs').hidden = $('#out').hidden = false; draw();
}
const saved = { get: () => JSON.parse(localStorage.getItem('admin-lock')), set: o => localStorage.setItem('admin-lock', JSON.stringify(o)), drop: () => localStorage.removeItem('admin-lock') };
const askFor = way => { for (const w of ['key', 'code']) $('#by-' + w).hidden = w !== way; $('#use-key').hidden = way === 'key'; $('#' + way).focus(); };
$('#use-key').onclick = () => { $('#login-note').textContent = ''; askFor('key'); };
async function byCode() {
  const box = saved.get();
  try { token = await unlock(box, $('#code').value.trim()); }
  catch {
    const left = 4 - (box.wrong || 0); $('#code').value = '';
    if (left) { saved.set({ ...box, wrong: 5 - left }); throw Error(`Неверный код. Осталось попыток: ${left}.`); }
    saved.drop(); askFor('key'); throw Error('Пять неверных попыток, код на этом устройстве сброшен. Войдите ключом GitHub и задайте код заново.');
  }
  try { await open(); } catch (x) { if (x.status === 401) { saved.drop(); askFor('key'); } throw x; } // the key has expired or was revoked
  delete box.wrong; saved.set(box);
}
async function byKey() {
  token = $('#key').value.trim(); if (!/^\w+$/.test(token)) throw Error('Это не ключ GitHub: он начинается с github_pat_ и состоит из латинских букв и цифр.');
  await open(); const code = $('#newcode').value.trim(); if (code) saved.set(await lock(token, code));
}
$('#login').onsubmit = async e => {
  e.preventDefault(); const b = $('#login .main'), n = $('#login-note'); n.textContent = ''; b.disabled = true;
  try { await ($('#by-key').hidden ? byCode : byKey)(); $('#key').value = $('#newcode').value = $('#code').value = ''; } catch (x) { n.textContent = x.message; } b.disabled = false;
};
const dirty = () => data && print(data) !== print(was);
const touch = () => { $('#save').hidden = !dirty(); $('#publish').disabled = false; saveNote.textContent = 'Есть изменения, которых пока нет на сайте.'; };
$('#out').onclick = () => { if (dirty() && !confirm('Есть неопубликованные изменения. Выйти без них?')) return; sessionStorage.removeItem('gh'); was = data; location.reload(); };
addEventListener('beforeunload', e => dirty() && e.preventDefault());

$('#publish').onclick = async () => {
  const p = problems(data); if (p.length) { saveNote.textContent = p.slice(0, 3).join('\n'); return; }
  const b = $('#publish'); b.disabled = true; saveNote.textContent = 'Публикую…'; view.inert = true;
  const sent = structuredClone(data);
  try { head = await commit(gh, head, was, sent, files); was = sent; files.clear(); saveNote.textContent = 'Опубликовано. На сайте изменения появятся примерно через минуту: обновите там страницу.'; }
  catch (x) { saveNote.textContent = x.message; }
  b.disabled = !dirty(); view.inert = false;
};

// ---- fields ----
const input = (o, k, label, props = {}, tag = 'input') => { const i = h(tag, { value: o[k] ?? '', ...props }); i.oninput = () => { o[k] = i.value.trim(); touch(); }; return h('label', {}, label, i); };
const both = (o, k, label) => h('div', { className: 'two' }, input(o[k], 'ru', label, { rows: 1, lang: 'ru' }, 'textarea'), input(o[k], 'en', label + ', по-английски', { rows: 1, lang: 'en' }, 'textarea'));
const when = (o, label) => { const d = o.at && new Date(o.at), i = h('input', { type: 'datetime-local', value: d ? new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 16) : '' }); i.oninput = () => { o.at = i.value ? new Date(i.value).toISOString() : ''; touch(); }; return h('label', {}, label, i); };
const choice = (o, k, label, list) => { const s = h('select', {}, Object.entries(list).map(([value, t]) => h('option', { value, textContent: t }))); s.value = o[k]; s.onchange = () => { o[k] = s.value; touch(); }; return h('label', {}, label, s); };

const MAX = 15e6, stamp = ext => `media/${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}.${ext}`;
const keep = async (blob, ext) => { const p = stamp(ext); files.set(p, await base64(blob)); shown.set(p, URL.createObjectURL(blob)); return p; };
// The cover is the first frame of the clip
const firstFrame = file => new Promise((ok, no) => {
  const v = h('video', { muted: true, playsInline: true, preload: 'auto', src: URL.createObjectURL(file) }), stop = setTimeout(() => no(Error()), 10000);
  v.onerror = () => no(Error()); v.onloadeddata = () => { v.currentTime = .05; };
  v.onseeked = () => { clearTimeout(stop); const k = Math.min(1, 960 / Math.max(v.videoWidth, v.videoHeight)), c = h('canvas', { width: v.videoWidth * k, height: v.videoHeight * k }); c.getContext('2d').drawImage(v, 0, 0, c.width, c.height); c.toBlob(b => b ? ok(b) : no(Error()), 'image/jpeg', .8); URL.revokeObjectURL(v.src); };
});
function upload(o, kind) {
  const i = h('input', { type: 'file', accept: kind === 'clip' ? 'video/mp4' : 'image/jpeg,image/png,image/webp' }), n = h('span', { className: 'note', role: 'alert' });
  i.onchange = async () => {
    const f = i.files[0]; n.textContent = ''; if (!f) return;
    try {
      if (!i.accept.split(',').includes(f.type)) throw Error(kind === 'clip' ? 'Нужен файл MP4. Видео с iPhone сначала сохраните как MP4.' : 'Нужна картинка JPG, PNG или WebP.');
      if (f.size > MAX) throw Error('Файл больше 15 МБ. Возьмите отрывок покороче, лучше 6–8 секунд.');
      if (kind === 'clip') { let c; try { c = await firstFrame(f); } catch { throw Error('Браузер не смог открыть это видео. Сохраните его как MP4 (H.264).'); } o.poster = await keep(c, 'jpg'); o.clip = await keep(f, 'mp4'); }
      else o.shot = await keep(f, f.type.split('/')[1].replace('jpeg', 'jpg'));
      touch(); draw(o);
    } catch (x) { n.textContent = x.message; i.value = ''; }
  };
  return h('div', {}, h('label', {}, kind === 'clip' ? 'Короткое видео без звука, 6–8 секунд, MP4' : 'Картинка вместо живого сайта, если он не показывается в рамке', i), n);
}

// ---- texts ----
const TEXTS = [
  ['Начало', [['first', 'Имя'], ['last', 'Фамилия'], ['lead', 'Главная фраза'], ['studio', 'Пояснение'], ['cta', 'Кнопка'], ['hint', 'Подсказка']]],
  ['Фильмы', [['wi', 'Заголовок'], ['wi1', 'Главная фраза'], ['wi2', 'Пояснение']]], ['Серии', [['sv', 'Заголовок'], ['sv1', 'Главная фраза']]],
  ['Игра', [['gm', 'Заголовок'], ['gm1', 'Главная фраза'], ['gm2', 'Управление']]], ['Связаться', [['ct', 'Заголовок'], ['ct1', 'Главная фраза']]], ['Вкладка браузера', [['title', 'Название']]],
];
const texts = () => [
  h('section', { className: 'group' }, h('h2', {}, 'Контакты'), input(data, 'email', 'Почта для заказов', { type: 'email' }), h('div', { className: 'two' }, input(data, 'youtube', 'Ссылка на YouTube', { type: 'url' }), input(data, 'tiktok', 'Ссылка на TikTok', { type: 'url' }))),
  ...TEXTS.map(([t, list]) => h('section', { className: 'group' }, h('h2', {}, t), t === 'Начало' ? h('p', { className: 'hint' }, 'Слово со ссылкой пишется так: [сайты](#site-1). В скобках адрес слайда или https://…') : null, list.map(([k, l]) => both(data.text, k, l)))),
];

// ---- works ----
const KINDS = {
  sites: { title: 'Сайты', add: 'Добавить сайт', fresh: () => ({ name: { ru: '', en: '' }, lead: { ru: '', en: '' }, about: { ru: '', en: '' }, url: '', app: '', frame: 'phone', shot: '' }),
    fields: o => [both(o, 'name', 'Название'), both(o, 'lead', 'Главная фраза'), both(o, 'about', 'Описание'), input(o, 'url', 'Адрес сайта', { type: 'url', placeholder: 'https://' }), input(o, 'app', 'Адрес приложения, если есть', { type: 'url', placeholder: 'https://' }), choice(o, 'frame', 'Рамка', { phone: 'Телефон', desk: 'Компьютер' }), upload(o, 'shot'), o.shot ? h('p', {}, h('button', { type: 'button', className: 'quiet', onclick: () => { o.shot = ''; touch(); draw(o); } }, 'Убрать картинку и показывать живой сайт')) : null] },
  films: { title: 'Фильмы', add: 'Добавить фильм', fresh: () => ({ name: { ru: '', en: '' }, len: '', url: '', at: '', clip: '', poster: '' }),
    fields: o => [both(o, 'name', 'Название'), h('div', { className: 'two' }, input(o, 'len', 'Длина, например 6:07'), when(o, 'Премьера')), input(o, 'url', 'Ссылка на фильм', { type: 'url', placeholder: 'https://' }), upload(o, 'clip')] },
  episodes: { title: 'Серии', add: 'Добавить серию', fresh: () => ({ name: { ru: '', en: '' }, url: '', at: '', clip: '', poster: '' }),
    fields: o => [both(o, 'name', 'Название'), h('div', { className: 'two' }, input(o, 'url', 'Ссылка на серию', { type: 'url', placeholder: 'https://' }), when(o, 'Премьера')), upload(o, 'clip')] },
};
function card(list, o, kind, isOpen) {
  const i = list.indexOf(o), pic = o.poster || o.shot, move = d => { list.splice(i, 1); list.splice(i + d, 0, o); touch(); draw(o); };
  const title = h('span', {}, o.name.ru || 'Без названия'), box = h('details', { open: isOpen },
    h('summary', {}, pic ? h('img', { src: shown.get(pic) ?? '../' + pic, alt: '' }) : null, title, h('span', {}, o.at ? new Date(o.at).toLocaleString('ru', { day: 'numeric', month: 'long', year: 'numeric' }) : '')),
    h('div', { className: 'fields' }, KINDS[kind].fields(o), h('p', { className: 'acts' },
      h('button', { type: 'button', disabled: !i, onclick: () => move(-1) }, 'Выше'), h('button', { type: 'button', disabled: i === list.length - 1, onclick: () => move(1) }, 'Ниже'),
      h('button', { type: 'button', className: 'del', onclick: () => { if (confirm(`Убрать «${o.name.ru || 'без названия'}»?`)) { list.splice(i, 1); touch(); draw(); } } }, 'Убрать с сайта'))));
  box.addEventListener('input', () => { title.textContent = o.name.ru || 'Без названия'; }); return box;
}
const worksTab = now => Object.entries(KINDS).map(([k, t]) => h('section', { className: 'group' },
  h('div', { className: 'head' }, h('h2', {}, t.title), h('button', { type: 'button', onclick: () => { const o = t.fresh(); data[k].push(o); touch(); draw(o); } }, t.add)),
  data[k].length ? data[k].map(o => card(data[k], o, k, o === now)) : h('p', { className: 'hint' }, 'Пока пусто: этот слайд на сайте не показывается.')));

// ---- requests and visits ----
const ask = async (url, key) => { let r; try { r = await (await fetch(url, { method: 'POST', body: JSON.stringify({ do: 'read', key }) })).json(); } catch { throw Error('Таблица не ответила. Проверьте адрес и что доступ открыт для всех (Anyone).'); } if (!r.ok) throw Error('Таблица не приняла ключ заявок. Скопируйте его из журнала ещё раз.'); return r; };
async function setup() {
  const code = await (await fetch('inbox.gs.txt')).text(), url = h('input', { type: 'url', required: true, placeholder: 'https://script.google.com/macros/s/…/exec' }), key = h('input', { type: 'password', required: true, autocomplete: 'off' }), note = h('p', { className: 'note', role: 'alert' }), copy = h('button', { type: 'button' }, 'Скопировать код'), area = h('textarea', { className: 'code', readOnly: true, value: code });
  copy.onclick = async () => { try { await navigator.clipboard.writeText(code); copy.textContent = 'Скопировано'; } catch { area.select(); } };
  const form = h('form', { className: 'group' }, h('h2', {}, 'Подключить заявки и посещаемость'), h('p', {}, 'Они будут храниться в вашей Google Таблице. О каждой заявке придёт письмо. Пока таблица не подключена, форма на сайте готовит письмо на вашу почту.'),
    h('ol', {}, h('li', {}, h('a', { href: 'https://sheets.new', target: '_blank', rel: 'noopener' }, 'Создайте новую таблицу'), ', потом откройте в ней «Расширения» → Apps Script.'), h('li', {}, 'Удалите там всё, вставьте код отсюда и сохраните.'), h('li', {}, 'Вверху выберите функцию setup и нажмите «Выполнить». Google попросит разрешения: они нужны вашему же коду. В журнале появится ключ заявок.'),
      h('li', {}, 'Нажмите «Начать развертывание» → «Новое развертывание» → «Веб-приложение». Запуск от вашего имени, доступ у всех. Скопируйте адрес, он заканчивается на /exec.'), h('li', {}, 'Вставьте адрес и ключ сюда.')),
    area, h('p', {}, copy), h('label', {}, 'Адрес веб-приложения', url), h('label', {}, 'Ключ заявок', key), h('p', {}, h('button', { className: 'main' }, 'Подключить')), note);
  form.onsubmit = async e => {
    e.preventDefault(); note.textContent = 'Проверяю…'; const u = url.value.trim(), k = key.value.trim();
    try {
      if (!/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(u)) throw Error('Адрес должен начинаться с https://script.google.com/macros/s/ и заканчиваться на /exec');
      await ask(u, k);
      try { await gh('/actions/variables', 'POST', { name: 'INBOX_KEY', value: k }); } catch (x) { if (x.status !== 409) throw x; await gh('/actions/variables/INBOX_KEY', 'PATCH', { name: 'INBOX_KEY', value: k }); }
      inbox = k; data.inbox = u; touch(); saveNote.textContent = 'Таблица подключена. Нажмите «Опубликовать», и заявки с сайта пойдут в неё.'; draw();
    } catch (x) { note.textContent = x.message; }
  };
  return [form];
}
const contact = s => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s) ? h('a', { href: 'mailto:' + encodeURIComponent(s).replace('%40', '@') }, s) : /^@\w+$/.test(s) ? h('a', { href: 'https://t.me/' + s.slice(1), target: '_blank', rel: 'noopener' }, s) : s;
async function leads() {
  if (!data.inbox || !inbox) return setup(); const r = await ask(data.inbox, inbox);
  return [h('div', { className: 'head' }, h('h2', {}, 'Заявки'), h('a', { href: r.sheet, target: '_blank', rel: 'noopener' }, 'Открыть таблицу')),
    ...r.leads.length ? r.leads.map(l => h('article', { className: 'lead' }, h('h3', {}, l.name), h('p', { className: 'hint' }, `${new Date(l.at).toLocaleString('ru', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}, ${l.kind.toLowerCase()}`), h('p', {}, contact(l.contact)), h('p', {}, l.message))) : [h('p', {}, 'Заявок пока нет. Как только кто-то заполнит форму на сайте, она появится здесь.')]];
}
async function visits() {
  if (!data.inbox || !inbox) return setup(); const r = await ask(data.inbox, inbox), end = Date.parse(r.today + 'T00:00Z');
  const days = Array.from({ length: 30 }, (_, i) => { const d = new Date(end - (29 - i) * 864e5); return [d.toLocaleDateString('ru', { day: 'numeric', month: 'long', timeZone: 'UTC' }), r.days[d.toISOString().slice(0, 10)] || 0]; });
  const sum = n => days.slice(-n).reduce((a, d) => a + d[1], 0), top = Math.max(1, ...days.map(d => d[1])), tip = h('p', { className: 'tip' }), rest = `Больше всего за день: ${top}`; tip.textContent = rest;
  const table = (a, rows) => h('table', {}, h('thead', {}, h('tr', {}, h('th', {}, a), h('th', {}, 'Визиты'))), h('tbody', {}, rows.map(([k, n]) => h('tr', {}, h('td', {}, k), h('td', {}, String(n)))))), sorted = o => Object.entries(o).sort((a, b) => b[1] - a[1]);
  if (!sum(30)) return [h('h2', {}, 'Посещаемость'), h('p', {}, 'За последние 30 дней визитов пока нет.')];
  return [h('h2', {}, 'Посещаемость'), h('div', { className: 'tiles' }, [['Сегодня', 1], ['За 7 дней', 7], ['За 30 дней', 30]].map(([t, n]) => h('p', {}, t, h('b', {}, String(sum(n)))))),
    h('div', { className: 'chart' }, tip, h('div', { className: 'bars' }, days.map(([d, n]) => { const bar = h('i'), c = h('div', { tabIndex: 0, role: 'img', ariaLabel: `${d}: ${n}` }, bar); bar.style.height = n / top * 100 + '%'; c.onpointerenter = c.onfocus = () => { tip.textContent = `${d}: ${n}`; }; c.onpointerleave = c.onblur = () => { tip.textContent = rest; }; return c; })), h('p', { className: 'axis' }, h('span', {}, days[0][0]), h('span', {}, days[29][0]))),
    h('div', { className: 'two' }, table('Откуда пришли', sorted(r.from).slice(0, 15)), table('Экран', sorted(r.screens))), h('details', {}, h('summary', {}, 'Все дни таблицей'), table('День', [...days].reverse())),
    h('p', { className: 'hint' }, 'Считаются открытия страницы, а не отдельные люди: сайт не ставит cookies и никого не запоминает.')];
}

// ---- tabs ----
const TABS = { texts: ['Тексты', texts], works: ['Работы', worksTab], leads: ['Заявки', leads], visits: ['Посещаемость', visits] };
let turn = 0;
async function draw(now) {
  const mine = ++turn; $('#tabs').replaceChildren(...Object.entries(TABS).map(([k, [t]]) => { const b = h('button', { type: 'button', onclick: () => { tab = k; draw(); scrollTo(0, 0); } }, t); if (k === tab) b.setAttribute('aria-current', 'page'); return b; }));
  let kids = TABS[tab][1](now);
  if (kids.then) { view.replaceChildren(h('p', {}, 'Загружаю…')); try { kids = await kids; } catch (x) { kids = [h('p', { className: 'note' }, x.message), h('p', {}, h('button', { type: 'button', onclick: () => draw() }, 'Попробовать ещё раз'))]; } if (mine !== turn) return; }
  view.replaceChildren(...kids); if (now) view.querySelector('details[open]')?.scrollIntoView({ block: 'nearest' });
}
if (saved.get()) askFor('code');
if (token) open().catch(x => { sessionStorage.removeItem('gh'); $('#login-note').textContent = x.message; });
