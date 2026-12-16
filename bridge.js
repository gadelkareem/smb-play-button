// Isolated-world helper: hands the saved path rules to the page script through a DOM attribute.
(function () {
  function push(rules) {
    document.documentElement.setAttribute('data-smb-play-rules', rules || '');
  }
  chrome.storage.sync.get({ rules: '' }, function (v) { push(v.rules); });
  chrome.storage.onChanged.addListener(function (changes) {
    if (changes.rules) push(changes.rules.newValue);
  });
})();
