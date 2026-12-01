/* =========================================================
   EXTRAS DO SITE E DO LEITOR   (arquivo NOVO: assets/js/extras.js)

   - Leitor: largura do texto, altura da linha, justificar, recuo e
     espessura da fonte (linhas novas dentro do botão Formatting)
   - Tradução da página (Google Tradutor): no Formatting do capítulo
     e no painel Format da home/histórias
   - Capítulo: tempo de leitura, botão "continuar de onde parou",
     marca de capítulo lido
   - Página da história: ✓ nos capítulos já lidos
   - Home: faixa "Continue reading" e aviso do site (announcement)
   - Botão "voltar ao topo"
   ========================================================= */
(function () {
  'use strict';
  var root = document.documentElement;
  function $(s, c) { return (c || document).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); }
  function get(k, d) { try { var v = localStorage.getItem(k); return v === null ? d : v; } catch (e) { return d; } }
  function set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function el(tag, cls, txt) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (txt != null) e.textContent = txt;
    return e;
  }
  function safeUrl(u) { return typeof u === 'string' && u.charAt(0) === '/' && u.charAt(1) !== '/' ? u : '/'; }
  function norm(p) { return String(p).replace(/\/index\.html$/, '/').replace(/\.html$/, '').replace(/\/+$/, ''); }
  var reduce = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  function smooth() { return reduce ? 'auto' : 'smooth'; }

  var rr = $('#reader-root'), kind = rr && rr.dataset.kind;

  /* =========================================================
     OPÇÕES DO LEITOR  (largura, altura da linha, alinhamento, recuo, espessura)
     Cada uma vira um atributo no <html> (data-width, data-lh...) que o extras.css usa.
     ========================================================= */
  var OPTS = [
    { key: 'width',  label: 'Text Width:',  def: 'normal', vals: ['narrow', 'normal', 'wide'], names: { narrow: 'Narrow', normal: 'Normal', wide: 'Wide' } },
    { key: 'lh',     label: 'Line Height:', def: 'normal', vals: ['tight', 'normal', 'loose'], names: { tight: 'Tight', normal: 'Normal', loose: 'Loose' } },
    { key: 'align',  label: 'Alignment:',   def: 'left',   vals: ['left', 'justify'],          names: { left: 'Left', justify: 'Justified' } },
    { key: 'indent', label: 'Indent:',      def: 'off',    vals: ['off', 'on'],                names: { off: 'Off', on: 'On' } },
    { key: 'weight', label: 'Text Weight:', def: 'normal', vals: ['normal', 'bold'],           names: { normal: 'Normal', bold: 'Bold' } }
  ];
  function cur(o) { var v = get('reader_' + o.key, o.def); return o.vals.indexOf(v) > -1 ? v : o.def; }

  function buildReaderRows(body) {
    /* o "Line Spacing" que já existia muda só o espaço ENTRE parágrafos: renomeia para ficar claro */
    var sp = $('#btnSpacing');
    if (sp && sp.parentNode) {
      var lab = $('label', sp.parentNode);
      if (lab) lab.textContent = 'Paragraph Gap:';
    }
    OPTS.forEach(function (o) {
      var row = el('div', 'format-row');
      row.appendChild(el('label', '', o.label));
      var b = el('button', 'reader-btn btn-full', o.names[cur(o)]);
      b.type = 'button';
      b.id = 'btnOpt-' + o.key;
      b.addEventListener('click', function () {
        var i = o.vals.indexOf(cur(o)), n = o.vals[(i + 1) % o.vals.length];
        set('reader_' + o.key, n);
        root.dataset[o.key] = n;
        b.textContent = o.names[n];
      });
      row.appendChild(b);
      body.appendChild(row);
    });
    var row2 = el('div', 'format-row');
    row2.appendChild(el('label', '', 'Translate:'));
    row2.appendChild(langSelect());
    if (canTranslate()) body.appendChild(row2);
  }

  /* =========================================================
     TRADUÇÃO (Google Tradutor, pelo endereço .translate.goog)
     O Google busca esta mesma página, traduz e mostra. É tradução automática.
     ========================================================= */
  var LANGS = [
    ['pt', 'Português'], ['es', 'Español'], ['fr', 'Français'], ['de', 'Deutsch'],
    ['it', 'Italiano'], ['ru', 'Русский'], ['ja', '日本語'], ['ko', '한국어'],
    ['zh-CN', '中文'], ['id', 'Indonesia'], ['tl', 'Filipino']
  ];
  function isTranslated() { return /\.translate\.goog$/.test(location.hostname); }
  function canTranslate() { return isTranslated() || !/^(localhost|\d+\.\d+\.\d+\.\d+|\[.*\])$/.test(location.hostname); }
  function gHost(h) { return h.replace(/-/g, '--').replace(/\./g, '-') + '.translate.goog'; }
  function origHost(h) { return h.replace(/\.translate\.goog$/, '').replace(/--/g, '\u0000').replace(/-/g, '.').replace(/\u0000/g, '-'); }
  function stripParams(q) { return q.replace(/[?&]_x_tr_[a-z]+=[^&]*/g, '').replace(/^&/, '?'); }
  function goTranslate(lang) {
    var q = stripParams(location.search);
    if (lang === 'orig') {
      location.href = 'https://' + origHost(location.hostname) + location.pathname + q + location.hash;
      return;
    }
    var host = isTranslated() ? location.hostname : gHost(location.hostname);
    location.href = 'https://' + host + location.pathname + q + (q ? '&' : '?') +
      '_x_tr_sl=auto&_x_tr_tl=' + encodeURIComponent(lang) + '&_x_tr_hl=' + encodeURIComponent(lang) +
      '&_x_tr_pto=wapp' + location.hash;
  }
  function langSelect() {
    var sel = el('select', 'fmt-select'), o;
    sel.setAttribute('aria-label', 'Translate this page');
    o = el('option', '', isTranslated() ? 'Translated ✓' : 'Choose…'); o.value = ''; sel.appendChild(o);
    if (isTranslated()) { o = el('option', '', '↩ Original'); o.value = 'orig'; sel.appendChild(o); }
    LANGS.forEach(function (l) { o = el('option', '', l[1]); o.value = l[0]; sel.appendChild(o); });
    sel.addEventListener('change', function () { if (sel.value) goTranslate(sel.value); });
    return sel;
  }
  function addTranslateToPanel(panel) {
    if (!canTranslate()) return;
    var row = el('div', 'fmt-row');
    row.appendChild(el('span', 'fmt-label', 'Translate'));
    row.appendChild(langSelect());
    var reset = $('.fmt-reset', panel);
    if (reset) panel.insertBefore(row, reset); else panel.appendChild(row);
  }

  /* =========================================================
     LEITURA: lista de capítulos lidos
     ========================================================= */
  function readList(slug) {
    try { var a = JSON.parse(get('read_' + slug, '[]')); return Array.isArray(a) ? a : []; } catch (e) { return []; }
  }
  function markRead(slug, path) {
    if (!slug) return;
    var a = readList(slug), p = norm(path);
    if (a.indexOf(p) < 0) { a.push(p); set('read_' + slug, JSON.stringify(a)); }
  }

  /* ---------- CAPÍTULO ---------- */
  function initChapter(r) {
    var content = $('.post-content');
    if (!content) return;
    var slug = r.dataset.slug || '', path = location.pathname;

    /* tempo de leitura */
    var words = (content.textContent.match(/\S+/g) || []).length;
    var mins = Math.max(1, Math.round(words / 230));
    var meta = el('p', 'chapter-meta', '≈ ' + mins + ' min read · ' + words.toLocaleString('en-US') + ' words');
    var anchor = $('.chapter-subtitle') || $('.chapter-title');
    if (anchor && anchor.insertAdjacentElement) anchor.insertAdjacentElement('afterend', meta);

    /* posição de leitura + marca de lido */
    var SK = 'scroll_' + norm(path);
    var saved = parseFloat(get(SK, '0')) || 0;
    function frac() {
      var h = document.documentElement.scrollHeight - window.innerHeight;
      return h > 0 ? window.pageYOffset / h : 0;
    }
    var timer = null;
    window.addEventListener('scroll', function () {
      if (timer) return;
      timer = setTimeout(function () {
        timer = null;
        var f = frac();
        set(SK, f.toFixed(3));
        if (f > 0.9) markRead(slug, path);
      }, 500);
    }, { passive: true });
    window.addEventListener('load', function () {
      if (document.documentElement.scrollHeight <= window.innerHeight + 40) markRead(slug, path);
    });

    if (saved > 0.08 && saved < 0.97 && !location.hash && window.pageYOffset < 50) {
      var chip = el('button', 'resume-chip', '↧ Resume where you stopped (' + Math.round(saved * 100) + '%)');
      chip.type = 'button';
      chip.addEventListener('click', function () {
        var h = document.documentElement.scrollHeight - window.innerHeight;
        window.scrollTo({ top: saved * h, behavior: smooth() });
        chip.remove();
      });
      document.body.appendChild(chip);
      setTimeout(function () { if (chip.parentNode) chip.remove(); }, 12000);
    }
  }

  /* ---------- PÁGINA DA HISTÓRIA: ✓ nos capítulos lidos ---------- */
  function initNovel(r) {
    var read = readList(r.dataset.slug || '');
    if (!read.length) return;
    $$('#lista-capitulos .item-capitulo').forEach(function (li) {
      var a = $('a', li);
      if (a && read.indexOf(norm(a.getAttribute('href'))) > -1) li.classList.add('is-read');
    });
  }

  /* ---------- HOME: faixa "Continue reading" ---------- */
  function initHome() {
    var panel = $('#storiesPanel');
    if (!panel) return;
    var items = [];
    $$('.card-historia-link[data-slug]').forEach(function (a) {
      var slug = a.dataset.slug, url = get(slug + '_progresso_url', '');
      if (!url) return;
      var h = $('.titulo-historia', a);
      items.push({ url: url, title: get(slug + '_progresso_titulo', ''), story: h ? h.textContent.trim() : slug });
    });
    if (!items.length) return;
    var box = el('div', 'continue-strip');
    box.appendChild(el('span', 'cs-label', 'Continue reading'));
    items.slice(0, 3).forEach(function (it) {
      var a = el('a', 'cs-item');
      a.href = safeUrl(it.url);
      a.appendChild(el('strong', '', it.story));
      if (it.title) a.appendChild(el('span', '', it.title));
      box.appendChild(a);
    });
    panel.insertBefore(box, panel.firstChild);
  }

  /* ---------- HOME: aviso do site ---------- */
  function initAnnounce() {
    var box = $('#announce');
    if (!box) return;
    var txt = $('.announce-text', box);
    var t = txt ? txt.textContent.trim() : '';
    if (get('announce_closed', '') === t) { box.hidden = true; return; }
    var x = $('.announce-x', box);
    if (x) x.addEventListener('click', function () { box.hidden = true; set('announce_closed', t); });
  }

  /* ---------- botão "voltar ao topo" ---------- */
  function initToTop() {
    var b = el('button', 'to-top', '↑');
    b.type = 'button';
    b.title = 'Back to top';
    b.setAttribute('aria-label', 'Back to top');
    document.body.appendChild(b);
    window.addEventListener('scroll', function () { b.classList.toggle('show', window.pageYOffset > 700); }, { passive: true });
    b.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: smooth() }); });
  }

  /* ---------- início ---------- */
  OPTS.forEach(function (o) { root.dataset[o.key] = cur(o); });
  var modalBody = $('#formatModal .format-modal-body');
  if (modalBody) buildReaderRows(modalBody);
  var panel = $('#formatPanel');
  if (panel) addTranslateToPanel(panel);
  if (kind === 'chapter') initChapter(rr);
  if (kind === 'novel') initNovel(rr);
  initHome();
  initAnnounce();
  initToTop();
})();
