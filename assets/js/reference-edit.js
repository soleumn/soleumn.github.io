(function () {
  'use strict';
  function el(id) { return document.getElementById(id); }
  var form = el('communityReferenceForm');
  if (!form) return;
  var endpoint = form.closest('.community-reference-editor').dataset.suggestionEndpoint || '';
  var status = el('communityStatus'), type = el('communityType'), entry = el('communityEntry');
  var name = el('communityName'), description = el('communityDescription'), image = el('communityImage');
  var preview = el('communityImagePreview'), previewImage = el('communityPreviewImage');
  var records = { characters: [], terms: [] }, story = '', chapterUrl, previewUrl = '';

  function selected() {
    return entry.value === 'new' ? null : records[type.value][Number(entry.value)];
  }
  function clearPreview() {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    previewUrl = '';
    previewImage.removeAttribute('src');
    preview.hidden = true;
  }
  function showPreview(src) {
    if (!src) return;
    previewImage.src = src;
    preview.hidden = false;
  }
  function fill() {
    var record = selected();
    name.value = record ? record.name : '';
    description.value = record ? record.description : '';
    image.value = '';
    clearPreview();
    el('communityImageLabel').hidden = type.value !== 'characters';
    image.disabled = type.value !== 'characters';
    if (record && type.value === 'characters') showPreview(record.image);
    status.textContent = '';
  }
  function listEntries() {
    entry.textContent = '';
    var add = document.createElement('option');
    add.value = 'new';
    add.textContent = type.value === 'characters' ? '＋ Add a character' : '＋ Add a term';
    entry.appendChild(add);
    records[type.value].forEach(function (record, index) {
      var option = document.createElement('option');
      option.value = String(index);
      option.textContent = record.name;
      entry.appendChild(option);
    });
    entry.size = Math.min(8, Math.max(2, records[type.value].length + 1));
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
  image.addEventListener('change', function () {
    var file = image.files[0], record = selected();
    clearPreview();
    if (!file) { if (record) showPreview(record.image); return; }
    if (!file.type.startsWith('image/') || file.size > 5 * 1024 * 1024) {
      image.value = '';
      status.textContent = 'Choose an image smaller than 5 MB.';
      if (record) showPreview(record.image);
      return;
    }
    previewUrl = URL.createObjectURL(file);
    showPreview(previewUrl);
    status.textContent = endpoint ? '' : 'After continuing to GitHub, attach this image manually to the suggestion.';
  });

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
      listEntries();
      type.addEventListener('change', listEntries);
      entry.addEventListener('change', fill);
      form.hidden = false;
    }).catch(function () { status.textContent = 'Could not load this chapter. Return to the story and try again.'; });
  } catch (e) {
    status.textContent = 'Open this page from the chapter reference panel.';
  }

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    var original = selected(), character = type.value === 'characters', file = character ? image.files[0] : null;
    var newName = name.value.trim(), newDescription = description.value.trim();
    if (!newName || !newDescription) return;
    if (original && newName === original.name && newDescription === original.description && !file) {
      status.textContent = 'Change at least one field before continuing.';
      return;
    }
    var reason = el('communityReason').value.trim();
    var kind = character ? 'Character' : 'Term';
    var action = original ? 'Update' : 'Add';
    if (endpoint) {
      var data = new FormData();
      data.append('story', story);
      data.append('chapter_url', chapterUrl.href);
      data.append('type', kind);
      data.append('action', action);
      data.append('original_name', original ? original.name : '');
      data.append('original_description', original ? original.description : '');
      data.append('original_portrait', original ? original.image : '');
      data.append('name', newName);
      data.append('description', newDescription);
      data.append('reason', reason);
      if (file) data.append('portrait', file, file.name);
      var submit = form.querySelector('[type="submit"]');
      submit.disabled = true;
      status.textContent = 'Sending suggestion…';
      fetch(endpoint, { method: 'POST', body: data, headers: { Accept: 'application/json' } }).then(function (response) {
        if (!response.ok) throw new Error('Submission failed');
        form.reset();
        listEntries();
        status.textContent = 'Suggestion sent for review. Thank you!';
      }).catch(function () {
        status.textContent = 'Could not send the suggestion. Your changes are still here; please try again.';
      }).finally(function () { submit.disabled = false; });
      return;
    }
    var body = ['Story: ' + story, 'Chapter page: ' + chapterUrl.href, 'Action: ' + action, 'Type: ' + kind, ''];
    if (original) {
      body.push('Original name: ' + original.name, 'Original description: ' + original.description);
      if (character) body.push('Original portrait: ' + (original.image || '(none)'));
      body.push('');
    }
    body.push('Suggested name: ' + newName, 'Suggested description: ' + newDescription);
    if (file) {
      body.push('Portrait to attach on GitHub: ' + file.name);
      if (!confirm('The image cannot be transferred to GitHub automatically. Attach it to the suggestion on GitHub. Continue?')) return;
    }
    body.push('', 'Reason: ' + reason);
    var issue = new URL('https://github.com/soleumn/soleumn.github.io/issues/new');
    issue.searchParams.set('title', kind + ' correction for ' + story + ' — ' + newName);
    issue.searchParams.set('body', body.join('\n'));
    location.href = issue.href;
  });
})();
