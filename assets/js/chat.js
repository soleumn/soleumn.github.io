/* =========================================================
   BALÕES DE CHAT AJUSTADOS AO TEXTO   (arquivo NOVO: assets/js/chat.js)

   Problema que ele resolve: quando a mensagem é longa e quebra em duas
   linhas, o CSS deixa o balão na largura máxima, e sobra um espaço vazio
   à direita do texto. Este script mede a linha mais comprida do texto e
   encolhe o balão até ela.

   - Só mexe em balões que realmente têm espaço sobrando.
   - Se encolher o balão fizer o texto quebrar de outro jeito, ele desfaz.
   - Refaz a medida quando a tela gira/muda de tamanho, quando as fontes
     terminam de carregar e quando o leitor muda fonte/tamanho/tema.
   - Se este arquivo falhar ou não carregar, os balões continuam
     funcionando normalmente, só ficam com o espaço sobrando.
   ========================================================= */
(function () {
  'use strict';

  /* largura da linha mais comprida do texto do balão (já quebrado) */
  function textWidth(msg) {
    var walker = document.createTreeWalker(msg, NodeFilter.SHOW_TEXT, null);
    var range = document.createRange();
    var left = Infinity, right = -Infinity, node;
    while ((node = walker.nextNode())) {
      if (!node.nodeValue.trim()) continue;
      range.selectNodeContents(node);
      var rects = range.getClientRects();
      for (var i = 0; i < rects.length; i++) {
        if (rects[i].width < 0.5) continue;
        if (rects[i].left < left) left = rects[i].left;
        if (rects[i].right > right) right = rects[i].right;
      }
    }
    return right > left ? right - left : 0;
  }

  function fit(msg) {
    msg.style.width = '';                          /* volta ao tamanho natural */
    var box = msg.getBoundingClientRect();
    if (!box.width) return;                        /* escondido: não dá para medir */
    var tw = textWidth(msg);
    if (!tw) return;
    var cs = getComputedStyle(msg);
    var extra = (parseFloat(cs.paddingLeft) || 0) + (parseFloat(cs.paddingRight) || 0) +
                (parseFloat(cs.borderLeftWidth) || 0) + (parseFloat(cs.borderRightWidth) || 0);
    var want = Math.ceil(tw + extra) + 2;          /* largura total do balão, de borda a borda (+2px de folga) */
    if (want >= box.width - 1) return;             /* já está justo */
    msg.style.width = (cs.boxSizing === 'content-box' ? want - extra : want) + 'px';
    var now = msg.getBoundingClientRect();
    /* desfaz se o CSS não deixou o balão ficar com essa largura (ex.: um max-width que o esprema)
       ou se o texto quebrou diferente (ficou mais alto) */
    if (Math.abs(now.width - want) > 1 || now.height > box.height + 1) msg.style.width = '';
  }

  function fitAll(scope) {
    var list = (scope || document).querySelectorAll('.chat-msg');
    Array.prototype.forEach.call(list, fit);
  }

  window.fitChat = fitAll;                         /* (disponível para outros scripts, se precisar) */
  if (!document.querySelector('.chat-msg')) return;   /* página sem chat: nada a fazer */

  var timer, lastW = window.innerWidth;
  function later() { clearTimeout(timer); timer = setTimeout(function () { fitAll(); }, 120); }

  fitAll();
  window.addEventListener('load', later);
  window.addEventListener('orientationchange', later);
  window.addEventListener('resize', function () {
    if (window.innerWidth !== lastW) { lastW = window.innerWidth; later(); }   /* ignora só a barra do navegador subindo/descendo */
  });
  if (document.fonts) {
    if (document.fonts.ready) document.fonts.ready.then(later);
    if (document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', later);
  }
  /* o botão Formatting do leitor muda estes atributos no <html> */
  if (window.MutationObserver) {
    new MutationObserver(later).observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-font', 'data-spacing', 'data-theme', 'style']
    });
  }
})();
