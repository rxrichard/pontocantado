/* Envio de um ponto novo: monta o arquivo JSON e abre o editor do GitHub já preenchido.
   Quem envia confirma lá ("Propose new file" → "Create pull request"), então o GitHub cria o fork e o PR.
   Nenhum token fica neste código: o site é estático e público. */
(function (G) {
  'use strict';
  const { esc, slugify, fold } = G.u;
  const M = G.model;
  const CFG = window.GIRA_CONFIG || {};
  const $ = (s, r = document) => r.querySelector(s);

  const dlg = $('#submitDlg'), form = $('#subForm'), done = $('#subDone');
  const f = { titulo: $('#s-titulo'), cat: $('#s-cat'), sub: $('#s-sub'), toque: $('#s-toque'), tipo: $('#s-tipo'),
    letra: $('#s-letra'), audio: $('#s-audio'), autor: $('#s-autor'), por: $('#s-por'), direitos: $('#s-direitos') };
  const err = $('#subErr'), warn = $('#subWarn');

  // categorias
  f.cat.innerHTML = '<option value="">Escolha…</option>' + M.TREE.map(t => `<option value="${esc(t.nome)}">${esc(t.nome)}</option>`).join('');
  function fillSubs() {
    const t = M.TREE.find(x => x.nome === f.cat.value);
    f.sub.innerHTML = '<option value="">Nenhuma</option>' + (t ? t.children.map(c => `<option value="${esc(c.nome)}">${esc(c.nome)}</option>`).join('') : '');
    f.sub.disabled = !t;
  }
  f.cat.addEventListener('change', fillSubs); fillSubs();
  f.letra.addEventListener('input', () => { $('#s-count').textContent = f.letra.value.length + ' / 3000'; });

  const configured = () => !!CFG.repo && !/SEU-/i.test(CFG.repo) && /^[\w.-]+\/[\w.-]+$/.test(CFG.repo);
  const show = (el, msg) => { el.textContent = msg || ''; el.hidden = !msg; };

  function build() {
    const norm = s => s.replace(/\r\n?/g, '\n').trim();
    const titulo = f.titulo.value.trim();
    const slug = (slugify(titulo).slice(0, 60) || 'ponto') + '-' + Math.random().toString(36).slice(2, 6);
    const obj = {
      titulo, slug, categoria: f.cat.value,
      subcategorias: f.sub.value ? [f.sub.value] : [],
      toque: f.toque.value, tipo: f.tipo.value,
      letra: norm(f.letra.value), audio: f.audio.value.trim(),
      autor: f.autor.value.trim(), enviado_por: f.por.value.trim(),
      direitos: true, enviado_em: new Date().toISOString().slice(0, 10),
    };
    Object.keys(obj).forEach(k => { if (obj[k] === '' || (Array.isArray(obj[k]) && !obj[k].length)) delete obj[k]; });
    const json = JSON.stringify(obj, null, 2) + '\n';
    const path = `${CFG.pasta || 'contribuicoes'}/${slug}.json`;
    const url = `https://github.com/${CFG.repo}/new/${CFG.branch || 'main'}?filename=${encodeURIComponent(path)}&value=${encodeURIComponent(json)}`;
    return { obj, json, path, url };
  }

  function validate() {
    if (f.titulo.value.trim().length < 2) return ['Informe o título do ponto.', f.titulo];
    if (!f.cat.value) return ['Escolha a categoria.', f.cat];
    if (f.letra.value.trim().length < 10) return ['Escreva a letra do ponto (pelo menos 10 caracteres).', f.letra];
    const a = f.audio.value.trim();
    if (a) { try { if (!/^https?:$/.test(new URL(a).protocol)) throw 0; } catch (e) { return ['O link do áudio precisa começar com http:// ou https://.', f.audio]; } }
    if (!f.direitos.checked) return ['Marque a confirmação sobre a letra para continuar.', f.direitos];
    return null;
  }

  form.addEventListener('submit', e => {
    e.preventDefault();
    const bad = validate();
    if (bad) { show(err, bad[0]); bad[1].focus(); return; }
    show(err, '');
    const b = build();
    $('#subPreview').textContent = b.json;
    const go = $('#subGo');
    const ok = configured();
    go.href = ok ? b.url : '#';
    go.setAttribute('aria-disabled', String(!ok));
    go.style.pointerEvents = ok ? '' : 'none'; go.style.opacity = ok ? '' : '.5';
    show($('#subSetup'), ok ? '' : 'O repositório ainda não foi configurado. Abra js/config.js e preencha "repo" (usuario/repositorio). Enquanto isso, use “Copiar arquivo”.');
    const notes = [];
    if (b.url.length > 7500) notes.push('A letra é longa: se o GitHub abrir o arquivo incompleto, use “Copiar arquivo” e cole o conteúdo lá.');
    if (M.PONTOS.some(p => fold(p.titulo) === fold(b.obj.titulo))) notes.push('Já existe um ponto com este título no acervo. Confira se não é o mesmo antes de enviar.');
    show($('#subLong'), notes.join(' '));
    G.submit._last = b;
    form.hidden = true; done.hidden = false;
    $('#subTitle').textContent = 'Enviar um ponto';
    done.scrollIntoView({ block: 'start' });
  });

  $('#subBack').addEventListener('click', () => { done.hidden = true; form.hidden = false; f.titulo.focus(); });
  $('#subCopy').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(G.submit._last.json); G.toast('Arquivo copiado. Cole no GitHub.'); }
    catch (e) { G.toast('Não foi possível copiar. Selecione o texto da prévia.'); }
  });

  /* ---- Sugerir link de vídeo para um ponto já publicado ---- */
  const ld = $('#linkDlg'), lf = $('#linkForm'), lDone = $('#linkDone'), lUrl = $('#l-url'), lErr = $('#linkErr');
  let linkLast = null;
  lf.addEventListener('submit', e => {
    e.preventDefault();
    const a = lUrl.value.trim();
    try { if (!/^https?:$/.test(new URL(a).protocol)) throw 0; } catch (x) { show(lErr, 'Cole um link completo, começando com https://'); lUrl.focus(); return; }
    show(lErr, '');
    const p = linkLast.ponto;
    const obj = { ponto_slug: p.slug, ponto_titulo: p.titulo, audio: a, enviado_por: $('#l-por').value.trim(), enviado_em: new Date().toISOString().slice(0, 10) };
    if (!obj.enviado_por) delete obj.enviado_por;
    const json = JSON.stringify(obj, null, 2) + '\n';
    const path = `${CFG.pasta || 'contribuicoes'}/link-${p.slug.slice(0, 50)}-${Math.random().toString(36).slice(2, 6)}.json`;
    linkLast.json = json;
    $('#linkPreview').textContent = json;
    const go = $('#linkGo'), ok = configured();
    go.href = ok ? `https://github.com/${CFG.repo}/new/${CFG.branch || 'main'}?filename=${encodeURIComponent(path)}&value=${encodeURIComponent(json)}` : '#';
    go.style.pointerEvents = ok ? '' : 'none'; go.style.opacity = ok ? '' : '.5';
    show($('#linkSetup'), ok ? '' : 'O repositório ainda não foi configurado. Abra js/config.js e preencha "repo". Enquanto isso, use “Copiar arquivo”.');
    lf.hidden = true; lDone.hidden = false;
  });
  $('#linkBack').addEventListener('click', () => { lDone.hidden = true; lf.hidden = false; lUrl.focus(); });
  $('#linkCopy').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(linkLast.json); G.toast('Arquivo copiado. Cole no GitHub.'); }
    catch (e) { G.toast('Não foi possível copiar. Selecione o texto da prévia.'); }
  });

  G.submit = {
    openLink(p) {
      linkLast = { ponto: p }; lf.reset(); lDone.hidden = true; lf.hidden = false; show(lErr, '');
      $('#linkPonto').textContent = '“' + p.titulo + '”';
      ld.showModal(); setTimeout(() => lUrl.focus(), 30);
    },
    /** Abre o formulário; opcionalmente já com o título (ex.: o que a pessoa buscou). */
    open(opts = {}) {
      done.hidden = true; form.hidden = false; show(err, ''); show(warn, '');
      if (opts.titulo && !f.titulo.value) f.titulo.value = opts.titulo;
      dlg.showModal();
      setTimeout(() => (f.titulo.value ? f.letra : f.titulo).focus(), 30);
    },
  };
})(window.G);
