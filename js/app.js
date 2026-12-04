/* Aplicação: rotas por hash, estado, eventos e ligação entre os componentes. */
(function (G) {
  'use strict';
  const U = G.u, M = G.model, UI = G.ui;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const root = document.documentElement;
  const PAGE = 24;
  const byId = new Map(M.PONTOS.map(p => [p.id, p]));

  const state = {
    favs: U.store.get('pg:favs', []),
    prefs: { mode: U.store.get('pg:case', 'normal'), size: U.store.get('pg:size', 1.375) },
    open: { orixas: true },
    limit: PAGE, lastKey: null, lastCat: null, lastView: null, navCount: 0,
  };
  const favSet = () => new Set(state.favs);

  /* ---------- Toast ---------- */
  let toastTimer;
  G.toast = msg => {
    const t = $('#toast');
    t.innerHTML = `${UI.ico('check')}<span>${U.esc(msg)}</span>`;
    t.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('is-on'), 2600);
  };

  /* ---------- Tema e linha ---------- */
  const mq = window.matchMedia('(prefers-color-scheme: dark)');
  const theme = () => root.dataset.theme || (mq.matches ? 'dark' : 'light');
  const paintTheme = () => $('#themeIco').setAttribute('href', theme() === 'dark' ? '#i-sun' : '#i-moon');

  /* ---------- Rotas ---------- */
  function route() {
    const raw = location.hash.replace(/^#/, '') || '/';
    const i = raw.indexOf('?');
    return { path: i < 0 ? raw : raw.slice(0, i), params: new URLSearchParams(i < 0 ? '' : raw.slice(i + 1)) };
  }
  function setParams(params, replace = true) {
    const qs = params.toString(), h = '#/' + (qs ? '?' + qs : '');
    if (replace) { history.replaceState(null, '', h); render(); } else location.hash = h;
  }

  /* ---------- Render ---------- */
  function renderHome(params) {
    const cat = M.findCat(params.get('cat'));
    const q = params.get('q') || '';
    const favOnly = params.get('fav') === '1';
    const terms = M.searchTerms(q);
    const showTipos = M.HAS_TIPOS && (cat ? cat.mostrarTipos : true);
    const tp = params.get('tipo');
    const tipo = showTipos && M.TIPOS.includes(tp) ? tp : 'Todos';

    let base = M.filter({ q, cat, tipo: 'Todos', favs: favOnly ? favSet() : null });
    if (terms.length) { // quem tem o termo no título vem primeiro
      const inTitle = p => terms.every(t => U.fold(p.titulo).includes(t));
      base = base.filter(inTitle).concat(base.filter(p => !inTitle(p)));
    }
    const counts = Object.fromEntries(M.TIPOS.map(t => [t, base.filter(p => p.tipos.includes(t)).length]));
    const list = tipo === 'Todos' ? base : base.filter(p => p.tipos.includes(tipo));

    const key = [cat && cat.id, q, tipo, favOnly].join('|');
    const animate = key !== state.lastKey;
    if (animate) state.limit = PAGE;
    state.lastKey = key;

    $('#view').innerHTML = UI.homeHTML({ cat, q, favOnly, showTipos, tipo, base, list, counts, shown: list.slice(0, state.limit), terms, favSet: favSet(), line: root.dataset.line, animate });
    document.title = (cat ? cat.nome + ' · ' : '') + 'Pontos de Gira';

    const catKey = (cat && cat.id) + '|' + favOnly;
    if (state.lastView === 'home' && catKey !== state.lastCat) $('#resultados').scrollIntoView({ behavior: 'smooth', block: 'start' });
    else if (state.lastView !== 'home') window.scrollTo(0, 0);
    state.lastCat = catKey; state.lastView = 'home';
  }

  function renderPonto(slug) {
    const p = M.bySlug.get(slug) || null;
    $('#view').innerHTML = UI.pontoHTML(p, state.prefs, favSet());
    document.title = (p ? p.titulo + ' · ' : '') + 'Pontos de Gira';
    window.scrollTo(0, 0);
    state.lastView = 'ponto'; state.lastKey = null; state.lastCat = null;
  }

  function syncNav(r) {
    const onHome = !r.path.startsWith('/ponto/');
    const slug = onHome ? r.params.get('cat') : null;
    const fav = onHome && r.params.get('fav') === '1';
    const active = slug ? M.findCat(slug) : null;
    if (active) state.open[(active.parent || active).slug] = true;

    const cur = (el, on) => on ? el.setAttribute('aria-current', 'page') : el.removeAttribute('aria-current');
    cur($('[data-nav="all"]'), onHome && !slug && !fav);
    const favLink = $('[data-nav="favs"]');
    favLink.hidden = false; cur(favLink, fav);
    $('#favCount').textContent = state.favs.length;
    $$('[data-cat]').forEach(a => cur(a, a.dataset.cat === slug));
    $$('.acc').forEach(a => {
      const open = !!state.open[a.dataset.top];
      a.classList.toggle('is-open', open);
      $('.acc__toggle', a).setAttribute('aria-expanded', String(open));
    });
  }

  function render() {
    const r = route();
    if (r.path.startsWith('/ponto/')) renderPonto(decodeURIComponent(r.path.slice(7)));
    else renderHome(r.params);
    syncNav(r);
    const q = $('#q');
    if (!r.path.startsWith('/ponto/') && document.activeElement !== q) q.value = r.params.get('q') || '';
    $('#clearQ').hidden = !q.value;
  }

  /* ---------- Ações ---------- */
  const pontoUrl = p => location.origin + location.pathname + '#/ponto/' + encodeURIComponent(p.slug);
  const shareText = p => `${p.titulo}\n\n${UI.display(p)}\n\n— Pontos de Gira\n${pontoUrl(p)}`;

  function toggleFav(id) {
    const had = state.favs.includes(id);
    state.favs = had ? state.favs.filter(x => x !== id) : state.favs.concat(id);
    U.store.set('pg:favs', state.favs);
    G.toast(had ? 'Removido dos favoritos.' : 'Salvo nos favoritos.');
    $$(`[data-action="fav"][data-id="${CSS.escape(id)}"]`).forEach(b => {
      b.setAttribute('aria-pressed', String(!had));
      if (b.classList.contains('btn--icon')) b.setAttribute('aria-label', had ? 'Salvar nos favoritos' : 'Remover dos favoritos');
      const l = $('[data-favlabel]', b); if (l) l.textContent = had ? 'Salvar' : 'Salvo';
    });
    if (route().params.get('fav') === '1') render(); else $('#favCount').textContent = state.favs.length;
  }

  function openDrawer() { $('#sidebar').classList.add('is-open'); $('#scrim').classList.add('is-on'); document.body.classList.add('is-locked'); }
  function closeDrawer() { $('#sidebar').classList.remove('is-open'); $('#scrim').classList.remove('is-on'); document.body.classList.remove('is-locked'); }

  const actions = {
    'open-drawer': openDrawer,
    'close-drawer': closeDrawer,
    'open-submit': () => { closeDrawer(); G.submit.open({ titulo: '' }); },
    'suggest-link': el => G.submit.openLink(byId.get(el.dataset.id)),
    partner: () => G.toast('Conecte aqui o seu contato ou formulário de parcerias.'),
    theme: () => { const n = theme() === 'dark' ? 'light' : 'dark'; root.dataset.theme = n; U.store.set('pg:theme', n); paintTheme(); },
    'toggle-acc': el => { state.open[el.dataset.top] = !state.open[el.dataset.top]; syncNav(route()); },
    'clear-q': () => { const p = route().params; p.delete('q'); $('#q').value = ''; setParams(p); $('#q').focus(); },
    'clear-all': () => { $('#q').value = ''; setParams(new URLSearchParams()); },
    tipo: el => { const p = route().params; if (el.dataset.tipo === 'Todos') p.delete('tipo'); else p.set('tipo', el.dataset.tipo); setParams(p); },
    more: () => { state.limit += PAGE; render(); },
    back: () => { if (state.navCount > 0) history.back(); else location.hash = '#/'; },
    fav: el => toggleFav(el.dataset.id),
    copy: async el => {
      const p = byId.get(el.dataset.id);
      try { await navigator.clipboard.writeText(shareText(p)); G.toast('Letra copiada. É só colar.'); }
      catch (e) { G.toast('Não foi possível copiar. Abra o ponto e selecione o texto.'); }
    },
    share: async el => {
      const p = byId.get(el.dataset.id), data = { title: p.titulo, text: p.titulo + ' · Pontos de Gira', url: pontoUrl(p) };
      if (navigator.share) { try { await navigator.share(data); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
      try { await navigator.clipboard.writeText(data.url); G.toast('Link do ponto copiado.'); } catch (e) { G.toast('Não foi possível compartilhar neste navegador.'); }
    },
    case: () => {
      state.prefs.mode = state.prefs.mode === 'normal' ? 'original' : 'normal'; U.store.set('pg:case', state.prefs.mode);
      const p = M.bySlug.get(decodeURIComponent(route().path.slice(7)));
      if (p) $('#lyrics').textContent = state.prefs.mode === 'normal' ? UI.display(p) : p.letra;
      $('#caseLabel').textContent = state.prefs.mode === 'normal' ? 'Aa' : 'AA';
      $('[data-action="case"]').setAttribute('aria-pressed', String(state.prefs.mode === 'original'));
    },
    'size+': () => bump(0.125),
    'size-': () => bump(-0.125),
  };
  function bump(d) {
    state.prefs.size = Math.min(2.25, Math.max(1, +(state.prefs.size + d).toFixed(3)));
    U.store.set('pg:size', state.prefs.size); $('#lyrics').style.fontSize = state.prefs.size + 'rem';
  }

  document.addEventListener('click', e => {
    const el = e.target.closest('[data-action]');
    if (el && actions[el.dataset.action]) { actions[el.dataset.action](el); return; }
    if (e.target.closest('#sidebar a')) closeDrawer(); // navegar fecha a gaveta no mobile
    const dlg = e.target.closest('dialog');
    if (e.target.closest('[data-close]') && dlg) dlg.close();
    else if (e.target.tagName === 'DIALOG') e.target.close(); // clique no fundo
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeDrawer(); });

  /* ---------- Busca ---------- */
  $('#searchForm').addEventListener('submit', e => { e.preventDefault(); $('#q').blur(); });
  $('#q').addEventListener('input', e => {
    const v = e.target.value, r = route();
    const p = r.path === '/' || r.path === '' ? r.params : new URLSearchParams();
    if (v) p.set('q', v); else p.delete('q');
    $('#clearQ').hidden = !v;
    if (r.path.startsWith('/ponto/')) setParams(p, false); // sai da página do ponto e mostra os resultados
    else setParams(p);
  });

  /* ---------- Início ---------- */
  window.addEventListener('hashchange', () => { state.navCount++; render(); });
  mq.addEventListener('change', paintTheme);
  new MutationObserver(paintTheme).observe(root, { attributes: true, attributeFilter: ['data-theme'] });

  $('#countPill').textContent = M.PONTOS.length;
  $('#nav').innerHTML = UI.navHTML();
  paintTheme();
  $('#sideFoot').innerHTML = UI.sideFootHTML();
  render();
})(window.G);
