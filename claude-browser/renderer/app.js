const $ = (s) => document.querySelector(s);
const T = {
  it: { newTab: 'Nuova scheda', priv: 'Nuova scheda privata', history: 'Cronologia', settings: 'Impostazioni',
    ph: 'Cerca o scrivi un indirizzo', engine: 'Motore di ricerca', engineHint: 'Il simbolo 🔒 indica i motori attenti alla privacy',
    lang: 'Lingua', theme: 'Tema', system: 'Automatico', light: 'Chiaro', dark: 'Scuro', addons: 'Add-on',
    addAddon: 'Aggiungi add-on', noAddons: 'Nessun add-on installato', addonHint: 'Scegli la cartella di un\u2019estensione Chrome decompressa',
    remove: 'Rimuovi', removed: 'Verrà rimosso al prossimo avvio', clear: 'Cancella cronologia', empty: 'Nessuna pagina visitata',
    filter: 'Filtra la cronologia', claude: 'Connessione con Claude', addr: 'Indirizzo', token: 'Token', copy: 'Copia', copied: 'Copiato',
    privTab: 'Privata', loadFail: 'Impossibile caricare' },
  en: { newTab: 'New tab', priv: 'New private tab', history: 'History', settings: 'Settings',
    ph: 'Search or enter an address', engine: 'Search engine', engineHint: '🔒 marks privacy-focused engines',
    lang: 'Language', theme: 'Theme', system: 'Automatic', light: 'Light', dark: 'Dark', addons: 'Add-ons',
    addAddon: 'Add add-on', noAddons: 'No add-ons installed', addonHint: 'Choose an unpacked Chrome extension folder',
    remove: 'Remove', removed: 'Will be removed on next launch', clear: 'Clear history', empty: 'No pages visited',
    filter: 'Filter history', claude: 'Connection with Claude', addr: 'Address', token: 'Token', copy: 'Copy', copied: 'Copied',
    privTab: 'Private', loadFail: 'Cannot load' },
};
let cfg, engines, S = { tabs: [], activeId: null };
const t = (k) => T[cfg ? cfg.lang : 'it'][k];
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };

/* ---- schede e barra ---- */
function renderTabs() {
  const box = $('#tabs'); box.replaceChildren();
  for (const tb of S.tabs) {
    const label = (tb.loading ? '… ' : '') + (tb.incognito ? t('privTab') + ' · ' : '') + (tb.title || t('newTab'));
    box.append(el('div', { className: 'tab' + (tb.id === S.activeId ? ' active' : '') + (tb.incognito ? ' priv' : ''), onclick: () => { closePanel(); api.cmd('activate', tb.id); } },
      el('span', { textContent: label }),
      el('button', { textContent: '✕', title: '×', onclick: (e) => { e.stopPropagation(); api.cmd('closeTab', tb.id); } })));
  }
  box.append(el('button', { className: 'add', textContent: '+', title: t('newTab'), onclick: () => { closePanel(); api.cmd('newTab', false); } }));
}
api.on('state', (s) => {
  S = s; renderTabs();
  $('#back').disabled = !s.canBack; $('#fwd').disabled = !s.canForward;
  const a = s.tabs.find((x) => x.id === s.activeId);
  if (document.activeElement !== $('#url')) $('#url').value = a && !a.url.startsWith('file:') ? a.url : '';
});
api.on('focus-url', () => { closePanel(); $('#url').focus(); $('#url').select(); });
$('#back').onclick = () => api.cmd('back');
$('#fwd').onclick = () => api.cmd('forward');
$('#reload').onclick = () => api.cmd('reload');
$('#url').addEventListener('keydown', (e) => { if (e.key === 'Enter') { closePanel(); api.cmd('go', e.target.value); e.target.blur(); } });
$('#url').addEventListener('focus', (e) => e.target.select());

/* ---- menu ⋯ ---- */
function toggleMenu(force) {
  const m = $('#menu');
  const show = force ?? m.hidden;
  if (show) {
    m.replaceChildren(
      el('button', { textContent: t('newTab'), onclick: () => { toggleMenu(false); closePanel(); api.cmd('newTab', false); } }),
      el('button', { textContent: t('priv'), onclick: () => { toggleMenu(false); closePanel(); api.cmd('newTab', true); } }),
      el('hr'),
      el('button', { textContent: t('history'), onclick: () => { toggleMenu(false); openHistory(); } }),
      el('button', { textContent: t('settings'), onclick: () => { toggleMenu(false); openSettings(); } }));
  }
  m.hidden = !show;
  if (show) api.cmd('overlay', true); else if ($('#panel').hidden) api.cmd('overlay', false);
}
$('#menuBtn').onclick = () => toggleMenu();
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { toggleMenu(false); closePanel(); } });

/* ---- pannelli ---- */
function closePanel() { $('#panel').hidden = true; if ($('#menu').hidden) api.cmd('overlay', false); }
function showPanel(...kids) {
  const p = $('#panel');
  p.replaceChildren(el('div', { className: 'wrap' }, ...kids));
  p.hidden = false; api.cmd('overlay', true);
}
const select = (opts, value, onchange) => {
  const s = el('select', {}, ...opts.map(([v, l]) => el('option', { value: v, textContent: l, selected: v === value })));
  s.onchange = () => onchange(s.value); return s;
};
async function save(patch) { cfg = await api.cmd('settingsSet', patch); }

function openSettings() {
  const engOpts = Object.entries(engines).map(([k, v]) => [k, (v.privacy ? '🔒 ' : '') + v.name]);
  const exts = cfg.extensions.length
    ? cfg.extensions.map((p) => el('div', { className: 'row' }, el('span', { textContent: p.split(/[\\/]/).pop(), title: p }),
        el('button', { className: 'btn ghost', textContent: t('remove'), onclick: async function () { cfg = await api.cmd('extRemove', p); this.textContent = t('removed'); this.disabled = true; } })))
    : [el('div', { className: 'row muted', textContent: t('noAddons') })];
  const copy = (v) => el('button', { className: 'btn ghost', textContent: t('copy'), onclick: function () { navigator.clipboard.writeText(v); this.textContent = t('copied'); } });
  showPanel(
    el('h1', { textContent: t('settings') }),
    el('section', {},
      el('div', { className: 'row' }, el('div', {}, t('engine'), el('small', { textContent: t('engineHint') })),
        select(engOpts, cfg.engine, (v) => save({ engine: v }))),
      el('div', { className: 'row' }, t('lang'),
        select([['it', 'Italiano'], ['en', 'English']], cfg.lang, async (v) => { await save({ lang: v }); renderTabs(); $('#url').placeholder = t('ph'); openSettings(); })),
      el('div', { className: 'row' }, t('theme'),
        select([['system', t('system')], ['light', t('light')], ['dark', t('dark')]], cfg.theme, (v) => save({ theme: v })))),
    el('section', {},
      el('div', { className: 'row' }, el('div', {}, t('addons'), el('small', { textContent: t('addonHint') })),
        el('button', { className: 'btn', textContent: t('addAddon'), onclick: async () => { cfg = await api.cmd('extAdd'); openSettings(); } })),
      ...exts),
    el('section', {},
      el('div', { className: 'row' }, el('b', { textContent: t('claude') })),
      el('div', { className: 'row' }, t('addr'), el('span', { className: 'muted', textContent: `http://127.0.0.1:${cfg.mcpPort}/mcp` }), copy(`http://127.0.0.1:${cfg.mcpPort}/mcp`)),
      el('div', { className: 'row' }, t('token'), el('span', { className: 'muted', textContent: cfg.mcpToken.slice(0, 6) + '…' }), copy(cfg.mcpToken))));
}

async function openHistory() {
  const items = await api.cmd('historyGet');
  const list = el('div');
  const draw = (q = '') => {
    list.replaceChildren();
    const f = items.filter((h) => (h.title + h.url).toLowerCase().includes(q.toLowerCase()));
    if (!f.length) list.append(el('p', { className: 'muted', textContent: t('empty') }));
    for (const h of f) list.append(el('button', { className: 'hist', onclick: () => { closePanel(); api.cmd('go', h.url); } },
      el('b', { textContent: h.title }), el('small', { textContent: h.url + ' — ' + new Date(h.time).toLocaleString(cfg.lang) })));
  };
  const input = el('input', { className: 'field', placeholder: t('filter'), oninput: (e) => draw(e.target.value) });
  showPanel(el('h1', { textContent: t('history') }),
    el('div', { className: 'top' }, input,
      el('button', { className: 'btn ghost', textContent: t('clear'), onclick: async () => { await api.cmd('historyClear'); items.length = 0; draw(); } })),
    el('section', {}, list));
  draw();
}

(async () => {
  const init = await api.cmd('init');
  cfg = init.settings; engines = init.engines;
  document.documentElement.lang = cfg.lang;
  $('#url').placeholder = t('ph');
  renderTabs();
})();
