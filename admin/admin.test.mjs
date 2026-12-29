// node admin/admin.test.mjs
import assert from 'node:assert'; import fs from 'node:fs'; import vm from 'node:vm';
const read = f => fs.readFileSync(new URL(f, import.meta.url), 'utf8');

// ---- content.js ----
const c = vm.createContext({ URL, JSON, crypto, TextEncoder, TextDecoder, Uint8Array, atob, btoa }); vm.runInContext(read('core.js') + ';globalThis.A={parse,print,problems,commit,mediaOf,lock,unlock,pairs,isStale}', c);
const { parse, print, problems, commit } = c.A, plain = x => JSON.parse(JSON.stringify(x)), src = read('../content.js'), site = () => parse(src);
assert.equal(print(site()), src, 'reading and writing content.js changes nothing');
assert.deepEqual(plain(problems(site())), [], 'the live content passes its own check');
for (const f of c.A.mediaOf(site())) assert.ok(fs.existsSync(new URL('../' + f, import.meta.url)), f + ' exists');
const bad = (f, re) => { const d = site(); f(d); assert.match(problems(d).join(' '), re); };
bad(d => { d.email = 'нет'; }, /Почта/); bad(d => { d.sites[0].url = 'javascript:alert(1)'; }, /S\.MOTORS.*https/); bad(d => { d.films[0].clip = ''; }, /видео/); bad(d => { d.episodes[2].name.ru = ' '; }, /№ 3.*названия/); bad(d => { d.youtube = 'http://x.y'; }, /YouTube/);

// ---- publishing ----
const calls = [], gh = async (path, method = 'GET', body) => { calls.push([method, path, body]); return { sha: 'S' + calls.length, tree: { sha: 'BASE' } }; };
const was = site(), now = site(); now.films.splice(1, 1); now.films[0].clip = 'media/new.mp4';
await commit(gh, 'HEAD', was, now, new Map([['media/new.mp4', 'AAA'], ['media/dropped.mp4', 'BBB']]));
assert.deepEqual(calls.map(x => x[0] + ' ' + x[1]), ['POST /git/blobs', 'GET /git/commits/HEAD', 'POST /git/trees', 'POST /git/commits', 'PATCH /git/refs/heads/main']);
const tree = plain(calls[2][2]); assert.equal(tree.base_tree, 'BASE');
assert.deepEqual(tree.tree.slice(1).map(t => [t.path, t.sha]), [['media/new.mp4', 'S1'], ['media/earth.mp4', null], ['media/moon.mp4', null], ['media/moon.jpg', null]], 'uploads what is used, removes what nothing uses');
assert.deepEqual(plain(calls[3][2].parents), ['HEAD']); assert.equal(calls[4][2].force, false, 'never overwrites a newer version');

// ---- English left behind ----
const two = { ru: 'б', en: 'a' }; assert.equal(c.A.isStale(two, { ru: 'а', en: 'a' }), true); assert.equal(c.A.isStale(two, { ru: 'а', en: 'b' }), false); assert.equal(c.A.isStale(two, { ...two }), false); assert.equal(c.A.isStale({ ru: 'новое', en: '' }), true, 'a new work without English');
assert.equal(c.A.pairs(site()).every(t => 'ru' in t), true);

// ---- the code that locks the GitHub key on a device ----
const locked = await c.A.lock('github_pat_x1', '123456'); assert.ok(!JSON.stringify(locked).includes('github_pat')); assert.notEqual(locked.data, (await c.A.lock('github_pat_x1', '123456')).data);
assert.equal(await c.A.unlock(locked, '123456'), 'github_pat_x1'); await assert.rejects(c.A.unlock(locked, '123457'));

// ---- the Google script that receives requests ----
const props = {}, cache = {}, mail = [], triggers = []; let broken = '';
const fail = what => { if (broken.includes(what)) throw Error(what); };
const s = vm.createContext({ Date, console: { error() { } }, PropertiesService: { getScriptProperties: () => ({ getProperty: k => props[k] ?? null, getProperties: () => ({ ...props }), getKeys: () => Object.keys(props), setProperty: (k, v) => { if (k.startsWith('lead:')) fail('store'); assert.ok(Buffer.byteLength(v) < 9216, 'fits one property'); props[k] = v; }, deleteProperty: k => { delete props[k]; } }) },
  CacheService: { getScriptCache: () => ({ get: k => cache[k] ?? null, put: (k, v) => { cache[k] = v; } }) }, LockService: { getScriptLock: () => ({ waitLock() { }, releaseLock() { } }) }, ContentService: { MimeType: {}, createTextOutput: t => ({ setMimeType: () => t }) },
  Utilities: { getUuid: () => crypto.randomUUID(), formatDate: d => d.toISOString().slice(0, 10) }, Session: { getScriptTimeZone: () => 'UTC', getEffectiveUser: () => ({ getEmail: () => 'me@x' }) }, MailApp: { sendEmail: (...a) => { fail('mail'); mail.push(a); } },
  ScriptApp: { getProjectTriggers: () => triggers, newTrigger: f => ({ timeBased: () => ({ everyHours: n => ({ create: () => triggers.push([f, n]) }) }) }) } });
vm.runInContext(read('inbox.gs.txt'), s);
const post = d => JSON.parse(s.doPost({ postData: { contents: typeof d === 'string' ? d : JSON.stringify(d) } })), KEY = 'a'.repeat(64), look = () => post({ do: 'read', key: KEY }), kept = () => Object.keys(props).filter(k => k.startsWith('lead:'));
const lead = { do: 'lead', name: 'Анна\nБ', contact: '0151 23', kind: 'Сайт', message: 'Нужен сайт' };
assert.equal(post({ do: 'read', key: 'short' }).error, 'key'); broken = 'mail'; assert.equal(look().error, 'access'); assert.equal(props.KEY, undefined, 'no permission to mail: not connected yet'); broken = '';
assert.equal(look().ok, true, 'the first admin connects'); assert.equal(look().ok, true); assert.deepEqual(plain(triggers), [['clean', 1]]); assert.equal(mail.length, 1, 'one test letter'); assert.equal(post({ do: 'read', key: 'b'.repeat(64) }).error, 'key', 'nobody else can'); assert.equal(post({ do: 'read' }).ok, false);
assert.equal(post(lead).ok, true); assert.equal(mail[1][1], 'Заявка с сайта: Сайт, Анна Б'); assert.match(mail[1][2], /Нужен сайт[^]*0151 23/); assert.deepEqual(plain(mail[1][3]), {});
post({ ...lead, contact: 'a@b.de' }); assert.equal(mail[2][3].replyTo, 'a@b.de'); post({ ...lead, contact: 'a@b.de,c@d.de' }); assert.deepEqual(plain(mail[3][3]), {}, 'only one address to reply to');
assert.equal(look().leads.length, 3); assert.equal(look().leads.find(l => l.contact === '0151 23').message, 'Нужен сайт');
broken = 'mail'; assert.equal(post(lead).ok, true, 'kept without the letter'); broken = 'store'; assert.equal(post(lead).ok, true, 'mailed without the copy'); broken = 'mail store'; assert.equal(post(lead).ok, false, 'lost: the visitor is told'); broken = '';
assert.equal(post({ ...lead, message: 'я'.repeat(3000) }).ok, true); const n = kept().length;
assert.equal(post({ ...lead, website: 'spam' }).ok, true); assert.equal(post({ ...lead, message: '' }).ok, false); assert.equal(post({ ...lead, message: 'x'.repeat(3001) }).ok, false); assert.equal(post('oops').ok, false); assert.equal(kept().length, n);
for (const from of ['instagram.com', '', '__proto__', 'constructor', '<b>']) post({ do: 'visit', from }); let r = look(); assert.equal(Object.values(r.days)[0], 5); assert.equal(r.from['instagram.com'], 1); assert.equal(r.from['напрямую'], 2); assert.equal(r.from.constructor, 1);
for (let i = 0; i < 60; i++) post({ do: 'visit', from: 'site' + i }); assert.ok(Object.keys(look().from).length <= 41, 'a flood of names does not fill the store');
const old = (d, v) => { const at = new Date(Date.now() - d * 864e5).toISOString(); props['lead:' + at + 'x'] = JSON.stringify({ ...lead, at }); props['day:' + at.slice(0, 10)] = '{"a":1}'; }; old(6.9); old(7.1); old(40);
assert.equal(look().leads.length, n + 1, 'the admin shows seven days'); s.clean(); assert.equal(kept().length, n + 1, 'older requests are deleted'); const has = d => 'day:' + new Date(Date.now() - d * 864e5).toISOString().slice(0, 10) in props; assert.deepEqual([has(0), has(6.9), has(40)], [true, true, false], 'counts older than 30 days are deleted'); assert.equal(props.KEY, KEY);
for (let i = 0; i < 40; i++) post(lead); assert.equal(post(lead).error, 'busy', 'at most 30 an hour');
console.log('ok');
