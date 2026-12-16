var box = document.getElementById('rules');
chrome.storage.sync.get({ rules: '' }, function (v) { box.value = v.rules; });
document.getElementById('save').onclick = function () {
  chrome.storage.sync.set({ rules: box.value }, function () {
    document.getElementById('status').textContent = 'Saved';
    setTimeout(function () { document.getElementById('status').textContent = ''; }, 1500);
  });
};
