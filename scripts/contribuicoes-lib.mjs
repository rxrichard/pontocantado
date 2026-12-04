// Leitura e validação dos arquivos em contribuicoes/*.json (usado pelo build e pelo workflow de PR).
import fs from 'node:fs';
import path from 'node:path';

export const GRUPOS = ['Terreiro', 'Culturas e Tradições', 'Orixás', 'Guias de Direita', 'Guias de Esquerda'];
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function validate(c, file) {
  const e = [];
  const bad = m => e.push(`${file}: ${m}`);
  if (typeof c !== 'object' || !c) return [`${file}: não é um objeto JSON`];
  if (c.ponto_slug !== undefined) { // sugestão de link para um ponto já publicado
    if (!c.ponto_slug || !SLUG.test(c.ponto_slug)) bad('"ponto_slug" inválido');
    try { const u = new URL(c.audio); if (!/^https?:$/.test(u.protocol)) throw 0; } catch { bad('"audio" obrigatório e precisa ser um link http(s)'); }
    return e;
  }
  if (!c.titulo || String(c.titulo).trim().length < 2 || c.titulo.length > 140) bad('"titulo" obrigatório (2 a 140 caracteres)');
  if (!c.slug || !SLUG.test(c.slug)) bad('"slug" obrigatório (letras minúsculas, números e hífens)');
  if (!GRUPOS.includes(c.categoria)) bad(`"categoria" deve ser uma de: ${GRUPOS.join(', ')}`);
  if (!c.letra || String(c.letra).trim().length < 10 || c.letra.length > 4000) bad('"letra" obrigatória (10 a 4000 caracteres)');
  if (c.audio) { try { const u = new URL(c.audio); if (!/^https?:$/.test(u.protocol)) throw 0; } catch { bad('"audio" precisa ser um link http(s)'); } }
  if (c.subcategorias && !Array.isArray(c.subcategorias)) bad('"subcategorias" precisa ser uma lista');
  if (c.direitos !== true) bad('"direitos" deve ser true (quem enviou confirmou que pode compartilhar a letra)');
  return e;
}

export function readContribuicoes(root) {
  const dir = path.join(root, 'contribuicoes');
  const items = [], errors = [];
  if (!fs.existsSync(dir)) return { items, errors };
  for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.json')).sort()) {
    try {
      const c = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
      const e = validate(c, `contribuicoes/${f}`);
      if (e.length) errors.push(...e); else items.push(c);
    } catch (err) { errors.push(`contribuicoes/${f}: JSON inválido (${err.message})`); }
  }
  return { items, errors };
}
