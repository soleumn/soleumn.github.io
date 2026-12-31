/* =========================================================
   EDITOR DA DONA DO SITE   (arquivo NOVO: assets/js/editor.js)

   Só funciona em aparelhos onde você colou o token do GitHub
   (abra qualquer página do site com  #admin  no final do endereço).
   Quem lê o site NÃO vê nada disso.

   O que ele faz:
   - Página de um capítulo : botão ✎ (editar este capítulo) e ＋ (novo capítulo)
   - Página de uma história: botão ＋ (novo capítulo) e ✎ (editar dados da história)
   - Página inicial        : botão ＋ (nova história)
   - Barra de PRESETS (caixas, wiki, chat, efeitos, fontes...)
   - Botões B / I, Corrigir parágrafos, Achar e substituir, contador de palavras
   - Seus próprios presets (ficam salvos neste aparelho)
   ========================================================= */
(function () {
  'use strict';

  /* ---------- CONFIGURAÇÃO (só mude se mudar o nome do repositório) ---------- */
  var REPO = 'soleumn/soleumn.github.io';
  var TOKEN_KEY = 'gh_editor_token';
  var MINE_KEY = 'ed_my_presets';
  var HINT = 'Draft autosaves on this device. Use Preview to review; Publish to GitHub makes it public.';

  /* =========================================================
     LISTA DE PRESETS  ← É AQUI QUE VOCÊ ADICIONA/ALTERA OS SEUS
     Cada preset é uma linha assim:
       { g:'grupo', label:'Nome do botão', block:true, tpl:'código aqui' }

     - g      : em qual aba aparece (box, wiki, chat, fx, misc)
     - label  : o nome que aparece no botão
     - tpl    : o código que será inserido. O que estiver entre @@ e @@
                é o "texto de exemplo": se você tiver selecionado um texto
                antes de clicar, o seu texto entra no lugar dele.
     - block  : true = ocupa um bloco inteiro (o editor põe linhas em branco em volta)
     - line   : true = ocupa uma linha inteira (sem linha em branco em volta)
     - fix    : 'liquid' (para o {% include %}) ou 'quote' (para citação)
     - make   : (avançado) uma função em vez de tpl
     ========================================================= */
  function attr(s) { return String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;'); }

  var GROUPS = [
    ['box', '📦 Caixas'], ['wiki', '📟 Wiki'], ['chat', '💬 Chat'],
    ['fx', '✨ Efeitos'], ['font', '🔤 Fontes'], ['misc', '🧰 Extras'], ['mine', '⭐ Meus']
  ];

  var PRESETS = [
    /* ---------- CAIXAS ---------- */
    { g: 'box', label: 'Janela de sistema', block: true, fix: 'liquid',
      tpl: '{% include system.html text="@@[Quest accepted!]@@" %}' },
    { g: 'box', label: 'Sistema (várias linhas)', block: true, fix: 'liquid',
      tpl: '{% include system.html text="@@[Status]<br>HP: 100/100<br>MP: 50/50@@" %}' },
    { g: 'box', label: 'Caderno / diário', block: true,
      tpl: '<div class="notebook" markdown="1">\n<p class="nb-title">Title</p>\n<p class="nb-date">Date</p>\n\n@@Write here, one paragraph per line.@@\n\n</div>' },
    { g: 'box', label: 'Caixa do jogo', block: true,
      tpl: '<div class="caixajogo" markdown="1">\n@@Text of the game box.@@\n</div>' },
    { g: 'box', label: 'Caixa de placa/aviso', block: true,
      tpl: '<br>\n\n<div class="sign-box" markdown="1">\n@@TEXT ON THE SIGN@@\n</div>\n\n<br>' },
    { g: 'box', label: 'Caixa de destaque', block: true,
      tpl: '<br>\n\n<div class="highlight-box" markdown="1">\n@@Highlighted text.@@\n</div>\n\n<br>' },
    { g: 'box', label: 'Relatório / regras', block: true,
      tpl: '<div class="report" markdown="1">\n<div class="report-title">Report title</div>\n<div class="report-meta">Date: 00/00/0000<br>Author: Name<br>Subject: Short description</div>\n\n## 1. Summary\n\n@@Text of the report.@@\n\n## 2. Rules\n\n1. First rule.\n2. Second rule.\n3. Third rule.\n\n<div class="report-sign">Signed: Name</div>\n\n</div>' },
    { g: 'box', label: 'Relatório (só texto)', block: true,
      tpl: '<div class="report" markdown="1">\n\n@@Text of the document.@@\n\n</div>' },
    { g: 'box', label: 'Goggles (símbolos)', block: true,
      tpl: '<div class="goggles">@@◉ ◉@@</div>' },
    { g: 'box', label: 'Rabisco (escadinha)', block: true,
      tpl: '<div class="scribble"><span>@@word@@</span><span>word</span><span>word</span></div>' },
    { g: 'box', label: 'Rabisco centralizado', block: true,
      tpl: '<div class="scribble center"><span>@@word@@</span><span>word</span><span>word</span></div>' },
    { g: 'box', label: 'Citação (> )', block: true, fix: 'quote',
      tpl: '> @@Quoted text.@@' },

    /* ---------- WIKI ---------- */
    { g: 'wiki', label: 'Página wiki completa', block: true,
      tpl: '<div class="wiki" markdown="1">\n<div class="wiki-title">Page title</div>\n<div class="wiki-author">Written by: Name</div>\n\n**Classification:** Ghost, Grade B\n\n## Section\n\n@@Text of the <span class="wiki-red">wiki</span>.@@\n\n- item one\n- item two\n- <span class="wiki-redacted">item three</span>\n\n<div class="wiki-warning">WARNING: Do not answer if it calls your name.</div>\n\n</div>' },
    { g: 'wiki', label: 'Wiki só com texto', block: true,
      tpl: '<div class="wiki" markdown="1">\n\n@@Text of the wiki.@@\n\n</div>' },
    { g: 'wiki', label: 'Título de seção', block: true, tpl: '## @@Section@@' },
    { g: 'wiki', label: 'Aviso vermelho', line: true,
      tpl: '<div class="wiki-warning">@@WARNING: text@@</div>' },
    { g: 'wiki', label: 'Texto vermelho', tpl: '<span class="wiki-red">@@red text@@</span>' },
    { g: 'wiki', label: 'Tarja preta', tpl: '<span class="wiki-redacted" tabindex="0">@@classified@@</span>' },

    /* ---------- CHAT ---------- */
    { g: 'chat', label: 'Chat (balões)', block: true,
      tpl: '<br>\n\n<div class="chat-container">\n\n<div class="chat-group received">\n<span class="chat-author">Name</span>\n<div class="chat-msg received">\n@@Hello!@@\n</div>\n</div>\n\n<div class="chat-msg sent">\nHi there!\n</div>\n\n</div>\n\n<br>' },
    { g: 'chat', label: '+ balão recebido', line: true,
      tpl: '<br>\n\n<div class="chat-container">\n\n<div class="chat-group received">\n<span class="chat-author">Name</span>\n<div class="chat-msg received">\n@@Hello!@@\n</div>\n</div>\n\n</div>\n\n<br>' },
    { g: 'chat', label: '+ balão enviado', line: true,
      tpl: '<br>\n\n<div class="chat-container">\n\n<div class="chat-msg sent">\n@@Hi there!@@\n</div>\n\n</div>\n\n<br>' },
    { g: 'chat', label: 'Chat (lista com —)', block: true,
      tpl: '<div class="chat-box">\n<div class="chat-msgs">@@First message@@</div>\n<div class="chat-reply">Reply</div>\n</div>' },
    { g: 'chat', label: 'Notificações (celular)', block: true,
      tpl: '<div class="chat-container notif">\n<div class="chat-msg received" style="color: var(--texto-secundario) !important;">@@Sender: message@@</div>\n<div class="chat-msg received" style="color: var(--texto-secundario) !important;">Sender: another message</div>\n</div>' },
    { g: 'chat', label: '+ notificação', line: true,
      tpl: '<div class="chat-msg received">@@Sender: message@@</div>' },
    { g: 'chat', label: 'Mensagem de live', line: true,
      tpl: '<div class="live-msg"><span class="live-name">@@Username:@@</span> Message</div>' },

    /* ---------- EFEITOS (dentro de uma frase) ---------- */
    { g: 'fx', label: 'Glitch animado',
      make: function (s) { s = s || 'TEXT'; return '<span class="glitch" data-text="' + attr(s) + '">' + s + '</span>'; } },
    { g: 'fx', label: 'Glitch parado',
      make: function (s) { s = s || 'TEXT'; return '<span class="glitch-static" data-text="' + attr(s) + '">' + s + '</span>'; } },
    { g: 'fx', label: 'Texto tremendo', tpl: '<span class="shake">@@trembling text@@</span>' },
    { g: 'fx', label: 'Arco-íris', tpl: '<span class="texto-rainbow">@@rainbow text@@</span>' },
    { g: 'fx', label: 'Sombra no texto', tpl: '<span class="texto-com-sombra">@@text@@</span>' },
    { g: 'fx', label: 'Significado (tooltip)',
      tpl: '<span class="tooltip-container">@@word@@<span class="tooltip-text">Meaning of the word</span></span>' },
    { g: 'fx', label: 'Caneta vermelha', tpl: '<span class="nb-red">@@red pen@@</span>' },
    { g: 'fx', label: 'Riscado (caderno)', tpl: '<s>@@crossed out@@</s>' },
    { g: 'fx', label: 'Marca-texto (caderno)', tpl: '<mark>@@highlighted@@</mark>' },

    /* ---------- EXTRAS ---------- */
    { g: 'misc', label: 'Quebra de cena', block: true, tpl: '* * *' },
    { g: 'misc', label: 'Texto centralizado', block: true,
      tpl: '<br>\n\n<center>@@Centered text@@</center>\n\n<br>' },
    { g: 'misc', label: "Nota da autora", block: true,
      tpl: '<br>\n\n***\n\n<br><small>@@TN: text here@@</small>' },
    { g: 'misc', label: 'Pensamento (itálico)', tpl: '*@@thought@@*' },
    { g: 'misc', label: 'Link', tpl: '[@@link text@@](https://)' },
    { g: 'misc', label: 'Imagem', block: true, tpl: '![@@description@@](/assets/IMAGE.jpg)' },
    { g: 'misc', label: 'Duas imagens', block: true, tpl: '<div class="img-pair">\n<img src="/assets/@@IMAGE1.jpg@@" alt="">\n<img src="/assets/IMAGE2.jpg" alt="">\n</div>' },
    { g: 'misc', label: 'Espaço em branco', block: true, tpl: '<div style="height:2rem"></div>' },
    { g: 'misc', label: 'Espaço em branco2', block: true, tpl: '<br>\n\n@@text@@\n\n<br>' }
  ];

  /* Fontes especiais (as classes f-xxx já existem no webnovel.css) */
  var FONTS = [
    ['f-special', 'Special Elite (máquina de escrever)'], ['f-syne', 'Syne Mono'], ['f-xanh', 'Xanh Mono'],
    ['f-bitcount', 'Bitcount (sistema)'], ['f-iceland', 'Iceland'], ['f-silkscreen', 'Silkscreen (pixel)'],
    ['f-sixtyfour', 'Sixtyfour'], ['f-vt323', 'VT323 (terminal)'], ['f-crafty', 'Crafty Girls'],
    ['f-grape', 'Grape Nuts'], ['f-indie', 'Indie Flower (letra de mão)'], ['f-schoolbell', 'Schoolbell'],
    ['f-shadows', 'Shadows Into Light'], ['f-unkempt', 'Unkempt'], ['f-tangerine', 'Tangerine (cursiva)'],
    ['f-satisfy', 'Satisfy'], ['f-allura', 'Allura'], ['f-dirt', 'Rubik Dirt'], ['f-distressed', 'Rubik Distressed'],
    ['f-glitch', 'Rubik Glitch'], ['f-hatch', 'Rubik Marker Hatch'], ['f-vinyl', 'Rubik Vinyl'],
    ['f-paint', 'Rubik Wet Paint'], ['f-freckle', 'Freckle Face'], ['f-fredericka', 'Fredericka the Great'],
    ['f-frijole', 'Frijole'], ['f-workbench', 'Workbench'], ['f-bahiana', 'Bahiana'],
    ['f-blackwhite', 'Black And White Picture'], ['f-chelsea', 'Chelsea Market'], ['f-cormorant', 'Cormorant Unicase'],
    ['f-candy', 'Emilys Candy'], ['f-lifesavers', 'Life Savers'], ['f-sofadi', 'Sofadi One'],
    ['f-vast', 'Vast Shadow'], ['f-jersey', 'Jersey 10'], ['f-architects', 'Architects Daughter']
  ];

  var FIXES = {
    liquid: function (s) { return s.replace(/"/g, '&quot;').replace(/\s*\n+\s*/g, '<br>'); },
    quote: function (s) { return s.replace(/\n/g, '\n> '); }
  };

  /* ---------- utilidades ---------- */
  function $(s, c) { return (c || document).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); }
  function el(tag, cls, txt) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (txt != null) e.textContent = txt;
    return e;
  }
  var store = {
    get: function (k, d) { try { var v = localStorage.getItem(k); return v === null ? d : v; } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} },
    del: function (k) { try { localStorage.removeItem(k); } catch (e) {} }
  };
  function slugify(s) {
    return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  }

  /* ---------- token (mesmo lugar onde o editor antigo guardava) ---------- */
  if (location.hash === '#admin') {
    var tk = prompt('Cole aqui o seu token do GitHub para ativar a edição neste aparelho.\n(Deixe vazio e confirme para desativar.)');
    if (tk !== null) {
      tk = tk.trim();
      if (tk) store.set(TOKEN_KEY, tk); else store.del(TOKEN_KEY);
    }
    history.replaceState(null, '', location.pathname + location.search);
  }
  function getToken() { return store.get(TOKEN_KEY, ''); }
  if (!getToken()) return;           /* sem token = visitante: não faz nada */

  /* ---------- GitHub ---------- */
  function utf8ToB64(str) {
    var bytes = new TextEncoder().encode(str), bin = '', i;
    for (i = 0; i < bytes.length; i += 8192) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 8192));
    return btoa(bin);
  }
  function b64ToUtf8(b64) {
    var bin = atob(b64.replace(/\s/g, '')), bytes = new Uint8Array(bin.length), i;
    for (i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  }
  function readB64(file) {
    return new Promise(function (ok, fail) {
      var r = new FileReader();
      r.onload = function () { ok(String(r.result).split(',')[1]); };
      r.onerror = function () { fail(new Error('Não consegui ler a imagem.')); };
      r.readAsDataURL(file);
    });
  }
  function api(method, path, body) {
    var url = 'https://api.github.com/repos/' + REPO + '/contents/' + path.split('/').map(encodeURIComponent).join('/');
    return fetch(url, {
      method: method,
      cache: 'no-store',
      headers: { 'Authorization': 'Bearer ' + getToken(), 'Accept': 'application/vnd.github+json' },
      body: body ? JSON.stringify(body) : undefined
    }).then(function (r) {
      return r.json().then(function (j) {
        if (!r.ok) { var e = new Error(j.message || ('HTTP ' + r.status)); e.status = r.status; throw e; }
        return j;
      });
    });
  }
  function errMsg(e, creating) {
    if (e.custom) return e.message;
    if (e.status === 401) return 'Token inválido ou expirado. Abra a página com #admin no final do endereço para colocar um novo.';
    if (e.status === 403 || e.status === 404) return 'Sem permissão. O token precisa de "Contents: Read and write" neste repositório.';
    if (e.status === 409) return 'O arquivo mudou no GitHub desde que você abriu. Feche e abra o editor de novo.';
    if (e.status === 422) return creating ? 'Já existe um arquivo com esse nome. Mude o número (ou o título).' : 'O arquivo mudou no GitHub desde que você abriu. Feche e abra o editor de novo.';
    return 'Erro: ' + (e.message || e);
  }

  /* ---------- avisos e espera pela publicação ---------- */
  function toast(msg, ms) {
    var t = $('#edToast');
    if (!t) {
      t = el('div', 'ed-toast');
      t.id = 'edToast';
      t.addEventListener('click', function () { t.classList.remove('show'); });
      document.body.appendChild(t);
    }
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toast.timer);
    if (ms) toast.timer = setTimeout(function () { t.classList.remove('show'); }, ms);
  }
  /* Repete a verificação a cada 5s (até 5 min) até ela devolver "true" */
  function pollUntil(check, done) {
    var n = 0;
    (function tick() {
      if (++n > 60) { toast('Salvo! A publicação está demorando. Recarregue a página mais tarde.', 8000); return; }
      check().then(function (ok) { if (ok) done(); else setTimeout(tick, 5000); })
        .catch(function () { setTimeout(tick, 5000); });
    })();
  }
  /* Baixa a página como ela está publicada agora e devolve só o miolo (#reader-root) */
  function fetchPart(url) {
    return fetch(url + (url.indexOf('?') > -1 ? '&' : '?') + 'v=' + Date.now(), { cache: 'no-store' })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); })
      .then(function (h) {
        var d = new DOMParser().parseFromString(h, 'text/html'), n = d.querySelector('#reader-root');
        return n ? n.innerHTML.trim() : null;
      });
  }
  function waitForChange(url, base) {
    if (base === null) { toast('Salvo ✓ O site atualiza em ~1 minuto. Recarregue a página depois.', 9000); return; }
    toast('Salvo ✓ Publicando… (a página recarrega sozinha)', 0);
    pollUntil(function () {
      return fetchPart(url).then(function (h) { return h !== null && h !== base; });
    }, function () {
      toast('Atualizado ✓', 1500);
      setTimeout(function () { location.reload(); }, 400);
    });
  }

  /* =========================================================
     ESTADO E PAINEL
     ========================================================= */
  var ed = {};            /* o que está aberto agora */
  var pendingReferenceReview = null;
  var lastSel = '';       /* último texto selecionado na história (para o editor abrir no ponto certo) */
  var curGroup = 'box';

  function setStatus(t) { var s = $('#edStatus'); if (s) s.textContent = t; }

  function updateCount() {
    var ta = $('#edText'), c = $('#edCount');
    if (!ta || !c) return;
    var t = ta.value.replace(/\{%[\s\S]*?%\}/g, ' ').replace(/<[^>]+>/g, ' ');
    var w = (t.match(/\S+/g) || []).length;
    c.textContent = w.toLocaleString('en-US') + ' words · ~' + Math.max(1, Math.round(w / 230)) + ' min';
    lint();
    schedulePreview();
  }

  function normalizeHead(h) {
    h = h.replace(/\r\n/g, '\n').replace(/\s+$/, '');
    if (!/^---\n[\s\S]*\n---$/.test(h)) return null;
    return h + '\n';
  }
  function isDirty() {
    var ta = $('#edText'), p = $('#edPanel');
    if (!ta || !p || !p.classList.contains('open') || ta.disabled) return false;
    if (ed.mode === 'references') {
      var ref = collectReferenceForm();
      return !ref.ok || serializeReferenceData(ref.data) !== ed.original;
    }
    if (ed.mode === 'edit' && $('#edHead').value.replace(/\r\n/g, '\n') !== ed.head) return true;
    return ta.value !== ed.original;
  }

  /* Escreve no textarea de um jeito que o "desfazer" (Ctrl+Z) continua funcionando */
  function putText(ta, text, from, to) {
    ensureWrite();
    ta.focus();
    ta.setSelectionRange(from, to);
    var ok = false;
    try { ok = document.execCommand('insertText', false, text); } catch (x) {}
    if (!ok) { ta.setRangeText(text, from, to, 'end'); ta.dispatchEvent(new Event('input')); }
  }

  function buildPanel() {
    if ($('#edPanel')) return;
    var p = el('div', 'ed-panel');
    p.id = 'edPanel';
    p.innerHTML =
      '<div class="ed-bar">' +
        '<button type="button" class="ed-btn" id="edClose" aria-label="Fechar">✕</button>' +
        '<span class="ed-title" id="edTitle"></span>' +
        '<button type="button" class="ed-btn ed-save" id="edSave">Publish to GitHub</button>' +
      '</div>' +
      '<div class="ed-meta" id="edMeta" hidden></div>' +
      '<div class="ed-tools">' +
        '<button type="button" class="ed-btn" id="edBold" title="Negrito"><b>B</b></button>' +
        '<button type="button" class="ed-btn" id="edItalic" title="Itálico"><i>I</i></button>' +
        '<button type="button" class="ed-btn" id="edPre">✦ Presets</button>' +
        '<button type="button" class="ed-btn" id="edPv" title="Mostrar ou esconder a pré-visualização">👁 Prévia</button>' +
        '<button type="button" class="ed-btn" id="edDraft" title="Save a private draft in this browser">💾 Save draft here</button>' +
        '<button type="button" class="ed-btn" id="edDownload" title="Download the current draft as a Markdown file">↓ Download .md</button>' +
        '<button type="button" class="ed-btn" id="edFix" title="Arruma os parágrafos (selecione um trecho, ou vale para o texto todo)">¶ Arrumar</button>' +
        '<button type="button" class="ed-btn" id="edFindBtn" title="Achar e substituir">🔍</button>' +
        '<button type="button" class="ed-btn" id="edImgBtn" title="Enviar uma imagem e inserir no texto">📷</button>' +
        '<input type="file" id="edImgFile" accept="image/*" hidden>' +
        '<button type="button" class="ed-btn" id="edHeadBtn" title="Cabeçalho do capítulo (título, subtítulo...)" hidden>⚙</button>' +
      '</div>' +
      '<div class="ed-drawer" id="edDrawer" hidden></div>' +
      '<div class="ed-find" id="edFindBar" hidden>' +
        '<input type="text" id="edFindIn" placeholder="Achar">' +
        '<input type="text" id="edReplIn" placeholder="Trocar por">' +
        '<button type="button" class="ed-btn" id="edNext">Próximo</button>' +
        '<button type="button" class="ed-btn" id="edAll">Trocar tudo</button>' +
      '</div>' +
      '<div class="ed-headwrap" id="edHeadWrap" hidden>' +
        '<textarea id="edHead" spellcheck="false" rows="6"></textarea>' +
      '</div>' +
      '<div class="ed-status"><span id="edStatus"></span><span id="edLint" class="ed-lint"></span><span id="edCount"></span></div>' +
      '<div class="ed-body"><textarea id="edText" spellcheck="true"></textarea><div class="ed-preview post-content" id="edPreview"></div></div>';
    document.body.appendChild(p);

    var ta = $('#edText'), timer;
    ta.addEventListener('input', function () {
      updateCount();
      clearTimeout(timer);
      timer = setTimeout(function () {
        if (!ed.draftKey) return;
        if (ta.value === ed.original) store.del(ed.draftKey); else store.set(ed.draftKey, ta.value);
      }, 800);
    });

    /* clicar nos botões não tira a seleção do texto */
    p.addEventListener('mousedown', function (e) { if (e.target.closest('button')) e.preventDefault(); });
    /* não deixa setas ← → trocarem de capítulo; Ctrl+S guarda rascunho local */
    p.addEventListener('keydown', function (e) {
      e.stopPropagation();
      if (e.ctrlKey || e.metaKey) {
        var k = e.key.toLowerCase();
        if (k === 's') { e.preventDefault(); saveDraftHere(); }
        else if (k === 'b' && e.target.id === 'edText') { e.preventDefault(); wrapSel('**'); }
        else if (k === 'i' && e.target.id === 'edText') { e.preventDefault(); wrapSel('*'); }
      }
    });

    $('#edClose').addEventListener('click', function () { closePanel(); });
    $('#edSave').addEventListener('click', doSave);
    $('#edDraft').addEventListener('click', saveDraftHere);
    $('#edDownload').addEventListener('click', downloadDraft);
    $('#edBold').addEventListener('click', function () { wrapSel('**'); });
    $('#edItalic').addEventListener('click', function () { wrapSel('*'); });
    $('#edFix').addEventListener('click', fixParagraphs);
    $('#edPre').addEventListener('click', function () {
      var d = $('#edDrawer');
      d.hidden = !d.hidden;
      $('#edPre').classList.toggle('ed-on', !d.hidden);
      if (!d.hidden) { $('#edFindBar').hidden = true; renderDrawer(); }
    });
    $('#edFindBtn').addEventListener('click', function () {
      var f = $('#edFindBar');
      f.hidden = !f.hidden;
      if (!f.hidden) { $('#edDrawer').hidden = true; $('#edPre').classList.remove('ed-on'); $('#edFindIn').focus(); }
    });
    $('#edHeadBtn').addEventListener('click', function () { var h = $('#edHeadWrap'); h.hidden = !h.hidden; });
    $('#edImgBtn').addEventListener('click', function () { $('#edImgFile').click(); });
    $('#edImgFile').addEventListener('change', uploadImage);
    $('#edPv').addEventListener('click', function () { setPreview(!p.classList.contains('pv')); });
    $('#edPreview').addEventListener('click', function (e) { if (e.target.closest('a')) e.preventDefault(); });
    ta.addEventListener('scroll', syncPv);
    p.addEventListener('input', function (e) {
      if (e.target.matches('[data-reference-field="name"]')) {
        var row = e.target.closest('.ed-reference-row');
        if (row) $('[data-reference-expand]', row).textContent = e.target.value.trim() || 'New entry';
      }
      if (/^(mfTitle|mfSub|mfNum|edHead)$/.test(e.target.id)) schedulePreview();
      if (ed.mode === 'newchapter' && ed.draftMetaKey && /^(mfTitle|mfSub|mfNum)$/.test(e.target.id)) saveNewChapterMeta();
      if (ed.mode === 'edit' && ed.headDraftKey && e.target.id === 'edHead') store.set(ed.headDraftKey, e.target.value);
    });
    $('#edNext').addEventListener('click', findNext);
    $('#edAll').addEventListener('click', replaceAll);
    $('#edMeta').addEventListener('click', function (e) {
      var tab = e.target.closest('[data-edit-reference-tab]');
      if (tab) {
        $$('.ed-reference-section', $('#edMeta')).forEach(function (section) {
          section.hidden = section.dataset.referenceSection !== tab.dataset.editReferenceTab;
        });
        $$('[data-edit-reference-tab]', $('#edMeta')).forEach(function (button) {
          button.setAttribute('aria-pressed', button === tab ? 'true' : 'false');
        });
        return;
      }
      var expand = e.target.closest('[data-reference-expand]');
      if (expand) {
        var fields = $('.ed-reference-fields', expand.closest('.ed-reference-row'));
        fields.hidden = !fields.hidden;
        expand.setAttribute('aria-expanded', fields.hidden ? 'false' : 'true');
        return;
      }
      var add = e.target.closest('[data-reference-add]');
      if (add) {
        var kind = add.dataset.referenceAdd, list = $('[data-reference-list="' + kind + '"]', $('#edMeta'));
        if (list) list.insertAdjacentHTML('beforeend', referenceRow(kind, { name: '', chapter: 1, image: '', description: '' }, true));
        updateReferenceTabCounts();
        return;
      }
      var remove = e.target.closest('[data-reference-remove]');
      if (remove) { remove.closest('.ed-reference-row').remove(); updateReferenceTabCounts(); return; }
      var addVersion = e.target.closest('[data-version-add]');
      if (addVersion) {
        var row = addVersion.closest('.ed-reference-row');
        $('[data-version-list]', row).insertAdjacentHTML('beforeend', referenceVersionRow({}, row.dataset.referenceKind === 'characters'));
        return;
      }
      var removeVersion = e.target.closest('[data-version-remove]');
      if (removeVersion) removeVersion.closest('.ed-reference-version').remove();
    });
    $('#edMeta').addEventListener('change', function (e) {
      if (e.target.matches('[data-portrait-upload]')) uploadReferencePortrait(e.target);
    });
  }

  /* Prepara o painel para um tipo de edição. mode: edit | raw | newchapter | newstory */
  function setup(mode, cfg) {
    buildPanel();
    ed = { mode: mode, path: cfg.path || '', draftKey: cfg.draftKey || '', headDraftKey: cfg.path ? 'draft_head_' + cfg.path : '', draftMetaKey: cfg.draftKey ? 'draft_meta_' + cfg.draftKey : '', original: '', head: '', sha: '' };
    $('#edTitle').textContent = cfg.title;
    $('#edSave').textContent = mode === 'references' ? 'Save references' : 'Publish to GitHub';
    var meta = $('#edMeta');
    meta.innerHTML = cfg.metaHtml || '';
    meta.hidden = !cfg.metaHtml;
    $('#edHeadBtn').hidden = mode !== 'edit';
    $('#edDraft').hidden = !cfg.draftKey;
    $('#edDownload').hidden = mode === 'newstory' || mode === 'references';
    $('#edHeadWrap').hidden = true;
    $('#edPre').hidden = mode === 'raw';
    $('#edDrawer').hidden = true;
    $('#edPre').classList.remove('ed-on');
    $('#edFindBar').hidden = true;
    var ta = $('#edText');
    ta.value = ''; ta.disabled = false;
    $('#edSave').disabled = false;
    $('#edPanel').classList.add('open');
    $('#edPanel').classList.toggle('reference-mode', mode === 'references');
    setPreview(window.innerWidth >= 900 && store.get('ed_pv', '1') === '1', true);
    document.body.style.overflow = 'hidden';
    setStatus(HINT);
    updateCount();
    return ta;
  }

  function closePanel(force) {
    if (force !== true && isDirty() && !confirm('Fechar sem salvar? Um rascunho fica guardado neste aparelho.')) return;
    var p = $('#edPanel');
    if (p) p.classList.remove('open');
    if (p) p.classList.remove('reference-mode');
    document.body.style.overflow = '';
    ed.mode = ''; ed.path = '';
  }

  function doSave() {
    if (ed.mode === 'edit' || ed.mode === 'raw') saveEdit();
    else if (ed.mode === 'newchapter') saveNewChapter();
    else if (ed.mode === 'newstory') saveNewStory();
    else if (ed.mode === 'references') saveReferenceData();
  }

  function saveDraftHere() {
    if (!ed.draftKey) { setStatus('This editor has no local draft key.'); return; }
    var ta = $('#edText');
    store.set(ed.draftKey, ta.value);
    if (ed.mode === 'edit' && ed.headDraftKey) store.set(ed.headDraftKey, $('#edHead').value);
    if (ed.mode === 'newchapter') saveNewChapterMeta();
    setStatus('Draft saved on this device only. It is not public until you choose Publish to GitHub.');
    toast('Draft saved on this device ✓', 2600);
  }

  function saveNewChapterMeta() {
    if (!ed.draftMetaKey) return;
    store.set(ed.draftMetaKey, JSON.stringify({ num: $('#mfNum').value, title: $('#mfTitle').value, sub: $('#mfSub').value }));
  }

  function downloadDraft() {
    var ta = $('#edText'), content = ta.value, name = 'chapter-draft.md';
    if (ed.mode === 'edit') {
      var head = normalizeHead($('#edHead').value);
      if (head === null) { $('#edHeadWrap').hidden = false; setStatus('Fix the chapter header before downloading.'); return; }
      content = head + content;
      name = (ed.path.split('/').pop() || name).replace(/[^a-z0-9._-]/gi, '-');
    } else if (ed.mode === 'newchapter') {
      var n = parseInt($('#mfNum').value, 10), title = $('#mfTitle').value.trim(), sub = $('#mfSub').value.trim();
      if (isNaN(n) || !title) { setStatus('Add the chapter number and title before downloading.'); return; }
      content = '---\ntitle: ' + JSON.stringify(title) + '\n' + (sub ? 'subtitle: ' + JSON.stringify(sub) + '\n' : '') + 'capitulo: ' + n + '\n---\n\n' + content;
      name = fileName(n);
    } else if (ed.mode === 'raw') {
      content = ed.head + content;
      name = (ed.path.split('/').pop() || 'story-draft.md').replace(/[^a-z0-9._-]/gi, '-');
    }
    var blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
    var link = document.createElement('a'), url = URL.createObjectURL(blob);
    link.href = url; link.download = name; document.body.appendChild(link); link.click(); link.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    setStatus('Downloaded locally. The file has not been published.');
  }

  /* =========================================================
     FERRAMENTAS DE TEXTO
     ========================================================= */
  function wrapSel(m) {
    var ta = $('#edText'), s = ta.selectionStart, e = ta.selectionEnd, sel = ta.value.slice(s, e) || 'text';
    putText(ta, m + sel + m, s, e);
    ta.setSelectionRange(s + m.length, s + m.length + sel.length);
  }

  /* Cola texto do Word/Docs: cada linha vira um parágrafo (linha em branco entre eles) */
  function fixParagraphs() {
    var ta = $('#edText'), s = ta.selectionStart, e = ta.selectionEnd;
    var from = s === e ? 0 : s, to = s === e ? ta.value.length : e;
    var out = ta.value.slice(from, to).replace(/\r\n/g, '\n').replace(/[ \t]+\n/g, '\n').replace(/\n+/g, '\n\n');
    putText(ta, out, from, to);
    updateCount();
    setStatus('Parágrafos arrumados ✓ (se algo ficou estranho, use Ctrl+Z / desfazer)');
  }

  function uploadImage() {
    var inp = $('#edImgFile'), file = inp.files[0], ta = $('#edText');
    inp.value = '';
    if (!file || !ta || ta.disabled) return;
    if (!confirm('This uploads the image to the public GitHub repository immediately, even if your chapter is still a local draft. Continue?')) return;
    if (file.size > 8 * 1024 * 1024) { setStatus('Imagem muito grande (máximo ~8 MB). Reduza e tente de novo.'); return; }
    var r = $('#reader-root'), slug = (r && r.dataset.slug) || 'misc';
    var base = file.name.replace(/\.[^.]+$/, '');
    var ext = (file.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '') || 'jpg';
    var name = (slugify(base) || 'image') + '-' + Date.now().toString(36) + '.' + ext;
    var path = 'assets/' + slug + '/' + name;
    setStatus('Enviando imagem…');
    readB64(file).then(function (b64) {
      return api('PUT', path, { message: 'Add image ' + name + ' (via site)', content: b64 });
    }).then(function () {
      ensureWrite();
      putText(ta, '![' + base + '](/' + path + ')', ta.selectionStart, ta.selectionEnd);
      updateCount();
      setStatus('Imagem enviada ✓ (ela aparece no site depois da publicação, ~1 min)');
    }).catch(function (e) { setStatus(errMsg(e)); });
  }

  function findNext() {
    ensureWrite();
    var ta = $('#edText'), q = $('#edFindIn').value;
    if (!q) return;
    var i = ta.value.indexOf(q, ta.selectionEnd);
    if (i < 0) i = ta.value.indexOf(q);
    if (i < 0) { setStatus('Não achei: ' + q); return; }
    ta.focus();
    ta.setSelectionRange(i, i + q.length);
    ta.scrollTop = Math.max(0, (i / ta.value.length) * ta.scrollHeight - ta.clientHeight / 3);
  }
  function replaceAll() {
    var ta = $('#edText'), q = $('#edFindIn').value, r = $('#edReplIn').value;
    if (!q) return;
    var parts = ta.value.split(q), n = parts.length - 1;
    if (!n) { setStatus('Não achei: ' + q); return; }
    putText(ta, parts.join(r), 0, ta.value.length);
    updateCount();
    setStatus(n + (n > 1 ? ' trocas feitas ✓' : ' troca feita ✓'));
  }

  /* =========================================================
     PRÉ-VISUALIZAÇÃO AO VIVO
     Usa a biblioteca "marked" (baixada sozinha na primeira vez) e o CSS do
     próprio site. É uma aproximação muito boa do resultado final, mas quem
     decide de verdade é o Jekyll depois de salvar (ex.: as aspas curvas
     automáticas só aparecem na página publicada).
     ========================================================= */
  var mdReady = null, pvTimer;
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }

  function loadMarked() {
    if (window.marked) return Promise.resolve();
    if (mdReady) return mdReady;
    function add(src) {
      return new Promise(function (ok, fail) {
        var s = document.createElement('script');
        s.src = src; s.onload = ok; s.onerror = fail;
        document.head.appendChild(s);
      });
    }
    mdReady = add('https://cdn.jsdelivr.net/npm/marked@12.0.2/marked.min.js')
      .catch(function () { return add('https://cdnjs.cloudflare.com/ajax/libs/marked/12.0.2/marked.min.js'); })
      .catch(function () {});
    return mdReady;
  }

  /* plano B, caso a biblioteca não carregue: só parágrafos, negrito e itálico */
  function miniMd(s) {
    return s.split(/\n{2,}/).map(function (b) {
      b = b.trim();
      if (!b) return '';
      if (b.charAt(0) === '<') return b;
      return '<p>' + b.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\*(.+?)\*/g, '<i>$1</i>').replace(/\n/g, '<br>') + '</p>';
    }).join('\n');
  }

  /* Prepara o texto: troca o {% include system.html %} pelo HTML dele e
     imita o markdown="1" do Jekyll (texto dentro de <div> também vira markdown) */
  function prepare(src) {
    return src
      .replace(/\{%\s*include\s+system\.html([\s\S]*?)%\}/g, function (_, args) {
        var m = args.match(/text\s*=\s*(?:"((?:[^"\\]|\\.)*)"|'((?:[^'\\]|\\.)*)')/);
        var t = m ? (m[1] != null ? m[1] : m[2]) : '';
        return '\n\n<div class="system-window"><div class=""></div><div class="system-content" style="font-weight: bold;">' + t + '</div></div>\n\n';
      })
      .replace(/\{%[\s\S]*?%\}/g, '')
      .replace(/\{\{[\s\S]*?\}\}/g, '')
      .replace(/(<[a-zA-Z][^>]*\smarkdown\s*=\s*["']1["'][^>]*>)/g, '$1\n\n');
  }

  /* kramdown: um parágrafo seguido de {: .classe} ganha essa classe */
  function applyIAL(html) {
    return html.replace(/<p>([\s\S]*?)\s*\{:\s*([^}]*)\}\s*<\/p>/g, function (_, text, spec) {
      var cls = [], id = '';
      spec.split(/\s+/).forEach(function (t) {
        if (t.charAt(0) === '.') cls.push(t.slice(1));
        else if (t.charAt(0) === '#') id = t.slice(1);
      });
      return '<p' + (cls.length ? ' class="' + cls.join(' ') + '"' : '') + (id ? ' id="' + id + '"' : '') + '>' + text + '</p>';
    });
  }

  /* Título e subtítulo no topo da prévia (como aparecem no capítulo) */
  function pvHead() {
    var t = '', s = '';
    function val(re, h) { var m = h.match(re); return m ? m[1].trim().replace(/^["']|["']$/g, '') : ''; }
    if (ed.mode === 'newchapter') {
      t = ($('#mfTitle') || {}).value || '';
      s = ($('#mfSub') || {}).value || '';
    } else if (ed.mode === 'edit') {
      var h = $('#edHead').value;
      t = val(/^title:\s*(.+)$/m, h);
      s = val(/^subtitle:\s*(.+)$/m, h);
    }
    if (!t) return '';
    return '<h1 class="chapter-title" style="margin:8px 0 26px">' + esc(t.trim()) + '</h1>' +
      (s ? '<p style="text-align:center;font-style:italic;opacity:.8;margin:-16px 0 26px">' + esc(s) + '</p>' : '');
  }

  function draw() {
    var p = $('#edPanel'), pv = $('#edPreview');
    if (!p || !pv || !p.classList.contains('pv')) return;
    var src = $('#edText').value.replace(/\r\n/g, '\n');
    if (ed.mode === 'raw') src = src.replace(/^---\n[\s\S]*?\n---\n?/, '');
    src = prepare(src);
    var html;
    try { html = window.marked ? window.marked.parse(src, { gfm: true }) : miniMd(src); }
    catch (err) { html = '<p>Erro na prévia: ' + esc(err.message) + '</p>'; }
    html = applyIAL(html);
    var top = pv.scrollTop;
    pv.innerHTML = pvHead() + html;
    pv.scrollTop = top;
    if (window.WN) { window.WN.loadSpecialFonts(pv); window.WN.initShake(pv); }
  }
  function renderPreview() {
    var p = $('#edPanel');
    if (!p || !p.classList.contains('pv')) return;
    if (!window.marked) loadMarked().then(draw); else draw();
  }
  function schedulePreview() { clearTimeout(pvTimer); pvTimer = setTimeout(renderPreview, 300); }

  function setPreview(on, init) {
    var p = $('#edPanel'), ta = $('#edText');
    if (!p || !ta) return;
    var max = ta.scrollHeight - ta.clientHeight, ratio = max > 0 ? ta.scrollTop / max : 0;
    p.classList.toggle('pv', on);
    var b = $('#edPv');
    if (b) b.classList.toggle('ed-on', on);
    if (!init && window.innerWidth >= 900) store.set('ed_pv', on ? '1' : '0');
    if (on) {
      renderPreview();
      var pv = $('#edPreview');
      pv.scrollTop = ratio * (pv.scrollHeight - pv.clientHeight);
    }
  }
  /* no celular a prévia ocupa o lugar do texto; ao editar, volta para a escrita */
  function ensureWrite() {
    var p = $('#edPanel');
    if (p && window.innerWidth < 900 && p.classList.contains('pv')) setPreview(false);
  }
  /* a prévia acompanha a rolagem do texto */
  function syncPv() {
    var p = $('#edPanel'), pv = $('#edPreview'), ta = $('#edText');
    if (!p || !p.classList.contains('pv') || window.innerWidth < 900) return;
    var max = ta.scrollHeight - ta.clientHeight;
    pv.scrollTop = (max > 0 ? ta.scrollTop / max : 0) * (pv.scrollHeight - pv.clientHeight);
  }

  /* Aviso de erros comuns: caixa sem fechar, {% %} incompleto */
  function lint() {
    var l = $('#edLint'), ta = $('#edText');
    if (!l || !ta) return;
    var t = ta.value.replace(/\{%[\s\S]*?%\}/g, ' '), msgs = [];
    function n(re) { return (t.match(re) || []).length; }
    var d1 = n(/<div\b/gi), d2 = n(/<\/div>/gi);
    if (d1 !== d2) msgs.push(Math.abs(d1 - d2) + (d1 > d2 ? ' <div> sem fechar' : ' </div> sobrando'));
    var s1 = n(/<span\b/gi), s2 = n(/<\/span>/gi);
    if (s1 !== s2) msgs.push(Math.abs(s1 - s2) + (s1 > s2 ? ' <span> sem fechar' : ' </span> sobrando'));
    if (/\{%|%\}/.test(t)) msgs.push('{% %} incompleto');
    l.textContent = msgs.length ? '⚠ ' + msgs.join(' · ') : '';
  }

  /* ---------- aplica um preset no ponto onde está o cursor ---------- */
  function applyPreset(p) {
    var ta = $('#edText');
    if (!ta || ta.disabled) return;
    var s = ta.selectionStart, e = ta.selectionEnd, v = ta.value, sel = v.slice(s, e);
    var out, a, b;
    if (p.block || p.line) sel = sel.replace(/^\s+|\s+$/g, '');

    if (p.make) {
      out = p.make(sel); a = b = out.length;
    } else {
      var i = p.tpl.indexOf('@@'), j = i > -1 ? p.tpl.indexOf('@@', i + 2) : -1;
      if (j > -1) {
        var inner = sel ? (p.fix ? FIXES[p.fix](sel) : sel) : p.tpl.slice(i + 2, j);
        out = p.tpl.slice(0, i) + inner + p.tpl.slice(j + 2);
        a = i; b = i + inner.length;
      } else { out = p.tpl; a = b = out.length; }
    }

    var before = v.slice(0, s), after = v.slice(e), pre = '', post = '';
    if (p.block) {
      pre = !before ? '' : /\n\n$/.test(before) ? '' : /\n$/.test(before) ? '\n' : '\n\n';
      post = !after ? '\n' : /^\n\n/.test(after) ? '' : /^\n/.test(after) ? '\n' : '\n\n';
    } else if (p.line) {
      pre = (!before || /\n$/.test(before)) ? '' : '\n';
      post = /^\n/.test(after) ? '' : '\n';
    }
    putText(ta, pre + out + post, s, e);
    ta.setSelectionRange(s + pre.length + a, s + pre.length + b);
    updateCount();
  }

  function applyFont(cls) {
    var ta = $('#edText'), sel = ta.value.slice(ta.selectionStart, ta.selectionEnd);
    if (/\n/.test(sel)) applyPreset({ block: true, tpl: '<div class="' + cls + '" markdown="1">\n@@x@@\n</div>' });
    else applyPreset({ tpl: '<span class="' + cls + '">@@Your text@@</span>' });
  }

  /* ---------- presets salvos por você (ficam neste aparelho) ---------- */
  function mine() { try { var a = JSON.parse(store.get(MINE_KEY, '[]')); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
  function saveMine(a) { store.set(MINE_KEY, JSON.stringify(a)); }

  function renderDrawer() {
    var d = $('#edDrawer');
    d.textContent = '';
    var tabs = el('div', 'ed-tabs');
    GROUPS.forEach(function (g) {
      var b = el('button', 'ed-tab' + (g[0] === curGroup ? ' on' : ''), g[1]);
      b.type = 'button';
      b.addEventListener('click', function () { curGroup = g[0]; renderDrawer(); });
      tabs.appendChild(b);
    });
    d.appendChild(tabs);

    var body = el('div', 'ed-pbody');
    if (curGroup === 'font') {
      body.appendChild(el('p', 'ed-note', 'Selecione um trecho do texto e escolha a fonte (sem selecionar, entra um texto de exemplo).'));
      var sel = el('select', 'ed-select');
      FONTS.forEach(function (f) { var o = el('option', '', f[1]); o.value = f[0]; sel.appendChild(o); });
      body.appendChild(sel);
      var go = el('button', 'ed-chip ed-chip-main', 'Aplicar fonte');
      go.type = 'button';
      go.addEventListener('click', function () { applyFont(sel.value); closeDrawer(); });
      body.appendChild(go);
    } else if (curGroup === 'mine') {
      body.appendChild(el('p', 'ed-note', 'Selecione no texto um código/trecho que você gosta e salve aqui. Ele vira um botão seu (fica só neste aparelho).'));
      var add = el('button', 'ed-chip ed-chip-main', '＋ Salvar a seleção como preset');
      add.type = 'button';
      add.addEventListener('click', function () {
        var ta = $('#edText'), t = ta.value.slice(ta.selectionStart, ta.selectionEnd);
        if (!t.trim()) { setStatus('Primeiro selecione o texto/código que quer salvar.'); return; }
        var name = prompt('Nome do botão:');
        if (!name) return;
        var a = mine();
        a.push({ label: name.trim().slice(0, 30), text: t, block: /\n/.test(t) });
        saveMine(a);
        renderDrawer();
      });
      body.appendChild(add);
      mine().forEach(function (m, idx) {
        var row = el('span', 'ed-mine');
        var b = el('button', 'ed-chip', m.label);
        b.type = 'button';
        b.addEventListener('click', function () { applyPreset({ tpl: m.text, block: m.block }); closeDrawer(); });
        var x = el('button', 'ed-chip ed-x', '✕');
        x.type = 'button';
        x.title = 'Apagar este preset';
        x.addEventListener('click', function () {
          if (!confirm('Apagar o preset "' + m.label + '"?')) return;
          var a = mine(); a.splice(idx, 1); saveMine(a); renderDrawer();
        });
        row.appendChild(b); row.appendChild(x);
        body.appendChild(row);
      });
    } else {
      PRESETS.filter(function (p) { return p.g === curGroup; }).forEach(function (p) {
        var b = el('button', 'ed-chip', p.label);
        b.type = 'button';
        b.addEventListener('click', function () { applyPreset(p); closeDrawer(); });
        body.appendChild(b);
      });
    }
    d.appendChild(body);
  }
  function closeDrawer() {
    $('#edDrawer').hidden = true;
    $('#edPre').classList.remove('ed-on');
    $('#edText').focus();
  }

  /* =========================================================
     EDITAR O QUE JÁ EXISTE (capítulo ou dados da história)
     ========================================================= */
  function jumpTo(ta, sel, ratio) {
    var body = ta.value, i = -1, len = 0, tries = sel ? [sel, sel.slice(0, 25), sel.slice(-25)] : [], k;
    for (k = 0; k < tries.length; k++) {
      if (tries[k].length >= 4) { i = body.indexOf(tries[k]); if (i > -1) { len = tries[k].length; break; } }
    }
    if (i > -1) {
      ta.focus();
      ta.setSelectionRange(i, i + len);
      ta.scrollTop = Math.max(0, (i / body.length) * ta.scrollHeight - ta.clientHeight / 3);
    } else {
      ta.scrollTop = ratio * (ta.scrollHeight - ta.clientHeight);
    }
  }

  function loadExisting(ta, splitHead, sel, ratio) {
    ta.disabled = true; $('#edSave').disabled = true;
    setStatus('Carregando…');
    api('GET', ed.path).then(function (f) {
      ed.sha = f.sha;
      var raw = b64ToUtf8(f.content).replace(/\r\n/g, '\n');
      var m = splitHead ? raw.match(/^---\n[\s\S]*?\n---\n?/) : null;
      ed.head = m ? m[0] : '';
      var body = raw.slice(ed.head.length);
      ed.original = body;
      $('#edHead').value = ed.head;
      var draft = store.get(ed.draftKey, '');
      var draftHead = ed.headDraftKey ? store.get(ed.headDraftKey, '') : '';
      if ((draft && draft !== body) || (draftHead && draftHead !== ed.head)) {
        if (confirm('A local draft on this device is different from GitHub. Recover it?')) {
          if (draft) body = draft;
          if (draftHead) $('#edHead').value = draftHead;
        }
      }
      ta.value = body; ta.disabled = false; $('#edSave').disabled = false;
      setStatus(HINT);
      updateCount();
      jumpTo(ta, sel, ratio);
    }).catch(function (e) { setStatus(errMsg(e)); });
  }

  function openChapterEditor() {
    var r = $('#reader-root'), path = r && r.dataset.path;
    if (!path) { toast('Falta o data-path no post.html', 4000); return; }
    var sel = lastSel; lastSel = '';
    var max = document.documentElement.scrollHeight - window.innerHeight;
    var ratio = max > 0 ? window.pageYOffset / max : 0;
    var ta = setup('edit', { title: '✎ ' + (r.dataset.title || path), path: path, draftKey: 'draft_' + path });
    loadExisting(ta, true, sel, ratio);
  }

  function openEditStory() {
    var r = $('#reader-root');
    var path = r.dataset.path || ('_novels/' + r.dataset.slug + '.md');
    var ta = setup('raw', { title: '✎ Dados da história (cuidado com a parte entre ---)', path: path, draftKey: 'draft_' + path });
    loadExisting(ta, false, '', 0);
  }

  function yamlText(value) {
    var text = String(value == null ? '' : value).trim();
    if (!text) return '';
    if (text.charAt(0) === '"') { try { return JSON.parse(text); } catch (e) {} }
    if (text.charAt(0) === "'") return text.slice(1, -1).replace(/''/g, "'");
    return text;
  }
  function parseReferenceYaml(raw) {
    raw = String(raw || '').replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');
    var fm = raw.match(/^---\n([\s\S]*?)\n---/);
    if (fm) raw = fm[1];
    var data = { characters: [], terms: [] }, section = '', item = null, version = null, inVersions = false;
    raw.split('\n').forEach(function (line) {
      var top = line.match(/^(characters|terms):(?:\s*\[\s*\])?\s*$/);
      if (top) { section = top[1]; item = null; version = null; inVersions = false; return; }
      if (/^[^\s#][^:]*:/.test(line)) { section = ''; item = null; return; }
      if (!section || /^\s*#/.test(line)) return;
      if (/^    versions:\s*$/.test(line) && item) { item.versions = []; inVersions = true; return; }
      var vstart = line.match(/^      -\s*(.*)$/);
      if (inVersions && vstart) {
        version = {}; item.versions.push(version); line = '        ' + vstart[1];
      }
      if (inVersions && version) {
        var vp = line.match(/^        ([a-zA-Z_]+):\s*(.*)$/);
        if (vp) { version[vp[1]] = vp[1] === 'chapter' ? (parseInt(yamlText(vp[2]), 10) || 0) : yamlText(vp[2]); return; }
      }
      var start = line.match(/^  -\s*(.*)$/);
      if (start) {
        inVersions = false; version = null;
        item = {};
        data[section].push(item);
        line = '    ' + start[1];
      }
      if (!item) return;
      var pair = line.match(/^\s{2,}([a-zA-Z_]+):\s*(.*)$/);
      if (!pair) return;
      var value = yamlText(pair[2]);
      item[pair[1]] = pair[1] === 'chapter' ? (parseInt(value, 10) || 0) : value;
    });
    return data;
  }
  function htmlText(value) {
    return String(value == null ? '' : value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function portraitUploadControl() {
    return '<label class="full">Upload portrait (optional)<input type="file" accept="image/*" data-portrait-upload></label>';
  }
  function uploadReferencePortrait(input) {
    var file = input.files[0];
    input.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/') || file.size > 8 * 1024 * 1024) {
      setStatus('Choose an image smaller than 8 MB.'); return;
    }
    if (!confirm('This uploads the portrait to the public GitHub repository immediately. Continue?')) return;
    var row = input.closest('.ed-reference-version') || input.closest('.ed-reference-row');
    var field = $('[data-version-field="image"], [data-reference-field="image"]', row);
    var root = $('#reader-root'), slug = root && root.dataset.slug || 'misc';
    var ext = (file.name.split('.').pop() || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    if (!field || !ext) { setStatus('Could not identify the portrait file.'); return; }
    var path = 'assets/' + slug + '/' + (slugify(file.name.replace(/\.[^.]+$/, '')) || 'portrait') + '-' + Date.now().toString(36) + '.' + ext;
    setStatus('Uploading portrait…');
    readB64(file).then(function (b64) {
      return api('PUT', path, { message: 'Add portrait via site editor', content: b64 });
    }).then(function () {
      field.value = '/' + path;
      setStatus('Portrait uploaded. Save the reference to use it.');
    }).catch(function (e) { setStatus(errMsg(e)); });
  }
  function referenceVersionRow(item, isCharacter) {
    item = item || {};
    return '<div class="ed-reference-version">' +
      '<div class="ed-reference-row-head"><strong>Chapter update</strong><button type="button" class="ed-btn" data-version-remove>Remove update</button></div>' +
      '<label>Visible from chapter<input type="number" min="1" step="1" data-version-field="chapter" value="' + htmlText(item.chapter || '') + '"></label>' +
      '<label>Name<input type="text" data-version-field="name" placeholder="Keep previous name" value="' + htmlText(item.name) + '"></label>' +
      (isCharacter ? '<label class="full">Portrait path<input type="text" data-version-field="image" placeholder="Keep previous portrait" value="' + htmlText(item.image) + '"></label>' + portraitUploadControl() : '') +
      '<label class="full">Description<textarea rows="3" data-version-field="description" placeholder="Keep previous description">' + htmlText(item.description) + '</textarea></label></div>';
  }
  function referenceRow(kind, item, open) {
    item = item || {};
    var isCharacter = kind === 'characters';
    return '<article class="ed-reference-row" data-reference-kind="' + kind + '">' +
      '<div class="ed-reference-row-head"><button type="button" class="ed-btn" data-reference-expand aria-expanded="' + (open ? 'true' : 'false') + '">' + htmlText(item.name || (isCharacter ? 'New character' : 'New term')) + '</button><button type="button" class="ed-btn" data-reference-remove>Remove</button></div>' +
      '<div class="ed-reference-fields"' + (open ? '' : ' hidden') + '>' +
      '<label>Name<input type="text" data-reference-field="name" value="' + htmlText(item.name) + '" placeholder="' + (isCharacter ? 'Character name' : 'Term name') + '"></label>' +
      '<label>First visible chapter<input type="number" min="1" step="1" data-reference-field="chapter" value="' + htmlText(item.chapter || 1) + '"></label>' +
      (isCharacter ? '<label class="full">Portrait path (optional)<input type="text" data-reference-field="image" value="' + htmlText(item.image) + '" placeholder="/assets/story-slug/character.jpg"></label>' + portraitUploadControl() : '') +
      '<label class="full">Short spoiler-safe description<textarea rows="3" data-reference-field="description" placeholder="A short reminder for readers">' + htmlText(item.description) + '</textarea></label>' +
      '<div class="ed-reference-updates"><div class="ed-reference-row-head"><strong>Chapter updates</strong><button type="button" class="ed-btn" data-version-add>＋ Add update</button></div>' +
      '<div data-version-list>' + (item.versions || []).map(function (v) { return referenceVersionRow(v, isCharacter); }).join('') + '</div></div></div></article>';
  }
  function renderReferenceForm(data) {
    data = data || { characters: [], terms: [] };
    function section(kind, label, items) {
      var rows = (items || []).map(function (item) { return referenceRow(kind, item); }).join('');
      return '<section class="ed-reference-section" data-reference-section="' + kind + '"' + (kind === 'terms' ? ' hidden' : '') + '><div class="ed-reference-section-head"><h3>' + label + '</h3><button type="button" class="ed-btn" data-reference-add="' + kind + '">＋ Add ' + (kind === 'characters' ? 'character' : 'term') + '</button></div>' +
        '<div class="ed-reference-list" data-reference-list="' + kind + '">' + rows + '</div></section>';
    }
    $('#edMeta').innerHTML = '<div class="ed-reference-switch"><button type="button" data-edit-reference-tab="characters" aria-pressed="true">Characters (' + (data.characters || []).length + ')</button><button type="button" data-edit-reference-tab="terms" aria-pressed="false">Terms (' + (data.terms || []).length + ')</button></div><p class="ed-note ed-reference-help">Open an entry to edit it. Use Add update for later chapters. Empty update fields keep their previous values.</p><p class="ed-note"><a href="https://github.com/soleumn/soleumn.github.io/issues?q=is%3Aissue+%22correction+for%22" target="_blank" rel="noopener">View reader suggestions on GitHub ↗</a></p>' +
      section('characters', 'Characters', data.characters) + section('terms', 'Terms', data.terms);
  }
  function updateReferenceTabCounts() {
    ['characters', 'terms'].forEach(function (kind) {
      var tab = $('[data-edit-reference-tab="' + kind + '"]', $('#edMeta'));
      var list = $('[data-reference-list="' + kind + '"]', $('#edMeta'));
      if (tab && list) tab.textContent = (kind === 'characters' ? 'Characters' : 'Terms') + ' (' + list.children.length + ')';
    });
  }
  function collectReferenceForm() {
    var data = { characters: [], terms: [] }, error = '';
    ['characters', 'terms'].forEach(function (kind) {
      var list = $('[data-reference-list="' + kind + '"]', $('#edMeta'));
      if (!list) return;
      $$('.ed-reference-row', list).forEach(function (row) {
        function val(key) { var field = $('[data-reference-field="' + key + '"]', row); return field ? field.value.trim() : ''; }
        var name = val('name'), chapterText = val('chapter'), description = val('description'), image = val('image');
        if (!name && !chapterText && !description && !image) return;
        var chapter = parseInt(chapterText, 10);
        if (!name) error = 'Every reference entry needs a name.';
        else if (!chapterText || isNaN(chapter) || chapter < 1) error = 'Enter a positive first-visible chapter for "' + name + '".';
        else if (!description) error = 'Add a short description for "' + name + '".';
        var item = { name: name, chapter: chapter, description: description };
        if (kind === 'characters' && image) item.image = image;
        var used = {}; used[chapter] = true;
        var versions = [];
        $$('.ed-reference-version', row).forEach(function (vrow) {
          function vval(key) { var field = $('[data-version-field="' + key + '"]', vrow); return field ? field.value.trim() : ''; }
          var rawChapter = vval('chapter'), vc = Number(rawChapter), vn = vval('name'), vd = vval('description'), vi = vval('image');
          if (!rawChapter || !Number.isInteger(vc) || vc <= chapter || used[vc]) error = 'Updates for "' + name + '" need unique chapter numbers after the first appearance.';
          used[vc] = true;
          var v = { chapter: vc, name: vn, description: vd };
          if (kind === 'characters' && vi) v.image = vi;
          versions.push(v);
        });
        if (versions.length) {
          versions.sort(function (a, b) { return a.chapter - b.chapter; });
          var previous = { name: name, description: description, image: image };
          versions.forEach(function (v) {
            v.name = v.name || previous.name;
            v.description = v.description || previous.description;
            if (kind === 'characters') v.image = v.image || previous.image;
            previous = v;
          });
          item.versions = versions;
        }
        data[kind].push(item);
      });
    });
    return error ? { ok: false, error: error } : { ok: true, data: data };
  }
  function serializeReferenceData(data) {
    function list(kind) {
      var items = data[kind] || [];
      if (!items.length) return kind + ': []\n';
      return kind + ':\n' + items.map(function (item) {
        var out = '  - name: ' + JSON.stringify(item.name) + '\n' + '    chapter: ' + item.chapter + '\n';
        if (kind === 'characters' && item.image) out += '    image: ' + JSON.stringify(item.image) + '\n';
        out += '    description: ' + JSON.stringify(item.description) + '\n';
        if (item.versions && item.versions.length) {
          out += '    versions:\n' + item.versions.map(function (v) {
            var s = '      - chapter: ' + v.chapter + '\n';
            if (v.name) s += '        name: ' + JSON.stringify(v.name) + '\n';
            if (kind === 'characters' && v.image) s += '        image: ' + JSON.stringify(v.image) + '\n';
            if (v.description) s += '        description: ' + JSON.stringify(v.description) + '\n';
            return s;
          }).join('');
        }
        return out;
      }).join('');
    }
    return list('characters') + list('terms');
  }
  function openReferenceEditor() {
    var r = $('#reader-root'), slug = r && r.dataset.slug;
    if (!slug) { toast('Could not identify this story.', 4000); return; }
    var path = '_data/references/' + slug + '.yml';
    setup('references', { title: '✦ Characters and terms', path: path, metaHtml: '<p class="ed-note">Loading story reference data…</p>' });
    $('#edSave').disabled = true;
    setStatus('Loading…');
    function show(raw, sha, note) {
      var data = parseReferenceYaml(raw);
      ed.sha = sha || '';
      ed.original = serializeReferenceData(data);
      var review = pendingReferenceReview;
      var applied = review ? prepareReferenceReview(data, review) : null;
      renderReferenceForm(data);
      $('#edSave').disabled = false;
      if (applied && applied.ok) {
        var tab = $('[data-edit-reference-tab="' + review.type + '"]', $('#edMeta'));
        if (tab) tab.click();
        var rows = $$('.ed-reference-row', $('[data-reference-list="' + review.type + '"]', $('#edMeta')));
        if (rows[applied.index]) {
          var expand = $('[data-reference-expand]', rows[applied.index]);
          if (expand && expand.getAttribute('aria-expanded') === 'false') expand.click();
        }
        setStatus('Suggestion prepared. Review the fields, add the portrait if needed, then choose Save references.');
        pendingReferenceReview = null;
        var url = new URL(location.href);
        url.searchParams.delete('review');
        history.replaceState(null, '', url.href);
      } else setStatus(applied ? applied.error : note);
    }
    api('GET', path).then(function (file) {
      show(b64ToUtf8(file.content), file.sha, 'Editing _data/references/' + slug + '.yml');
    }).catch(function (e) {
      if (e.status !== 404) { setStatus(errMsg(e)); return; }
      api('GET', '_novels/' + slug + '.md').then(function (story) {
        var legacy = parseReferenceYaml(b64ToUtf8(story.content));
        var count = legacy.characters.length + legacy.terms.length;
        show(serializeReferenceData(legacy), '', count ? 'Imported ' + count + ' existing entries. Save to move them into the reference file.' : 'New file: add characters and terms, then save.');
      }).catch(function (storyError) {
        if (storyError.status === 404) show('', '', 'New file: add characters and terms, then save.');
        else setStatus(errMsg(storyError));
      });
    });
  }
  function prepareReferenceReview(data, review) {
    var list = data[review.type];
    if (!list || !Array.isArray(list)) return { error: 'Invalid reference type.' };
    if (review.action === 'Add') {
      list.push({ name: review.name, description: review.description, chapter: review.chapter });
      return { ok: true, index: list.length - 1 };
    }
    var matches = [];
    list.forEach(function (item, index) {
      if (Number(item.chapter) > review.chapter) return;
      var name = item.name, description = item.description;
      var nc = Number(item.chapter), dc = nc;
      (item.versions || []).forEach(function (v) {
        var c = Number(v.chapter);
        if (c > nc && c <= review.chapter && v.name) { name = v.name; nc = c; }
        if (c > dc && c <= review.chapter && v.description) { description = v.description; dc = c; }
      });
      if (name === review.originalName && description === review.originalDescription) matches.push(index);
    });
    if (matches.length !== 1) return { error: 'The original entry changed or could not be identified. Review it manually before saving.' };
    var index = matches[0], item = list[index], target = item;
    if (review.chapter > Number(item.chapter)) {
      item.versions = item.versions || [];
      target = item.versions.filter(function (v) { return Number(v.chapter) === review.chapter; })[0];
      if (!target) { target = { chapter: review.chapter }; item.versions.push(target); }
    }
    target.name = review.name;
    target.description = review.description;
    return { ok: true, index: index };
  }
  function saveReferenceData() {
    var result = collectReferenceForm();
    if (!result.ok) { setStatus(result.error); return; }
    var content = serializeReferenceData(result.data);
    if (content === ed.original) { setStatus('No changes to save.'); return; }
    var body = { message: 'Update story reference data for ' + ($('#reader-root').dataset.slug || 'story'), content: utf8ToB64(content) };
    if (ed.sha) body.sha = ed.sha;
    $('#edSave').disabled = true;
    setStatus('Saving reference data…');
    api('PUT', ed.path, body).then(function (file) {
      ed.sha = file.content && file.content.sha ? file.content.sha : ed.sha;
      ed.original = content;
      $('#edSave').disabled = false;
      setStatus('Saved. Chapter pages update after the GitHub Pages build.');
      toast('Reference data saved ✓', 3000);
    }).catch(function (e) {
      $('#edSave').disabled = false;
      setStatus(errMsg(e, !ed.sha));
    });
  }

  function saveEdit() {
    var ta = $('#edText'), btn = $('#edSave'), head = ed.head;
    if (ed.mode === 'edit') {
      head = normalizeHead($('#edHead').value);
      if (head === null) {
        $('#edHeadWrap').hidden = false;
        setStatus('O cabeçalho precisa começar com --- e terminar com --- (cada um numa linha).');
        return;
      }
    }
    if (!isDirty()) { toast('Nenhuma alteração.', 2000); closePanel(true); return; }
    var path = ed.path, sha = ed.sha, key = ed.draftKey, content = head + ta.value;
    var r = $('#reader-root'), name = (r && r.dataset.title) || path;
    var url = location.pathname;
    btn.disabled = true;
    setStatus('Salvando…');
    fetchPart(url).catch(function () { return null; }).then(function (base) {
      return api('PUT', path, { message: 'Edit ' + name + ' (via site)', content: utf8ToB64(content), sha: sha })
        .then(function () { return base; });
    }).then(function (base) {
      store.del(key);
      if (ed.headDraftKey) store.del(ed.headDraftKey);
      closePanel(true);
      waitForChange(url, base);
    }).catch(function (e) { btn.disabled = false; setStatus(errMsg(e)); });
  }

  /* =========================================================
     NOVO CAPÍTULO
     ========================================================= */
  function fileName(num) {
    return ed.info.tplName.replace(/(\d+)(?=\.md$)/i, function (d) {
      var s = String(num);
      while (s.length < d.length) s = '0' + s;
      return s;
    });
  }
  function updateFileLabel() {
    var n = parseInt($('#mfNum').value, 10);
    $('#mfFile').textContent = isNaN(n) ? '' : 'Arquivo que será criado: _chapters/' + ed.slug + '/' + fileName(n);
  }

  /* Descobre o próximo número olhando a pasta da história e o último capítulo */
  function chapterInfo(slug) {
    return api('GET', '_chapters/' + slug).catch(function (e) { if (e.status === 404) return []; throw e; }).then(function (list) {
      var files = (Array.isArray(list) ? list : []).filter(function (f) { return f.type === 'file' && /\.md$/i.test(f.name); });
      var best = null, max = 0;
      files.forEach(function (f) {
        var m = f.name.match(/(\d+)(?=\.md$)/i);
        if (!m) return;
        var n = parseInt(m[1], 10);
        if (!best || n >= max) { max = n; best = f; }
      });
      if (!best) {
        var first = files.length + 1;
        return { num: first, tplName: 'ch1.md', title: 'Chapter ' + first };
      }
      var info = { num: max + 1, tplName: best.name, title: 'Chapter ' + (max + 1) };
      return api('GET', best.path).then(function (f) {
        var raw = b64ToUtf8(f.content);
        var c = raw.match(/^capitulo:\s*["']?(\d+)/m);
        if (c) info.num = parseInt(c[1], 10) + 1;
        var t = raw.match(/^title:\s*(.+)$/m);
        if (t) {
          var tt = t[1].trim().replace(/^["']|["']$/g, '');
          info.title = /\d+/.test(tt) ? tt.replace(/\d+/, info.num) : 'Chapter ' + info.num;
        } else { info.title = 'Chapter ' + info.num; }
        return info;
      }).catch(function () { return info; });
    });
  }

  function openNewChapter() {
    var r = $('#reader-root'), slug = r && r.dataset.slug;
    if (!slug) { toast('Não achei o slug da história.', 4000); return; }
    var meta =
      '<label>Nº do capítulo<input id="mfNum" type="number" min="0" step="1"></label>' +
      '<label>Título<input id="mfTitle" type="text" placeholder="Chapter 5"></label>' +
      '<label class="full">Subtítulo (opcional)<input id="mfSub" type="text"></label>' +
      '<div class="ed-hint" id="mfFile"></div>';
    var ta = setup('newchapter', { title: '＋ Novo capítulo', draftKey: 'draft_new_' + slug, metaHtml: meta });
    ed.slug = slug;
    ed.dir = '_chapters/' + slug;
    ta.disabled = true; $('#edSave').disabled = true;
    setStatus('Vendo qual é o próximo número…');
    chapterInfo(slug).then(function (info) {
      ed.info = info;
      $('#mfNum').value = info.num;
      $('#mfTitle').value = info.title;
      try {
        var savedMeta = JSON.parse(store.get(ed.draftMetaKey, 'null'));
        if (savedMeta) {
          $('#mfNum').value = savedMeta.num || info.num;
          $('#mfTitle').value = savedMeta.title || info.title;
          $('#mfSub').value = savedMeta.sub || '';
          setStatus('Local draft recovered ✓');
        }
      } catch (e) {}
      $('#mfNum').addEventListener('input', updateFileLabel);
      updateFileLabel();
      var d = store.get(ed.draftKey, '');
      if (d) { ta.value = d; setStatus('Rascunho recuperado ✓'); } else { setStatus('Cole ou escreva o capítulo na caixa grande abaixo.'); }
      ta.disabled = false; $('#edSave').disabled = false;
      updateCount();
      $('#mfTitle').focus();
    }).catch(function (e) { setStatus(errMsg(e)); });
  }

  function saveNewChapter() {
    var ta = $('#edText'), btn = $('#edSave');
    var num = parseInt($('#mfNum').value, 10), title = $('#mfTitle').value.trim(), sub = $('#mfSub').value.trim();
    var body = ta.value.replace(/\r\n/g, '\n').trim();
    if (isNaN(num) || num < 0) { setStatus('Escreva o número do capítulo.'); return; }
    if (!title) { setStatus('Escreva o título do capítulo.'); $('#mfTitle').focus(); return; }
    if (!body) { setStatus('O capítulo está vazio.'); return; }
    var name = fileName(num), slug = ed.slug, path = ed.dir + '/' + name, key = ed.draftKey;
    var fm = '---\n' +
      'title: ' + JSON.stringify(title) + '\n' +
      (sub ? 'subtitle: ' + JSON.stringify(sub) + '\n' : '') +
      'capitulo: ' + num + '\n' +
      '---\n\n';
    btn.disabled = true;
    setStatus('Salvando…');
    api('PUT', path, { message: 'Add ' + title + ' (via site)', content: utf8ToB64(fm + body + '\n') }).then(function () {
      store.del(key);
      if (ed.draftMetaKey) store.del(ed.draftMetaKey);
      var url = '/' + slug + '/' + name.replace(/\.md$/i, '') + '/';
      closePanel(true);
      toast('Capítulo salvo ✓ Publicando… você será levada até ele sozinha.', 0);
      pollUntil(function () {
        return fetch(url + '?v=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.ok; });
      }, function () { location.href = url; });
    }).catch(function (e) { btn.disabled = false; setStatus(errMsg(e, true)); });
  }

  /* =========================================================
     NOVA HISTÓRIA (na página inicial)
     ========================================================= */
  function openNewStory() {
    var count = $$('.card-historia-link[data-slug]').length;
    var meta =
      '<label class="full">Título da história<input id="mfTitle" type="text"></label>' +
      '<label class="full">Frase curta (aparece no card)<input id="mfTag" type="text"></label>' +
      '<label>Autora<input id="mfAuthor" type="text"></label>' +
      '<label>Status<select id="mfStatus"><option>Ongoing</option><option>Completed</option><option>Hiatus</option></select></label>' +
      '<label class="full">Tags (separe por vírgula)<input id="mfTags" type="text" placeholder="Fantasy, Romance"></label>' +
      '<label>Cor de destaque<input id="mfAccent" type="color" value="#72583e"></label>' +
      '<label>Posição na home<input id="mfOrder" type="number" min="1" step="1"></label>' +
      '<label class="full">Capa (ideal: 600×900 px, jpg/png)<input id="mfCover" type="file" accept="image/*"></label>';
    setup('newstory', { title: '＋ Nova história', metaHtml: meta });
    $('#mfOrder').value = count + 1;
    $('#mfAuthor').value = store.get('ed_author', '');
    setStatus('Escreva o resumo (Summary) da história na caixa grande abaixo.');
    $('#mfTitle').focus();
  }

  function saveNewStory() {
    var btn = $('#edSave');
    var title = $('#mfTitle').value.trim(), slug = slugify(title);
    if (!slug) { setStatus('Escreva o título da história.'); $('#mfTitle').focus(); return; }
    var tag = $('#mfTag').value.trim(), author = $('#mfAuthor').value.trim(), status = $('#mfStatus').value;
    var tags = $('#mfTags').value.split(',').map(function (t) { return t.trim(); }).filter(Boolean);
    var accent = $('#mfAccent').value, order = parseInt($('#mfOrder').value, 10) || 1;
    var summary = $('#edText').value.replace(/\r\n/g, '\n').trim();
    var file = $('#mfCover').files[0], path = '_novels/' + slug + '.md';
    store.set('ed_author', author);
    btn.disabled = true;
    setStatus('Salvando…');

    api('GET', path).then(function () {
      var x = new Error('Já existe uma história com o endereço "' + slug + '". Mude o título.');
      x.custom = true;
      throw x;
    }, function (e) { if (e.status !== 404) throw e; })
      .then(function () {
        if (!file) return '';
        return readB64(file).then(function (b64) {
          var ext = (file.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '') || 'jpg';
          var ip = 'assets/' + slug + '/cover.' + ext;
          return api('PUT', ip, { message: 'Add cover for ' + title + ' (via site)', content: b64 }).then(function () { return '/' + ip; });
        });
      })
      .then(function (img) {
        var fm = '---\n' +
          'title: ' + JSON.stringify(title) + '\n' +
          'slug: ' + slug + '\n' +
          'permalink: /' + slug + '/\n' +
          (img ? 'image: ' + JSON.stringify(img) + '\n' : '') +
          (tag ? 'tagline: ' + JSON.stringify(tag) + '\n' : '') +
          (author ? 'author: ' + JSON.stringify(author) + '\n' : '') +
          'status: ' + status + '\n' +
          'chapter_auto: true\n' +
          'order: ' + order + '\n' +
          (tags.length ? 'tags: ' + JSON.stringify(tags) + '\n' : '') +
          'accent: ' + JSON.stringify(accent) + '\n' +
          '---\n' + summary + '\n';
        return api('PUT', path, { message: 'Add story ' + title + ' (via site)', content: utf8ToB64(fm) });
      })
      .then(function () {
        var url = '/' + slug + '/';
        closePanel(true);
        toast('História criada ✓ Publicando… você será levada até ela sozinha.', 0);
        pollUntil(function () {
          return fetch(url + '?v=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.ok; });
        }, function () { location.href = url; });
      })
      .catch(function (e) { btn.disabled = false; setStatus(errMsg(e, true)); });
  }

  /* =========================================================
     BOTÕES FLUTUANTES + CSS
     ========================================================= */
  var EDITOR_CSS = [
    '.ed-fabs{position:fixed;right:16px;bottom:20px;z-index:1050;display:flex;flex-direction:column;align-items:center;gap:10px}',
    '.ed-fab{width:52px;height:52px;border-radius:50%;border:0;background:var(--detalhe-accent);color:var(--on-accent);font-size:1.4rem;line-height:1;cursor:pointer;box-shadow:0 6px 18px rgba(0,0,0,.45);opacity:.92}',
    '.ed-fab.small{width:42px;height:42px;font-size:1.15rem;background:var(--bg-card);color:var(--texto-principal);border:1px solid var(--detalhe-accent)}',
    '.ed-panel{position:fixed;inset:0;z-index:2000;background:var(--bg-principal);color:var(--texto-principal);display:none;flex-direction:column;font-family:"Outfit",system-ui,sans-serif}',
    '.ed-panel.open{display:flex}',
    '.ed-panel [hidden]{display:none!important}',
    '.ed-bar{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:10px 12px;background:var(--bg-card);border-bottom:1px solid var(--borda-suave)}',
    '.ed-title{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:600;font-size:.9rem}',
    '.ed-btn{background:rgba(127,127,127,.12);color:var(--texto-principal);border:1px solid var(--borda-suave);border-radius:8px;padding:8px 13px;font:inherit;font-size:.95rem;cursor:pointer;white-space:nowrap}',
    '.ed-btn.ed-on{border-color:var(--detalhe-accent);color:var(--detalhe-accent)}',
    '.ed-save{background:var(--detalhe-accent);color:var(--on-accent);border:0;font-weight:700}',
    '.ed-save:disabled{opacity:.5}',
    '.ed-meta{display:grid;grid-template-columns:1fr 1fr;gap:8px 10px;padding:10px 12px;background:var(--bg-card);border-bottom:1px solid var(--borda-suave);max-height:44vh;overflow:auto}',
    '.ed-meta label{display:flex;flex-direction:column;gap:3px;font-size:.75rem;color:var(--texto-secundario);min-width:0}',
    '.ed-meta label.full,.ed-meta .ed-hint{grid-column:1/-1}',
    '.ed-meta input,.ed-meta select{width:100%;box-sizing:border-box;background:var(--bg-principal);color:var(--texto-principal);border:1px solid var(--borda-suave);border-radius:8px;padding:8px 10px;font:16px/1.3 inherit}',
    '.ed-meta textarea{width:100%;box-sizing:border-box;resize:vertical;background:var(--bg-principal);color:var(--texto-principal);border:1px solid var(--borda-suave);border-radius:8px;padding:8px 10px;font:16px/1.45 inherit}',
    '.ed-panel.reference-mode .ed-tools,.ed-panel.reference-mode .ed-body{display:none}',
    '.ed-panel.reference-mode .ed-meta{display:block;flex:1;max-height:none;padding:14px 16px 40px;overflow:auto}',
    '.ed-reference-help{margin:0 0 16px;line-height:1.45}',
    '.ed-reference-switch{display:flex;gap:8px;margin-bottom:12px;position:sticky;top:0;z-index:1;background:var(--bg-card);padding:8px 0}',
    '.ed-reference-switch button{flex:1;padding:10px;border:1px solid var(--borda-suave);border-radius:9px;background:var(--bg-principal);color:var(--texto-principal);font:inherit;cursor:pointer}',
    '.ed-reference-switch button[aria-pressed="true"]{background:var(--detalhe-accent);color:var(--on-accent);border-color:var(--detalhe-accent)}',
    '.ed-reference-section[hidden],.ed-reference-fields[hidden]{display:none!important}',
    '.ed-reference-fields{display:contents}',
    '[data-reference-expand]{flex:1;text-align:left;overflow-wrap:anywhere;font-weight:700}',
    '[data-reference-expand]::before{content:"▸ ";color:var(--detalhe-accent)}',
    '[data-reference-expand][aria-expanded="true"]::before{content:"▾ "}',
    '.ed-reference-section{margin:0 0 22px}',
    '.ed-reference-section-head,.ed-reference-row-head{display:flex;align-items:center;justify-content:space-between;gap:10px}',
    '.ed-reference-section-head{margin:0 0 10px;padding-bottom:8px;border-bottom:1px solid var(--borda-suave)}',
    '.ed-reference-section-head h3{margin:0;color:var(--texto-titulo);font:600 1.25rem/1.2 "Literata",Georgia,serif}',
    '.ed-reference-list{display:grid;gap:10px}',
    '.ed-reference-row{display:grid;grid-template-columns:minmax(0,1fr) minmax(150px,.45fr);gap:8px 10px;padding:12px;background:var(--bg-principal);border:1px solid var(--borda-suave);border-radius:10px}',
    '.ed-reference-row-head{grid-column:1/-1;margin-bottom:2px;color:var(--texto-titulo)}',
    '.ed-reference-row label{display:flex;flex-direction:column;gap:4px;min-width:0;color:var(--texto-secundario);font-size:.78rem}',
    '.ed-reference-row label.full{grid-column:1/-1}',
    '.ed-reference-updates{grid-column:1/-1;border-top:1px solid var(--borda-suave);padding-top:10px}',
    '.ed-reference-version{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin-top:10px;padding:10px;border:1px solid var(--borda-suave);border-radius:8px}',
    '.ed-reference-version .ed-reference-row-head,.ed-reference-version .full{grid-column:1/-1}',
    '@media(max-width:560px){.ed-reference-version{grid-template-columns:1fr}}',
    '@media(max-width:560px){.ed-reference-row{grid-template-columns:1fr}.ed-reference-row-head,.ed-reference-row label.full{grid-column:1}}',
    '.ed-meta input[type=color]{padding:2px;height:38px}',
    '.ed-hint{font-size:.75rem;color:var(--texto-secundario)}',
    '.ed-tools{display:flex;gap:6px;padding:8px 12px;overflow-x:auto;background:var(--bg-card);border-bottom:1px solid var(--borda-suave)}',
    '.ed-drawer{max-height:38vh;overflow:auto;background:var(--bg-card);border-bottom:1px solid var(--borda-suave)}',
    '.ed-tabs{display:flex;gap:4px;padding:8px 12px 0;overflow-x:auto}',
    '.ed-tab{background:transparent;color:var(--texto-secundario);border:0;border-bottom:2px solid transparent;padding:6px 10px;font:inherit;font-size:.85rem;cursor:pointer;white-space:nowrap}',
    '.ed-tab.on{color:var(--detalhe-accent);border-bottom-color:var(--detalhe-accent)}',
    '.ed-pbody{display:flex;flex-wrap:wrap;gap:8px;padding:10px 12px 14px}',
    '.ed-note{flex-basis:100%;margin:0;font-size:.78rem;color:var(--texto-secundario)}',
    '.ed-chip{background:var(--bg-principal);color:var(--texto-principal);border:1px solid var(--borda-suave);border-radius:999px;padding:7px 14px;font:inherit;font-size:.85rem;cursor:pointer}',
    '.ed-chip:hover{border-color:var(--detalhe-accent);color:var(--detalhe-accent)}',
    '.ed-chip-main{background:var(--detalhe-accent);color:var(--on-accent);border-color:transparent}',
    '.ed-chip-main:hover{color:var(--on-accent);opacity:.9}',
    '.ed-mine{display:inline-flex;gap:2px}',
    '.ed-x{padding:7px 10px}',
    '.ed-select{flex:1;min-width:160px;background:var(--bg-principal);color:var(--texto-principal);border:1px solid var(--borda-suave);border-radius:8px;padding:8px;font:16px inherit}',
    '.ed-find{display:flex;flex-wrap:wrap;gap:6px;padding:8px 12px;background:var(--bg-card);border-bottom:1px solid var(--borda-suave)}',
    '.ed-find input{flex:1;min-width:110px;background:var(--bg-principal);color:var(--texto-principal);border:1px solid var(--borda-suave);border-radius:8px;padding:8px 10px;font:16px inherit}',
    '.ed-headwrap{padding:8px 12px;background:var(--bg-card);border-bottom:1px solid var(--borda-suave)}',
    '.ed-headwrap textarea{width:100%;box-sizing:border-box;background:var(--bg-principal);color:var(--texto-principal);border:1px solid var(--borda-suave);border-radius:8px;padding:8px;font:14px/1.5 ui-monospace,Menlo,Consolas,monospace}',
    '.ed-status{display:flex;justify-content:space-between;gap:10px;padding:6px 12px;font-size:.78rem;color:var(--texto-secundario);background:var(--bg-card);border-bottom:1px solid var(--borda-suave)}',
    '.ed-body{flex:1;display:flex;min-height:0}',
    '.ed-panel #edText{flex:1;min-width:0;width:100%;border:0;resize:none;outline:0;padding:14px;background:var(--bg-principal);color:var(--texto-principal);font:16px/1.7 ui-monospace,Menlo,Consolas,monospace}',
    '.ed-panel .ed-preview{display:none;flex:1;min-width:0;overflow:auto;padding:18px 22px 60px;background:var(--bg-principal);border-left:1px solid var(--borda-suave)}',
    '.ed-panel.pv .ed-preview{display:block}',
    '@media (max-width:899px){.ed-panel.pv #edText{display:none}.ed-panel.pv .ed-preview{border-left:0}}',
    '.ed-lint{color:#e0607e;font-weight:600}',
    '.ed-toast{position:fixed;left:50%;bottom:90px;transform:translateX(-50%);z-index:2100;max-width:90%;background:var(--bg-card);color:var(--texto-principal);border:1px solid var(--detalhe-accent);border-radius:10px;padding:10px 16px;font-size:.9rem;box-shadow:0 8px 20px rgba(0,0,0,.5);display:none;text-align:center;cursor:pointer}',
    '.ed-toast.show{display:block}'
  ].join('');

  function mount() {
    var css = el('style');
    css.textContent = EDITOR_CSS;
    document.head.appendChild(css);

    var r = $('#reader-root'), kind = r && r.dataset.kind, box = el('div', 'ed-fabs');
    function fab(txt, title, fn, small) {
      var b = el('button', 'ed-fab' + (small ? ' small' : ''), txt);
      b.type = 'button';
      b.title = title;
      b.addEventListener('click', fn);
      box.appendChild(b);
    }
    if (kind === 'chapter') { fab('＋', 'Novo capítulo', openNewChapter, true); fab('✎', 'Editar este capítulo', openChapterEditor); }
    else if (kind === 'novel') { fab('✎', 'Editar dados da história', openEditStory, true); fab('☷', 'Editar personagens e termos', openReferenceEditor, true); fab('＋', 'Novo capítulo', openNewChapter); }
    else if ($('.stories-grid')) { fab('＋', 'Nova história', openNewStory); }
    else return;
    document.body.appendChild(box);

    if (kind === 'chapter') {
      try {
        var reviewParam = new URL(location.href).searchParams.get('review');
        if (reviewParam) {
          var review = JSON.parse(reviewParam);
          if (review.story === r.dataset.slug && Number.isInteger(review.chapter) &&
              review.chapter > 0 && review.chapter === Number(r.dataset.chapter) &&
              ['characters', 'terms'].indexOf(review.type) !== -1 &&
              ['Add', 'Update'].indexOf(review.action) !== -1 &&
              typeof review.name === 'string' && review.name.trim() && review.name.length <= 150 &&
              typeof review.description === 'string' && review.description.trim() && review.description.length <= 2000) {
            pendingReferenceReview = review;
            openReferenceEditor();
          } else toast('This suggestion could not be matched to this chapter.', 4000);
        }
      } catch (e) { toast('Could not read the suggestion link.', 4000); }
    }

    /* lembra o último texto selecionado na história, para o editor abrir já naquele ponto */
    document.addEventListener('selectionchange', function () {
      var s = window.getSelection(), c = $('.post-content');
      if (s && c && s.anchorNode && c.contains(s.anchorNode)) {
        var txt = String(s).trim();
        if (txt) lastSel = txt;
      }
    });
    window.addEventListener('beforeunload', function (e) { if (isDirty()) { e.preventDefault(); e.returnValue = ''; } });
  }

  mount();
})();
