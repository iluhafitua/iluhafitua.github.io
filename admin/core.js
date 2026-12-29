// Rules of the admin page without any page: reading, checking and committing content.js. Tested by admin.test.mjs.
const REPO = 'iluhafitua/iluhafitua.github.io', HEAD = '// Everything the admin page edits. The admin rewrites this file: keep it as one JSON value.\nconst CONTENT = ';
const parse = s => JSON.parse(s.slice(s.indexOf('const CONTENT = ') + 16).trim().replace(/;$/, ''));
const print = d => HEAD + JSON.stringify(d, null, 1) + ';\n';
const works = d => [...d.sites, ...d.films, ...d.episodes];
const mediaOf = d => new Set(works(d).flatMap(o => [o.clip, o.poster, o.shot]).filter(Boolean));
const pairs = d => [d.owner, ...Object.values(d.text), ...works(d).flatMap(o => [o.name, o.lead, o.about])].filter(Boolean); // every text in two languages
const isStale = (t, site = { ru: '', en: '' }) => t.ru !== site.ru && t.en === site.en; // the Russian text has changed, the English one has not
const isHttps = s => { try { return new URL(s).protocol === 'https:'; } catch { return false; } };

// What stops the page from being published, in words the owner can act on
function problems(d) {
  const out = [], named = (o, i) => o.name.ru.trim() || `№ ${i + 1}`;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email)) out.push('Почта написана с ошибкой.');
  for (const [k, n] of [['youtube', 'YouTube'], ['tiktok', 'TikTok']]) if (d[k] && !isHttps(d[k])) out.push(`Ссылка на ${n} должна начинаться с https://`);
  for (const k of ['first', 'last', 'lead', 'ct']) if (!d.text[k].ru.trim()) out.push('На первом или последнем слайде пустой русский текст.');
  for (const [list, kind] of [[d.sites, 'Сайт'], [d.films, 'Фильм'], [d.episodes, 'Серия']]) list.forEach((o, i) => {
    const who = `${kind} «${named(o, i)}»`;
    if (!o.name.ru.trim()) out.push(`${who}: нет названия на русском.`);
    if (kind === 'Сайт' ? !isHttps(o.url) : o.url && !isHttps(o.url)) out.push(`${who}: ссылка должна начинаться с https://`);
    if (o.app && !isHttps(o.app)) out.push(`${who}: ссылка на приложение должна начинаться с https://`);
    if (kind !== 'Сайт' && !(o.clip && o.poster)) out.push(`${who}: нет короткого видео.`);
  });
  return [...new Set(out)];
}

// The GitHub key stays on this device, locked with the owner's short code. The code itself is stored nowhere, least of all here: this file is public.
// shortcut: a 6-digit code stops a person at this device, not someone who copies the browser's storage and tries every code; if that happens, revoke the key on GitHub
const b64 = u => btoa(String.fromCharCode(...u)), unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const lockKey = async (code, salt) => crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: 5e6 }, await crypto.subtle.importKey('raw', new TextEncoder().encode(code), 'PBKDF2', false, ['deriveKey']), { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
async function lock(key, code) {
  const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
  return { salt: b64(salt), iv: b64(iv), data: b64(new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await lockKey(code, salt), new TextEncoder().encode(key)))) };
}
const unlock = async (box, code) => new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(box.iv) }, await lockKey(code, unb64(box.salt)), unb64(box.data))); // throws on a wrong code

// One commit with the new content.js, new files and without the files nothing uses any more.
// `head` is the commit the owner was editing: if the site has changed since, GitHub refuses and nothing is lost.
async function commit(gh, head, before, after, blobs) {
  const used = mediaOf(after), tree = [{ path: 'content.js', mode: '100644', type: 'blob', content: print(after) }];
  for (const [path, base64] of blobs) if (used.has(path)) tree.push({ path, mode: '100644', type: 'blob', sha: (await gh('/git/blobs', 'POST', { content: base64, encoding: 'base64' })).sha });
  for (const path of mediaOf(before)) if (!used.has(path)) tree.push({ path, mode: '100644', type: 'blob', sha: null });
  const base = (await gh('/git/commits/' + head)).tree.sha, t = await gh('/git/trees', 'POST', { base_tree: base, tree });
  const who = { name: 'iluhafitua', email: '366703075+iluhafitua@users.noreply.github.com' };
  const c = await gh('/git/commits', 'POST', { message: 'Правка через страницу администратора', tree: t.sha, parents: [head], author: who, committer: who });
  await gh('/git/refs/heads/main', 'PATCH', { sha: c.sha, force: false });
  return c.sha;
}
