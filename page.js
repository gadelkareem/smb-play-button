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

  // Windows drive path (Z:\...) or UNC path: kept as is when no rule gives a network URL
  function localPath(p) {
    var s = String(p || '');
    return /^[A-Za-z]:[\\/]/.test(s) || s.slice(0, 2) === String.fromCharCode(92, 92) ? s : null;
  }

  function safeName(s) {
    return String(s || 'playlist').replace(/[\\/:*?"<>|]+/g, ' ').trim().slice(0, 80);
  }

  // one click saves a one-entry playlist with the file's path; the bridge hands it to the downloads API
  function addButton(container, item, url) {
    var target = url || localPath(item.MediaSources[0].Path);
    var a = document.createElement('button');
    a.type = 'button';
    a.setAttribute(MARK, item.Id);
    a.className = 'button-flat detailButton emby-button';
    var icon = document.createElement('span');
    icon.className = 'material-icons';
    icon.setAttribute('aria-hidden', 'true');
    icon.textContent = target ? 'smart_display' : 'link_off';
    a.appendChild(icon);
    a.setAttribute('aria-label', 'Open in external player');
    if (target) {
      a.title = 'Open in external player: ' + target;
      a.onclick = function () {
        window.postMessage({ type: 'smb-play-download', name: safeName(item.Name) + '.m3u8',
          text: C.makePlaylist(item.Name, target) }, location.origin);
        toast('Playlist saved to Downloads: ' + target);
      };
    } else {
      a.title = 'Open in external player: no usable path. Add a rule in the extension options.';
      a.style.opacity = '0.5';
    }
    // between Trailer and Mark played; fall back to right after Trailer
    var played = container.querySelector('.btnPlaystate');
    var trailer = container.querySelector('.btnPlayTrailer');
    if (played) container.insertBefore(a, played);
    else if (trailer) trailer.insertAdjacentElement('afterend', a);
    else container.appendChild(a);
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
