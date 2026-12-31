(function () {
  'use strict';
  function el(id) { return document.getElementById(id); }
  var form = el('communityReferenceForm');
  if (!form) return;
  var status = el('communityStatus'), type = el('communityType'), entry = el('communityEntry');
  var name = el('communityName'), description = el('communityDescription'), image = el('communityImage');
  var records = { characters: [], terms: [] }, story = '', chapterUrl;

  function selected() { return records[type.value][Number(entry.value)]; }
  function fill() {
    var record = selected();
    name.value = record ? record.name : '';
    description.value = record ? record.description : '';
    image.value = record ? record.image : '';
    el('communityImageLabel').hidden = type.value !== 'characters';
    image.disabled = type.value !== 'characters';
  }
  function listEntries() {
    entry.textContent = '';
    entry.size = Math.min(8, Math.max(2, records[type.value].length));
    records[type.value].forEach(function (record, index) {
      var option = document.createElement('option');
      option.value = String(index);
      option.textContent = record.name;
      entry.appendChild(option);
    });
    fill();
  }
  function readCards(doc, selector, kind) {
    Array.prototype.forEach.call(doc.querySelectorAll(selector), function (card) {
      var title = card.querySelector('h3'), body = card.querySelector('p'), portrait = card.querySelector('.reference-portrait img');
      if (!title || !body) return;
      records[kind].push({
        name: title.textContent.trim(),
        description: body.textContent.trim(),
        image: portrait ? portrait.getAttribute('src') : ''
      });
    });
  }
  try {
    var chapter = new URLSearchParams(location.search).get('chapter');
    chapterUrl = new URL(chapter || '', location.origin);
    if (!chapter || chapterUrl.origin !== location.origin) throw new Error('Invalid chapter');
    el('referenceBack').href = chapterUrl.href;
    fetch(chapterUrl.href).then(function (response) {
      if (!response.ok) throw new Error('Chapter unavailable');
      return response.text();
    }).then(function (html) {
      var doc = new DOMParser().parseFromString(html, 'text/html');
      var root = doc.getElementById('reader-root');
      if (!root || root.dataset.kind !== 'chapter') throw new Error('Invalid chapter');
      story = root.dataset.slug || '';
      readCards(doc, '#charactersPanel .reference-character', 'characters');
      readCards(doc, '#termsPanel .reference-term', 'terms');
      Array.prototype.forEach.call(type.options, function (option) {
        option.disabled = !records[option.value].length;
      });
      if (!records.characters.length && !records.terms.length) {
        status.textContent = 'There are no references available in this chapter yet.';
        return;
      }
      type.value = records.characters.length ? 'characters' : 'terms';
      listEntries();
      type.addEventListener('change', listEntries);
      entry.addEventListener('change', fill);
      form.hidden = false;
      status.textContent = '';
    }).catch(function () { status.textContent = 'Could not load this chapter. Return to the story and try again.'; });
  } catch (e) {
    status.textContent = 'Open this page from the chapter reference panel.';
  }
  form.addEventListener('submit', function (event) {
    event.preventDefault();
    var original = selected();
    if (!original) return;
    var character = type.value === 'characters';
    var newImage = character ? image.value.trim() : '';
    if (name.value.trim() === original.name && description.value.trim() === original.description && (!character || newImage === original.image)) {
      status.textContent = 'Change at least one field before continuing.';
      return;
    }
    var body = [
      'Story: ' + story,
      'Chapter page: ' + chapterUrl.href,
      '',
      'Original name: ' + original.name,
      'Original description: ' + original.description
    ];
    if (character) body.push('Original portrait: ' + (original.image || '(none)'));
    body.push('', 'Suggested name: ' + name.value.trim(), 'Suggested description: ' + description.value.trim());
    if (character) body.push('Suggested portrait: ' + (newImage || '(none)'));
    body.push('', 'Reason: ' + el('communityReason').value.trim());
    var issue = new URL('https://github.com/soleumn/soleumn.github.io/issues/new');
    issue.searchParams.set('title', (character ? 'Character' : 'Term') + ' correction for ' + story + ' — ' + original.name);
    issue.searchParams.set('body', body.join('\n'));
    location.href = issue.href;
  });
})();
