/* Modelo de dados: categorias, pontos, contagens e filtro. Lê window.GIRA_DATA (js/data.js). */
(function (G) {
  'use strict';
  const { fold, niceTitle } = G.u;
  const D = window.GIRA_DATA;

  const TREE = D.tree;
  const TIPOS = ['Chamada', 'Subida', 'Sustentação'];
  const HAS_TIPOS = !!D.hasTipos;

  const catById = new Map();
  TREE.forEach(t => { catById.set(t.id, Object.assign({}, t, { parent: null })); t.children.forEach(c => catById.set(c.id, Object.assign({}, c, { parent: t }))); });
  const ORDEM = new Map(TREE.flatMap(t => t.children).map((c, i) => [c.id, i]));
  const catBySlug = new Map([...catById.values()].map(c => [c.slug, c]));
  const topByName = new Map(TREE.map(t => [t.nome, t]));
  const findCat = slug => catBySlug.get(slug) || null;

  // Cor de identificação (ponto discreto), por nome; o resto usa o ocre da linha.
  const CORES = { 'oxalá': '#E8E6F0', 'yemanjá': '#6FB3E0', oxum: '#E3B341', ogum: '#4C7BD9', 'xangô': '#C0553B', 'oxóssi': '#4FA36A',
    'iansã': '#E8895F', 'nanã': '#9A7BC7', 'obaluaê': '#B3A28C', omolu: '#B3A28C', exu: '#D6453D', 'exu mirim': '#E8895F',
    'pomba gira': '#C2417B', 'preto-velho': '#A8A29A', caboclos: '#C9A24B', 'erê': '#E8A0C0', malandros: '#E3B341', 'guardiões': '#B33A3A' };
  const corDe = nome => CORES[String(nome).toLowerCase()] || null;

  const PONTOS = D.pontos.map(p => {
    const subs = p.subs.map(id => catById.get(id)).filter(Boolean).sort((a, b) => ORDEM.get(a.id) - ORDEM.get(b.id));
    const top = topByName.get(p.grupo) || null;
    return Object.assign({}, p, {
      titulo: niceTitle(p.titulo), top, subsInfo: subs, principal: subs[0] || null,
      catIds: new Set([top && top.id, ...subs.map(s => s.id), ...subs.map(s => s.parent.id)].filter(Boolean)),
      hay: fold([p.titulo, p.letra, p.grupo, p.toque, ...subs.map(s => s.nome)].join(' ')),
    });
  });
  const bySlug = new Map(PONTOS.map(p => [p.slug, p]));
  const COUNTS = new Map();
  PONTOS.forEach(p => p.catIds.forEach(id => COUNTS.set(id, (COUNTS.get(id) || 0) + 1)));

  const searchTerms = q => fold(q.trim()).split(/\s+/).filter(Boolean);
  /** Filtra por busca (todos os termos), categoria, tipo e favoritos. */
  function filter({ q = '', cat = null, tipo = 'Todos', favs = null }) {
    const terms = searchTerms(q);
    return PONTOS.filter(p => (!cat || p.catIds.has(cat.id)) && (!favs || favs.has(p.id)) && (tipo === 'Todos' || p.tipos.includes(tipo)) && terms.every(t => p.hay.includes(t)));
  }

  G.model = { TREE, TIPOS, HAS_TIPOS, catById, findCat, corDe, PONTOS, bySlug, COUNTS, searchTerms, filter };
})(window.G);
