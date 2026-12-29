const $ = q => document.querySelector(q), view = $('#view'), saveNote = $('#save-note');
// h('p', { className: 'hint' }, 'text', node...): text always goes in as text, never as HTML
const h = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids.flat().filter(k => k != null)); return e; };
let token = sessionStorage.getItem('gh') || '', head, data, was, tab, origin, inbox = null; // origin = every text pair as it is on the site; inbox = the key of the script that receives requests, '' if there is none yet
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
  was = parse(utf8((await gh('/contents/content.js?ref=' + head)).content)); reset();
  try { inbox = (await gh('/actions/variables/INBOX_KEY')).value; } catch (e) { if (![403, 404].includes(e.status)) throw e; inbox = ''; }
  sessionStorage.setItem('gh', token); $('#login').hidden = true; $('#tabs').hidden = $('#out').hidden = false; document.body.className = 'in'; tab = data.inbox && inbox ? 'inbox' : 'works'; draw();
}
const saved = { get: () => JSON.parse(localStorage.getItem('admin-lock')), set: o => localStorage.setItem('admin-lock', JSON.stringify(o)), drop: () => localStorage.removeItem('admin-lock') };
const askFor = way => { for (const w of ['key', 'code']) $('#by-' + w).hidden = w !== way; $('#use-key').hidden = way === 'key'; $('#how').hidden = way === 'code'; $('#' + way).focus(); };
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
const stale = t => isStale(t, origin.get(t));
const mark = () => { origin = new Map(pairs(data).map(t => [t, { ...t }])); }, reset = () => { data = structuredClone(was); files.clear(); mark(); };
const touch = () => { const n = pairs(data).filter(stale).length; $('#save').hidden = !dirty(); $('#publish').hidden = $('#undo').hidden = false; saveNote.textContent = 'Есть изменения, которых пока нет на сайте.' + (n ? ` Английский текст ещё не обновлён: ${n}.` : ''); };
$('#undo').onclick = () => { if (confirm('Отменить все неопубликованные изменения?')) { reset(); touch(); draw(); } };
$('#out').onclick = () => { if (dirty() && !confirm('Есть неопубликованные изменения. Выйти без них?')) return; sessionStorage.removeItem('gh'); was = data; location.reload(); };
addEventListener('beforeunload', e => dirty() && e.preventDefault());

$('#publish').onclick = async () => {
  const p = problems(data); if (p.length) { saveNote.textContent = p.slice(0, 3).join('\n'); return; }
  const acts = [$('#publish'), $('#undo')]; for (const b of acts) b.disabled = true; saveNote.textContent = 'Публикую…'; view.inert = true;
  const sent = structuredClone(data);
  try { head = await commit(gh, head, was, sent, files); was = sent; files.clear(); mark(); saveNote.textContent = 'Опубликовано. На сайте изменения появятся примерно через минуту: обновите там страницу.'; }
  catch (x) { saveNote.textContent = x.message; }
  for (const b of acts) { b.disabled = false; b.hidden = !dirty(); } view.inert = false;
};

// ---- fields ----
const input = (o, k, label, props = {}, tag = 'input') => { const i = h(tag, { value: o[k] ?? '', ...props }); i.oninput = () => { o[k] = i.value.trim(); touch(); }; return h('label', {}, label, i); };
const long = t => ({ rows: 1 + (t.length / 45 | 0) }); // for browsers without field-sizing
// Both languages are in the page, the switch above only picks which one is visible
const both = (o, k, label) => {
  const t = o[k], hint = h('p', { className: 'hint' }), tell = () => { hint.textContent = (stale(t) ? 'Русский текст изменился: ' : 'По-русски: ') + (t.ru || 'пока пусто'); };
  const field = l => input(t, l, label, { ...long(t[l]), lang: l }, 'textarea');
  const box = h('div', {}, h('div', { className: 'ru' }, field('ru')), h('div', { className: 'en' }, field('en'), hint));
  box.addEventListener('input', tell); tell(); return box;
};
const speak = l => { view.dataset.lang = l; for (const b of $('#lang').children) b.setAttribute('aria-pressed', b.value === l); };
$('#lang').onclick = e => e.target.value && speak(e.target.value);
const fold = (title, open, ...kids) => h('details', { open }, h('summary', {}, h('span', {}, title)), h('div', { className: 'fields' }, ...kids));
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
  return h('div', {}, h('label', {}, kind === 'clip' ? 'Короткое видео без звука, 6–8 секунд, MP4' : 'Картинка вместо живого сайта', i), n);
}

// ---- texts ----
const TEXTS = {
  'Начало': [['first', 'Имя'], ['last', 'Фамилия'], ['lead', 'Главная фраза'], ['studio', 'Пояснение']], 'Фильмы': [['wi', 'Заголовок'], ['wi1', 'Главная фраза'], ['wi2', 'Пояснение']], 'Серии': [['sv', 'Заголовок'], ['sv1', 'Главная фраза']],
  'Игра': [['gm', 'Заголовок'], ['gm1', 'Главная фраза']], 'Связаться': [['ct', 'Заголовок'], ['ct1', 'Главная фраза']], 'Мелочи': [['cta', 'Кнопка на первом слайде'], ['hint', 'Подсказка на первом слайде'], ['gm2', 'Управление игрой'], ['title', 'Название вкладки в браузере']],
};
const texts = () => [h('div', { className: 'list' },
  fold('Контакты', false, input(data, 'email', 'Почта для заказов', { type: 'email' }), input(data, 'youtube', 'YouTube', { type: 'url' }), input(data, 'tiktok', 'TikTok', { type: 'url' })),
  Object.entries(TEXTS).map(([t, list]) => fold(t, false, list.map(([k, l]) => [both(data.text, k, l), k === 'lead' ? h('p', { className: 'hint' }, 'Слово со ссылкой: [сайты](#site-1)') : null]).flat())),
  fold('Impressum', false, both(data, 'owner', 'Полное имя'), input(data, 'address', 'Адрес: улица, дом, индекс, город, страна. Его увидят все', { rows: 2 }, 'textarea')))];

// ---- works ----
const KINDS = {
  sites: { title: 'Сайты', add: 'Добавить сайт', fresh: () => ({ name: { ru: '', en: '' }, lead: { ru: '', en: '' }, about: { ru: '', en: '' }, url: '', app: '', frame: 'phone', shot: '' }),
    fields: o => [both(o, 'name', 'Название'), both(o, 'lead', 'Главная фраза'), both(o, 'about', 'Описание'), input(o, 'url', 'Адрес сайта', { type: 'url', placeholder: 'https://' }), fold('Дополнительно', !!o.shot, choice(o, 'frame', 'Рамка', { phone: 'Телефон', desk: 'Компьютер' }), input(o, 'app', 'Адрес приложения', { type: 'url', placeholder: 'https://' }), upload(o, 'shot'), o.shot ? h('button', { type: 'button', className: 'quiet', onclick: () => { o.shot = ''; touch(); draw(o); } }, 'Убрать картинку') : null)] },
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
  h('div', { className: 'head' }, h('h2', {}, t.title), h('button', { type: 'button', onclick: () => { const o = t.fresh(); data[k].push(o); speak('ru'); touch(); draw(o); } }, t.add)),
  data[k].length ? h('div', { className: 'list' }, data[k].map(o => card(data[k], o, k, o === now))) : h('p', { className: 'hint' }, 'Пока пусто: этот слайд на сайте не показывается.')));

// ---- requests and visits ----
const REFUSED = { key: 'Этот приёмник уже подключён с другим ключом. Создайте новый по инструкции ниже.', access: 'Google не разрешил приёмнику отправлять письма. Откройте его в Apps Script, вверху выберите функцию mail, нажмите «Выполнить» и отметьте все разрешения.' };
const ask = async (url, key) => { let r; try { r = await (await fetch(url, { method: 'POST', body: JSON.stringify({ do: 'read', key }) })).json(); } catch { throw Error('Приёмник заявок не ответил. Проверьте интернет, адрес и что доступ открыт для всех.'); } if (!r.ok) throw Error(REFUSED[r.error] ?? 'Приёмник заявок ответил ошибкой. Проверьте, что в нём код отсюда.'); return r; };
async function setup() {
  const code = await (await fetch('inbox.gs.txt')).text(), url = h('input', { type: 'url', required: true, placeholder: 'https://script.google.com/macros/s/…/exec' }), note = h('p', { className: 'note', role: 'alert' }), copy = h('button', { type: 'button' }, 'Скопировать код'), area = h('textarea', { className: 'code', readOnly: true, value: code, ariaLabel: 'Код приёмника' });
  copy.onclick = async () => { try { await navigator.clipboard.writeText(code); copy.textContent = 'Скопировано'; } catch { area.select(); } };
  const form = h('form', { className: 'group' }, h('h2', {}, 'Заявки'), h('p', {}, 'Подключите приёмник, и заявки с сайта будут появляться здесь и приходить вам на почту. Пока его нет, форма только готовит письмо в почте клиента.'),
    h('label', {}, 'Адрес приёмника', url), note, h('p', {}, h('button', { className: 'main' }, 'Подключить')),
    fold('Как создать приёмник', false, h('ol', {}, h('li', {}, h('a', { href: 'https://script.google.com/create', target: '_blank', rel: 'noopener' }, 'Откройте новый проект Apps Script'), ', удалите там всё, вставьте код и сохраните.', h('p', {}, copy), area),
      h('li', {}, '«Начать развертывание» → «Новое развертывание» → тип «Веб-приложение». Запуск от вашего имени, доступ у всех.'),
      h('li', {}, 'Google попросит разрешения, отметьте все. Он предупредит, что приложение не проверено: это ваш же код, нажмите «Дополнительные настройки» и перейдите дальше.'),
      h('li', {}, 'Скопируйте адрес веб-приложения, он заканчивается на /exec, и вставьте его выше.'))));
  form.onsubmit = async e => {
    e.preventDefault(); note.textContent = 'Проверяю…'; const u = url.value.trim();
    try {
      if (!/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(u)) throw Error('Адрес должен начинаться с https://script.google.com/macros/s/ и заканчиваться на /exec');
      if (!inbox) { // the receiver remembers the first key it gets, so the key is saved on GitHub before it is used
        const value = Array.from(crypto.getRandomValues(new Uint8Array(32)), b => b.toString(16).padStart(2, '0')).join('');
        await gh('/actions/variables', 'POST', { name: 'INBOX_KEY', value }); inbox = value;
      }
      await ask(u, inbox); data.inbox = u; touch(); if (dirty()) saveNote.textContent = 'Приёмник подключён, проверочное письмо уже у вас на почте. Нажмите «Опубликовать», и форма на сайте заработает.'; draw();
    } catch (x) { note.textContent = x.message; }
  };
  return [form];
}
// What the visitor left as a contact becomes a link only if it is plainly a mail, a Telegram name or a phone number
const contact = s => { const to = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s) ? 'mailto:' + encodeURIComponent(s).replace('%40', '@') : /^@\w+$/.test(s) ? 'https://t.me/' + s.slice(1) : /^\+?[\d\s()/.-]{6,}$/.test(s) ? 'tel:' + s.replace(/[^+\d]/g, '') : ''; return to ? h('a', { href: to, target: to[0] === 'h' ? '_blank' : '', rel: 'noopener' }, s) : s; };
async function leads() {
  if (!data.inbox || !inbox) return setup(); const r = await ask(data.inbox, inbox);
  return [h('section', { className: 'group' }, h('h2', {}, 'Заявки'),
    r.leads.length ? r.leads.map(l => h('article', { className: 'lead' }, h('h3', {}, l.name), h('p', { className: 'hint' }, `${new Date(l.at).toLocaleString('ru', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}, ${l.kind.toLowerCase()}`), h('p', {}, contact(l.contact)), h('p', {}, l.message))) : h('p', {}, 'За неделю новых заявок не было.'),
    h('p', { className: 'hint' }, 'Через 7 дней заявка удаляется отсюда. Письмо с ней остаётся у вас в почте.')), visits(r)];
}
function visits(r) {
  const end = Date.parse(r.today + 'T00:00Z'), days = Array.from({ length: 30 }, (_, i) => { const d = new Date(end - (29 - i) * 864e5); return [d.toLocaleDateString('ru', { day: 'numeric', month: 'long', timeZone: 'UTC' }), r.days[d.toISOString().slice(0, 10)] || 0]; });
  const sum = n => days.slice(-n).reduce((a, d) => a + d[1], 0), top = Math.max(1, ...days.map(d => d[1])), rest = `Больше всего за день: ${top}`, tip = h('p', { className: 'tip' }, rest), title = h('h2', {}, 'Сколько раз открыли сайт');
  if (!sum(30)) return h('section', { className: 'group' }, title, h('p', {}, 'За последние 30 дней ни разу.'));
  return h('section', { className: 'group' }, title, h('div', { className: 'tiles' }, [['Сегодня', 1], ['7 дней', 7], ['30 дней', 30]].map(([t, n]) => h('p', {}, t, h('b', {}, String(sum(n)))))),
    h('div', { className: 'chart' }, tip, h('div', { className: 'bars' }, days.map(([d, n]) => { const bar = h('i'), c = h('div', { tabIndex: 0, role: 'img', ariaLabel: `${d}: ${n}` }, bar); bar.style.height = n / top * 100 + '%'; c.onpointerenter = c.onfocus = () => { tip.textContent = `${d}: ${n}`; }; c.onpointerleave = c.onblur = () => { tip.textContent = rest; }; return c; })), h('p', { className: 'axis' }, h('span', {}, days[0][0]), h('span', {}, days[29][0]))),
    h('table', {}, h('thead', {}, h('tr', {}, h('th', {}, 'Откуда пришли'), h('th', {}, 'Раз'))), h('tbody', {}, Object.entries(r.from).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([k, n]) => h('tr', {}, h('td', {}, k), h('td', {}, String(n)))))));
}

// ---- tabs ----
const TABS = { inbox: ['Заявки', leads], works: ['Работы', worksTab], texts: ['Тексты', texts] };
let turn = 0;
async function draw(now) {
  const mine = ++turn; $('#lang').hidden = tab === 'inbox'; $('#tabs').replaceChildren(...Object.entries(TABS).map(([k, [t]]) => { const b = h('button', { type: 'button', onclick: () => { tab = k; draw(); scrollTo(0, 0); } }, t); if (k === tab) b.setAttribute('aria-current', 'page'); return b; }));
  let kids = TABS[tab][1](now);
  if (kids.then) { view.replaceChildren(h('p', {}, 'Загружаю…')); try { kids = await kids; } catch (x) { kids = [h('p', { className: 'note' }, x.message), h('p', {}, h('button', { type: 'button', onclick: () => draw() }, 'Попробовать ещё раз'), ' ', h('button', { type: 'button', className: 'quiet', onclick: async () => view.replaceChildren(...await setup()) }, 'Подключить заново'))]; } if (mine !== turn) return; }
  view.replaceChildren(...kids); if (now) view.querySelector('details[open]')?.scrollIntoView({ block: 'nearest' });
}
if (saved.get()) askFor('code');
if (token) open().catch(x => { sessionStorage.removeItem('gh'); $('#login-note').textContent = x.message; });
