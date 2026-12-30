// Saves playlists through the downloads API (data URL, so Chrome does not treat it as an insecure download).
chrome.runtime.onMessage.addListener(function (msg, sender) {
  if (!msg || msg.type !== 'smb-play-download' || sender.id !== chrome.runtime.id) return;
  var name = String(msg.name || 'playlist.m3u8').replace(/[\\/:*?"<>|]+/g, ' ').trim();
  // the request comes from a web page: only ever save playlists
  if (!/\.m3u8$/i.test(name)) name += '.m3u8';
  chrome.downloads.download({
    url: 'data:audio/x-mpegurl;charset=utf-8,' + encodeURIComponent(String(msg.text || '')),
    filename: name,
    saveAs: false
  });
});
