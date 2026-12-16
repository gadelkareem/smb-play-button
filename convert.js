// Turns a server file path into a network URL (smb:// or nfs://) and builds a playlist.
// Plain script, no dependencies: used by the page script and testable on its own.
(function (root) {
  var BS = String.fromCharCode(92); // backslash

  // "prefix=target;prefix=target" -> [{prefix, target}]. Backslashes in the prefix become "/".
  function parseRules(text) {
    return String(text || '')
      .split(/[;\n]/)
      .map(function (rule) {
        var i = rule.indexOf('=');
        if (i < 1) return null;
        var prefix = rule.slice(0, i).trim().split(BS).join('/');
        var target = rule.slice(i + 1).trim();
        return prefix && target ? { prefix: prefix, target: target } : null;
      })
      .filter(Boolean);
  }

  function build(scheme, authority, segments) {
    return scheme + '://' + authority + '/' + segments.map(encodeURIComponent).join('/');
  }

  function safeDecode(s) {
    try { return decodeURIComponent(s); } catch (e) { return s; }
  }

  // Returns the network URL for a server path, or null when it cannot be converted.
  // Order: user rules, existing smb:// or nfs:// path (for example from a server path rule), UNC path.
  function toNetworkUrl(path, rulesText) {
    if (!path) return null;
    var p = String(path).trim();
    var norm = p.split(BS).join('/');
    var rules = parseRules(rulesText);

    for (var r = 0; r < rules.length; r++) {
      var pre = rules[r].prefix;
      if (norm.toLowerCase().indexOf(pre.toLowerCase()) !== 0) continue;
      var rest = norm.slice(pre.length);
      // do not match half of a folder name
      if (rest && pre.slice(-1) !== '/' && rest.charAt(0) !== '/') continue;
      // target is a local folder (for example a mounted share on macOS): plain path, no encoding
      if (rules[r].target.charAt(0) === '/') {
        var local = rest.split('/').filter(Boolean);
        if (!local.length) continue;
        return rules[r].target.replace(/\/+$/, '') + '/' + local.join('/');
      }
      var t = /^(smb|nfs):\/\/(.*)$/i.exec(rules[r].target);
      if (!t) continue;
      var tParts = t[2].split('/').filter(Boolean);
      var rParts = rest.split('/').filter(Boolean);
      if (!tParts.length || !rParts.length) continue;
      return build(t[1].toLowerCase(), tParts[0], tParts.slice(1).concat(rParts));
    }

    var net = /^(smb|nfs):\/\/(.*)$/i.exec(p);
    if (net) {
      var parts = net[2].split('/').filter(Boolean);
      if (parts.length < 3) return null; // need host, share, file
      return build(net[1].toLowerCase(), parts[0], parts.slice(1).map(safeDecode));
    }

    if (p.indexOf(BS + BS) === 0) {
      var unc = norm.replace(/^\/+/, '').split('/').filter(Boolean);
      if (unc.length < 3) return null;
      return build('smb', unc[0], unc.slice(1));
    }
    return null;
  }

  // Minimal extended playlist (UTF-8) with one entry.
  function makePlaylist(title, url) {
    var safe = String(title || '').replace(/[\r\n]+/g, ' ');
    return '#EXTM3U\r\n#EXTINF:-1,' + safe + '\r\n' + url + '\r\n';
  }

  var api = { parseRules: parseRules, toNetworkUrl: toNetworkUrl, makePlaylist: makePlaylist };
  root.SmbPlayConvert = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
