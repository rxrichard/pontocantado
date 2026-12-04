// Gera js/data.js juntando data/*.json e contribuicoes/*.json.
// Uso: node scripts/build-data.mjs   (Node 18+, sem dependências)
//
// data/pontos.json                 obrigatório
// data/categorias.json             obrigatório
// data/ponto_subcategorias.json    obrigatório   [{ ponto_id, subcategoria }]
// data/ponto_classificacoes.json   opcional      [{ ponto_id, classificacao }]
// contribuicoes/*.json             opcional      um ponto por arquivo (veja contribuicoes/README.md)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readContribuicoes } from './contribuicoes-lib.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (f, required = true) => {
  const p = path.join(root, 'data', f);
  if (!fs.existsSync(p)) { if (required) throw new Error(`Arquivo obrigatório ausente: data/${f}`); return null; }
  return JSON.parse(fs.readFileSync(p, 'utf8'));
};
const fold = s => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
const slug = s => fold(s).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const tidy = s => String(s ?? '').replace(/\r\n?/g, '\n').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();

const pontos = read('pontos.json');
const categorias = read('categorias.json');
const rels = read('ponto_subcategorias.json');
const classRels = read('ponto_classificacoes.json', false);

// ---- árvore de categorias ----
const tops = categorias.filter(c => !c.parent_id).sort((a, b) => a.ordem - b.ordem);
const tree = tops.map(t => ({
  id: t.id, nome: t.nome, slug: slug(t.nome), mostrarTipos: !!t.mostrar_filtros_classificacao,
  children: categorias.filter(c => c.parent_id === t.id).sort((a, b) => a.ordem - b.ordem)
    .map(c => ({ id: c.id, nome: c.nome, slug: slug(c.nome), mostrarTipos: !!c.mostrar_filtros_classificacao })),
}));
const idByName = new Map();
categorias.filter(c => c.parent_id).forEach(c => idByName.set(fold(c.nome), c.id));
const ALIAS = { 'geral (todos orixas)': 'gerais (todos orixas)' };
const resolveSub = n => idByName.get(fold(n)) ?? idByName.get(ALIAS[fold(n)] ?? '') ?? null;

const subsBy = new Map();
for (const r of rels) {
  const id = resolveSub(r.subcategoria); if (!id) continue;
  const l = subsBy.get(r.ponto_id) ?? []; if (!l.includes(id)) l.push(id); subsBy.set(r.ponto_id, l);
}
const TIPOS = { chamada: 'Chamada', subida: 'Subida', elevacao: 'Subida', sustentacao: 'Sustentação' };
const tiposBy = new Map();
for (const r of classRels ?? []) {
  const t = TIPOS[fold(r.classificacao ?? r.tipo ?? r.nome ?? r.classificacao_nome)]; if (!t) continue;
  const l = tiposBy.get(r.ponto_id) ?? []; if (!l.includes(t)) l.push(t); tiposBy.set(r.ponto_id, l);
}

const out = pontos.filter(p => !p.status || p.status === 'approved').map(p => ({
  id: p.id, slug: p.slug, titulo: tidy(p.nome), grupo: p.categoria, subs: subsBy.get(p.id) ?? [],
  toque: p.toque || null, letra: tidy(p.letra), audio: p.audio || null,
  autor: tidy(p.autor) || null, puxador: tidy(p.puxador) || null, tipos: tiposBy.get(p.id) ?? [], ordem: p.ordem ?? 0,
}));

// ---- contribuições aprovadas (arquivos que entraram na pasta via Pull Request) ----
const { items, errors } = readContribuicoes(root);
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
const used = new Set(out.map(p => p.slug));
const links = items.filter(c => c.ponto_slug);
for (const c of items.filter(c => !c.ponto_slug)) {
  let s = c.slug; while (used.has(s)) s += '-2'; used.add(s);
  out.push({
    id: 'contrib-' + s, slug: s, titulo: tidy(c.titulo), grupo: c.categoria,
    subs: (c.subcategorias ?? []).map(resolveSub).filter(Boolean),
    toque: c.toque ? fold(c.toque) : null, letra: tidy(c.letra), audio: c.audio || null,
    autor: tidy(c.autor) || null, puxador: null,
    tipos: c.tipo && TIPOS[fold(c.tipo)] ? [TIPOS[fold(c.tipo)]] : [], ordem: 9999, contribuicao: true,
  });
}

// ---- links sugeridos para pontos já publicados: o primeiro preenche o áudio vazio, os demais viram "outros links" ----
const bySlug = new Map(out.map(p => [p.slug, p]));
const semPonto = [];
for (const c of links) {
  const p = bySlug.get(c.ponto_slug);
  if (!p) { semPonto.push(c.ponto_slug); continue; }
  if (!p.audio) p.audio = c.audio;
  else if (p.audio !== c.audio && !(p.extras ?? []).includes(c.audio)) (p.extras ??= []).push(c.audio);
}
if (semPonto.length) console.warn('[dados] sugestões de link para pontos inexistentes (ignoradas):', semPonto.join(', '));

const data = { tree, hasTipos: tiposBy.size > 0 || out.some(p => p.tipos.length), pontos: out };
fs.writeFileSync(path.join(root, 'js', 'data.js'), `/* Gerado por scripts/build-data.mjs — não edite à mão. */\nwindow.GIRA_DATA=${JSON.stringify(data)};\n`);
console.log(`[dados] ${out.length} pontos (${items.length - links.length} de contribuições, ${links.length} links sugeridos), ${tree.length} categorias.`);
