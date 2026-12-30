// Isolated-world helper: hands the saved path rules to the page script through a DOM attribute.
(function () {
  function push(rules) {
    document.documentElement.setAttribute('data-smb-play-rules', rules || '');
  }
  chrome.storage.sync.get({ rules: '' }, function (v) { push(v.rules); });
  chrome.storage.onChanged.addListener(function (changes) {
    if (changes.rules) push(changes.rules.newValue);
  });
  // playlist downloads go through the downloads API: Chrome blocks blob downloads from plain http pages
  window.addEventListener('message', function (ev) {
    var d = ev.data;
    if (ev.source !== window || !d || d.type !== 'smb-play-download') return;
    // any page can post this message: only act right after a real click or key press
    if (!navigator.userActivation.isActive) return;
    chrome.runtime.sendMessage({ type: 'smb-play-download', name: d.name, text: d.text });
  });
})();
