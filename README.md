# Pontos de Gira

Site estático (HTML + CSS + JS puro) com pontos cantados de Umbanda. Sem build, sem dependências: abra `index.html` ou publique no GitHub Pages.

## Publicar no GitHub Pages
1. Crie um repositório e envie estes arquivos.
2. Em `js/config.js`, troque `SEU-USUARIO/SEU-REPOSITORIO` pelo seu repositório (necessário para o envio de pontos).
3. Settings > Pages > Deploy from branch > `main` / root.

## Enviar um ponto novo (pull request)
O botão de envio abre um modal; a pessoa preenche título, letra, link do YouTube etc. e é levada ao GitHub para criar um arquivo em `contribuicoes/` via fork + pull request. Não há servidor nem token no código; é preciso ter conta no GitHub.
- `validate-contribuicoes.yml` valida o JSON em cada pull request.
- `build-data.yml` regenera `js/data.js` após o merge em `main`.

## Sugerir link de vídeo para um ponto já publicado
Na página de cada ponto há o botão **Sugerir um link de vídeo**. Ele gera `contribuicoes/link-<ponto>-xxxx.json` (`ponto_slug` + `audio`) e abre o pull request da mesma forma. No build, se o ponto não tem áudio, o link vira o áudio; se já tem, aparece como "Outro link".

## Dados
`data/*.json` são a fonte. Para regenerar `js/data.js`: `node scripts/build-data.mjs`.
