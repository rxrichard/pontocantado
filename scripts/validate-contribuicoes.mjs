// Falha (exit 1) se algum arquivo de contribuicoes/ estiver inválido. Usado no workflow de Pull Request.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readContribuicoes } from './contribuicoes-lib.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { items, errors } = readContribuicoes(root);
if (errors.length) { console.error('Contribuições inválidas:\n' + errors.join('\n')); process.exit(1); }
console.log(`OK: ${items.length} contribuição(ões) válida(s).`);
