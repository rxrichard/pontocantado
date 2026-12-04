/* Utilidades: texto (acentos, destaque, caixa), mídia (links de áudio) e armazenamento. */
(function (G) {
  'use strict';

  /** Remove acentos e caixa mantendo o mesmo comprimento do original. */
  const fold = s => Array.from(String(s ?? ''), c => c.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()).join('');
  const slugify = s => fold(s).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const plural = (n, a, b) => (n === 1 ? a : b);

  /** HTML escapado com os termos da busca dentro de <mark>. */
  function hl(text, terms) {
    text = String(text ?? '');
    if (!terms || !terms.length) return esc(text);
    const ft = fold(text), ranges = [];
    for (const t of terms) { let i = 0, j; while ((j = ft.indexOf(t, i)) > -1) { ranges.push([j, j + t.length]); i = j + t.length; } }
    if (!ranges.length) return esc(text);
    ranges.sort((a, b) => a[0] - b[0]);
    const merged = [ranges[0].slice()];
    for (const r of ranges.slice(1)) { const l = merged[merged.length - 1]; if (r[0] <= l[1]) l[1] = Math.max(l[1], r[1]); else merged.push(r.slice()); }
    let out = '', pos = 0;
    for (const [a, b] of merged) { out += esc(text.slice(pos, a)) + '<mark>' + esc(text.slice(a, b)) + '</mark>'; pos = b; }
    return out + esc(text.slice(pos));
  }

  const SMALL = new Set(['de', 'da', 'do', 'dos', 'das', 'e', 'a', 'o', 'as', 'os', 'em', 'no', 'na', 'nos', 'nas', 'pra', 'pro', 'para', 'por', 'com', 'que', 'um', 'uma', 'ao', 'à']);
  const isShouting = s => {
    const letters = s.replace(/[^\p{L}]/gu, '');
    if (letters.length < 3) return false;
    const upper = letters.replace(/[^\p{Lu}]/gu, '').length;
    return upper / letters.length > 0.8 || upper === 0;
  };

  /** Título em caixa de título quando vem TODO EM MAIÚSCULAS ou todo em minúsculas. */
  function niceTitle(raw) {
    const s = String(raw ?? '').trim();
    if (!s || !isShouting(s)) return s;
    const cap = w => w.charAt(0).toLocaleUpperCase('pt-BR') + w.slice(1);
    const toks = s.toLocaleLowerCase('pt-BR').split(/(\s+)/);
    const first = toks.findIndex(t => !/^\s+$/.test(t));
    return toks.map((tok, i) => {
      if (/^\s+$/.test(tok)) return tok;
      if (i !== first && SMALL.has(tok)) return tok;
      return tok.split('-').map(cap).join('-');
    }).join('');
  }

  const NOMES = ['Oxalá', 'Oxum', 'Ogum', 'Ogunhê', 'Iemanjá', 'Yemanjá', 'Janaína', 'Xangô', 'Iansã', 'Oxóssi', 'Exu', 'Exus',
    'Pombagira', 'Pomba-Gira', 'Pomba Gira', 'Omolu', 'Obaluaê', 'Nanã', 'Oxumaré', 'Logunã', 'Obá', 'Egunitá',
    'Aruanda', 'Umbanda', 'Quimbanda', 'Zambi', 'Olorum', 'Jurema', 'Deus', 'Jesus', 'Cristo', 'Maria', 'Padilha',
    'Calunga', 'Brasil', 'Maria Padilha', 'Tranca-Rua', 'Tranca Rua', 'Zé Pelintra', 'Pai Joaquim', 'Vovó', 'Vovô',
    'Nossa Senhora', 'Santa Bárbara', 'São Jorge', 'São Cosme', 'São Damião', 'Cosme', 'Damião', 'Mojubá', 'Laroiê',
    'Kaô', 'Kabecilê', 'Odoyá', 'Okê', 'Arô', 'Ê', 'Axé', 'Saravá'];
  const NOMES_RE = new RegExp('(?<![\\p{L}])(' + NOMES.map(n => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).sort((a, b) => b.length - a.length).join('|') + ')(?![\\p{L}])', 'giu');
  const NOMES_MAP = new Map(NOMES.map(n => [n.toLocaleLowerCase('pt-BR'), n]));

  /** Converte letra TODA EM MAIÚSCULAS para caixa de frase legível (nomes próprios mantidos). */
  function sentenceLyrics(letra) {
    return String(letra).split('\n').map(line => {
      if (!line.trim() || !isShouting(line)) return line;
      let l = line.toLocaleLowerCase('pt-BR');
      l = l.replace(NOMES_RE, m => NOMES_MAP.get(m.toLocaleLowerCase('pt-BR')) ?? m);
      l = l.replace(/\((\d+)\s*x\)/gi, '($1x)');
      return l.replace(/^(\P{L}*)(\p{L})/u, (_, pre, c) => pre + c.toLocaleUpperCase('pt-BR'));
    }).join('\n');
  }

  /** Trecho curto da letra para o card, ancorado na primeira linha que casa com a busca. */
  function excerpt(letra, terms, max = 6) {
    const lines = letra.split('\n').filter(l => l.trim());
    if (!lines.length) return { text: '', more: false, before: false };
    let start = 0;
    if (terms.length) {
      const i = lines.findIndex(l => terms.some(t => fold(l).includes(t)));
      if (i > 1) start = i - 1;
    }
    return { text: lines.slice(start, start + max).join('\n'), more: start + max < lines.length, before: start > 0 };
  }

  /* ---- Mídia ---- */
  const TOQUES = { ijexa: 'Ijexá', congo: 'Congo', samba: 'Samba', nago: 'Nagô', barravento: 'Barravento' };
  const toqueLabel = t => (t ? TOQUES[t] ?? t : null);

  /** Só YouTube e Spotify têm player embutido; TikTok/Instagram viram botão de link. */
  function parseAudio(url) {
    if (!url) return null;
    let u; try { u = new URL(url); } catch (e) { return null; }
    const host = u.hostname.replace(/^www\.|^m\./, '');
    const yt = id => ({ kind: 'youtube', label: 'YouTube', url, id, embed: 'https://www.youtube-nocookie.com/embed/' + id + '?rel=0' });
    if (host === 'youtu.be') { const id = u.pathname.slice(1).split('/')[0]; return id ? yt(id) : null; }
    if (host === 'youtube.com' || host === 'music.youtube.com') {
      const id = u.searchParams.get('v') || (u.pathname.match(/^\/(?:shorts|embed|live)\/([\w-]{6,})/) || [])[1];
      return id ? yt(id) : { kind: 'link', label: 'YouTube', url };
    }
    if (host === 'open.spotify.com') {
      const m = u.pathname.match(/\/(track|episode|album|playlist)\/(\w+)/);
      return { kind: 'spotify', label: 'Spotify', url, embed: m ? 'https://open.spotify.com/embed/' + m[1] + '/' + m[2] : null };
    }
    if (host === 'drive.google.com' || host === 'docs.google.com') {
      const id = (u.pathname.match(/\/d\/([\w-]+)/) || [])[1] || u.searchParams.get('id');
      return { kind: 'drive', label: 'Google Drive', url, embed: id ? 'https://drive.google.com/file/d/' + id + '/preview' : null };
    }
    if (host.endsWith('tiktok.com')) return { kind: 'tiktok', label: 'TikTok', url };
    if (host.endsWith('instagram.com')) return { kind: 'instagram', label: 'Instagram', url };
    return { kind: 'link', label: 'Ouvir', url };
  }
  const mediaIcon = kind => (kind === 'youtube' ? 'youtube' : kind === 'instagram' ? 'instagram' : 'music');

  /* ---- Armazenamento seguro ---- */
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* sem persistência */ } },
  };

  G.u = { fold, slugify, esc, plural, hl, niceTitle, sentenceLyrics, excerpt, TOQUES, toqueLabel, parseAudio, mediaIcon, store };
})((window.G = window.G || {}));
