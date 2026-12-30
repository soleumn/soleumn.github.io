/* =========================================================
   FERRAMENTAS DA DONA DO SITE   (arquivo NOVO: assets/js/owner-tools.js)

   Só aparece em aparelhos onde você já colou o token do GitHub (o mesmo
   do editor: abra qualquer página com #admin no final do endereço).
   Quem lê o site NÃO vê nada disso.

   Dois botões novos ao lado do ✎ e do ＋:
   - 🌐 (nos capítulos) : cria uma CÓPIA deste capítulo na pasta da tradução
                          (ex.: _chapters/esg  ->  _chapters/esg-pt) para você traduzir
   - 🔁 (capítulo e história) : substitui um termo em TODOS os capítulos desta
                          história, mostrando antes o que vai mudar
   ========================================================= */
(function () {
  'use strict';

  var REPO = 'soleumn/soleumn.github.io';
  var TOKEN_KEY = 'gh_editor_token';
  var token = '';
  try { token = localStorage.getItem(TOKEN_KEY) || ''; } catch (e) {}
  if (!token) return;

  var rr = document.querySelector('#reader-root');
  var kind = rr && rr.dataset.kind;
  if (kind !== 'chapter' && kind !== 'novel') return;
  var slug = rr.dataset.slug || '';
  var box = document.querySelector('.ed-fabs');      /* criado pelo editor.js */
  if (!slug || !box) return;

  function $(s, c) { return (c || document).querySelector(s); }
  function el(tag, cls, txt) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (txt != null) e.textContent = txt;
    return e;
  }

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
  function gh(method, path, body) {
    var url = 'https://api.github.com/repos/' + REPO + '/contents/' + path.split('/').map(encodeURIComponent).join('/');
    return fetch(url, {
      method: method,
      cache: 'no-store',
      headers: { 'Authorization': 'Bearer ' + token, 'Accept': 'application/vnd.github+json' },
      body: body ? JSON.stringify(body) : undefined
    }).then(function (r) {
      return r.json().then(function (j) {
        if (!r.ok) { var e = new Error(j.message || ('HTTP ' + r.status)); e.status = r.status; throw e; }
        return j;
      });
    });
  }
  function errText(e) {
    if (e.status === 401) return 'Token inválido ou expirado. Abra a página com #admin no final do endereço para colocar um novo.';
    if (e.status === 403) return 'Sem permissão (ou limite do GitHub atingido). O token precisa de "Contents: Read and write". Se foram muitas trocas seguidas, espere 1 minuto e tente de novo.';
    if (e.status === 404) return 'Não encontrei esse arquivo/pasta no GitHub.';
    if (e.status === 409 || e.status === 422) return 'Esse arquivo já existe ou mudou no GitHub desde que foi lido. (' + (e.message || e.status) + ')';
    return 'Erro: ' + (e.message || e);
  }

  /* ---------- aviso rápido ---------- */
  var toastTimer;
  function toast(msg, ms) {
    var t = $('#otToast');
    if (!t) { t = el('div', 'ot-toast'); t.id = 'otToast'; t.addEventListener('click', function () { t.classList.remove('show'); }); document.body.appendChild(t); }
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    if (ms) toastTimer = setTimeout(function () { t.classList.remove('show'); }, ms);
  }
  function pollUntil(check, done) {
    var n = 0;
    (function tick() {
      if (++n > 60) { toast('Salvo! A publicação está demorando. Recarregue a página mais tarde.', 8000); return; }
      check().then(function (ok) { if (ok) done(); else setTimeout(tick, 5000); }).catch(function () { setTimeout(tick, 5000); });
    })();
  }

  /*TEST-START*/
  function escapeRe(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
  function makeRe(find, matchCase, whole) {
    var src = escapeRe(find);
    if (whole) src = '(?<![\\p{L}\\p{N}_])' + src + '(?![\\p{L}\\p{N}_])';
    return new RegExp(src, 'g' + (matchCase ? '' : 'i') + (whole ? 'u' : ''));
  }
  /* separa o cabeçalho (--- ... ---) do texto */
  function splitHead(raw) {
    var m = raw.match(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/);
    var head = m ? m[0] : '';
    return { head: head, body: raw.slice(head.length) };
  }
  /* devolve { text, count, ctx } */
  function replaceIn(raw, opts) {
    var re = makeRe(opts.find, opts.matchCase, opts.whole);
    var parts = splitHead(raw);
    var target = opts.inHead ? raw : parts.body;
    var count = (target.match(re) || []).length;
    if (!count) return { text: raw, count: 0, ctx: '' };
    var re1 = new RegExp(re.source, re.flags.replace('g', ''));
    var mm = re1.exec(target), ctx = '';
    if (mm) ctx = target.slice(Math.max(0, mm.index - 28), mm.index + mm[0].length + 28).replace(/\s+/g, ' ').trim();
    var replaced = target.replace(re, function () { return opts.repl; });
    return { text: opts.inHead ? replaced : parts.head + replaced, count: count, ctx: ctx };
  }
  /*TEST-END*/

  function fab(txt, title, fn) {
    var b = el('button', 'ed-fab small', txt);
    b.type = 'button';
    b.title = title;
    b.addEventListener('click', fn);
    box.insertBefore(b, box.firstChild);
  }

  /* =========================================================
     🌐 COPIAR CAPÍTULO PARA A PASTA DA TRADUÇÃO
     ========================================================= */
  function copyToTranslation() {
    var path = rr.dataset.path || '';
    var parts = path.split('/');
    if (parts.length < 3 || parts[0] !== '_chapters') { toast('Caminho inesperado: ' + path, 5000); return; }
    var suf = prompt('Sufixo do idioma da tradução (ex.: pt).\nA cópia vai para a pasta "' + slug + '-SUFIXO".', 'pt');
    if (!suf) return;
    suf = suf.trim().toLowerCase().replace(/[^a-z0-9-]/g, '');
    if (!suf) return;
    var newSlug = slug + '-' + suf, file = parts[parts.length - 1];
    var newPath = '_chapters/' + newSlug + '/' + file;
    toast('Copiando para ' + newPath + '…', 0);
    gh('GET', path).then(function (f) {
      return gh('PUT', newPath, { message: 'Add translation copy ' + newPath + ' (via site)', content: String(f.content).replace(/\s/g, '') });
    }).then(function () {
      var url = '/' + newSlug + '/' + file.replace(/\.md$/i, '') + '/';
      toast('Cópia criada ✓ Publicando… você será levada até ela (lembre de ter o arquivo _novels/' + newSlug + '.md).', 0);
      pollUntil(function () {
        return fetch(url + '?v=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.ok; });
      }, function () { location.href = url; });
    }).catch(function (e) { toast(errText(e), 8000); });
  }

  /* =========================================================
     🔁 SUBSTITUIR UM TERMO EM TODOS OS CAPÍTULOS DA HISTÓRIA
     ========================================================= */
  var CSS = [
    '.ot-panel{position:fixed;inset:0;z-index:2200;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;padding:14px}',
    '.ot-panel[hidden]{display:none}',
    '.ot-box{width:100%;max-width:580px;max-height:92vh;overflow:auto;background:var(--bg-card,#222);color:var(--texto-principal,#eee);border:1px solid var(--borda-suave,#555);border-radius:14px;padding:16px 18px;font-family:"Outfit",system-ui,sans-serif;box-shadow:0 20px 50px rgba(0,0,0,.55)}',
    '.ot-head{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:12px}',
    '.ot-head strong{font-size:1rem}',
    '.ot-x{background:none;border:0;color:inherit;font-size:1rem;cursor:pointer;padding:4px 8px}',
    '.ot-box label{display:flex;flex-direction:column;gap:3px;margin:0 0 10px;font-size:.78rem;color:var(--texto-secundario,#aaa)}',
    '.ot-box input[type=text]{width:100%;box-sizing:border-box;background:var(--bg-principal,#111);color:var(--texto-principal,#eee);border:1px solid var(--borda-suave,#555);border-radius:8px;padding:9px 11px;font:16px/1.3 inherit}',
    '.ot-opts{display:flex;flex-wrap:wrap;gap:6px 16px;margin:0 0 12px}',
    '.ot-opts label{flex-direction:row;align-items:center;gap:6px;margin:0;font-size:.82rem;color:var(--texto-principal,#eee)}',
    '.ot-actions{display:flex;gap:8px;margin:0 0 10px}',
    '.ot-btn{background:rgba(127,127,127,.15);color:inherit;border:1px solid var(--borda-suave,#555);border-radius:8px;padding:9px 14px;font:inherit;font-size:.9rem;cursor:pointer}',
    '.ot-btn.main{background:var(--detalhe-accent,#c0392b);color:var(--on-accent,#fff);border:0;font-weight:700}',
    '.ot-btn:disabled{opacity:.45;cursor:not-allowed}',
    '.ot-status{min-height:1.3em;margin:0 0 8px;font-size:.84rem;color:var(--texto-secundario,#aaa)}',
    '.ot-list{list-style:none;margin:0;padding:0;max-height:34vh;overflow:auto;border-top:1px solid var(--borda-suave,#555)}',
    '.ot-list li{padding:7px 2px;border-bottom:1px solid var(--borda-suave,#555);font-size:.84rem}',
    '.ot-list b{font-weight:700}',
    '.ot-list small{display:block;margin-top:2px;color:var(--texto-secundario,#aaa);overflow-wrap:anywhere}',
    '.ot-toast{position:fixed;left:50%;bottom:90px;transform:translateX(-50%);z-index:2300;max-width:90%;background:var(--bg-card,#222);color:var(--texto-principal,#eee);border:1px solid var(--detalhe-accent,#c0392b);border-radius:10px;padding:10px 16px;font-size:.9rem;box-shadow:0 8px 20px rgba(0,0,0,.5);display:none;text-align:center;cursor:pointer}',
    '.ot-toast.show{display:block}'
  ].join('');

  var items = [];      /* arquivos com ocorrências, prontos para aplicar */
  var busy = false;

  function buildPanel() {
    if ($('#otPanel')) return;
    var st = el('style'); st.textContent = CSS; document.head.appendChild(st);
    var p = el('div', 'ot-panel'); p.id = 'otPanel'; p.hidden = true;
    p.innerHTML =
      '<div class="ot-box">' +
        '<div class="ot-head"><strong>⇄ Substituir termo — <span id="otSlug"></span></strong><button type="button" class="ot-x" id="otClose" aria-label="Fechar">✕</button></div>' +
        '<label>Achar<input type="text" id="otFind" autocomplete="off"></label>' +
        '<label>Trocar por<input type="text" id="otRepl" autocomplete="off"></label>' +
        '<div class="ot-opts">' +
          '<label><input type="checkbox" id="otCase"> Diferenciar maiúsculas</label>' +
          '<label><input type="checkbox" id="otWord"> Só palavra inteira</label>' +
          '<label><input type="checkbox" id="otHead"> Incluir título/subtítulo</label>' +
        '</div>' +
        '<div class="ot-actions"><button type="button" class="ot-btn" id="otScan">Ver o que muda</button><button type="button" class="ot-btn main" id="otApply" disabled>Aplicar</button></div>' +
        '<div class="ot-status" id="otStatus"></div>' +
        '<ul class="ot-list" id="otList"></ul>' +
      '</div>';
    document.body.appendChild(p);
    $('#otSlug').textContent = slug;

    $('#otClose').addEventListener('click', closePanel);
    p.addEventListener('mousedown', function (e) { if (e.target === p) closePanel(); });
    p.addEventListener('keydown', function (e) { e.stopPropagation(); if (e.key === 'Escape') closePanel(); });
    ['otFind', 'otRepl', 'otCase', 'otWord', 'otHead'].forEach(function (id) {
      $('#' + id).addEventListener('input', resetPreview);
      $('#' + id).addEventListener('change', resetPreview);
    });
    $('#otScan').addEventListener('click', scan);
    $('#otApply').addEventListener('click', apply);
  }
  function openPanel() { buildPanel(); $('#otPanel').hidden = false; document.body.style.overflow = 'hidden'; $('#otFind').focus(); }
  function closePanel() { if (busy && !confirm('Há uma troca em andamento. Fechar mesmo assim? (Ela continua rodando.)')) return; $('#otPanel').hidden = true; document.body.style.overflow = ''; }
  function status(t) { $('#otStatus').textContent = t; }
  function resetPreview() { items = []; $('#otApply').disabled = true; $('#otList').textContent = ''; status(''); }
  function readOpts() {
    return { find: $('#otFind').value, repl: $('#otRepl').value, matchCase: $('#otCase').checked, whole: $('#otWord').checked, inHead: $('#otHead').checked };
  }

  /* lê os arquivos 4 por vez */
  function mapLimit(list, limit, fn) {
    var i = 0, out = [];
    return new Promise(function (resolve, reject) {
      var running = 0, failed = false;
      function next() {
        if (failed) return;
        if (i >= list.length && running === 0) { resolve(out); return; }
        while (running < limit && i < list.length) {
          (function (idx) {
            running++;
            fn(list[idx], idx).then(function (r) { out[idx] = r; running--; next(); }, function (e) { failed = true; reject(e); });
          })(i++);
        }
      }
      next();
    });
  }

  function scan() {
    if (busy) return;
    var o = readOpts();
    if (!o.find) { status('Escreva o termo que você quer achar.'); $('#otFind').focus(); return; }
    try { makeRe(o.find, o.matchCase, o.whole); }
    catch (e) { status('Seu navegador não aceita "só palavra inteira". Desmarque essa opção.'); return; }
    busy = true; resetPreview();
    $('#otScan').disabled = true;
    status('Lendo a pasta _chapters/' + slug + '…');
    gh('GET', '_chapters/' + slug).then(function (list) {
      var files = (Array.isArray(list) ? list : []).filter(function (f) { return f.type === 'file' && /\.md$/i.test(f.name); });
      if (!files.length) throw new Error('Não achei capítulos em _chapters/' + slug);
      var done = 0;
      return mapLimit(files, 4, function (f) {
        return gh('GET', f.path).then(function (full) {
          status('Lendo capítulos… ' + (++done) + '/' + files.length);
          var raw = b64ToUtf8(full.content);
          var r = replaceIn(raw, o);
          return r.count ? { name: f.name, path: f.path, sha: full.sha, text: r.text, count: r.count, ctx: r.ctx } : null;
        });
      });
    }).then(function (res) {
      items = res.filter(Boolean).sort(function (a, b) { return a.name.localeCompare(b.name, undefined, { numeric: true }); });
      var total = items.reduce(function (s, x) { return s + x.count; }, 0);
      var ul = $('#otList');
      items.forEach(function (it) {
        var li = el('li');
        var b = el('b', '', it.name); li.appendChild(b);
        li.appendChild(document.createTextNode(' — ' + it.count + '×'));
        li.appendChild(el('small', '', '…' + it.ctx + '…'));
        ul.appendChild(li);
      });
      if (!items.length) status('Nenhuma ocorrência encontrada. Nada será alterado.');
      else { status(total + ' ocorrência(s) em ' + items.length + ' capítulo(s). Confira a lista e clique em Aplicar.'); $('#otApply').disabled = false; }
    }).catch(function (e) { status(errText(e)); })
      .then(function () { busy = false; $('#otScan').disabled = false; });
  }

  function apply() {
    if (busy || !items.length) return;
    var o = readOpts();
    var total = items.reduce(function (s, x) { return s + x.count; }, 0);
    if (!confirm('Trocar "' + o.find + '" por "' + o.repl + '" em ' + items.length + ' capítulo(s) (' + total + ' ocorrências)?\n\nCada capítulo vira uma alteração no GitHub e o site é refeito no fim.')) return;
    busy = true;
    $('#otScan').disabled = true; $('#otApply').disabled = true;
    var i = 0, ok = 0;
    (function next() {
      if (i >= items.length) {
        busy = false; $('#otScan').disabled = false;
        status('Pronto ✓ ' + ok + ' capítulo(s) alterado(s). O site atualiza em 1–2 minutos.');
        toast('Substituição concluída ✓ (' + ok + ' capítulos). O site atualiza em 1–2 minutos.', 8000);
        items = [];
        return;
      }
      var it = items[i];
      status('Salvando ' + (i + 1) + '/' + items.length + ' (' + it.name + ')…');
      gh('PUT', it.path, {
        message: 'Replace "' + o.find.slice(0, 40) + '" in ' + it.name + ' (via site)',
        content: utf8ToB64(it.text),
        sha: it.sha
      }).then(function () {
        ok++; i++;
        setTimeout(next, 1200);          /* pausa para não bater no limite do GitHub */
      }).catch(function (e) {
        busy = false; $('#otScan').disabled = false;
        status('Parou em ' + it.name + ' (' + ok + ' já alterados). ' + errText(e) + ' Você pode clicar em "Ver o que muda" de novo: só aparecem os que faltam.');
        items = [];
      });
    })();
  }

  /* ---------- botões ---------- */
  fab('⇄', 'Substituir um termo em todos os capítulos desta história', openPanel);
  /** if (kind === 'chapter') fab('🌐', 'Criar cópia deste capítulo para traduzir', copyToTranslation); **/
})();
