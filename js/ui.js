/* Interface: funções que devolvem HTML (componentes reutilizáveis). Todo texto de dados passa por esc(). */
(function (G) {
  'use strict';
  const { esc, hl, plural, sentenceLyrics, excerpt, parseAudio, toqueLabel, mediaIcon } = G.u;
  const M = G.model;

  const ico = (name, size) => `<svg class="ico"${size ? ` width="${size}" height="${size}" style="width:${size}px;height:${size}px"` : ''} aria-hidden="true"><use href="#i-${name}"/></svg>`;
  const tagClass = t => 'tag--' + (t === 'Sustentação' ? 'sustentacao' : t.toLowerCase());
  const tags = p => (p.tipos.length ? `<span class="tags">${p.tipos.map(t => `<span class="tag ${tagClass(t)}">${esc(t)}</span>`).join('')}</span>` : '');
  const href = slug => '#/ponto/' + encodeURIComponent(slug);

  const sentenceCache = new Map();
  const display = p => { if (!sentenceCache.has(p.id)) sentenceCache.set(p.id, sentenceLyrics(p.letra)); return sentenceCache.get(p.id); };

  /* ---------- Card de ponto ---------- */
  function card(p, terms, i, favSet) {
    const media = parseAudio(p.audio);
    const ex = excerpt(display(p), terms);
    const pr = p.principal;
    const nome = pr ? pr.nome : p.grupo, pai = pr ? pr.parent.nome : null, extras = p.subsInfo.length - 1;
    const cor = pr ? M.corDe(pr.nome) : null;
    const meta = [['Toque', toqueLabel(p.toque)], ['Autoria', p.autor], ['Puxador', p.puxador]].filter(x => x[1]);
    const fav = favSet.has(p.id);
    return `<article class="card" style="animation-delay:${Math.min(i, 6) * 40}ms" data-id="${esc(p.id)}">
      <span class="beads card__beads" aria-hidden="true"></span>
      <header class="card__top">
        <span class="cat"><i class="cat__dot"${cor ? ` style="background:${cor}"` : ''}></i><span class="cat__txt"><b>${esc(nome)}</b>${pai ? ' · ' + esc(pai) : ''}${extras > 0 ? ' · +' + extras : ''}</span></span>
        ${tags(p)}
      </header>
      <h3 class="card__title"><a href="${href(p.slug)}">${hl(p.titulo, terms)}</a></h3>
      ${meta.length ? `<dl class="meta">${meta.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>` : ''}
      <div>
        <div class="lyrics" aria-label="Trecho da letra">${ex.before ? '… ' : ''}${hl(ex.text, terms)}${ex.more ? ' …' : ''}</div>
        ${ex.more ? `<a class="card__more" href="${href(p.slug)}">Ler letra completa ${ico('arrow-up-right')}</a>` : ''}
      </div>
      <footer class="card__actions">
        ${media ? `<a class="btn btn--ghost" href="${esc(media.url)}" target="_blank" rel="noopener noreferrer" aria-label="Ouvir “${esc(p.titulo)}” no ${media.label} (abre em nova aba)">${ico(mediaIcon(media.kind), 18)}<span>${media.label}</span></a>` : ''}
        <button class="btn btn--ghost" type="button" data-action="copy" data-id="${esc(p.id)}" aria-label="Copiar letra de “${esc(p.titulo)}”">${ico('copy', 18)}<span>Copiar</span></button>
        <span class="spacer"></span>
        <button class="btn btn--icon" type="button" data-action="share" data-id="${esc(p.id)}" aria-label="Compartilhar “${esc(p.titulo)}”">${ico('share', 19)}</button>
        <button class="btn btn--icon btn--fav" type="button" data-action="fav" data-id="${esc(p.id)}" aria-pressed="${fav}" aria-label="${fav ? 'Remover dos favoritos' : 'Salvar nos favoritos'}">${ico('bookmark', 19)}</button>
      </footer>
    </article>`;
  }

  /* ---------- Sidebar ---------- */
  function navHTML() {
    let h = `<a class="nav-link" href="#/" data-nav="all">${ico('book')}<span>Todos os pontos</span><span class="nav-count">${M.PONTOS.length}</span></a>
      <a class="nav-link" href="#/?fav=1" data-nav="favs" hidden>${ico('bookmark')}<span>Meus favoritos</span><span class="nav-count" id="favCount">0</span></a>
      <p class="nav-label">Categorias</p>`;
    M.TREE.forEach(t => {
      const panel = 'sub-' + t.slug;
      h += `<div class="acc" data-top="${t.slug}">
        <div class="acc__row">
          <a class="nav-link nav-link--top" href="#/?cat=${t.slug}" data-cat="${t.slug}"><span>${esc(t.nome)}</span><span class="nav-count">${M.COUNTS.get(t.id) || 0}</span></a>
          <button class="acc__toggle" type="button" data-action="toggle-acc" data-top="${t.slug}" aria-expanded="false" aria-controls="${panel}" aria-label="Expandir ${esc(t.nome)}">${ico('chev')}</button>
        </div>
        <div class="acc__panel" id="${panel}"><div class="acc__inner"><ul>
          ${t.children.map(c => { const cor = M.corDe(c.nome); return `<li><a class="nav-link nav-link--sub" href="#/?cat=${c.slug}" data-cat="${c.slug}"><i class="dot"${cor ? ` style="--dot:${cor}"` : ''}></i><span>${esc(c.nome)}</span><span class="nav-count">${M.COUNTS.get(c.id) || 0}</span></a></li>`; }).join('')}
        </ul></div></div>
      </div>`;
    });
    return h;
  }

  function sideFootHTML() {
    return `<button class="btn btn--sm btn--side-outline" type="button" data-action="open-submit">${ico('edit', 16)}<span>Enviar um ponto</span></button>`;
  }

  /* ---------- Mídia ---------- */
  function mediaHTML(media) {
    if (!media) return '';
    if (media.kind === 'youtube' && location.protocol !== 'file:') {
      return `<div class="media"><div class="media__frame"><iframe src="${esc(media.embed)}" title="Player do YouTube" loading="lazy" referrerpolicy="strict-origin-when-cross-origin" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen></iframe></div>
        <a class="media__link" href="${esc(media.url)}" target="_blank" rel="noopener noreferrer">${ico('external')} Abrir no YouTube</a></div>`;
    }
    if (media.kind === 'drive' && media.embed) return `<div class="media"><div class="media__frame"><iframe src="${esc(media.embed)}" title="Player do Google Drive" loading="lazy" allow="autoplay"></iframe></div>
        <a class="media__link" href="${esc(media.url)}" target="_blank" rel="noopener noreferrer">${ico('external')} Abrir no Google Drive</a></div>`;
    if (media.kind === 'spotify' && media.embed) return `<div class="media"><iframe class="media__spotify" src="${esc(media.embed)}" title="Player do Spotify" loading="lazy" allow="encrypted-media"></iframe></div>`;
    const nota = media.kind === 'youtube' ? 'O player só funciona com o site publicado (https). Abra o vídeo em nova aba.' : 'Este áudio fica hospedado fora do site e abre em nova aba.';
    return `<div class="media"><div class="media__card"><div><span class="media__ico">${ico(mediaIcon(media.kind))}</span><div><p>Áudio no ${media.label}</p><p>${nota}</p></div></div>
      <a class="btn btn--primary" href="${esc(media.url)}" target="_blank" rel="noopener noreferrer">${ico('external', 16)} Ouvir no ${media.label}</a></div></div>`;
  }

  /* ---------- Parceiros ---------- */
  // Preencha com parceiros reais: { nome, tipo, href }. Vazio mostra espaços reservados.
  const PARCEIROS = [];
  function partnersHTML() {
    const items = PARCEIROS.length ? PARCEIROS : [null, null, null, null];
    return `<section class="container partners-wrap" aria-labelledby="parceiros-t"><div class="partners">
      <div class="partners__head"><p class="eyebrow">Quem sustenta o projeto</p><h2 id="parceiros-t" class="partners__title">Parceiros e apoiadores</h2>
      <p class="partners__lead">Casas, ateliês e projetos que ajudam a manter o acervo gratuito e atualizado.</p></div>
      <ul class="partners__list">${items.map(p => p
        ? `<li class="partner"><span class="partner__mono" aria-hidden="true">${esc(p.nome[0])}</span><a class="partner__name" href="${esc(p.href)}" target="_blank" rel="noopener noreferrer">${esc(p.nome)}</a><span class="partner__kind">${esc(p.tipo)}</span></li>`
        : `<li class="partner"><span class="partner__mono" aria-hidden="true">${ico('plus', 18)}</span><span class="partner__name">Espaço para parceiro</span><span class="partner__kind">Sua marca aqui</span></li>`).join('')}
        <li class="partner partner--cta"><span class="partner__name">Quer apoiar o projeto?</span><button class="btn btn--primary" type="button" data-action="partner">Seja parceiro</button></li>
      </ul></div></section>`;
  }

  /* ---------- Início ---------- */
  const SAUDACAO = { umbanda: 'Okê Arô, Oxóssi · acervo de pontos cantados' };
  const orn = `<div class="orn" aria-hidden="true"><span></span><svg viewBox="0 0 64 64"><use class="sig-u" href="#s-estrela"/><use class="sig-q" href="#s-tridente"/></svg><span></span></div>`;
  const comAudio = () => M.PONTOS.filter(p => p.audio).length;

  function homeHTML(S) {
    const { cat, q, favOnly, showTipos, tipo, base, list, counts, shown, terms, favSet, line, animate } = S;
    const pristine = !cat && !q && !favOnly;
    const hasFilters = !!(cat || q || favOnly || tipo !== 'Todos');
    const title = favOnly ? 'Meus favoritos' : cat ? cat.nome : q ? 'Resultados da busca' : 'Todos os pontos';

    let h = '';
    if (pristine) {
      h += `<section class="hero container" aria-labelledby="titulo">
        <svg class="hero__sigil" viewBox="0 0 64 64" aria-hidden="true"><use class="sig-u" href="#s-estrela"/><use class="sig-q" href="#s-tridente"/></svg>
        <div class="hero__text"><p class="eyebrow">${SAUDACAO.umbanda}</p>
          <h1 id="titulo" class="hero__title">Os pontos que vão com você <em>para a gira</em></h1>
          <p class="hero__lead">Pontos de Umbanda para quem puxa o ponto, para a assistência e para quem está aprendendo a cantar. Busque pelo título ou por um trecho, navegue por orixás e guias, e leve o ponto certo no bolso.</p></div>
        <aside class="stat" aria-label="Tamanho do acervo"><span class="stat__num">${M.PONTOS.length}</span><span class="stat__label">pontos no acervo</span><span class="stat__rule" aria-hidden="true"></span><span class="stat__note">${comAudio()} com áudio para ouvir</span></aside>
      </section><div class="container">${orn}</div>`;
    }

    h += `<section id="resultados" class="toolbar container" aria-label="Filtros e resultados">`;
    if (showTipos || hasFilters) {
      h += `<div class="toolbar__row">`;
      if (showTipos) {
        h += `<div class="seg" role="group" aria-label="Filtrar por tipo de ponto">${[['Todos', base.length]].concat(M.TIPOS.map(t => [t, counts[t] || 0])).map(([t, n]) =>
          `<button class="seg__btn" type="button" data-action="tipo" data-tipo="${t}" aria-pressed="${tipo === t}">${t}<span class="seg__n">${n}</span></button>`).join('')}</div>`;
      }
      if (hasFilters) h += `<button class="btn btn--text" type="button" data-action="clear-all">Limpar filtros</button>`;
      h += `</div>`;
    }
    h += `<div class="results"><div>${cat && cat.parent ? `<p class="eyebrow">${esc(cat.parent.nome)}</p>` : ''}<h2 class="results__title">${esc(title)}${q && cat ? ` <span style="color:var(--muted)">· “${esc(q)}”</span>` : ''}</h2></div>
      <p class="results__meta" aria-live="polite">${list.length} ${plural(list.length, 'ponto', 'pontos')}${q && !cat ? ` para “${esc(q)}”` : ''}</p></div></section>`;

    h += `<section class="container" aria-label="Pontos cantados">`;
    if (!list.length) {
      h += `<div class="empty">${ico('search')}<h3>${favOnly ? 'Nenhum favorito por aqui' : 'Nenhum ponto encontrado'}</h3>
        <p>${favOnly ? 'Toque no marcador de um ponto para guardá-lo e ele aparece nesta lista.' : 'Tente outro trecho da letra, o nome do orixá ou do guia, ou remova algum filtro. Se o ponto não está no acervo, você pode enviá-lo.'}</p>
        <div class="empty__actions"><button class="btn btn--ghost" type="button" data-action="clear-all">Ver todos os pontos</button>${favOnly ? '' : `<button class="btn btn--primary" type="button" data-action="open-submit">${ico('edit', 16)} Enviar este ponto</button>`}</div></div>`;
    } else {
      h += `<div class="grid${animate ? ' grid--anim' : ''}">${shown.map((p, i) => card(p, terms, i % 24, favSet)).join('')}</div>`;
      if (shown.length < list.length) h += `<div class="more"><p>Mostrando ${shown.length} de ${list.length}</p><button class="btn btn--ghost btn--block" style="width:auto;padding:0 24px" type="button" data-action="more">Mostrar mais ${Math.min(24, list.length - shown.length)} pontos</button></div>`;
    }
    return h + `</section>` + partnersHTML();
  }

  /* ---------- Página do ponto ---------- */
  function pontoHTML(p, prefs, favSet) {
    if (!p) return `<div class="empty container" style="max-width:560px;margin:80px auto"><h3>Ponto não encontrado</h3><p>Este endereço não corresponde a nenhum ponto do acervo.</p><a class="btn btn--primary" href="#/">Ver todos os pontos</a></div>`;
    const media = parseAudio(p.audio), fav = favSet.has(p.id);
    const meta = [['Toque', toqueLabel(p.toque)], ['Categoria', p.grupo], ['Autoria', p.autor], ['Puxador', p.puxador]].filter(x => x[1]);
    const related = M.PONTOS.filter(x => x.id !== p.id && (p.principal ? x.catIds.has(p.principal.id) : x.grupo === p.grupo)).slice(0, 3);
    const chips = p.subsInfo.length
      ? p.subsInfo.map(s => { const c = M.corDe(s.nome); return `<a class="chip" href="#/?cat=${s.slug}"><i class="cat__dot"${c ? ` style="background:${c}"` : ''}></i>${esc(s.nome)}</a>`; }).join('')
      : `<span class="chip">${esc(p.grupo)}</span>`;
    return `<article class="ponto">
      <header>
        <button class="btn btn--text backbtn" type="button" data-action="back">${ico('arrow-left', 16)} Voltar</button>
        <div class="ponto__chips">${chips}${p.tipos.map(t => `<span class="tag ${tagClass(t)}">${esc(t)}</span>`).join('')}</div>
        <h1 class="ponto__title">${esc(p.titulo)}</h1>
        ${meta.length ? `<dl class="infobox">${meta.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>` : ''}
      </header>
      ${mediaHTML(media)}
      ${(p.extras || []).length ? `<ul class="extras">${p.extras.map(x => { const m = parseAudio(x); return `<li><a href="${esc(x)}" target="_blank" rel="noopener noreferrer">${ico('external', 14)} Outro link no ${esc(m ? m.label : 'site externo')}</a></li>`; }).join('')}</ul>` : ''}
      <p class="suggest"><button class="btn btn--text" type="button" data-action="suggest-link" data-id="${esc(p.id)}">${ico('edit', 16)} ${media ? 'Sugerir outro link' : 'Sugerir um link de vídeo'}</button></p>
      <section class="letra" aria-label="Letra"><span class="beads" aria-hidden="true"></span>
        <div class="letra__bar">
          <button class="btn btn--primary" type="button" data-action="copy" data-id="${esc(p.id)}">${ico('copy', 16)} Copiar letra</button>
          <button class="btn btn--ghost" type="button" data-action="share" data-id="${esc(p.id)}">${ico('share', 16)} Compartilhar</button>
          <button class="btn btn--ghost btn--fav" type="button" data-action="fav" data-id="${esc(p.id)}" aria-pressed="${fav}">${ico('bookmark', 16)} <span data-favlabel>${fav ? 'Salvo' : 'Salvar'}</span></button>
          <span class="spacer"></span>
          <div class="letra__tools" role="group" aria-label="Aparência da letra">
            <button class="btn btn--ghost btn--sm" type="button" data-action="case" aria-pressed="${prefs.mode === 'original'}" title="Alternar entre caixa normal e maiúsculas originais">${ico('case', 18)} <span id="caseLabel">${prefs.mode === 'normal' ? 'Aa' : 'AA'}</span></button>
            <button class="btn btn--ghost btn--sm btn--icon" type="button" data-action="size-" aria-label="Diminuir letra">${ico('minus', 16)}</button>
            <button class="btn btn--ghost btn--sm btn--icon" type="button" data-action="size+" aria-label="Aumentar letra">${ico('plus', 16)}</button>
          </div>
        </div>
        <div class="lyrics" id="lyrics" style="font-size:${prefs.size}rem">${esc(prefs.mode === 'normal' ? display(p) : p.letra)}</div>
      </section>
      ${related.length ? `<section class="related" aria-labelledby="rel-t"><h2 id="rel-t">Mais em ${esc(p.principal ? p.principal.nome : p.grupo)}</h2><div class="grid">${related.map((r, i) => card(r, [], i, favSet)).join('')}</div></section>` : ''}
    </article>`;
  }

  G.ui = { ico, display, card, navHTML, sideFootHTML, homeHTML, pontoHTML };
})(window.G);
