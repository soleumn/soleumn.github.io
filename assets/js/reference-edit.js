(function () {
  'use strict';
  var form = document.getElementById('communityReferenceForm');
  if (!form) return;
  function el(id) { return document.getElementById(id); }
  var status = el('communityStatus'), select = el('communityTerm');
  var name = el('communityName'), description = el('communityDescription');
  var chapter = new URLSearchParams(location.search).get('chapter');
  var terms = [], story = '';
  function fill() {
    var term = terms[Number(select.value)];
    if (!term) return;
    name.value = term.name;
    description.value = term.description;
  }
  try {
    var url = new URL(chapter || '', location.origin);
    if (!chapter || url.origin !== location.origin) throw new Error('Invalid chapter');
    el('referenceBack').href = url.href;
    fetch(url.href).then(function (response) {
      if (!response.ok) throw new Error('Chapter unavailable');
      return response.text();
    }).then(function (html) {
      var doc = new DOMParser().parseFromString(html, 'text/html');
      var root = doc.getElementById('reader-root');
      if (!root || root.dataset.kind !== 'chapter') throw new Error('Invalid chapter');
      story = root.dataset.slug || '';
      Array.prototype.forEach.call(doc.querySelectorAll('#termsPanel .reference-term'), function (card) {
        var title = card.querySelector('h3'), body = card.querySelector('p');
        if (!title || !body) return;
        terms.push({ name: title.textContent.trim(), description: body.textContent.trim() });
      });
      if (!terms.length) { status.textContent = 'There are no terms available in this chapter yet.'; return; }
      terms.forEach(function (term, index) {
        var option = document.createElement('option');
        option.value = String(index);
        option.textContent = term.name;
        select.appendChild(option);
      });
      fill();
      select.addEventListener('change', fill);
      form.hidden = false;
      status.textContent = '';
    }).catch(function () { status.textContent = 'Could not load this chapter. Return to the story and try again.'; });
  } catch (e) {
    status.textContent = 'Open this page from the chapter reference panel.';
  }
  form.addEventListener('submit', function (event) {
    event.preventDefault();
    var original = terms[Number(select.value)];
    if (!original) return;
    if (name.value.trim() === original.name && description.value.trim() === original.description) {
      status.textContent = 'Change the name or description before continuing.';
      return;
    }
    var body = [
      'Story: ' + story,
      'Chapter page: ' + url.href,
      '',
      'Original name: ' + original.name,
      'Original description: ' + original.description,
      '',
      'Suggested name: ' + name.value.trim(),
      'Suggested description: ' + description.value.trim(),
      '',
      'Reason: ' + el('communityReason').value.trim()
    ].join('\n');
    var issue = new URL('https://github.com/soleumn/soleumn.github.io/issues/new');
    issue.searchParams.set('title', 'Term correction for ' + story + ' — ' + original.name);
    issue.searchParams.set('body', body);
    location.href = issue.href;
  });
})();
