// Runs in the page (MAIN world) so it can use the web client's own ApiClient.
// Adds an "Open in player" button with a small menu to item detail pages.
(function () {
  'use strict';
  var C = window.SmbPlayConvert;
  var MARK = 'data-smb-play';
  var cache = {};

  function rules() {
    return document.documentElement.getAttribute('data-smb-play-rules') || '';
  }

  function currentId() {
    var h = location.hash || '';
    var q = h.indexOf('?');
    return q < 0 ? null : new URLSearchParams(h.slice(q + 1)).get('id');
  }

  function loadItem(id) {
    if (cache[id]) return cache[id];
    var api = window.ApiClient;
    cache[id] = api.getItem(api.getCurrentUserId(), id).catch(function () { delete cache[id]; return null; });
    return cache[id];
  }

  function toast(text) {
    var t = document.createElement('div');
    t.textContent = text;
    t.style.cssText = 'position:fixed;left:50%;bottom:6em;transform:translateX(-50%);background:#202020;color:#fff;' +
      'padding:.8em 1.4em;border-radius:6px;z-index:100000;font-size:1em;box-shadow:0 2px 12px #000a';
    document.body.appendChild(t);
    setTimeout(function () { t.remove(); }, 2500);
  }

  function copyText(text) {
    // the async clipboard API needs https; plain http servers use the old path
    var done = function () { toast('Copied: ' + text); };
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(done, function () { fallbackCopy(text, done); });
    } else {
      fallbackCopy(text, done);
    }
  }

  function fallbackCopy(text, done) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.style.cssText = 'position:fixed;opacity:0';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); done(); } catch (e) { toast('Copy failed'); }
    ta.remove();
  }

  function download(name, text) {
    var blob = new Blob([text], { type: 'audio/x-mpegurl' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }

  function safeName(s) {
    return String(s || 'playlist').replace(/[\\/:*?"<>|]+/g, ' ').trim().slice(0, 80);
  }

  function addButton(container, item, url) {
    var wrap = document.createElement('div');
    wrap.setAttribute(MARK, item.Id);
    wrap.style.cssText = 'position:relative;display:inline-block';

    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'button-flat detailButton emby-button';
    btn.textContent = url ? 'Open in player ▾' : 'Open in player (no network path)';
    btn.title = url || 'The server reports a local path. Set a server path rule or add a rule in the extension options.';
    if (!url) btn.style.opacity = '0.5';
    wrap.appendChild(btn);

    var menu = document.createElement('div');
    menu.style.cssText = 'display:none;position:absolute;top:100%;left:0;min-width:16em;background:#202020;color:#fff;' +
      'border-radius:6px;box-shadow:0 4px 16px #000a;z-index:1000;padding:.3em 0';
    var entries = [
      ['Download playlist (.m3u8)', function () { download(safeName(item.Name) + '.m3u8', C.makePlaylist(item.Name, url)); }],
      ['Copy network path', function () { copyText(url); }],
      ['Open network link', function () { location.href = url; }]
    ];
    entries.forEach(function (e) {
      var row = document.createElement('div');
      row.textContent = e[0];
      row.style.cssText = 'padding:.7em 1.2em;cursor:pointer';
      row.onmouseenter = function () { row.style.background = '#3a3a3a'; };
      row.onmouseleave = function () { row.style.background = 'none'; };
      row.onclick = function (ev) { ev.stopPropagation(); menu.style.display = 'none'; e[1](); };
      menu.appendChild(row);
    });
    wrap.appendChild(menu);

    btn.onclick = function (ev) {
      ev.stopPropagation();
      if (!url) { toast(btn.title); return; }
      menu.style.display = menu.style.display === 'none' ? 'block' : 'none';
    };
    document.addEventListener('click', function () { menu.style.display = 'none'; });
    container.appendChild(wrap);
  }

  var busy = false;
  function tick() {
    if (busy || !window.ApiClient || !C) return;
    var id = currentId();
    var page = document.querySelector('.itemDetailPage:not(.hide)');
    var container = page && page.querySelector('.mainDetailButtons');
    if (!id || !container) return;
    var existing = container.querySelector('[' + MARK + ']');
    if (existing && existing.getAttribute(MARK) === id) return;
    if (existing) existing.remove();

    busy = true;
    loadItem(id).then(function (item) {
      busy = false;
      if (!item || !item.MediaSources || !item.MediaSources.length) return;
      if (currentId() !== id || container.querySelector('[' + MARK + ']')) return;
      addButton(container, item, C.toNetworkUrl(item.MediaSources[0].Path, rules()));
    });
  }

  new MutationObserver(tick).observe(document.body, { childList: true, subtree: true });
  window.addEventListener('hashchange', tick);
  tick();
})();
