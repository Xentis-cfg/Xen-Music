# Xen Music

A link-driven, ad-free, local music player. Paste a Spotify or YouTube link; Xen Music reads the track list, downloads the audio and plays it from disk.

> Built for Windows only (Windows 10/11, x64).

## Download

Grab the ready-to-install build from the [latest release](https://github.com/Xentis-cfg/Xen-Music/releases/latest):

1. Download `Setup.zip`.
2. Extract it.
3. Run `Xen Music-0.1.0-setup.exe`.

The installer is not code-signed, so Windows SmartScreen may show an "Unknown publisher" warning. Continue with "More info → Run anyway".

If the release asset is missing, build it locally with `npm run dist` (see below).

## Features

- **Spotify support:** Track, album and playlist links. No account or API key required.
- **YouTube support:** Single videos and video playlists.
- **Automatic matching:** Spotify tracks are searched on YouTube by artist + title, and the best result is picked.
- **MP3 320 kbps:** Converted with ffmpeg after download, with embedded cover art. 256/192 kbps can be selected in Settings.
- **Local library:** Downloads stay on disk and survive app restarts.
- **Ad-free playback:** Playback is served entirely from local files.
- **Queue management:** Two downloads at a time, the rest wait in the queue. Progress, speed and error state are visible.
- **Turkish and English interface.** Switches instantly with the `TR / EN` button in the top right; the choice is stored in the library settings.
- **XENCOM theme:** The same monochrome, terminal-inspired look as [xencom.xyz](https://xencom.xyz).

## Setup (development)

Requirements: Node.js 20+ and npm.

```bash
npm install
npm run dev
```

On first launch the app downloads the `yt-dlp` binary itself (an internet connection is required). `ffmpeg` ships with the `ffmpeg-static` package.

## Building the Windows installer

```bash
npm run dist
```

Output: `release/Xen Music-0.1.0-setup.exe`. The installer is NSIS-based and lets you choose the installation folder. The app and installer icons come from `build/icon.ico`.

The installer is not code-signed, so Windows SmartScreen may show an "Unknown publisher" warning. Continue with "More info → Run anyway".

## Usage

1. Press the **Add link** button in the top left.
2. Paste a Spotify or YouTube link.
3. The app resolves the link and previews the track list.
4. Press **Add** to create the playlist; downloads start automatically.
5. Once a download finishes, click the track to play it.

Shortcuts:

| Shortcut | Action |
| --- | --- |
| `Space` | Play / pause |
| `Ctrl + ←` / `Ctrl + →` | Previous / next track |
| `Esc` | Close open dialogs |

## How it works

- **Spotify:** The `__NEXT_DATA__` JSON on the public `open.spotify.com/embed/{type}/{id}` page is read. No login, OAuth or API key is used. The regular (non-embed) page does not contain this data, so the embed URL is always used.
- **YouTube:** Video/playlist metadata is fetched with `yt-dlp -J --flat-playlist`.
- **Matching:** Spotify tracks are searched with `ytsearch8:artist title`; results are scored by duration, title similarity and channel hints.
- **Download:** `yt-dlp` fetches the best audio stream, `ffmpeg` converts it to MP3 320 kbps and embeds the cover.
- **Playback:** Files are served over the custom `xen-media://` protocol; HTTP range support makes seeking work.

## File locations

| Content | Location |
| --- | --- |
| Music | `%USERPROFILE%\Music\Xen Music` |
| Library data | `%APPDATA%\xen-music\library.json` |
| Cover images | `%APPDATA%\xen-music\covers` |
| `yt-dlp` binary | `%APPDATA%\xen-music\bin` |

The music folder can be changed in Settings. Deleting a track from the library also deletes its file on disk.

## Limitations

- **Private Spotify playlists are not supported.** Only public content can be read.
- The Spotify embed page may expose only about 50–100 tracks of a playlist; longer playlists may not be fully retrieved.
- Because Spotify tracks are matched on YouTube, the wrong video is occasionally picked (live recording, remix, different version).
- Audio quality depends on the source. If the YouTube source is below 320 kbps, the file is still encoded as MP3 320 kbps; this does not raise the source quality.
- Spotify and YouTube enforce their own terms of service. This tool is for personal use; complying with the rights of the downloaded content and the copyright rules of your country is your responsibility.

## Troubleshooting

- **"yt-dlp could not be downloaded"**: Check your internet/proxy connection. Try reinstalling from the Settings screen.
- **Download failed**: The video may be removed, region-restricted or require age verification. Retry from the queue.
- **Wrong match**: Delete the track and add the same link again; search results change over time.
- **The app will not open**: Another Xen Music instance may be running; the app uses a single-instance lock.

## Security

- `contextIsolation` and `sandbox` are enabled, `nodeIntegration` is disabled.
- Every IPC call is accepted only from the main window; parameters are validated for type, length and schema.
- A strict CSP is enforced in production builds (`default-src 'none'`, `script-src 'self'`).
- The `xen-media://` protocol serves only files inside folders managed by the app.
- Track deletion and file reveal operate only inside managed folders.
- Cover downloads accept only `http(s)` and `image/*`, capped at 8 MB.
- All permission requests are denied; webviews and external navigation are blocked.
- The remote debugging port can only be enabled in development mode.

## Technologies

Electron 45, electron-vite 6, Vite 8, React 19, TypeScript. Media processing: `yt-dlp` + `ffmpeg-static`.

## License

MIT. `ffmpeg-static` and `yt-dlp` are subject to their own licenses.
