# SMB Play Button

Chrome extension that adds an **Open in player** menu to the item pages of a Jellyfin-compatible web client. It reads the file path the server reports and offers:

- **Download playlist (.m3u8)**: a one-entry playlist with the `smb://` path. Open it with VLC or another player that reads network shares.
- **Copy network path**: copies the `smb://` path (for VLC: Media, Open Network Stream, paste).
- **Open network link**: opens the `smb://` link directly. Works only where the OS has a handler for `smb://`.

The player reads the file straight from the network share, so the server does not stream it.

## Install (unpacked)

1. Chrome, `chrome://extensions`, turn on Developer mode.
2. Load unpacked, choose this folder.
3. Open an item page on your server. A button appears next to Play.

## Paths

The extension turns the path of the file into a network URL in this order:

1. Rules from the options page, `prefix=target`, for example `Z:=smb://host/share`.
2. A path that already is `smb://` or `nfs://`. A server path substitution rule gives this for every client, so no extension rule is needed.
3. A UNC path, `\host\share\file`.

If none applies, the button says "no network path".

## Notes

- Works on pages whose address contains `/web/`. The script only acts when the page has the web client's API object.
- Clipboard copy falls back to an older method on plain `http` servers.
- Guest or stored credentials for the share are handled by your player or OS, never by this extension.

## License

MIT
