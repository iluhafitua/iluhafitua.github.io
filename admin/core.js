// Rules of the admin page without any page: reading, checking and committing content.js. Tested by admin.test.mjs.
const REPO = 'iluhafitua/iluhafitua.github.io', HEAD = '// Everything the admin page edits. The admin rewrites this file: keep it as one JSON value.\nconst CONTENT = ';
const parse = s => JSON.parse(s.slice(s.indexOf('const CONTENT = ') + 16).trim().replace(/;$/, ''));
const print = d => HEAD + JSON.stringify(d, null, 1) + ';\n';
const works = d => [...d.sites, ...d.films, ...d.episodes];
const mediaOf = d => new Set(works(d).flatMap(o => [o.clip, o.poster, o.shot]).filter(Boolean));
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
