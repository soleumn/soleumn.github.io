/* =========================================================
   EXTRAS DO SITE E DO LEITOR   (assets/js/extras.js)

   - Leitor: largura do texto, altura da linha, justificar, recuo, espessura
     e gesto de arrastar (linhas novas dentro do botão Formatting)
   - Capítulo: botão "continuar de onde parou", marca de capítulo lido
     e gesto de arrastar para trocar de capítulo (celular)
   - Página da história: ✓ nos capítulos lidos, aviso da obra e botão
     "Continue Reading" fixo no rodapé (celular)
   - Home: cartões "Continue where you left off", barra de progresso nos
     cards, filtro de idioma e aviso do site (announcement)
   - Atalhos de teclado (aperte ? para ver a lista) e botão "voltar ao topo"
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
  var IS_TOUCH = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0);

  /* quantas histórias aparecem em "Continue where you left off" (as mais recentes) */
  var CONTINUE_MAX = 1;

  var rr = $('#reader-root'), kind = rr && rr.dataset.kind;

  /* idioma da página (ajuda a hifenizar e a corrigir o texto certo) */
  if (rr && rr.dataset.lang) root.lang = rr.dataset.lang;

  /* =========================================================
     OPÇÕES DO LEITOR  (largura, altura da linha, alinhamento, recuo, espessura, gesto)
     Cada uma vira um atributo no <html> (data-width, data-lh...) que o extras.css usa.
     ========================================================= */
  var OPTS = [
    { key: 'width',  label: 'Text Width:',    def: 'normal', vals: ['narrow', 'normal', 'wide'], names: { narrow: 'Narrow', normal: 'Normal', wide: 'Wide' } },
    { key: 'lh',     label: 'Line Height:',   def: 'normal', vals: ['tight', 'normal', 'loose'], names: { tight: 'Tight', normal: 'Normal', loose: 'Loose' } },
    { key: 'align',  label: 'Alignment:',     def: 'left',   vals: ['left', 'justify'],          names: { left: 'Left', justify: 'Justified' } },
    { key: 'indent', label: 'Indent:',        def: 'off',    vals: ['off', 'on'],                names: { off: 'Off', on: 'On' } },
    { key: 'weight', label: 'Text Weight:',   def: 'normal', vals: ['normal', 'bold'],           names: { normal: 'Normal', bold: 'Bold' } },
    { key: 'swipe',  label: 'Swipe to turn:', def: 'on',     vals: ['on', 'off'],                names: { on: 'On', off: 'Off' }, touch: true }
  ];
  function cur(o) { var v = get('reader_' + o.key, o.def); return o.vals.indexOf(v) > -1 ? v : o.def; }

  /* Aplica as preferências salvas também antes de abrir o menu. */
  OPTS.forEach(function (o) { root.dataset[o.key] = cur(o); });

  function buildReaderRows(body) {
    /* o "Line Spacing" que já existia muda só o espaço ENTRE parágrafos: renomeia para ficar claro */
    var sp = $('#btnSpacing');
    if (sp && sp.parentNode) {
      var lab = $('label', sp.parentNode);
      if (lab) lab.textContent = 'Paragraph Gap:';
    }
    OPTS.forEach(function (o) {
      if (o.touch && !IS_TOUCH) return;          /* o gesto só aparece em telas de toque */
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

    /* lembra quando esta história foi lida pela última vez (para ordenar o "Continue" da home) */
    if (slug) set('lastread_' + slug, String(Date.now()));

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

  /* ---------- CELULAR: arrastar para os lados troca de capítulo ---------- */
  /*TEST-START*/
  function swipeDir(dx, dy, dt) {
    if (dt > 700) return 0;
    if (Math.abs(dx) < 90 || Math.abs(dx) < Math.abs(dy) * 2) return 0;
    return dx < 0 ? 1 : -1;            /* 1 = próximo capítulo, -1 = anterior */
  }
  /*TEST-END*/
  function scrollableX(node) {
    while (node && node !== document.body) {
      if (node.nodeType === 1 && node.scrollWidth > node.clientWidth + 2) {
        var ox = getComputedStyle(node).overflowX;
        if (ox === 'auto' || ox === 'scroll') return true;
      }
      node = node.parentNode;
    }
    return false;
  }
  function initSwipe() {
    if (!IS_TOUCH) return;
    var sx = 0, sy = 0, st = 0, on = false;
    var BLOCK = '.reader-navbar, .format-modal, .para-bar, .comments, .ed-panel, select, input, textarea, .tooltip-container';
    document.addEventListener('touchstart', function (e) {
      on = false;
      if (get('reader_swipe', 'on') === 'off' || e.touches.length !== 1) return;
      var t = e.touches[0];
      if (t.clientX < 28 || t.clientX > window.innerWidth - 28) return;      /* bordas: gesto de voltar do sistema */
      if (e.target.closest && e.target.closest(BLOCK)) return;
      if (scrollableX(e.target)) return;
      var s = window.getSelection();
      if (s && !s.isCollapsed) return;
      sx = t.clientX; sy = t.clientY; st = Date.now(); on = true;
    }, { passive: true });
    document.addEventListener('touchend', function (e) {
      if (!on) return;
      on = false;
      var t = e.changedTouches[0], d = swipeDir(t.clientX - sx, t.clientY - sy, Date.now() - st);
      if (!d) return;
      var s = window.getSelection();
      if (s && !s.isCollapsed) return;
      var link = d > 0 ? $('a[rel="next"]') : $('a[rel="prev"]');
      if (link) location.href = link.href;
    }, { passive: true });
  }

  /* ---------- PÁGINA DA HISTÓRIA: ✓ nos lidos + aviso da obra ---------- */
  function initNovel(r) {
    var slug = r.dataset.slug || '';
    var read = readList(slug);
    if (read.length) {
      $$('#lista-capitulos .item-capitulo').forEach(function (li) {
        var a = $('a', li);
        if (a && read.indexOf(norm(a.getAttribute('href'))) > -1) li.classList.add('is-read');
      });
    }
    var n = $('#storyNotice');
    if (n) {
      var tx = $('.sn-text', n), t = tx ? tx.textContent.trim() : '', key = 'notice_closed_' + slug;
      if (get(key, '') === t) { n.hidden = true; }
      else {
        var x = $('.sn-x', n);
        if (x) x.addEventListener('click', function () { n.hidden = true; set(key, t); });
      }
    }
    initStickyContinue();
  }

  /* botão "Continue / Start Reading": duas linhas + seta, e uma cópia fixa no rodapé (celular) */
  var ARROW_R = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="4" y1="12" x2="20" y2="12"></line><polyline points="14 6 20 12 14 18"></polyline></svg>';
  function continueInfo(btn) {
    var txt = (btn.textContent || '').trim();
    var m = /^Continue Reading(?::\s*(.*))?$/i.exec(txt);
    if (m) return { label: 'Continue reading', title: (m[1] || '').trim() || 'Pick up where you left off' };
    return { label: '', title: 'Start Reading' };
  }
  function fillContinue(node, info) {
    node.textContent = '';
    node.classList.add('has-bc');
    var box = el('span', 'bc-txt');
    if (info.label) box.appendChild(el('small', '', info.label));
    box.appendChild(el('strong', '', info.title));
    node.appendChild(box);
    var go = el('span', 'bc-go');
    go.innerHTML = ARROW_R;                         /* desenho fixo da seta (sem dados de ninguém) */
    node.appendChild(go);
    node.setAttribute('aria-label', (info.label ? info.label + ': ' : '') + info.title);
  }
  function initStickyContinue() {
    var btn = $('#btn-continue');
    if (!btn || window.innerWidth > 640) return;
    var info = continueInfo(btn);
    fillContinue(btn, info);
    if (!window.IntersectionObserver) return;
    var bar = el('a', 'btn-primary sticky-continue');
    bar.href = btn.href;
    fillContinue(bar, info);
    document.body.appendChild(bar);
    new IntersectionObserver(function (es) {
      var visible = es[0].isIntersecting;
      bar.href = btn.href;
      bar.classList.toggle('show', !visible);
      document.body.classList.toggle('has-sticky', !visible);
    }, { threshold: 0 }).observe(btn);
  }

  /* o menu Formatting só fecha no ✕ ou no botão Formatting (rolar a página ou trocar a fonte não fecha mais) */
  function keepFormatOpen() {
    var m = $('#formatModal');
    if (!m || !window.MutationObserver) return;
    var open = m.classList.contains('active'), byUser = false, tmr;
    document.addEventListener('click', function (e) {
      if (e.target.closest && e.target.closest('[data-action="toggle-format"]')) {
        byUser = true;
        clearTimeout(tmr);
        tmr = setTimeout(function () { byUser = false; }, 500);
      }
    }, true);
    new MutationObserver(function () {
      var now = m.classList.contains('active');
      if (open && !now && !byUser) { m.classList.add('active'); return; }
      open = now;
    }).observe(m, { attributes: true, attributeFilter: ['class'] });
  }

  /* ---------- HOME: "Continue where you left off" ---------- */
  function initContinue(panel) {
    var items = [];
    $$('.card-historia-link[data-slug]').forEach(function (a) {
      var slug = a.dataset.slug, url = get(slug + '_progresso_url', '');
      if (!url) return;
      var h = $('.titulo-historia', a);
      var f = parseFloat(get('scroll_' + norm(url), ''));
      items.push({
        url: url,
        chapter: get(slug + '_progresso_titulo', ''),
        story: h ? h.textContent.trim() : slug,
        frac: isNaN(f) ? null : Math.max(0, Math.min(1, f)),
        total: parseInt(a.dataset.count, 10) || 0,
        read: readList(slug).length,
        accent: a.style.getPropertyValue('--na'),
        t: parseInt(get('lastread_' + slug, '0'), 10) || 0
      });
    });
    if (!items.length) return;
    items.sort(function (x, y) { return y.t - x.t; });     /* mais recente primeiro */
    var wrap = el('div', 'continue-strip');
    wrap.appendChild(el('p', 'cs-head', 'Continue where you left off'));
    var list = el('div', 'cs-list');
    items.slice(0, CONTINUE_MAX).forEach(function (it) {
      var a = el('a', 'cs-item');
      a.href = safeUrl(it.url);
      if (it.accent) a.style.setProperty('--na', it.accent);
      a.appendChild(el('span', 'cs-story', it.story));
      a.appendChild(el('span', 'cs-chapter', it.chapter || 'Continue reading'));
      var bar = el('div', 'cs-bar'), fill = el('i');
      fill.style.width = Math.round((it.frac || 0) * 100) + '%';
      bar.appendChild(fill);
      a.appendChild(bar);
      var meta = el('div', 'cs-meta');
      meta.appendChild(el('span', '', it.frac !== null ? Math.round(it.frac * 100) + '% read' : 'Tap to continue'));
      if (it.read > 0 && it.total > 0) meta.appendChild(el('span', '', Math.min(it.read, it.total) + ' / ' + it.total + ' chapters'));
      a.appendChild(meta);
      list.appendChild(a);
    });
    wrap.appendChild(list);
    panel.insertBefore(wrap, panel.firstChild);
  }

  /* ---------- HOME: barra de progresso dentro de cada card ---------- */
  function initCardProgress() {
    $$('.card-historia-link[data-slug]').forEach(function (a) {
      var total = parseInt(a.dataset.count, 10) || 0, read = readList(a.dataset.slug).length;
      var foot = $('.card-foot', a);
      if (!foot || !total || !read) return;
      var n = Math.min(read, total);
      var wrap = el('span', 'card-prog'), bar = el('span', 'cp-bar'), fill = el('i');
      fill.style.width = Math.round(n / total * 100) + '%';
      bar.appendChild(fill);
      wrap.appendChild(bar);
      wrap.appendChild(el('span', 'cp-txt', n + ' / ' + total));
      foot.appendChild(wrap);
    });
  }

  /* ---------- HOME: filtro de idioma (só aparece se existir mais de um idioma) ---------- */
  function initLangFilter(panel) {
    var cards = $$('.card-historia-link[data-lang]');
    var langs = [];
    cards.forEach(function (c) { if (langs.indexOf(c.dataset.lang) < 0) langs.push(c.dataset.lang); });
    if (langs.length < 2) return;
    var NAMES = { en: 'English', pt: 'Português', es: 'Español', fr: 'Français', de: 'Deutsch', it: 'Italiano', ja: '日本語', ko: '한국어', ru: 'Русский' };
    var saved = get('site_lang', ''), nav = ((navigator.language || '').slice(0, 2)).toLowerCase();
    var current = (saved === 'all' || langs.indexOf(saved) > -1) ? saved : (langs.indexOf(nav) > -1 ? nav : 'all');
    var bar = el('div', 'lang-filter');
    var btns = [];
    function add(val, label) {
      var b = el('button', 'lf-btn', label);
      b.type = 'button';
      b.dataset.val = val;
      b.addEventListener('click', function () { apply(val); });
      bar.appendChild(b);
      btns.push(b);
    }
    function apply(v) {
      current = v;
      set('site_lang', v);
      cards.forEach(function (c) { c.hidden = !(v === 'all' || c.dataset.lang === v); });
      btns.forEach(function (b) { b.classList.toggle('on', b.dataset.val === v); });
    }
    add('all', '🌐 All');
    langs.forEach(function (l) { add(l, NAMES[l] || l.toUpperCase()); });
    var grid = $('.stories-grid', panel);
    if (grid) panel.insertBefore(bar, grid); else panel.appendChild(bar);
    apply(current);
  }

  function initHome() {
    var panel = $('#storiesPanel');
    if (!panel) return;
    initLangFilter(panel);
    initContinue(panel);
    initCardProgress();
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

  /* ---------- atalhos de teclado (? mostra a lista) ---------- */
  var help = null;
  function helpRows() {
    var rows = [];
    if (kind === 'chapter') rows.push(['← →', 'Previous / next chapter'], ['F', 'Open Formatting'], ['S', 'Back to the story'], ['H', 'Home']);
    else {
      rows.push(['F', 'Open Format'], ['T', 'Light / dark']);
      if (kind === 'novel') rows.push(['/', 'Search chapters']);
    }
    rows.push(['?', 'Show / hide this help']);
    return rows;
  }
  function toggleHelp() {
    if (!help) {
      help = el('div', 'kb-help');
      help.hidden = true;
      var box = el('div', 'kb-box');
      box.appendChild(el('strong', 'kb-title', 'Keyboard shortcuts'));
      helpRows().forEach(function (r) {
        var row = el('div', 'kb-row');
        row.appendChild(el('kbd', '', r[0]));
        row.appendChild(el('span', '', r[1]));
        box.appendChild(row);
      });
      help.appendChild(box);
      help.addEventListener('click', function () { help.hidden = true; });
      document.body.appendChild(help);
    }
    help.hidden = !help.hidden;
  }
  function initKeys2() {
    document.addEventListener('keydown', function (e) {
      if (!e.key || e.altKey || e.ctrlKey || e.metaKey) return;
      var tg = e.target, t = (tg.tagName || '').toLowerCase();
      if (t === 'input' || t === 'select' || t === 'textarea' || tg.isContentEditable) return;
      if (e.key === '?') { e.preventDefault(); toggleHelp(); return; }
      if (e.key === 'Escape') { if (help && !help.hidden) help.hidden = true; return; }
      if (e.shiftKey) return;
      var k = e.key.toLowerCase(), b;
      if (k === 'f') { b = $('.btn-formatting') || $('#siteFormatBtn'); if (b) b.click(); }
      else if (k === 't') { b = $('#siteThemeBtn'); if (b) b.click(); }
      else if (k === 'h') { b = $('a.btn-nav[title="Home"]'); if (b) location.href = b.href; }
      else if (k === 's') { b = $('a.btn-nav[title="Back to the story"]'); if (b) location.href = b.href; }
      else if (e.key === '/') { b = $('#chapterSearch'); if (b) { e.preventDefault(); b.focus(); } }
    });
  }

  /* ---------- explicações de palavras (tooltip) que nunca ficam cortadas ---------- */
  /*TEST-START*/
  function ttPosition(r, bw, bh, vw, vh) {
    var M = 12, left = r.left + r.width / 2 - bw / 2;
    left = Math.max(M, Math.min(left, vw - bw - M));
    var above = r.top - bh - 12 >= 8;
    var top = above ? r.top - bh - 12 : r.bottom + 12;
    top = Math.max(8, Math.min(top, vh - bh - 8));
    var ax = Math.max(14, Math.min(r.left + r.width / 2 - left, bw - 14));
    return { left: left, top: top, above: above, ax: ax };
  }
  /*TEST-END*/
  function initTooltips() {
    root.classList.add('tt-js');
    var bubble = el('div', 'tt-bubble'), arrow = el('i', 'tt-arrow'), body = el('div', 'tt-body');
    bubble.id = 'ttBubble';
    bubble.setAttribute('role', 'tooltip');
    bubble.hidden = true;
    bubble.appendChild(arrow);
    bubble.appendChild(body);
    document.body.appendChild(bubble);
    var cur = null, showT = 0, hideT = 0, lastPT = 'mouse', lastX = 0, lastY = 0, raf = 0;

    function mark() { $$('.tooltip-container').forEach(function (c) { if (!c.hasAttribute('tabindex')) c.tabIndex = 0; }); }
    function srcOf(a) {
      for (var i = 0; i < a.children.length; i++) if (a.children[i].classList.contains('tooltip-text')) return a.children[i];
      return null;
    }
    /* se a palavra quebra em duas linhas, usa a linha onde está o mouse/toque */
    function pickRect(a) {
      var rs = a.getClientRects();
      if (!rs.length) return a.getBoundingClientRect();
      for (var i = 0; i < rs.length; i++) {
        var q = rs[i];
        if (lastX >= q.left - 2 && lastX <= q.right + 2 && lastY >= q.top - 2 && lastY <= q.bottom + 2) return q;
      }
      return rs[0];
    }
    function place() {
      if (!cur) return;
      var r = pickRect(cur), vw = document.documentElement.clientWidth, vh = window.innerHeight;
      if (r.bottom < 0 || r.top > vh) { hide(); return; }
      bubble.style.maxWidth = Math.min(320, vw - 24) + 'px';
      var p = ttPosition(r, bubble.offsetWidth, bubble.offsetHeight, vw, vh);
      bubble.style.left = p.left + 'px';
      bubble.style.top = p.top + 'px';
      bubble.style.setProperty('--ax', p.ax + 'px');
      bubble.classList.toggle('tt-below', !p.above);
    }
    function show(a) {
      var src = srcOf(a);
      if (!src) return;
      clearTimeout(hideT);
      if (cur && cur !== a) cur.removeAttribute('aria-describedby');
      cur = a;
      body.textContent = '';
      Array.prototype.forEach.call(src.childNodes, function (n) { body.appendChild(n.cloneNode(true)); });
      bubble.classList.toggle('tt-wiki', !!(a.closest && a.closest('.wiki')));
      bubble.hidden = false;
      a.setAttribute('aria-describedby', 'ttBubble');
      place();
      requestAnimationFrame(function () { if (cur) bubble.classList.add('show'); });
    }
    function hide() {
      clearTimeout(showT);
      clearTimeout(hideT);
      if (!cur) return;
      cur.removeAttribute('aria-describedby');
      cur = null;
      bubble.classList.remove('show');
      bubble.hidden = true;
    }
    function again() {
      if (!cur || raf) return;
      raf = requestAnimationFrame(function () { raf = 0; place(); });
    }

    /* mouse: passar por cima · toque: toca para abrir/fechar · teclado: Tab */
    document.addEventListener('pointerdown', function (e) { lastPT = e.pointerType || 'mouse'; lastX = e.clientX; lastY = e.clientY; }, true);
    document.addEventListener('pointerover', function (e) {
      if (e.pointerType === 'touch') return;
      var a = e.target.closest && e.target.closest('.tooltip-container');
      if (!a) return;
      lastX = e.clientX; lastY = e.clientY;
      clearTimeout(hideT);
      if (a === cur) return;
      clearTimeout(showT);
      showT = setTimeout(function () { show(a); }, 70);
    });
    document.addEventListener('pointerout', function (e) {
      if (e.pointerType === 'touch') return;
      var a = e.target.closest && e.target.closest('.tooltip-container');
      if (!a || (e.relatedTarget && a.contains(e.relatedTarget))) return;
      clearTimeout(showT);
      hideT = setTimeout(function () { if (cur === a) hide(); }, 90);
    });
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('.tooltip-container');
      if (a) {
        if (lastPT !== 'touch') return;
        lastX = e.clientX; lastY = e.clientY;
        if (cur === a) hide(); else show(a);
        return;
      }
      if (cur) hide();
    });
    document.addEventListener('focusin', function (e) {
      var a = e.target.closest && e.target.closest('.tooltip-container');
      if (a && lastPT !== 'touch') show(a);
    });
    document.addEventListener('focusout', function (e) {
      var a = e.target.closest && e.target.closest('.tooltip-container');
      if (a && cur === a) hide();
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') hide(); });
    window.addEventListener('scroll', again, { passive: true });
    window.addEventListener('resize', again);
    mark();
  }

  /* ---------- início ---------- */
  OPTS.forEach(function (o) { root.dataset[o.key] = cur(o); });
  var modalBody = $('#formatModal .format-modal-body');
  if (modalBody) buildReaderRows(modalBody);
  if (kind === 'chapter') { initChapter(rr); initSwipe(); keepFormatOpen(); }
  if (kind === 'novel') initNovel(rr);
  initHome();
  initAnnounce();
  initToTop();
  initKeys2();
  initTooltips();
})();
