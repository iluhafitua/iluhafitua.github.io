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

// ---- the Google Sheet script ----
const sheet = () => { const v = []; return { v, appendRow: r => { v.push(r.map(x => typeof x === 'string' && x[0] === "'" ? x.slice(1) : x)); raw.push(r); }, getDataRange: () => ({ getValues: () => v }) }; };
const raw = [], sheets = {}, props = {}, cache = {}, mail = []; let mailFails = false;
const book = { getSheetByName: n => sheets[n] ?? null, insertSheet: n => sheets[n] = sheet(), getUrl: () => 'https://sheet' };
const s = vm.createContext({ Date, console: { log() { }, error() { } }, SpreadsheetApp: { getActive: () => book }, PropertiesService: { getScriptProperties: () => ({ getProperty: k => props[k] ?? null, setProperty: (k, v) => { props[k] = v; } }) }, CacheService: { getScriptCache: () => ({ get: k => cache[k] ?? null, put: (k, v) => { cache[k] = v; } }) },
  Utilities: { getUuid: () => crypto.randomUUID(), formatDate: d => d.toISOString().slice(0, 10) }, Session: { getScriptTimeZone: () => 'UTC', getEffectiveUser: () => ({ getEmail: () => 'me@x' }) }, MailApp: { sendEmail: (...a) => { if (mailFails) throw 1; mail.push(a); } }, ContentService: { MimeType: {}, createTextOutput: t => ({ setMimeType: () => t }) } });
vm.runInContext(read('inbox.gs.txt'), s); s.setup(); s.setup(); // the second run must not change anything
const post = d => JSON.parse(s.doPost({ postData: { contents: typeof d === 'string' ? d : JSON.stringify(d) } })), lead = { do: 'lead', name: 'Анна', contact: '0151 23', kind: 'Сайт', message: '=IMPORTXML("x")' };
assert.equal(post(lead).ok, true); assert.deepEqual(raw.at(-1).slice(1), ["'Анна", "'0151 23", "'Сайт", "'=IMPORTXML(\"x\")"], 'nothing becomes a formula or a number'); assert.equal(mail.length, 1); assert.ok(!/Анна|0151|IMPORTXML/.test(mail[0].join(' ')), 'the letter has no client data');
mailFails = true; assert.equal(post(lead).ok, true, 'a lead is saved even if the mail is not sent'); mailFails = false;
assert.equal(post({ ...lead, website: 'spam' }).ok, true); assert.equal(post({ ...lead, message: '' }).ok, false); assert.equal(post({ ...lead, message: 'x'.repeat(3001) }).ok, false); assert.equal(post('oops').ok, false);
assert.equal(sheets['Заявки'].v.length, 3, 'header and two leads');
post({ do: 'visit', from: 'instagram.com', lang: 'ru', phone: true }); post({ do: 'visit' });
assert.deepEqual(post({ do: 'read', key: 'x' }), { ok: false, error: 'key' }); assert.equal(post({ do: 'read' }).ok, false);
const r = post({ do: 'read', key: props.KEY }); assert.equal(r.leads.length, 2); assert.equal(r.leads[0].contact, '0151 23'); assert.deepEqual(r.from, { 'instagram.com': 1, 'напрямую': 1 }); assert.equal(Object.values(r.days)[0], 2);
sheets['Заявки'].v[1][0] = new Date(Date.now() - 8 * 864e5); assert.equal(post({ do: 'read', key: props.KEY }).leads.length, 1, 'the admin shows seven days'); assert.equal(sheets['Заявки'].v.length, 3, 'the sheet keeps everything');
for (let i = 0; i < 40; i++) post(lead); assert.equal(post(lead).error, 'busy'); assert.equal(sheets['Заявки'].v.length, 31, 'at most 30 an hour');
console.log('ok');
