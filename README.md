# SMB Play Button

Chrome extension that adds an **Open in external player** button to the item pages of a Jellyfin-compatible web client. One click saves a small playlist (`.m3u8`) that holds the file's path on your network share. Open it in VLC or any player that reads the share, so the server does not have to stream the file.

## How it works

1. The page script asks the web client's own API for the item's file path.
2. The path is mapped to something your player can open (see **Path rules**).
3. The button saves `<title>.m3u8` with that path. Set your player as the default app for `.m3u8` and tick Chrome's "Always open files of this type" to make it a single click.

The button sits between the Trailer and Mark played icons. Hover for the path it will use. A crossed-link icon means no usable path was found.

## Install (unpacked)

1. Chrome, `chrome://extensions`, turn on Developer mode.
2. Load unpacked, choose this folder, accept the downloads permission.
3. Open an item page on your server.

## Path rules

Open the extension options and add rules, one per line or separated by `;`:

```
prefix=target
```

Targets can be:

- a network URL: `Z:\=smb://host/share`
- a local folder (for example a mounted share on macOS): `Z:\=/Volumes/share`

The first matching rule wins and the match ignores case. With no rule:

- a path that already is `smb://` or `nfs://` is used as is (a server path substitution rule does this for every client)
- a UNC path (`\\host\share\file.mkv`) becomes `smb://host/share/file.mkv`
- a Windows drive path (`Z:\movies\file.mkv`) is used as is, which works when the player runs on a Windows machine with the same drive letter
- anything else shows the crossed-link icon

Rules are stored per browser profile and are not shared between machines.

## Notes

- Works on pages whose address contains `/web/` and only acts when the page has the web client's API object.
- The playlist is saved through the extension's downloads API because Chrome blocks downloads started from plain `http` pages.
- Credentials for the share are handled by your player or OS, never by this extension.
- Chrome does not let a web page launch a local program or open `file:///` links, which is why the button uses a playlist file.

## License

MIT
